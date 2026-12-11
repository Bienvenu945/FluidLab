import { describe, expect, it } from 'vitest';
import {
  calculateNpshaTool,
  calculateOrificeFlow,
  calculateParallelPipes,
  calculatePitotVelocity,
} from '../../src/physics/calculations/instruments_networks';
import {
  analyzeDatasetQuality,
  buildDatasetFromSheet,
  parseDelimitedText,
  sanitizeCsvCell,
  sanitizeSpreadsheetTextCell,
} from '../../src/services/data/tabularImport';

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
