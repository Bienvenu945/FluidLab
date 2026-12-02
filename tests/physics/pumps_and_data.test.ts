import { describe, expect, it } from 'vitest';
import { PumpStudyRecord } from '../../src/core/models';
import {
  calculateNpshaTool,
  calculateOrificeFlow,
  calculateParallelPipes,
  calculatePitotVelocity,
} from '../../src/physics/calculations/instruments_networks';
import {
  analyzePumpStudy,
  combinePumpsParallel,
  combinePumpsSeries,
  computeAffinityTransform,
  computeNetworkHeadM,
  evaluatePolynomial,
  fitPolynomial,
} from '../../src/physics/calculations/pumps';
import {
  analyzeDatasetQuality,
  buildDatasetFromSheet,
  parseDelimitedText,
  sanitizeCsvCell,
  sanitizeSpreadsheetTextCell,
} from '../../src/services/data/tabularImport';

function makeSamplePumpStudy(overrides: Partial<PumpStudyRecord> = {}): PumpStudyRecord {
  return {
    id: 'pump_test_1',
    name: 'Pompe centrifuge d’essai',
    manufacturer: 'Constructeur Test',
    modelRef: 'DN80-200',
    provenance: 'user_import',
    sourceNote: 'Banc d’essai hydraulique',
    qUnit: 'm3/h',
    hUnit: 'm',
    pUnit: 'kW',
    ratedSpeedRpm: 1450,
    impellerDiameterMm: 200,
    fluidName: 'Eau 20 °C',
    fluidDensityKgM3: 998.2,
    fluidViscosityPaS: 0.001002,
    points: [
      { id: 'p1', q: 0, h: 42.0, pAbs: 3.1, etaPercent: null, npshr: 1.5, provenance: 'user_import' },
      { id: 'p2', q: 20, h: 40.2, pAbs: 4.0, etaPercent: null, npshr: 1.8, provenance: 'user_import' },
      { id: 'p3', q: 40, h: 35.8, pAbs: 5.2, etaPercent: null, npshr: 2.3, provenance: 'user_import' },
      { id: 'p4', q: 60, h: 28.5, pAbs: 6.1, etaPercent: null, npshr: 3.2, provenance: 'user_import' },
      { id: 'p5', q: 80, h: 18.0, pAbs: 6.6, etaPercent: null, npshr: 4.8, provenance: 'user_import' },
    ],
    network: {
      mode: 'physical_pipe',
      staticHeadM: 18,
      deltaPressureKpa: 0,
      pipeDiameterMm: 100,
      pipeLengthM: 120,
      roughnessMm: 0.045,
      kSingular: 4,
      quadCoeffK: 0.005,
      customPoints: [],
    },
    suction: {
      pAtmKpa: 101.325,
      pTankRelKpa: 0,
      zSuctionM: -1.5,
      hfSuctionM: 0.8,
      vaporPressureKpa: 2.338,
    },
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('Régression polynomiale et analyse des pompes', () => {
  it('ajuste exactement un polynôme quadratique et évalue R² ≈ 1', () => {
    const xs = [0, 10, 20, 30, 40];
    const ys = xs.map((q) => 45 - 0.05 * q - 0.008 * q * q);
    const fit = fitPolynomial(xs, ys, 2);
    expect(fit).not.toBeNull();
    expect(fit!.degree).toBe(2);
    expect(fit!.r2).toBeCloseTo(1, 10);
    expect(evaluatePolynomial(fit!.coefficients, 25)).toBeCloseTo(45 - 0.05 * 25 - 0.008 * 625, 6);
  });

  it('refuse de fabriquer une courbe avec moins de 3 points (Q, H)', () => {
    const study = makeSamplePumpStudy({
      points: [
        { id: 'a', q: 10, h: 35, pAbs: null, etaPercent: null, npshr: null, provenance: 'manual_entry' },
        { id: 'b', q: 30, h: 30, pAbs: null, etaPercent: null, npshr: null, provenance: 'manual_entry' },
      ],
    });
    const res = analyzePumpStudy(study);
    expect(res.canAnalyze).toBe(false);
    expect(res.fitH).toBeNull();
    expect(res.operatingPoint.found).toBe(false);
    expect(res.missingData[0]).toContain('au moins 3 points');
  });

  it('dérive η depuis P_abs et trouve le point de fonctionnement sur réseau Colebrook-White', () => {
    const study = makeSamplePumpStudy();
    const res = analyzePumpStudy(study);
    expect(res.canAnalyze).toBe(true);
    expect(res.fitH).not.toBeNull();
    expect(res.fitEta).not.toBeNull();
    expect(res.points[2].etaSource).toBe('calculated');
    expect(res.operatingPoint.found).toBe(true);

    const qOp = res.operatingPoint.qUser!;
    const hOp = res.operatingPoint.hM!;
    const hNetCheck = computeNetworkHeadM(
      qOp,
      study.qUnit,
      study.network,
      study.fluidDensityKgM3,
      study.fluidViscosityPaS
    );
    expect(hNetCheck).not.toBeNull();
    expect(hOp).toBeCloseTo(hNetCheck!, 3);
    expect(res.operatingPoint.cavitationMarginM).not.toBeNull();
    expect(res.operatingPoint.cavitationMarginM!).toBeCloseTo(
      res.operatingPoint.npshaM! - res.operatingPoint.npshrM!,
      4
    );
  });

  it('signale un risque critique de cavitation lorsque NPSHa < NPSHr', () => {
    const cavitating = makeSamplePumpStudy({
      suction: {
        pAtmKpa: 101.325,
        pTankRelKpa: 0,
        zSuctionM: -7.5,
        hfSuctionM: 2.5,
        vaporPressureKpa: 7.38,
      },
    });
    const res = analyzePumpStudy(cavitating);
    expect(res.operatingPoint.found).toBe(true);
    expect(res.operatingPoint.cavitationMarginM!).toBeLessThan(0);
    expect(res.warnings.some((w) => w.includes('cavitation'))).toBe(true);
  });

  it('applique les lois d’affinité en vitesse et avertit en cas de rognage excessif', () => {
    const study = makeSamplePumpStudy();
    const aff = computeAffinityTransform(study, 2175, 160, 'constant_width_trim');
    expect(aff.valid).toBe(true);
    // N2/N1 = 1.5, D2/D1 = 0.8 -> hors plage vitesse et rognage > 15%
    expect(aff.warnings.some((w) => w.includes('Rapport de vitesse'))).toBe(true);
    expect(aff.warnings.some((w) => w.includes('Rognage important'))).toBe(true);

    // Check point scaling at index 2 (Q=40, H=35.8, P=5.2): n=1.5, d=0.8 => Q*1.2, H*(1.2^2), P*(1.2^3)
    const pt = aff.transformedPoints[2];
    expect(pt.q).toBeCloseTo(40 * 1.5 * 0.8, 6);
    expect(pt.h).toBeCloseTo(35.8 * Math.pow(1.5 * 0.8, 2), 6);
    expect(pt.pAbs!).toBeCloseTo(5.2 * Math.pow(1.5 * 0.8, 3), 6);
  });

  it('combine deux pompes en série (domaine commun) et en parallèle (clapet sur pompe faible)', () => {
    const pumpA = analyzePumpStudy(makeSamplePumpStudy());
    const pumpB = analyzePumpStudy(
      makeSamplePumpStudy({
        points: [
          { id: 'b1', q: 0, h: 30, pAbs: null, etaPercent: null, npshr: null, provenance: 'manual_entry' },
          { id: 'b2', q: 40, h: 25, pAbs: null, etaPercent: null, npshr: null, provenance: 'manual_entry' },
          { id: 'b3', q: 80, h: 14, pAbs: null, etaPercent: null, npshr: null, provenance: 'manual_entry' },
        ],
      })
    );

    const series = combinePumpsSeries(pumpA, pumpB);
    expect(series.points.length).toBeGreaterThan(10);
    // At Q=40 (midpoint): H_series ≈ H_A(40) + H_B(40)
    const midSeries = series.points.find((p) => Math.abs(p.q - 40) < 0.01);
    expect(midSeries).toBeDefined();
    expect(midSeries!.h).toBeCloseTo(
      evaluatePolynomial(pumpA.fitH!.coefficients, 40) +
        evaluatePolynomial(pumpB.fitH!.coefficients, 40),
      2
    );

    const parallel = combinePumpsParallel(pumpA, pumpB);
    expect(parallel.points.length).toBeGreaterThan(10);
    expect(parallel.warnings.some((w) => w.includes('clapet anti-retour'))).toBe(true);
    // Above 30 m (pumpB shutoff head), Q_parallel equals pumpA flow only
    const highHeadPoint = parallel.points.find((p) => p.h >= 35);
    expect(highHeadPoint).toBeDefined();
    expect(evaluatePolynomial(pumpA.fitH!.coefficients, highHeadPoint!.q)).toBeCloseTo(highHeadPoint!.h, 0);
  });
});

describe('Instruments de mesure et réseaux hydrauliques', () => {
  it('calcule la vitesse au tube de Pitot', () => {
    const res = calculatePitotVelocity({
      deltaP: 500,
      deltaPUnit: 'Pa',
      density: 1.204,
      densityUnit: 'kg/m3',
      cp: 1,
      outputUnit: 'm/s',
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.primaryResult.value).toBeCloseTo(Math.sqrt((2 * 500) / 1.204), 4);
    }
  });

  it('calcule le débit d’un diaphragme ISO 5167 et refuse d >= D', () => {
    const bad = calculateOrificeFlow({
      pipeDiameter: 80,
      pipeDiameterUnit: 'mm',
      orificeDiameter: 85,
      orificeDiameterUnit: 'mm',
      deltaP: 20,
      deltaPUnit: 'kPa',
      density: 998.2,
      densityUnit: 'kg/m3',
    });
    expect(bad.ok).toBe(false);

    const good = calculateOrificeFlow({
      pipeDiameter: 100,
      pipeDiameterUnit: 'mm',
      orificeDiameter: 50,
      orificeDiameterUnit: 'mm',
      deltaP: 25,
      deltaPUnit: 'kPa',
      density: 1000,
      densityUnit: 'kg/m3',
      cd: 0.61,
      outputUnit: 'L/s',
    });
    expect(good.ok).toBe(true);
    if (good.ok) {
      // Q = 0.61 * (pi*0.05^2/4) / sqrt(1 - 0.5^4) * sqrt(50) * 1000 L/s ≈ 8.747 L/s
      expect(good.data.primaryResult.value).toBeCloseTo(8.747, 2);
    }
  });

  it('résout deux conduites en parallèle en conservant Q_tot et ΔH₁ = ΔH₂', () => {
    const res = calculateParallelPipes({
      totalFlow: 30,
      totalFlowUnit: 'L/s',
      density: 998.2,
      densityUnit: 'kg/m3',
      viscosity: 1.002,
      viscosityUnit: 'mPa.s',
      d1: 100,
      d1Unit: 'mm',
      l1: 100,
      l1Unit: 'm',
      eps1: 0.045,
      eps1Unit: 'mm_r',
      k1: 2,
      d2: 75,
      d2Unit: 'mm',
      l2: 100,
      l2Unit: 'm',
      eps2: 0.045,
      eps2Unit: 'mm_r',
      k2: 2,
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      const q1 = res.data.primaryResult.value;
      const q2 = res.data.secondaryResults.find((s) => s.symbol === 'Q_2')!.value;
      expect(q1 + q2).toBeCloseTo(30, 5);
      // Larger diameter D1 carries strictly more flow than D2
      expect(q1).toBeGreaterThan(q2);
    }
  });

  it('calcule NPSHa et signale une marge insuffisante', () => {
    const res = calculateNpshaTool({
      pAtm: 101.325,
      pAtmUnit: 'kPa',
      pTankRel: 0,
      pTankRelUnit: 'kPa',
      pVapor: 2.338,
      pVaporUnit: 'kPa',
      density: 998.2,
      densityUnit: 'kg/m3',
      zSuction: -6.5,
      zSuctionUnit: 'm',
      hfSuction: 1.5,
      hfSuctionUnit: 'm',
      npshr: 3.5,
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      const margin = res.data.secondaryResults[0].value;
      expect(margin).toBeLessThan(0);
      expect(res.data.warnings.length).toBeGreaterThan(0);
    }
  });
});

describe('Importation tabulaire, qualité des données et neutralisation CSV', () => {
  it('détecte séparateur, unités entre parenthèses, valeurs manquantes, non numériques et doublons', () => {
    const rawCsv = [
      'Débit Q (m3/h);Hauteur H (m);Puissance P (kW)',
      '0;42,0;3,1',
      '20;40,2;4,0',
      '20;40,2;4,0',
      '40;;erreur_capteur',
    ].join('\n');

    const sheet = parseDelimitedText(rawCsv, 'essai_banc.csv');
    expect(sheet.headers).toEqual(['Débit Q (m3/h)', 'Hauteur H (m)', 'Puissance P (kW)']);

    const ds = buildDatasetFromSheet(sheet, 'Essai banc', 'essai_banc.csv');
    expect(ds.columns[0].unit).toBe('m3/h');
    expect(ds.columns[0].quantity).toBe('flowRate');
    expect(ds.quality.totalRows).toBe(4);
    expect(ds.quality.missingCount).toBe(1);
    expect(ds.quality.nonNumericCount).toBe(1);
    expect(ds.quality.duplicateRowIndices).toEqual([2]);
  });

  it('neutralise les formules tableur lors de l’export CSV/XLSX', () => {
    expect(sanitizeSpreadsheetTextCell('=CMD|"/C calc"!A0')).toBe('\'=CMD|"/C calc"!A0');
    expect(sanitizeCsvCell('=SUM(A1:A5)')).toBe('"\'=SUM(A1:A5)"');
    expect(sanitizeCsvCell('+2+3')).toBe('"\'+2+3"');
    expect(sanitizeCsvCell(42.5)).toBe('42.5');
  });
});
