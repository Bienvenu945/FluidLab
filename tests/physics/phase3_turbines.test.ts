import { describe, expect, it } from 'vitest';
import {
  FRANCIS_TURBINE_DEFINITION,
  KAPLAN_TURBINE_DEFINITION,
  MACHINE_CATALOG,
  PELTON_TURBINE_DEFINITION,
} from '../../src/data/machines/catalog';
import { MACHINE_PHYSICS_FORMULAS } from '../../src/physics/machines/common';
import {
  evaluateFrancisDraftTube,
  evaluateFrancisTurbine,
  evaluateKaplanTurbine,
  evaluateMicroHydroTurbine,
  evaluatePeltonTurbine,
  GREVESSE_NS_CLASSIFICATION_TABLE,
  recommendTurbineType,
} from '../../src/physics/machines/turbines';
import { PartRegistry } from '../../src/components/scientific/three/machine/PartRegistry';
import {
  buildFrancisTurbineRig,
  buildKaplanTurbineRig,
  buildPeltonTurbineRig,
  TurbineLiveParams,
} from '../../src/components/scientific/three/machine/turbineProceduralBuilders';
import { DEFAULT_GRAVITY_SI } from '../../src/physics/calculations/engine';

describe('Phase 3 — Référentiels analytiques turbines (Grévesse, Micro-hydro & 3D)', () => {
  it('Cas 4 : Assistant de choix de turbine (H, Q, n_s)', () => {
    const peltonRec = recommendTurbineType({ headNetM: 480, flowRateM3s: 2.5 });
    const francisRec = recommendTurbineType({ headNetM: 85, flowRateM3s: 12.5 });
    const kaplanRec = recommendTurbineType({ headNetM: 10, flowRateM3s: 80 });

    expect(peltonRec.recommendedType).toBe('pelton');
    expect(francisRec.recommendedType).toBe('francis');
    expect(kaplanRec.recommendedType).toBe('kaplan');
  });

  it('Catalogue 3D Annexe A.2 : Pelton (9), Francis (10) & Kaplan (13) dans PartRegistry et liens KaTeX', () => {
    const liveRef: { current: TurbineLiveParams } = {
      current: {
        speedRpm: 375,
        openingPercent: 80,
        headNetM: 85,
        bladePitchDeg: 24,
        deflectorCutPercent: 0,
        cavitationRisk: false,
        u1Ms: 28,
        c1Ms: 36,
      },
    };

    const setups = [
      { def: PELTON_TURBINE_DEFINITION, build: buildPeltonTurbineRig, expectedCount: 9 },
      { def: FRANCIS_TURBINE_DEFINITION, build: buildFrancisTurbineRig, expectedCount: 10 },
      { def: KAPLAN_TURBINE_DEFINITION, build: buildKaplanTurbineRig, expectedCount: 13 },
    ];

    for (const s of setups) {
      expect(MACHINE_CATALOG.some((m) => m.id === s.def.id)).toBe(true);
      expect(s.def.parts.length).toBe(s.expectedCount);

      const rig = s.build({ isDark: false, liveParamsRef: liveRef });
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

      // Trigger animation frames under nominal & cavitation states
      rig.updateAnimation?.(0.016, 1.0);
      liveRef.current = { ...liveRef.current, cavitationRisk: true, deflectorCutPercent: 40 };
      rig.updateAnimation?.(0.016, 2.0);
    }
  });

  it('Grévesse pp. 182–183 & QCM Q43 p. 277 : Tableau n_s exact et recouvrement Francis/Pelton', () => {
    expect(GREVESSE_NS_CLASSIFICATION_TABLE.length).toBe(9);

    const ex1 = recommendTurbineType({
      headNetM: 1100,
      flowRateM3s: 1.0,
      speedRpm: 500,
      fluidDensityKgM3: 1000,
      gravity: 9.8,
      referenceEfficiency: 0.85,
    });
    expect(ex1.estimatedShaftPowerKw).toBeCloseTo(9163, 0);
    expect(ex1.nsKwMetric).toBeCloseTo(7.56, 1);
    expect(ex1.recommendedType).toBe('pelton');
    expect(ex1.subConfigFr).toContain('1 roue, 1 jet');

    const ex2 = recommendTurbineType({
      headNetM: 165,
      flowRateM3s: 2.5,
      speedRpm: 750,
      fluidDensityKgM3: 1000,
      gravity: 9.8,
      referenceEfficiency: 0.85,
    });
    expect(ex2.estimatedShaftPowerKw).toBeCloseTo(3436.125, 1);
    expect(ex2.nsKwMetric).toBeCloseTo(74.34, 1);
    expect(ex2.recommendedType).toBe('francis');

    const overlap = recommendTurbineType({
      headNetM: 165,
      flowRateM3s: 1.6,
      speedRpm: 750,
      fluidDensityKgM3: 1000,
      gravity: 9.8,
      referenceEfficiency: 0.85,
    });
    expect(overlap.nsKwMetric).toBeCloseTo(59.47, 1);
    expect(overlap.recommendedType).toBe('francis');
    expect(overlap.alternatives).toContain('pelton');

    const ex3 = recommendTurbineType({
      headNetM: 24,
      flowRateM3s: 15,
      speedRpm: 1000,
      fluidDensityKgM3: 1000,
      gravity: 9.8,
      referenceEfficiency: 0.85,
    });
    expect(ex3.estimatedShaftPowerKw).toBeCloseTo(2998.8, 0);
    expect(ex3.nsKwMetric).toBeCloseTo(1031, 0);
    expect(ex3.recommendedType).toBe('kaplan');

    const q43 = recommendTurbineType({
      headNetM: 400,
      flowRateM3s: 4,
      speedRpm: 600,
      fluidDensityKgM3: 1000,
      gravity: 9.8,
      referenceEfficiency: 0.85,
    });
    expect(q43.estimatedShaftPowerKw).toBeCloseTo(13328, 0);
    expect(q43.nsKwMetric).toBeCloseTo(38.7, 0);
    expect(q43.recommendedType).toBe('pelton');
  });

  it('Grévesse pp. 173–174 : Récupération diffuseur Francis W_{2-3} et dépression p_a - p_2', () => {
    const dt = evaluateFrancisDraftTube({
      runnerExitVelMs: 4.2,
      suctionHeightM: 2.0,
      areaRatioS3S2: 1.5,
      pAtmKpa: 103.3,
      fluidDensityKgM3: 1000,
      gravity: 9.8,
    });
    expect(dt.diffuserExitVelMs).toBeCloseTo(2.8, 4);
    expect(dt.exitLossJKg).toBeCloseTo(3.92, 2);
    expect(dt.recoveryJKg).toBeCloseTo(24.5, 1);
    expect(dt.suctionDepressionKpa).toBeCloseTo(24.5, 1);
    expect(dt.runnerExitAbsPressureKpa).toBeCloseTo(78.8, 1);
  });

  it('Grévesse pp. 184–189 : Micro-centrales Turgo (D/d >= 4) & Michell-Banki (1/3 + 2/3)', () => {
    const turgo = evaluateMicroHydroTurbine(
      {
        type: 'turgo',
        headNetM: 65,
        flowRateM3s: 0.25,
        wheelDiameterMm: 450,
        speedRpm: 750,
        turgoJets: 1,
      },
      DEFAULT_GRAVITY_SI
    );
    expect(turgo.wheelToJetRatio).toBeGreaterThan(4);
    expect(turgo.peltonSpeedAdvantageRatio).toBeGreaterThan(1.5);
    expect(turgo.efficiencyPercent).toBeGreaterThan(80);

    const bankiFull = evaluateMicroHydroTurbine({
      type: 'banki',
      headNetM: 28,
      flowRateM3s: 0.8,
      wheelDiameterMm: 400,
      speedRpm: 500,
      bankiAdmission: '3/3',
      bankiDrumClass: 'long',
    });
    const bankiThird = evaluateMicroHydroTurbine({
      type: 'banki',
      headNetM: 28,
      flowRateM3s: 0.8,
      wheelDiameterMm: 400,
      speedRpm: 500,
      bankiAdmission: '1/3',
      bankiDrumClass: 'long',
    });
    expect(bankiThird.qEffectiveM3s).toBeCloseTo(bankiFull.qEffectiveM3s / 3, 5);
    expect(bankiFull.efficiencyPercent).toBeGreaterThan(80);
    expect(bankiThird.efficiencyPercent).toBeGreaterThan(78);
  });

  it('Cohérence d’Euler (< 1 % d’écart) sur Pelton, Francis et Kaplan & rejet des valeurs ≤ 0', () => {
    const peltonNominal = evaluatePeltonTurbine({
      headNetM: 340,
      wheelDiameterMm: 1400,
      nozzleMaxDiameterMm: 120,
      jetCount: 2,
      needleOpeningPercent: 80,
      deflectorCutPercent: 0,
      speedRpm: 500,
      nozzleVelocityCoeffCv: 0.985,
      bucketExitAngleDeg: 173,
      bucketFrictionCoeff: 0.92,
      mechanicalEfficiencyPercent: 98,
      fluidDensityKgM3: 998.2,
    });
    const peltonPartial = evaluatePeltonTurbine({
      headNetM: 340,
      wheelDiameterMm: 1400,
      nozzleMaxDiameterMm: 120,
      jetCount: 2,
      needleOpeningPercent: 35,
      deflectorCutPercent: 0,
      speedRpm: 500,
      nozzleVelocityCoeffCv: 0.985,
      bucketExitAngleDeg: 173,
      bucketFrictionCoeff: 0.92,
      mechanicalEfficiencyPercent: 98,
      fluidDensityKgM3: 998.2,
    });

    const francisNominal = evaluateFrancisTurbine({
      headNetM: 85,
      runnerInletDiameterMm: 1450,
      runnerOutletRatio: 0.78,
      distributorHeightRatio: 0.24,
      guideVaneOpeningPercent: 82,
      speedRpm: 375,
      mechanicalEfficiencyPercent: 98,
      suctionHeightM: 1.5,
      draftTubeAreaRatio: 1.5,
      fluidDensityKgM3: 998.2,
      pAtmKpa: 101.325,
      vaporPressureKpa: 2.34,
    });
    const francisPartial = evaluateFrancisTurbine({
      headNetM: 85,
      runnerInletDiameterMm: 1450,
      runnerOutletRatio: 0.78,
      distributorHeightRatio: 0.24,
      guideVaneOpeningPercent: 40,
      speedRpm: 375,
      mechanicalEfficiencyPercent: 98,
      suctionHeightM: 1.5,
      draftTubeAreaRatio: 1.5,
      fluidDensityKgM3: 998.2,
      pAtmKpa: 101.325,
      vaporPressureKpa: 2.34,
    });

    const kaplanConj = evaluateKaplanTurbine({
      headNetM: 16,
      runnerDiameterMm: 2400,
      hubRatio: 0.42,
      guideVaneOpeningPercent: 78,
      bladePitchDeg: 24,
      conjugateCamEnabled: true,
      speedRpm: 187.5,
      mechanicalEfficiencyPercent: 98,
      suctionHeightM: -1.2,
      fluidDensityKgM3: 998.2,
      pAtmKpa: 101.325,
      vaporPressureKpa: 2.34,
    });
    const kaplanFixed = evaluateKaplanTurbine({
      headNetM: 16,
      runnerDiameterMm: 2400,
      hubRatio: 0.42,
      guideVaneOpeningPercent: 45,
      bladePitchDeg: 24,
      conjugateCamEnabled: false,
      speedRpm: 187.5,
      mechanicalEfficiencyPercent: 98,
      suctionHeightM: -1.2,
      fluidDensityKgM3: 998.2,
      pAtmKpa: 101.325,
      vaporPressureKpa: 2.34,
    });

    for (const m of [
      peltonNominal,
      peltonPartial,
      francisNominal,
      francisPartial,
      kaplanConj,
      kaplanFixed,
    ]) {
      const pEulerFromHead = (998.2 * DEFAULT_GRAVITY_SI * m.qM3s * m.eulerHeadM) / 1000;
      const relDiff = Math.abs(m.eulerPowerKw - pEulerFromHead) / Math.max(1e-6, pEulerFromHead);
      expect(relDiff).toBeLessThan(0.01);

      const t = m.triangle;
      const hFromTriangle = (t.u1Ms * t.cu1Ms - t.u2Ms * t.cu2Ms) / DEFAULT_GRAVITY_SI;
      const relHeadDiff = Math.abs(m.eulerHeadM - hFromTriangle) / Math.max(1e-6, m.eulerHeadM);
      expect(relHeadDiff).toBeLessThan(0.01);
    }

    expect(() =>
      evaluateFrancisTurbine({
        headNetM: 0,
        runnerInletDiameterMm: 1450,
        runnerOutletRatio: 0.78,
        distributorHeightRatio: 0.24,
        guideVaneOpeningPercent: 82,
        speedRpm: 375,
        mechanicalEfficiencyPercent: 98,
        suctionHeightM: 1.5,
        fluidDensityKgM3: 998.2,
        pAtmKpa: 101.325,
        vaporPressureKpa: 2.34,
      })
    ).toThrow(RangeError);
  });
});
