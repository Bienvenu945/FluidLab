import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  checkBackendHealth,
  CurveApiError,
  fetchGenericCurve,
  fetchPumpStudyAnalysis,
  getApiBaseUrl,
} from '../../src/services/curveApi';
import type { PumpStudyRecord } from '../../src/core/models';

const SAMPLE_STUDY: PumpStudyRecord = {
  id: 'study_1',
  name: 'Pompe test API',
  manufacturer: 'FluidLab',
  modelRef: 'FL-100',
  provenance: 'manual_entry',
  sourceNote: 'Test unitaire',
  qUnit: 'm3/h',
  hUnit: 'm',
  pUnit: 'kW',
  ratedSpeedRpm: 1450,
  impellerDiameterMm: 200,
  fluidName: 'Eau 20 °C',
  fluidDensityKgM3: 998.2,
  fluidViscosityPaS: 0.001002,
  points: [
    { id: '1', q: 0, h: 42, pAbs: 3.1, etaPercent: null, npshr: 1.5, provenance: 'manual_entry' },
    { id: '2', q: 30, h: 36, pAbs: 5.0, etaPercent: null, npshr: 2.4, provenance: 'manual_entry' },
    { id: '3', q: 60, h: 24, pAbs: 6.2, etaPercent: null, npshr: 4.1, provenance: 'manual_entry' },
  ],
  network: {
    mode: 'physical_pipe',
    staticHeadM: 15,
    deltaPressureKpa: 0,
    pipeDiameterMm: 100,
    pipeLengthM: 80,
    roughnessMm: 0.045,
    kSingular: 3,
    quadCoeffK: 0.004,
    customPoints: [],
  },
  suction: {
    pAtmKpa: 101.325,
    pTankRelKpa: 0,
    zSuctionM: -1.5,
    hfSuctionM: 0.5,
    vaporPressureKpa: 2.34,
  },
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('Client API Python curveApi.ts', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('résout VITE_API_URL en supprimant les slashs finaux et refuse une prod non configurée', () => {
    vi.stubEnv('VITE_API_URL', 'https://fluidlab-api.onrender.com///');
    expect(getApiBaseUrl()).toBe('https://fluidlab-api.onrender.com');

    vi.stubEnv('VITE_API_URL', '');
    vi.stubEnv('DEV', false);
    expect(() => getApiBaseUrl()).toThrowError(CurveApiError);
    try {
      getApiBaseUrl();
    } catch (err) {
      expect((err as CurveApiError).code).toBe('CONFIG_ERROR');
    }
  });

  it('sérialise les paramètres de requête GET /api/courbe', async () => {
    vi.stubEnv('VITE_API_URL', 'https://api.example.com');
    const mockPayload = {
      x: [0, 1, 2],
      y: [1, 2, 3],
      series: [],
      markers: [],
      meta: { engine: 'scipy' },
    };
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockPayload,
    });
    vi.stubGlobal('fetch', fetchMock);

    const res = await fetchGenericCurve({
      type: 'sine',
      xmin: 0,
      xmax: 10,
      points: 120,
      amplitude: 2.5,
    });

    expect(res).toEqual(mockPayload);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [calledUrl, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const parsed = new URL(calledUrl);
    expect(parsed.pathname).toBe('/api/courbe');
    expect(parsed.searchParams.get('type')).toBe('sine');
    expect(parsed.searchParams.get('xmin')).toBe('0');
    expect(parsed.searchParams.get('xmax')).toBe('10');
    expect(parsed.searchParams.get('points')).toBe('120');
    expect(parsed.searchParams.get('amplitude')).toBe('2.5');
    expect(init.method).toBe('GET');
  });

  it('envoie un payload POST JSON sur /api/curves/pump-study', async () => {
    vi.stubEnv('VITE_API_URL', 'https://api.example.com');
    const mockResponse = {
      effective: { canAnalyze: true },
      x: [0, 30, 60],
      y: [42, 36, 24],
      efficiencyHillGrid: null,
    };
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockResponse,
    });
    vi.stubGlobal('fetch', fetchMock);

    const res = await fetchPumpStudyAnalysis({
      study: SAMPLE_STUDY,
      gravity: 9.80665,
      n_samples: 80,
      include_hill_grid: false,
    });

    expect(res.effective.canAnalyze).toBe(true);
    const [calledUrl, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(calledUrl).toBe('https://api.example.com/api/curves/pump-study');
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/json');
    const parsedBody = JSON.parse(String(init.body));
    expect(parsedBody.study.id).toBe('study_1');
    expect(parsedBody.n_samples).toBe(80);
  });

  it('extrait le champ detail d’une erreur HTTP FastAPI et propage CurveApiError', async () => {
    vi.stubEnv('VITE_API_URL', 'https://api.example.com');
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 422,
      json: async () => ({ detail: 'Au moins 3 points (Q, H) sont requis.' }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchGenericCurve({ type: 'poly', xmin: 0, xmax: 5 })).rejects.toMatchObject({
      name: 'CurveApiError',
      code: 'HTTP_ERROR',
      status: 422,
      message: 'Au moins 3 points (Q, H) sont requis.',
    });
  });

  it('mappe les erreurs réseau vers NETWORK_ERROR et les signaux annulés vers ABORTED', async () => {
    vi.stubEnv('VITE_API_URL', 'https://api.example.com');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    await expect(checkBackendHealth()).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });

    const ac = new AbortController();
    ac.abort();
    await expect(fetchGenericCurve({ type: 'sine', xmin: 0, xmax: 5 }, ac.signal)).rejects.toMatchObject({
      code: 'ABORTED',
    });
  });
});
