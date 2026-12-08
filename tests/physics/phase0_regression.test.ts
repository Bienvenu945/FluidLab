import { describe, expect, it } from 'vitest';
import { PumpStudyRecord } from '../../src/core/models';
import {
  calculateBernoulli,
  calculateCircularArea,
  calculateDensity,
  calculateFlowAndVelocity,
  calculateHeadLoss,
  calculateHydrostaticPressure,
  calculateReynolds,
  calculateVenturi,
  solveFrictionFactor,
} from '../../src/physics/calculations/engine';
import {
  MeshedNetworkSpec,
  solveHardyCrossNetwork,
} from '../../src/physics/calculations/hardyCross';
import {
  analyzePumpStudy,
  calculateNpshaAtFlowMeters,
  calculateNpshaMeters,
  combinePumpsParallel,
  combinePumpsSeries,
  computeAffinityTransform,
  computeNetworkHeadM,
  hydratePumpPoints,
} from '../../src/physics/calculations/pumps';

function buildReferencePumpStudy(overrides: Partial<PumpStudyRecord> = {}): PumpStudyRecord {
  return {
    id: 'ref_pump_phase0',
    name: 'Pompe référence Phase 0',
    manufacturer: 'KSB',
    modelRef: 'Etanorm 80-65-200',
    provenance: 'reference_source',
    sourceNote: 'Cas de référence non-régression Phase 0',
    qUnit: 'm3/h',
    hUnit: 'm',
    pUnit: 'kW',
    ratedSpeedRpm: 1450,
    impellerDiameterMm: 200,
    fluidName: 'Eau 20 °C',
    fluidDensityKgM3: 998.2,
    fluidViscosityPaS: 1.002e-3,
    motorEfficiencyPercent: 92,
    transmissionEfficiencyPercent: 98,
    points: [
      { id: 'pt1', q: 0, h: 48.0, pAbs: null, etaPercent: null, npshr: 1.2, provenance: 'reference_source' },
      { id: 'pt2', q: 36, h: 44.5, pAbs: 6.8, etaPercent: null, npshr: 1.7, provenance: 'reference_source' },
      { id: 'pt3', q: 72, h: 37.0, pAbs: null, etaPercent: 78.0, npshr: 2.5, provenance: 'reference_source' },
      { id: 'pt4', q: 108, h: 25.2, pAbs: 11.4, etaPercent: null, npshr: 4.1, provenance: 'reference_source' },
    ],
    network: {
      mode: 'physical_pipe',
      staticHeadM: 15,
      deltaPressureKpa: 0,
      pipeDiameterMm: 100,
      pipeLengthM: 85,
      roughnessMm: 0.045,
      kSingular: 3.5,
      quadCoeffK: 0.004,
      customPoints: [],
    },
    suction: {
      pAtmKpa: 101.325,
      pTankRelKpa: 0,
      zSuctionM: -1.2,
      hfSuctionM: 0.6,
      vaporPressureKpa: 2.338,
      useDynamicSuctionLoss: true,
      suctionPipeDiameterMm: 125,
      suctionPipeLengthM: 6,
      suctionRoughnessMm: 0.045,
      suctionKSingular: 1.8,
    },
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('Phase 0 — Non-régression numérique engine.ts (SI strict)', () => {
  it('reproduit exactement la chaîne géométrie -> vitesse -> Reynolds -> Darcy-Weisbach', () => {
    const areaRes = calculateCircularArea({ diameter: 100, diameterUnit: 'mm', outputUnit: 'm2' });
    expect(areaRes.ok).toBe(true);
    const expectedA = (Math.PI * 0.1 * 0.1) / 4;
    if (areaRes.ok) {
      expect(areaRes.data.primaryResult.siValue).toBeCloseTo(expectedA, 10);
    }

    const flowRes = calculateFlowAndVelocity({
      mode: 'find_velocity',
      diameter: 100,
      diameterUnit: 'mm',
      flowRate: 72,
      flowRateUnit: 'm3/h', // 0.02 m3/s
      outputUnit: 'm/s',
    });
    expect(flowRes.ok).toBe(true);
    const expectedV = 0.02 / expectedA;
    if (flowRes.ok) {
      expect(flowRes.data.primaryResult.siValue).toBeCloseTo(expectedV, 9);
    }

    const reRes = calculateReynolds({
      density: 998.2,
      densityUnit: 'kg/m3',
      velocity: expectedV,
      velocityUnit: 'm/s',
      diameter: 0.1,
      diameterUnit: 'm',
      viscosity: 1.002e-3,
      viscosityUnit: 'Pa.s',
    });
    expect(reRes.ok).toBe(true);
    const expectedRe = (998.2 * expectedV * 0.1) / 1.002e-3;
    if (reRes.ok) {
      expect(reRes.data.primaryResult.siValue).toBeCloseTo(expectedRe, 6);
    }

    const friction = solveFrictionFactor(expectedRe, 0.045e-3 / 0.1);
    const hlRes = calculateHeadLoss({
      density: 998.2,
      densityUnit: 'kg/m3',
      viscosity: 1.002,
      viscosityUnit: 'mPa.s',
      diameter: 100,
      diameterUnit: 'mm',
      length: 50,
      lengthUnit: 'm',
      roughness: 0.045,
      roughnessUnit: 'mm_r',
      flowRate: 72,
      flowRateUnit: 'm3/h',
      kSingular: 3.0,
    });
    expect(hlRes.ok).toBe(true);
    if (hlRes.ok) {
      const dynHead = (expectedV * expectedV) / (2 * 9.81);
      const expectedHf = friction.f * (50 / 0.1) * dynHead;
      const expectedHs = 3.0 * dynHead;
      const expectedHTot = expectedHf + expectedHs;
      expect(hlRes.data.primaryResult.siValue).toBeCloseTo(expectedHTot, 9);
      const dpSec = hlRes.data.secondaryResults.find((s) => s.symbol === '\\Delta p');
      expect(dpSec?.siValue).toBeCloseTo(998.2 * 9.81 * expectedHTot, 5);
    }
  });

  it('vérifie la conservation d’énergie Bernoulli avec dénivelé et perte de charge', () => {
    const res = calculateBernoulli({
      density: 998.2,
      densityUnit: 'kg/m3',
      flowRate: 15,
      flowRateUnit: 'L/s',
      d1: 120,
      d1Unit: 'mm',
      z1: 2,
      z1Unit: 'm',
      p1: 250,
      p1Unit: 'kPa',
      d2: 80,
      d2Unit: 'mm',
      z2: 7,
      z2Unit: 'm',
      headLoss: 1.8,
      headLossUnit: 'm',
      gravity: 9.81,
      outputUnit: 'Pa',
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      const a1 = (Math.PI * 0.12 * 0.12) / 4;
      const a2 = (Math.PI * 0.08 * 0.08) / 4;
      const v1 = 0.015 / a1;
      const v2 = 0.015 / a2;
      const expectedP2 =
        998.2 *
        9.81 *
        (250000 / (998.2 * 9.81) + (v1 * v1) / (2 * 9.81) + 2 - 1.8 - (v2 * v2) / (2 * 9.81) - 7);
      expect(res.data.primaryResult.siValue).toBeCloseTo(expectedP2, 4);
    }
  });

  it('vérifie masse volumique, hydrostatique et Venturi ISO 5167 contre formules analytiques', () => {
    const rhoRes = calculateDensity({
      mass: 2500,
      massUnit: 'g',
      volume: 2,
      volumeUnit: 'L',
      outputUnit: 'kg/m3',
    });
    expect(rhoRes.ok).toBe(true);
    if (rhoRes.ok) {
      expect(rhoRes.data.primaryResult.siValue).toBeCloseTo(1250, 8);
    }

    const hydroRes = calculateHydrostaticPressure({
      p0: 1.01325,
      p0Unit: 'bar',
      density: 1025,
      densityUnit: 'kg/m3',
      depth: 15,
      depthUnit: 'm',
      gravity: 9.81,
      outputUnit: 'Pa',
    });
    expect(hydroRes.ok).toBe(true);
    if (hydroRes.ok) {
      expect(hydroRes.data.primaryResult.siValue).toBeCloseTo(101325 + 1025 * 9.81 * 15, 4);
    }

    const venturiRes = calculateVenturi({
      d1: 120,
      d1Unit: 'mm',
      d2: 60,
      d2Unit: 'mm',
      deltaP: 18,
      deltaPUnit: 'kPa',
      density: 998.2,
      densityUnit: 'kg/m3',
      cd: 0.985,
      outputUnit: 'm3/s',
    });
    expect(venturiRes.ok).toBe(true);
    if (venturiRes.ok) {
      const beta = 0.5;
      const a2 = (Math.PI * 0.06 * 0.06) / 4;
      const expectedQ = 0.985 * a2 * Math.sqrt((2 * 18000) / (998.2 * (1 - Math.pow(beta, 4))));
      expect(venturiRes.data.primaryResult.siValue).toBeCloseTo(expectedQ, 9);
    }
  });
});

describe('Phase 0 — Non-régression numérique pumps.ts', () => {
  it('hydrate P_hyd, η et P_abs sans extrapolation silencieuse et conserve le bilan énergétique', () => {
    const study = buildReferencePumpStudy();
    const { validPoints } = hydratePumpPoints(study, 9.81);
    expect(validPoints).toHaveLength(4);

    // Point 2 (Q = 36 m3/h = 0.01 m3/s, H = 44.5 m, P_abs = 6.8 kW)
    const pt2 = validPoints[1];
    const pHyd2 = (998.2 * 9.81 * 0.01 * 44.5) / 1000;
    expect(pt2.pHydKw).toBeCloseTo(pHyd2, 8);
    expect(pt2.etaSource).toBe('calculated');
    expect(pt2.etaPercent!).toBeCloseTo((pHyd2 / 6.8) * 100, 8);

    // Point 3 (Q = 72 m3/h = 0.02 m3/s, H = 37.0 m, eta = 78 %)
    const pt3 = validPoints[2];
    const pHyd3 = (998.2 * 9.81 * 0.02 * 37.0) / 1000;
    expect(pt3.pAbsSource).toBe('calculated');
    expect(pt3.pAbsKw!).toBeCloseTo(pHyd3 / 0.78, 8);
  });

  it('calcule NPSHa statique/dynamique, chaîne de rendement 3 étages et point de fonctionnement exact', () => {
    const study = buildReferencePumpStudy();
    const staticNpsha = calculateNpshaMeters(study.suction, study.fluidDensityKgM3, 9.81);
    const expectedStaticNpsha =
      ((101.325 - 2.338) * 1000) / (998.2 * 9.81) - 1.2 - 0.6;
    expect(staticNpsha).toBeCloseTo(expectedStaticNpsha, 8);

    const npshaZero = calculateNpshaAtFlowMeters(
      0,
      study.qUnit,
      study.suction,
      study.fluidDensityKgM3,
      study.fluidViscosityPaS,
      9.81
    );
    const npsha72 = calculateNpshaAtFlowMeters(
      72,
      study.qUnit,
      study.suction,
      study.fluidDensityKgM3,
      study.fluidViscosityPaS,
      9.81
    );
    expect(npsha72).toBeLessThan(npshaZero);

    const analysis = analyzePumpStudy(study, 9.81);
    expect(analysis.canAnalyze).toBe(true);
    expect(analysis.operatingPoint.found).toBe(true);
    const op = analysis.operatingPoint;

    const hNetOp = computeNetworkHeadM(
      op.qUser!,
      study.qUnit,
      study.network,
      study.fluidDensityKgM3,
      study.fluidViscosityPaS,
      9.81
    );
    expect(op.hM!).toBeCloseTo(hNetOp!, 4);
    expect(op.globalEfficiencyPercent!).toBeCloseTo(op.etaPercent! * 0.92 * 0.98, 6);
    expect(op.electricalPowerKw!).toBeCloseTo(
      op.pHydKw! / (op.globalEfficiencyPercent! / 100),
      6
    );
  });

  it('vérifie similitude Q∝N, H∝N², P∝N³ et associations série / parallèle', () => {
    const study = buildReferencePumpStudy();
    const aff = computeAffinityTransform(study, 1740, 200, 'full_geometric_3d');
    expect(aff.valid).toBe(true);
    const nRatio = 1740 / 1450;
    // pt4: Q=108, H=25.2, P=11.4, NPSHr=4.1
    const pt4 = aff.transformedPoints[3];
    expect(pt4.q).toBeCloseTo(108 * nRatio, 8);
    expect(pt4.h).toBeCloseTo(25.2 * nRatio * nRatio, 8);
    expect(pt4.pAbs!).toBeCloseTo(11.4 * Math.pow(nRatio, 3), 8);
    expect(pt4.npshr!).toBeCloseTo(4.1 * nRatio * nRatio, 8);

    const pumpA = analyzePumpStudy(study, 9.81);
    const series = combinePumpsSeries(pumpA, pumpA);
    const parallel = combinePumpsParallel(pumpA, pumpA);
    expect(series.points.length).toBeGreaterThan(20);
    expect(parallel.points.length).toBeGreaterThan(20);
    // Identical pumps in series double head at same flow; in parallel double flow at same head
    const sMid = series.points[Math.floor(series.points.length / 2)];
    expect(sMid.h).toBeCloseTo(2 * pumpA.fitH!.coefficients.reduce((acc, c, d) => acc + c * Math.pow(sMid.q, d), 0), 3);
  });
});

describe('Phase 0 — Non-régression numérique hardyCross.ts', () => {
  it('conserve exactement la masse aux nœuds et ferme les mailles (ΣΔH ≈ 0) sur un réseau maillé personnalisé', () => {
    const customNet: MeshedNetworkSpec = {
      id: 'phase0_custom_loop',
      name: 'Boucle référence Phase 0',
      description: 'Test de non-régression Darcy-Weisbach maillé',
      fluidName: 'Eau 20 °C',
      fluidDensityKgM3: 998.2,
      fluidViscosityPaS: 1.002e-3,
      gravity: 9.81,
      nodes: [
        { id: 'N1', label: 'Source N1', x: 10, y: 50, elevationM: 15, demandLs: -30, isFixedHead: true, fixedHeadM: 45 },
        { id: 'N2', label: 'Nœud N2', x: 50, y: 20, elevationM: 12, demandLs: 12 },
        { id: 'N3', label: 'Nœud N3', x: 90, y: 50, elevationM: 10, demandLs: 10 },
        { id: 'N4', label: 'Nœud N4', x: 50, y: 80, elevationM: 11, demandLs: 8 },
      ],
      pipes: [
        { id: 'P12', fromNodeId: 'N1', toNodeId: 'N2', lengthM: 140, diameterMm: 150, roughnessMm: 0.05, kSingular: 1.0, seedFlowLs: 18 },
        { id: 'P23', fromNodeId: 'N2', toNodeId: 'N3', lengthM: 160, diameterMm: 100, roughnessMm: 0.05, kSingular: 1.0, seedFlowLs: 6 },
        { id: 'P14', fromNodeId: 'N1', toNodeId: 'N4', lengthM: 140, diameterMm: 125, roughnessMm: 0.05, kSingular: 1.0, seedFlowLs: 12 },
        { id: 'P43', fromNodeId: 'N4', toNodeId: 'N3', lengthM: 160, diameterMm: 100, roughnessMm: 0.05, kSingular: 1.0, seedFlowLs: 4 },
      ],
      loops: [
        {
          id: 'L1',
          name: 'Boucle unique',
          members: [
            { pipeId: 'P12', sign: 1 },
            { pipeId: 'P23', sign: 1 },
            { pipeId: 'P43', sign: -1 },
            { pipeId: 'P14', sign: -1 },
          ],
        },
      ],
    };

    const solved = solveHardyCrossNetwork(customNet, { maxIterations: 100, toleranceLs: 1e-5 });
    expect(solved.converged).toBe(true);
    expect(solved.maxLoopResidualM).toBeLessThan(1e-4);
    expect(solved.maxMassResidualLs).toBeLessThan(1e-4);
    expect(solved.totalSupplyLs).toBeCloseTo(30, 3);
    expect(solved.totalDemandLs).toBeCloseTo(30, 3);

    // Verify piezometric head consistency along loop P12 + P23 - P43 - P14 = 0
    const pipeById = new Map(solved.pipes.map((p) => [p.id, p]));
    const loopResidualCheck =
      pipeById.get('P12')!.headLossM +
      pipeById.get('P23')!.headLossM -
      pipeById.get('P43')!.headLossM -
      pipeById.get('P14')!.headLossM;
    expect(Math.abs(loopResidualCheck)).toBeLessThan(1e-4);
  });
});
