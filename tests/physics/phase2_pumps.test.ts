import { describe, expect, it } from 'vitest';
import {
  AXIAL_PUMP_DEFINITION,
  CENTRIFUGAL_PUMP_DEFINITION,
  GEAR_PUMP_DEFINITION,
  PISTON_PUMP_DEFINITION,
} from '../../src/data/machines/catalog';
import { MACHINE_PHYSICS_FORMULAS } from '../../src/physics/machines/common';
import {
  computeAffinityTransform,
  evaluateAxialPump,
  evaluateGearPump,
  evaluatePistonPump,
  simulateCentrifugalLive,
} from '../../src/physics/machines/pumps';
import { createReferenceExamplePumpStudy } from '../../src/features/pumps/pumpPresets';
import { PartRegistry } from '../../src/components/scientific/three/machine/PartRegistry';
import {
  buildPumpProceduralRig,
  PumpLiveParams,
} from '../../src/components/scientific/three/machine/pumpProceduralBuilder';
import {
  AxialLiveParams,
  buildAxialPumpRig,
  buildGearPumpRig,
  buildPistonPumpRig,
  GearLiveParams,
  PistonLiveParams,
} from '../../src/components/scientific/three/machine/pumpFamiliesBuilders';
import { DEFAULT_GRAVITY_SI } from '../../src/physics/calculations/engine';
import type { PumpStudyRecord } from '../../src/core/models';

const relErr = (actual: number, expected: number) =>
  Math.abs(actual - expected) / Math.max(1e-12, Math.abs(expected));

