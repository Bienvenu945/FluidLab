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
  evaluatePistonCyclePoint,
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
  it('Cas 1 (Air γ = 1,4) : constantes gaz parfait & limite isotherme/polytropique', () => {
    const gas = computeGasConstants('air', 1.0, 20);
    const t1K = 293.15;
    const r = 6.0;

    const expPoly = (1.32 - 1) / 1.32;
    const wnExp = (1.32 / 0.32) * gas.rSpecificJKgK * t1K * (Math.pow(r, expPoly) - 1);
    const wPoly = computePolytropicSpecificWorkJKg(gas.rSpecificJKgK, t1K, r, 1.32);
    expect(relErr(wPoly, wnExp)).toBeLessThan(1e-6);

    // Limite isotherme n -> 1 : r_s * T1 * ln(r)
    const wIso = computePolytropicSpecificWorkJKg(gas.rSpecificJKgK, t1K, r, 1.0);
    const wIsoExp = gas.rSpecificJKgK * t1K * Math.log(r);
    expect(relErr(wIso, wIsoExp)).toBeLessThan(1e-6);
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
  });
});
