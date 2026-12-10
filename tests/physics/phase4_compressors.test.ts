import { describe, expect, it } from 'vitest';
import {
  CENTRIFUGAL_COMPRESSOR_DEFINITION,
  MACHINE_CATALOG,
  PISTON_COMPRESSOR_DEFINITION,
  SCREW_COMPRESSOR_DEFINITION,
} from '../../src/data/machines/catalog';
import { MACHINE_PHYSICS_FORMULAS } from '../../src/physics/machines/common';
import {
  computeGasConstants,
  computePolytropicSpecificWorkJKg,
  evaluateCentrifugalCompressor,
  evaluatePistonCompressor,
  evaluatePistonCyclePoint,
  evaluateScrewCompressor,
  PistonCompressorSpec,
} from '../../src/physics/machines/compressors';
import { PartRegistry } from '../../src/components/scientific/three/machine/PartRegistry';
import {
  buildCentrifugalCompressorRig,
  buildPistonCompressorRig,
  buildScrewCompressorRig,
  CentrifugalCompressorLiveParams,
  PistonCompressorLiveParams,
  ScrewCompressorLiveParams,
} from '../../src/components/scientific/three/machine/compressorProceduralBuilders';

const relErr = (actual: number, expected: number) =>
  Math.abs(actual - expected) / Math.max(1e-12, Math.abs(expected));

const BASE_PISTON: PistonCompressorSpec = {
  gasId: 'air',
  p1Bar: 1.0,
  p2Bar: 6.0,
  t1Celsius: 20,
  polytropicExponentN: 1.32,
  stagesCount: 1,
  intercoolerEffectiveness: 1.0,
  mechanicalEfficiencyPercent: 93,
  boreMm: 110,
  strokeMm: 95,
  cylindersCount: 2,
  clearanceRatio: 0.06,
  speedRpm: 950,
  ringLeakFault: false,
  valveLeakFault: false,
};

