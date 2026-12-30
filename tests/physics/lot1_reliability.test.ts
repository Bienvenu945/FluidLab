import { describe, expect, it, vi } from 'vitest';
import { calculateFlowAndVelocity } from '../../src/physics/calculations/engine';
import { calculateNpshaTool } from '../../src/physics/calculations/instruments_networks';
import { computeAffinityTransform } from '../../src/physics/calculations/pumps';
import { normalizeUnitToken, validateNumericInput } from '../../src/physics/units/units';
import {
  CORRUPTED_BACKUP_KEY,
  loadWorkspaceDetailed,
} from '../../src/services/storage/localStore';
import { PumpStudyRecord } from '../../src/core/models';
import { stripMathDelimiters } from '../../src/components/scientific/MathFormula';

describe('Lot 1 — Fiabilité : stockage, cavitation et saisies strictes', () => {
  it('P1 : préserve un JSON corrompu ou > 4,5 Mo sans écraser les données locales', () => {
    const store: Record<string, string> = {
      fluidlab_workspace_v2: '{"projects": [corrupted_json',
    };
    const mockLocalStorage = {
      getItem: (k: string) => store[k] ?? null,
      setItem: (k: string, v: string) => {
        store[k] = v;
      },
      removeItem: (k: string) => {
        delete store[k];
      },
    };
    vi.stubGlobal('window', { localStorage: mockLocalStorage });

    const res = loadWorkspaceDetailed();
    expect(res.status).toBe('corrupted');
    expect(res.rawCorrupted).toBe('{"projects": [corrupted_json');
    expect(store[CORRUPTED_BACKUP_KEY]).toBe('{"projects": [corrupted_json');
    expect(store.fluidlab_workspace_v2).toBe('{"projects": [corrupted_json');

    // Test > 4.5M payload protection
    const oversized = 'x'.repeat(4_500_001);
    store.fluidlab_workspace_v2 = oversized;
    delete store[CORRUPTED_BACKUP_KEY];
    const resBig = loadWorkspaceDetailed();
    expect(resBig.status).toBe('corrupted');
    expect(store[CORRUPTED_BACKUP_KEY]).toBe(oversized);

    vi.unstubAllGlobals();
  });

  it('P2a : computeAffinityTransform ne réduit pas NPSHr lors du rognage (D2 < D1) et avertit', () => {
    const study: PumpStudyRecord = {
      id: 'pump_test_trim',
      name: 'Pompe Test Rognage',
      manufacturer: 'Test',
      modelRef: '100-250',
      provenance: 'reference_source',
      sourceNote: 'Fixture de test unitaire Lot 1',
      ratedSpeedRpm: 1450,
      impellerDiameterMm: 250,
      qUnit: 'm3/h',
      hUnit: 'm',
      pUnit: 'kW',
      fluidName: 'Eau 20 °C',
      fluidDensityKgM3: 998.2,
      fluidViscosityPaS: 0.001002,
      points: [
        { id: '1', q: 50, h: 42, pAbs: 10, etaPercent: null, npshr: 2.0, provenance: 'reference_source' },
        { id: '2', q: 100, h: 38, pAbs: 14, etaPercent: null, npshr: 3.0, provenance: 'reference_source' },
        { id: '3', q: 150, h: 30, pAbs: 16, etaPercent: null, npshr: 4.5, provenance: 'reference_source' },
      ],
      network: {
        mode: 'quadratic_k',
        staticHeadM: 12,
        deltaPressureKpa: 0,
        pipeDiameterMm: 100,
        pipeLengthM: 100,
        roughnessMm: 0.045,
        kSingular: 2,
        quadCoeffK: 0.002,
        customPoints: [],
      },
      suction: {
        pAtmKpa: 101.325,
        pTankRelKpa: 0,
        vaporPressureKpa: 2.34,
        zSuctionM: 1,
        hfSuctionM: 0.5,
      },
      updatedAt: '2026-12-27T00:00:00.000Z',
    };

    const res = computeAffinityTransform(study, 1450, 210, 'constant_width_trim');
    expect(res.valid).toBe(true);
    expect(res.transformedPoints[1].npshr).toBeCloseTo(3.0, 6);
    expect(res.warnings.some((w) => stripMathDelimiters(w).includes('NPSH_r après rognage'))).toBe(true);
  });

  it('P2b : calculateNpshaTool rejette un npshr négatif ou non numérique au lieu de l’ignorer', () => {
    const base = {
      pAtm: 101.325,
      pAtmUnit: 'kPa',
      pTankRel: 0,
      pTankRelUnit: 'kPa',
      pVapor: 2.34,
      pVaporUnit: 'kPa',
      density: 998.2,
      densityUnit: 'kg/m3',
      zSuction: 1,
      zSuctionUnit: 'm',
      hfSuction: 0.5,
      hfSuctionUnit: 'm',
    };

    const neg = calculateNpshaTool({ ...base, npshr: -3 });
    expect(neg.ok).toBe(false);

    const nanVal = calculateNpshaTool({ ...base, npshr: 'abc' });
    expect(nanVal.ok).toBe(false);
  });

  it('P3 : rejette les espaces blancs et densités négatives sans repli silencieux ; protège mPa vs MPa', () => {
    const ws = validateNumericInput('p0', 'Pression p0', '   ', { nonNegative: true });
    expect(ws.error).toBeDefined();
    expect(ws.value).toBeUndefined();

    const negDensityFlow = calculateFlowAndVelocity({
      mode: 'find_velocity',
      diameter: 50,
      diameterUnit: 'mm',
      flowRate: 2,
      flowRateUnit: 'L/s',
      densityKgM3: -850,
    });
    expect(negDensityFlow.ok).toBe(false);

    expect(normalizeUnitToken('mPa')).toBeNull();
    expect(normalizeUnitToken('MPa')).toBe('MPa');
  });
});