describe('Phase 2 — Référentiels analytiques pompes (tolérance relative 1e-6)', () => {
  it('Cas 1 : Pompe centrifuge nominale — intersection analytique exacte H(Q) / réseau quadratique', () => {
    const study: PumpStudyRecord = {
      ...createReferenceExamplePumpStudy(),
      fluidDensityKgM3: 1000,
      points: [0, 20, 40, 60, 80, 100, 120].map((q, idx) => {
        const h = 50 - 0.002 * q * q;
        const qSi = q / 3600;
        const eta = 75;
        const pHydKw = (1000 * DEFAULT_GRAVITY_SI * qSi * h) / 1000;
        const pAbs = q > 0 ? pHydKw / (eta / 100) : 4.0;
        return {
          id: `c1_${idx}`,
          q,
          h,
          pAbs,
          etaPercent: q > 0 ? eta : null,
          npshr: 1.5 + 0.0003 * q * q,
          provenance: 'reference_source',
        };
      }),
      network: {
        mode: 'quadratic_k',
        staticHeadM: 18,
        deltaPressureKpa: 0,
        pipeDiameterMm: 100,
        pipeLengthM: 100,
        roughnessMm: 0.045,
        kSingular: 2,
        quadCoeffK: 0.002,
        customPoints: [],
      },
    };

    const sim = simulateCentrifugalLive(study, DEFAULT_GRAVITY_SI);
    const op = sim.effective.operatingPoint;

    // 50 - 0.002*Q^2 = 18 + 0.002*Q^2 => Q = sqrt(8000)
    const expectedQ = Math.sqrt(8000);
    const expectedH = 34.0;
    const expectedPHyd = (1000 * DEFAULT_GRAVITY_SI * (expectedQ / 3600) * expectedH) / 1000;

    expect(op.found).toBe(true);
    expect(relErr(op.qUser!, expectedQ)).toBeLessThan(1e-6);
    expect(relErr(op.hM!, expectedH)).toBeLessThan(1e-6);
    expect(relErr(op.pHydKw!, expectedPHyd)).toBeLessThan(1e-6);
    expect(relErr(op.etaPercent!, 75)).toBeLessThan(1e-4);
  });

  it('Cas 2 : Lois de similitude centrifuge N2/N1 = 1,2 et D2/D1 = 0,9', () => {
    const base = createReferenceExamplePumpStudy();
    const aff = computeAffinityTransform(base, 1450 * 1.2, 250 * 0.9, 'constant_width_trim');
    expect(aff.valid).toBe(true);
    const p4Base = base.points[3]; // Q=60, H=41.8, P=9.6
    const p4Aff = aff.transformedPoints[3];
    const k = 1.2 * 0.9; // 1.08
    expect(relErr(p4Aff.q, p4Base.q! * k)).toBeLessThan(1e-6);
    expect(relErr(p4Aff.h, p4Base.h! * k * k)).toBeLessThan(1e-6);
    expect(relErr(p4Aff.pAbs!, p4Base.pAbs! * k * k * k)).toBeLessThan(1e-6);
  });

  it('Cas 3 : Défaut pédagogique — Usure bague d’usure (50 %) & baisse de H, P, η', () => {
    const base = createReferenceExamplePumpStudy();
    const faulty: PumpStudyRecord = {
      ...base,
      faults: { wearRingWearPercent: 50, airIngressPercent: 0 },
    };
    const sim = simulateCentrifugalLive(faulty, DEFAULT_GRAVITY_SI);

    // At 50% wear: clearance = 0.25*(1+2)=0.75 mm, etaV_factor = 0.86, headFactor = 0.94, pFactor = 1.025
    expect(relErr(sim.faultSummary.wearClearanceMm, 0.75)).toBeLessThan(1e-6);
    expect(relErr(sim.faultSummary.volumetricEfficiencyFactor, 0.86)).toBeLessThan(1e-6);
    expect(relErr(sim.faultSummary.headFaultFactor, 0.94)).toBeLessThan(1e-6);
    expect(relErr(sim.faultSummary.powerFaultFactor, 1.025)).toBeLessThan(1e-6);

    const baseOp = sim.baseline.operatingPoint;
    const effOp = sim.effective.operatingPoint;
    expect(effOp.found).toBe(true);
    expect(effOp.hM!).toBeLessThan(baseOp.hM!);
    expect(effOp.etaPercent!).toBeLessThan(baseOp.etaPercent!);
  });

  it('Cas 4 : Pompe volumétrique à engrenages — débit net, glissement visqueux, H, P, η', () => {
    const res = evaluateGearPump(
      {
        displacementCm3PerRev: 25,
        speedRpm: 1450,
        deltaPressureBar: 100,
        fluidDensityKgM3: 870,
        fluidViscosityPaS: 0.045,
        leakageGeomFactorE13: 2.0,
        mechanicalEfficiencyPercent: 90,
      },
      DEFAULT_GRAVITY_SI
    );

    const qTh = 25e-6 * (1450 / 60);
    const qLeak = 2.0e-13 * (100e5 / 0.045);
    const qNet = qTh - qLeak;
    const expH = 100e5 / (870 * DEFAULT_GRAVITY_SI);
    const expEtaV = (qNet / qTh) * 100;
    const expEtaG = expEtaV * 0.9;
    const expPAbs = (100e5 * qTh) / (1000 * 0.9);

    expect(relErr(res.qNetSi, qNet)).toBeLessThan(1e-6);
    expect(relErr(res.headM, expH)).toBeLessThan(1e-6);
    expect(relErr(res.shaftPowerKw, expPAbs)).toBeLessThan(1e-6);
    expect(relErr(res.volumetricEfficiencyPercent, expEtaV)).toBeLessThan(1e-6);
    expect(relErr(res.globalEfficiencyPercent, expEtaG)).toBeLessThan(1e-6);
  });

  it('Cas 5 : Pompe volumétrique à piston triplex double effet — Q, H, P, η exacts', () => {
    const res = evaluatePistonPump(
      {
        pistonDiameterMm: 60,
        strokeMm: 80,
        cylinderCount: 3,
        actingMode: 'double',
        speedRpm: 240,
        volumetricEfficiencyPercent: 94,
        mechanicalEfficiencyPercent: 88,
        dischargeHeadM: 120,
        fluidDensityKgM3: 998.2,
      },
      DEFAULT_GRAVITY_SI
    );

    const area = (Math.PI * 0.06 * 0.06) / 4;
    const qTh = 3 * 2 * area * 0.08 * (240 / 60);
    const qMean = qTh * 0.94;
    const expPHyd = (998.2 * DEFAULT_GRAVITY_SI * qMean * 120) / 1000;
    const expEta = 0.94 * 0.88 * 100;
    const expPAbs = expPHyd / (0.94 * 0.88);

    expect(relErr(res.qMeanSi, qMean)).toBeLessThan(1e-6);
    expect(relErr(res.hydraulicPowerKw, expPHyd)).toBeLessThan(1e-6);
    expect(relErr(res.shaftPowerKw, expPAbs)).toBeLessThan(1e-6);
    expect(relErr(res.globalEfficiencyPercent, expEta)).toBeLessThan(1e-6);
  });

  it('Cas 6 : Pompe axiale à hélice — puissance à vanne fermée > BEP et point de fonctionnement exact', () => {
    const res = evaluateAxialPump(
      {
        tipDiameterMm: 400,
        hubRatio: 0.4,
        speedRpm: 980,
        bladePitchDeg: 22,
        maxEfficiencyPercent: 84,
        fluidDensityKgM3: 998.2,
        networkStaticHeadM: 3.0,
        networkQuadCoeffMPerM3h2: 0.00001,
      },
      DEFAULT_GRAVITY_SI
    );

    const dMean = (0.4 * 1.4) / 2;
    const uMean = ((2 * Math.PI * 980) / 60) * (dMean / 2);
    const area = ((Math.PI * 0.4 * 0.4) / 4) * (1 - 0.16);
    const expBepQ = 0.82 * Math.tan((22 * Math.PI) / 180) * uMean * area;
    const expBepH = 0.34 * ((uMean * uMean) / DEFAULT_GRAVITY_SI);
    const expBepP = (998.2 * DEFAULT_GRAVITY_SI * expBepQ * expBepH) / (1000 * 0.84);

    expect(relErr(res.bepQSi, expBepQ)).toBeLessThan(1e-6);
    expect(relErr(res.bepHeadM, expBepH)).toBeLessThan(1e-6);
    expect(relErr(res.bepShaftPowerKw, expBepP)).toBeLessThan(1e-6);
    expect(res.shutoffPowerKw).toBeGreaterThan(res.bepShaftPowerKw);
    expect(res.operatingPoint.found).toBe(true);
    expect(res.operatingPoint.etaPercent).toBeGreaterThan(60);
  });
});