describe('Phase 4 — Thermodynamique des compresseurs & modèles 3D Annexe A.3', () => {
  it('Cas 1 (Air γ = 1,4) : T2s isentropique, w_s, w_n polytropique & limite isotherme', () => {
    const res = evaluatePistonCompressor(BASE_PISTON);
    const gas = computeGasConstants('air', 1.0, 20);
    const t1K = 293.15;
    const r = 6.0;

    // Calcul manuel isentropique (Air : R_s = 8.314462618 / 0.02897 ≈ 287.0025 J/kg·K)
    const expIsen = (1.4 - 1) / 1.4;
    const t2sExp = t1K * Math.pow(r, expIsen); // ≈ 489.13 K
    const wsExp = gas.cpJKgK * (t2sExp - t1K); // ≈ 196 860 J/kg

    const expPoly = (1.32 - 1) / 1.32;
    const wnExp = (1.32 / 0.32) * gas.rSpecificJKgK * t1K * (Math.pow(r, expPoly) - 1);

    expect(res.pressureRatioTotal).toBeCloseTo(6.0, 6);
    expect(relErr(res.t2IsentropicStageK, t2sExp)).toBeLessThan(1e-6);
    expect(relErr(res.specificWorkIsentropicJKg, wsExp)).toBeLessThan(1e-6);
    expect(relErr(res.specificWorkPolytropicJKg, wnExp)).toBeLessThan(1e-6);

    // Limite isotherme n -> 1 : r_s * T1 * ln(r)
    const wIso = computePolytropicSpecificWorkJKg(gas.rSpecificJKgK, t1K, r, 1.0);
    const wIsoExp = gas.rSpecificJKgK * t1K * Math.log(r);
    expect(relErr(wIso, wIsoExp)).toBeLessThan(1e-6);
  });

  it('Cas 2 : Rendement volumétrique espace mort η_v = 1 - ε₀(r^(1/n)-1), étagement optimal r^(1/N) & bilan fermé', () => {
    const oneStage = evaluatePistonCompressor({ ...BASE_PISTON, stagesCount: 1 });
    const twoStage = evaluatePistonCompressor({ ...BASE_PISTON, stagesCount: 2 });
    const threeStage = evaluatePistonCompressor({ ...BASE_PISTON, stagesCount: 3 });

    // Vérification exacte de η_v théorique pour 1 étage : 1 - 0.06 * (6^(1/1.32) - 1)
    const etaVolThExp = (1 - 0.06 * (Math.pow(6, 1 / 1.32) - 1)) * 100;
    expect(relErr(oneStage.pistonCycleDetails!.etaVolTheoreticalPct, etaVolThExp)).toBeLessThan(1e-6);

    // Compression étagée refroidie : rapport par étage = r^(1/N) et réduction stricte du travail
    expect(twoStage.pressureRatioPerStage).toBeCloseTo(Math.sqrt(6), 6);
    expect(threeStage.pressureRatioPerStage).toBeCloseTo(Math.cbrt(6), 6);
    expect(twoStage.specificWorkIsentropicJKg).toBeLessThan(oneStage.specificWorkIsentropicJKg);
    expect(threeStage.specificWorkIsentropicJKg).toBeLessThan(twoStage.specificWorkIsentropicJKg);
    expect(twoStage.volumetricEfficiencyPct).toBeGreaterThan(oneStage.volumetricEfficiencyPct);
    expect(twoStage.intercoolingSavingPercent).toBeGreaterThan(10);

    // Bilan d'énergie fermé du 1er Principe (< 1e-9 kW)
    for (const m of [oneStage, twoStage, threeStage]) {
      const sum =
        m.energyBalance.enthalpyRiseKw +
        m.energyBalance.heatRejectedKw +
        m.energyBalance.mechanicalLossesKw;
      expect(Math.abs(m.energyBalance.shaftPowerKw - sum)).toBeLessThan(1e-9);
      expect(m.energyBalance.energyBalanceResidualKw).toBeLessThan(1e-9);
    }

    // Défauts pédagogiques segments & clapets
    const ringFault = evaluatePistonCompressor({ ...BASE_PISTON, ringLeakFault: true });
    const valveFault = evaluatePistonCompressor({ ...BASE_PISTON, valveLeakFault: true });
    expect(ringFault.volumetricEfficiencyPct).toBeLessThan(oneStage.volumetricEfficiencyPct * 0.85);
    expect(valveFault.volumetricEfficiencyPct).toBeLessThan(oneStage.volumetricEfficiencyPct * 0.8);
    expect(ringFault.warnings.length).toBeGreaterThan(0);
    expect(valveFault.warnings.length).toBeGreaterThan(0);
  });

  it('Cas 3 : Cycle P–V 4 phases du piston & synchronisation image par image avec le vilebrequin 3D', () => {
    const expPhase = evaluatePistonCyclePoint(BASE_PISTON, (10 * Math.PI) / 180);
    const sucPhase = evaluatePistonCyclePoint(BASE_PISTON, (110 * Math.PI) / 180);
    const compPhase = evaluatePistonCyclePoint(BASE_PISTON, (215 * Math.PI) / 180);
    const disPhase = evaluatePistonCyclePoint(BASE_PISTON, (345 * Math.PI) / 180);

    expect(expPhase.phaseId).toBe('expansion');
    expect(sucPhase.phaseId).toBe('suction');
    expect(sucPhase.suctionValveOpen).toBeGreaterThan(0.2);
    expect(compPhase.phaseId).toBe('compression');
    expect(disPhase.phaseId).toBe('discharge');
    expect(disPhase.dischargeValveOpen).toBeGreaterThan(0.2);

    // Le pont 3D -> ECharts émet bien l'angle θ de vilebrequin lors du rafraîchissement d'animation
    let sampledTheta: number | null = null;
    const liveRef: { current: PistonCompressorLiveParams } = {
      current: {
        speedRpm: 950,
        pressureRatio: 6,
        ringLeakFault: false,
        valveLeakFault: false,
        isPaused: false,
        manualThetaDeg: 0,
        onCrankAngleSample: (theta) => {
          sampledTheta = theta;
        },
      },
    };
    const rig = buildPistonCompressorRig({ isDark: false, liveParamsRef: liveRef });
    rig.updateAnimation?.(0.05, 100);
    expect(sampledTheta).not.toBeNull();
    const syncedPoint = evaluatePistonCyclePoint(BASE_PISTON, sampledTheta!);
    expect(syncedPoint.pressureBar).toBeGreaterThan(0.5);
  });

  it('Cas 4 : Compresseur à vis (rapport interne optimal Vi = r^(1/n)) & bilan énergétique fermé', () => {
    const baseScrew = {
      gasId: 'air' as const,
      p1Bar: 1.0,
      p2Bar: 5.0,
      t1Celsius: 20,
      polytropicExponentN: 1.25,
      stagesCount: 1 as const,
      intercoolerEffectiveness: 0.9,
      mechanicalEfficiencyPercent: 94,
      displacementLPerRev: 1.45,
      speedRpm: 3000,
      builtInVolumeRatioVi: Math.pow(5.0, 1 / 1.25), // ≈ 3.624 optimal
      slideValveLoadPercent: 100,
      rotorClearanceFault: false,
    };

    const matched = evaluateScrewCompressor(baseScrew);
    const mismatchedLowVi = evaluateScrewCompressor({ ...baseScrew, builtInVolumeRatioVi: 2.0 });
    const partLoad = evaluateScrewCompressor({ ...baseScrew, slideValveLoadPercent: 50 });

    expect(matched.specificWorkActualGasJKg).toBeLessThan(mismatchedLowVi.specificWorkActualGasJKg);
    expect(partLoad.suctionFlowM3h).toBeCloseTo(matched.suctionFlowM3h * 0.5, 1);
    expect(matched.energyBalance.energyBalanceResidualKw).toBeLessThan(1e-9);
    expect(mismatchedLowVi.warnings.length).toBeGreaterThan(0);
  });

  it('Cas 5 : Compresseur centrifuge — carte r(Q_corr), ligne de pompage (surge), blocage (choke) & bilan fermé', () => {
    const baseCentrifugal = {
      gasId: 'air' as const,
      p1Bar: 1.013,
      p2Bar: 2.8,
      t1Celsius: 15,
      polytropicExponentN: 1.45,
      stagesCount: 1 as const,
      intercoolerEffectiveness: 0.9,
      mechanicalEfficiencyPercent: 96,
      impellerDiameterMm: 320,
      nominalSpeedRpm: 14500,
      speedRpm: 14500,
      nominalCorrectedFlowM3h: 4200,
      actualInletFlowM3h: 4100,
      igvAngleDeg: 0,
      nominalStageRatio: 2.6,
      surgeDemoForce: false,
    };

    const nom = evaluateCentrifugalCompressor(baseCentrifugal);
    expect(nom.centrifugalMap?.regimeStatus).toBe('normal');
    expect(nom.energyBalance.energyBalanceResidualKw).toBeLessThan(1e-9);

    // Réduction de vitesse N -> chute de r (similitude compressible)
    const lowSpeed = evaluateCentrifugalCompressor({ ...baseCentrifugal, speedRpm: 11000 });
    expect(lowSpeed.pressureRatioTotal).toBeLessThan(nom.pressureRatioTotal);

    // Entrée en pompage (surge) par faible débit ou forçage pédagogique
    const surging = evaluateCentrifugalCompressor({ ...baseCentrifugal, actualInletFlowM3h: 1900 });
    expect(surging.centrifugalMap?.regimeStatus).toBe('surge');
    expect(surging.warnings.some((w) => w.includes('POMPAGE'))).toBe(true);

    // Blocage sonique (choke) à très fort débit
    const choking = evaluateCentrifugalCompressor({ ...baseCentrifugal, actualInletFlowM3h: 5600 });
    expect(choking.centrifugalMap?.regimeStatus).toBe('choke');
    expect(choking.warnings.some((w) => w.includes('BLOCAGE'))).toBe(true);
  });

  it('Catalogue 3D Annexe A.3 : Piston (10), Vis (7) & Centrifuge (7) dans PartRegistry et liens KaTeX', () => {
    const pistonRef: { current: PistonCompressorLiveParams } = {
      current: {
        speedRpm: 950,
        pressureRatio: 6,
        ringLeakFault: false,
        valveLeakFault: false,
        isPaused: false,
        manualThetaDeg: 0,
      },
    };
    const screwRef: { current: ScrewCompressorLiveParams } = {
      current: {
        speedRpm: 3000,
        slideValveLoadPercent: 100,
        pressureRatio: 7.5,
        rotorClearanceFault: false,
      },
    };
    const centRef: { current: CentrifugalCompressorLiveParams } = {
      current: {
        speedRpm: 14500,
        igvAngleDeg: 0,
        pressureRatio: 2.6,
        isSurging: false,
      },
    };

    const setups = [
      {
        def: PISTON_COMPRESSOR_DEFINITION,
        expectedCount: 10,
        build: () => buildPistonCompressorRig({ isDark: false, liveParamsRef: pistonRef }),
      },
      {
        def: SCREW_COMPRESSOR_DEFINITION,
        expectedCount: 7,
        build: () => buildScrewCompressorRig({ isDark: false, liveParamsRef: screwRef }),
      },
      {
        def: CENTRIFUGAL_COMPRESSOR_DEFINITION,
        expectedCount: 7,
        build: () => buildCentrifugalCompressorRig({ isDark: false, liveParamsRef: centRef }),
      },
    ];

    for (const s of setups) {
      expect(MACHINE_CATALOG.some((m) => m.id === s.def.id)).toBe(true);
      expect(s.def.parts.length).toBe(s.expectedCount);

      const rig = s.build();
      const reg = new PartRegistry();
      reg.registerFromRoot(rig.root, s.def.parts);

      for (const part of s.def.parts) {
        const entry = reg.get(part.id);
        expect(entry).toBeDefined();
        const links = part.physicsLinks ?? [];
        expect(links.length).toBeGreaterThan(0);
        for (const fId of links) {
          expect(MACHINE_PHYSICS_FORMULAS[fId]?.formulaLatex.length).toBeGreaterThan(0);
        }
      }

      rig.updateAnimation?.(0.016, 100);
    }
  });

  it('Cas 6 : Gaz personnalisé (gasId = custom) — constantes R_s, c_p et bilan 1er principe fermé', () => {
    const customGas = computeGasConstants('custom', 1.5, 25, {
      label: 'Argon Ar (saisi)',
      molarMassKgMol: 0.039948,
      gamma: 1.667,
    });
    const expectedRs = 8.314462618 / 0.039948;
    const expectedCp = (1.667 * expectedRs) / (1.667 - 1);

    expect(customGas.gas.labelFr).toBe('Argon Ar (saisi)');
    expect(customGas.gamma).toBeCloseTo(1.667, 6);
    expect(relErr(customGas.rSpecificJKgK, expectedRs)).toBeLessThan(1e-6);
    expect(relErr(customGas.cpJKgK, expectedCp)).toBeLessThan(1e-6);

    const customPiston = evaluatePistonCompressor({
      ...BASE_PISTON,
      gasId: 'custom',
      customGasLabel: 'Argon Ar',
      customMolarMassKgMol: 0.039948,
      customGamma: 1.667,
      polytropicExponentN: 1.45,
    });
    expect(customPiston.gas.gas.id).toBe('custom');
    expect(customPiston.t2IsentropicStageK).toBeGreaterThan(293.15);
    expect(customPiston.energyBalance.energyBalanceResidualKw).toBeLessThan(1e-9);
  });
});
