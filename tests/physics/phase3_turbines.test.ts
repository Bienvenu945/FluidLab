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

const relErr = (actual: number, expected: number) =>
  Math.abs(actual - expected) / Math.max(1e-12, Math.abs(expected));

describe('Phase 3 — Référentiels analytiques turbines (Pelton, Francis, Kaplan)', () => {
  it('Cas 1 : Turbine Pelton — Euler, débit au jet, bilan de puissance P_h - pertes = P_arbre et déflecteur', () => {
    const spec = {
      headNetM: 340,
      wheelDiameterMm: 1400,
      nozzleMaxDiameterMm: 120,
      jetCount: 2,
      needleOpeningPercent: 80,
      deflectorCutPercent: 0,
      speedRpm: 500,
      nozzleVelocityCoeffCv: 0.985,
      bucketExitAngleDeg: 165,
      bucketFrictionCoeff: 0.91,
      mechanicalEfficiencyPercent: 97,
      fluidDensityKgM3: 998.2,
    };

    const res = evaluatePeltonTurbine(spec, DEFAULT_GRAVITY_SI);

    const c1Exp = 0.985 * Math.sqrt(2 * DEFAULT_GRAVITY_SI * 340);
    const areaMax = 2 * ((Math.PI * 0.12 * 0.12) / 4);
    const qExp = areaMax * c1Exp * 0.8;
    const uExp = (Math.PI * 1.4 * 500) / 60;
    const beta2Rad = (165 * Math.PI) / 180;
    const cu2Exp = uExp + 0.91 * (c1Exp - uExp) * Math.cos(beta2Rad);
    const huExp = (uExp * (c1Exp - cu2Exp)) / DEFAULT_GRAVITY_SI;
    const pHydExp = (998.2 * DEFAULT_GRAVITY_SI * qExp * 340) / 1000;
    const nozzleQuality = 1 - 0.14 * Math.pow(1 - 0.8, 2);
    const pEulerExp = ((998.2 * DEFAULT_GRAVITY_SI * qExp * huExp) / 1000) * nozzleQuality;
    const pShaftExp = pEulerExp * 0.97;

    expect(relErr(res.triangle.c1Ms, c1Exp)).toBeLessThan(1e-6);
    expect(relErr(res.triangle.u1Ms, uExp)).toBeLessThan(1e-6);
    expect(relErr(res.qM3s, qExp)).toBeLessThan(1e-6);
    expect(relErr(res.eulerHeadM, huExp)).toBeLessThan(1e-6);
    expect(relErr(res.hydraulicPowerKw, pHydExp)).toBeLessThan(1e-6);
    expect(relErr(res.shaftPowerKw, pShaftExp)).toBeLessThan(1e-6);
    expect(Math.abs(res.hydraulicPowerKw - res.totalLossesKw - res.shaftPowerKw)).toBeLessThan(1e-9);
    expect(res.cavitationSafe).toBe(true);

    // Deflector cut reduces shaft power proportionally without changing jet discharge Q
    const deflected = evaluatePeltonTurbine({ ...spec, deflectorCutPercent: 50 }, DEFAULT_GRAVITY_SI);
    expect(relErr(deflected.qM3s, res.qM3s)).toBeLessThan(1e-6);
    expect(relErr(deflected.shaftPowerKw, res.shaftPowerKw * 0.5)).toBeLessThan(1e-6);
  });

  it('Cas 2 : Turbine Francis — n_q, n_s, cavitation Thoma et cohérence ouverture directrices', () => {
    const baseSpec = {
      headNetM: 85,
      runnerInletDiameterMm: 1450,
      runnerOutletRatio: 0.78,
      distributorHeightRatio: 0.24,
      guideVaneOpeningPercent: 82,
      speedRpm: 375,
      mechanicalEfficiencyPercent: 97,
      suctionHeightM: 1.5,
      fluidDensityKgM3: 998.2,
      pAtmKpa: 101.325,
      vaporPressureKpa: 2.34,
    };

    const nom = evaluateFrancisTurbine(baseSpec, DEFAULT_GRAVITY_SI);
    const nqExp = (375 * Math.sqrt(nom.qM3s)) / Math.pow(85, 0.75);
    const nsExp = (375 * Math.sqrt(nom.shaftPowerKw)) / Math.pow(85, 1.25);

    expect(relErr(nom.nqMetric, nqExp)).toBeLessThan(1e-6);
    expect(relErr(nom.nsKwMetric, nsExp)).toBeLessThan(1e-6);
    expect(Math.abs(nom.hydraulicPowerKw - nom.totalLossesKw - nom.shaftPowerKw)).toBeLessThan(1e-9);

    // Increasing guide vane opening increases flow rate Q and shaft power P
    const lowOpen = evaluateFrancisTurbine({ ...baseSpec, guideVaneOpeningPercent: 35 }, DEFAULT_GRAVITY_SI);
    const highOpen = evaluateFrancisTurbine({ ...baseSpec, guideVaneOpeningPercent: 95 }, DEFAULT_GRAVITY_SI);
    expect(lowOpen.qM3s).toBeLessThan(nom.qM3s);
    expect(nom.qM3s).toBeLessThan(highOpen.qM3s);
    expect(lowOpen.shaftPowerKw).toBeLessThan(nom.shaftPowerKw);
    expect(nom.efficiencyPercent).toBeGreaterThan(lowOpen.efficiencyPercent);

    // High suction elevation triggers Thoma cavitation warning
    const cavitating = evaluateFrancisTurbine({ ...baseSpec, suctionHeightM: 8.5 }, DEFAULT_GRAVITY_SI);
    expect(cavitating.cavitationSafe).toBe(false);
    expect(cavitating.thomaSigmaPlant).toBeLessThan(cavitating.thomaSigmaCritical);
    expect(cavitating.warnings.length).toBeGreaterThan(0);
  });

  it('Cas 3 : Turbine Kaplan — double réglage vs hélice fixe & bilan énergétique strict', () => {
    const kaplanOffLoad = evaluateKaplanTurbine(
      {
        headNetM: 16,
        runnerDiameterMm: 2400,
        hubRatio: 0.42,
        guideVaneOpeningPercent: 45,
        bladePitchDeg: 32,
        conjugateCamEnabled: true,
        speedRpm: 187.5,
        mechanicalEfficiencyPercent: 97.5,
        suctionHeightM: -1.5,
        fluidDensityKgM3: 998.2,
        pAtmKpa: 101.325,
        vaporPressureKpa: 2.34,
      },
      DEFAULT_GRAVITY_SI
    );

    const fixedPropellerOffLoad = evaluateKaplanTurbine(
      {
        headNetM: 16,
        runnerDiameterMm: 2400,
        hubRatio: 0.42,
        guideVaneOpeningPercent: 45,
        bladePitchDeg: 32,
        conjugateCamEnabled: false,
        speedRpm: 187.5,
        mechanicalEfficiencyPercent: 97.5,
        suctionHeightM: -1.5,
        fluidDensityKgM3: 998.2,
        pAtmKpa: 101.325,
        vaporPressureKpa: 2.34,
      },
      DEFAULT_GRAVITY_SI
    );

    expect(kaplanOffLoad.efficiencyPercent).toBeGreaterThan(fixedPropellerOffLoad.efficiencyPercent);
    expect(kaplanOffLoad.runawaySpeedRpm).toBeGreaterThan(187.5 * 2.3);
    expect(
      Math.abs(kaplanOffLoad.hydraulicPowerKw - kaplanOffLoad.totalLossesKw - kaplanOffLoad.shaftPowerKw)
    ).toBeLessThan(1e-9);
    expect(
      Math.abs(
        fixedPropellerOffLoad.hydraulicPowerKw -
          fixedPropellerOffLoad.totalLossesKw -
          fixedPropellerOffLoad.shaftPowerKw
      )
    ).toBeLessThan(1e-9);
  });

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

  it('Grévesse p. 169 & 185 : Pelton (H=640 m, Y/g=51,2 m, Q=0,8 m³/s) & alerte D/d < 9', () => {
    // Diamètre de buse calibré pour S = Q/v3 = 74,5 cm² -> d ≈ 97,38 mm
    const res = evaluatePeltonTurbine(
      {
        headNetM: 588.8,
        conduitLossM: 51.2,
        wheelDiameterMm: 1000,
        nozzleMaxDiameterMm: 97.38,
        jetCount: 1,
        needleOpeningPercent: 100,
        deflectorCutPercent: 0,
        speedRpm: 1025.6, // U = pi*1*1025.6/60 = 53.7 m/s = v3/2
        nozzleVelocityCoeffCv: 1.0,
        bucketExitAngleDeg: 173,
        bucketFrictionCoeff: 0.92,
        mechanicalEfficiencyPercent: 98,
        fluidDensityKgM3: 1000,
      },
      9.8
    );

    expect(res.grossHeadM).toBeCloseTo(640, 2);
    expect(res.triangle.c1Ms).toBeCloseTo(107.42, 1);
    expect(res.peltonDetails?.uOptMs).toBeCloseTo(53.71, 1);
    expect(res.peltonDetails?.jetSectionCm2).toBeCloseTo(74.47, 1);
    expect(res.peltonDetails?.wheelToJetNominalRatio).toBeGreaterThan(9);

    // Critère D/d < 9 déclenche un avertissement Grévesse p. 185
    const badRatio = evaluatePeltonTurbine(
      {
        headNetM: 340,
        wheelDiameterMm: 800,
        nozzleMaxDiameterMm: 120,
        jetCount: 1,
        needleOpeningPercent: 100,
        deflectorCutPercent: 0,
        speedRpm: 900,
        nozzleVelocityCoeffCv: 0.985,
        bucketExitAngleDeg: 173,
        bucketFrictionCoeff: 0.92,
        mechanicalEfficiencyPercent: 98,
        fluidDensityKgM3: 998.2,
      },
      DEFAULT_GRAVITY_SI
    );
    expect(badRatio.peltonDetails?.wheelToJetNominalRatio).toBeLessThan(9);
    expect(badRatio.warnings.some((w) => w.includes('D/d'))).toBe(true);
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
});