describe('Phase 2 — Catalogues 3D, PartRegistry & latence < 100 ms', () => {
  it('chaque pièce de toutes les pompes (centrifuge, engrenages, piston, axiale) est sélectionnable et documentée en KaTeX', () => {
    const checkCatalog = (def: typeof CENTRIFUGAL_PUMP_DEFINITION, root: import('three').Object3D) => {
      const reg = new PartRegistry();
      reg.registerFromRoot(root, def.parts);
      expect(def.parts.length).toBeGreaterThanOrEqual(8);
      for (const p of def.parts) {
        expect(p.labelFr.trim().length).toBeGreaterThan(2);
        expect(p.role.trim().length).toBeGreaterThan(10);
        expect(p.physicsLinks && p.physicsLinks.length).toBeGreaterThan(0);
        for (const linkId of p.physicsLinks ?? []) {
          expect(MACHINE_PHYSICS_FORMULAS[linkId]).toBeDefined();
        }
        const entry = reg.get(p.id);
        expect(entry).toBeDefined();
        expect(entry!.meshes.length).toBeGreaterThan(0);
      }
      expect(reg.getPickableMeshes().length).toBeGreaterThanOrEqual(def.parts.length);
    };

    const centRef: { current: PumpLiveParams } = {
      current: {
        activeMode: 'cutaway',
        ratedRpm: 1450,
        qDisplay: 45,
        npshaM: 8,
        npshrM: 3,
        combineMode: 'parallel',
        diameterRatio: 0.88,
        wearRingWearPercent: 40,
        airIngressPercent: 20,
      },
    };
    const centRig = buildPumpProceduralRig({
      mode: 'cutaway',
      combineMode: 'parallel',
      isDark: false,
      isSoftwareGl: false,
      liveParamsRef: centRef,
    });
    checkCatalog(CENTRIFUGAL_PUMP_DEFINITION, centRig.root);
    centRig.updateAnimation?.(0.016, 16);
    const imp = centRig.root.getObjectByName('PART_impeller');
    expect(imp).toBeDefined();
    expect(Math.abs(imp!.children[0].scale.x - 0.88)).toBeLessThan(1e-6);

    const gearRef: { current: GearLiveParams } = {
      current: { speedRpm: 1450, etaVolPct: 91, deltaPBar: 80 },
    };
    const gearRig = buildGearPumpRig({ isDark: false, liveParamsRef: gearRef });
    checkCatalog(GEAR_PUMP_DEFINITION, gearRig.root);
    gearRig.updateAnimation?.(0.016, 16);

    const pistonRef: { current: PistonLiveParams } = {
      current: { speedRpm: 300, strokeMm: 70, actingMode: 'single', headM: 60 },
    };
    const pistonRig = buildPistonPumpRig({ isDark: false, liveParamsRef: pistonRef });
    checkCatalog(PISTON_PUMP_DEFINITION, pistonRig.root);
    pistonRig.updateAnimation?.(0.016, 16);

    const axialRef: { current: AxialLiveParams } = {
      current: { speedRpm: 980, bladePitchDeg: 25, qM3h: 450, bepQM3h: 450 },
    };
    const axialRig = buildAxialPumpRig({ isDark: false, liveParamsRef: axialRef });
    checkCatalog(AXIAL_PUMP_DEFINITION, axialRig.root);
    axialRig.updateAnimation?.(0.016, 16);
  });

  it('met à jour courbes et paramètres physiques en moins de 100 ms', () => {
    const study = createReferenceExamplePumpStudy();
    const t0 = performance.now();
    simulateCentrifugalLive(
      { ...study, liveSpeedRpm: 1650, liveImpellerDiameterMm: 230, faults: { wearRingWearPercent: 30, airIngressPercent: 10 } },
      DEFAULT_GRAVITY_SI
    );
    evaluateGearPump({
      displacementCm3PerRev: 32,
      speedRpm: 1500,
      deltaPressureBar: 120,
      fluidDensityKgM3: 870,
      fluidViscosityPaS: 0.04,
      leakageGeomFactorE13: 2,
      mechanicalEfficiencyPercent: 90,
    });
    evaluatePistonPump({
      pistonDiameterMm: 50,
      strokeMm: 70,
      cylinderCount: 3,
      actingMode: 'single',
      speedRpm: 300,
      volumetricEfficiencyPercent: 95,
      mechanicalEfficiencyPercent: 88,
      dischargeHeadM: 80,
      fluidDensityKgM3: 998.2,
    });
    evaluateAxialPump({
      tipDiameterMm: 360,
      hubRatio: 0.42,
      speedRpm: 980,
      bladePitchDeg: 24,
      maxEfficiencyPercent: 84,
      fluidDensityKgM3: 998.2,
      networkStaticHeadM: 3.2,
      networkQuadCoeffMPerM3h2: 0.000012,
    });
    const elapsed = performance.now() - t0;
    expect(elapsed).toBeLessThan(100);
  });
});
