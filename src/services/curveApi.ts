import type { PumpStudyRecord } from '../core/models';
import type {
  AffinityResult,
  CombinedPumpPoint,
  PolynomialFit,
  PumpAnalysisOutput,
} from '../physics/calculations/pumps';
import type { CentrifugalLiveSimulation } from '../physics/machines/pumps';
import type { EfficiencyHillGrid, HydraulicProfileSummary, FlowGeometryType } from '../physics/fluids/customFluid';
import type { TurbineCommonMetrics, TurbineType } from '../physics/machines/turbines';
import type { CompressorMetrics, CompressorType } from '../physics/machines/compressors';

export class CurveApiError extends Error {
  readonly code: 'CONFIG_ERROR' | 'HTTP_ERROR' | 'NETWORK_ERROR' | 'TIMEOUT_ERROR' | 'ABORTED';
  readonly status?: number;

  constructor(
    message: string,
    code: CurveApiError['code'] = 'NETWORK_ERROR',
    status?: number
  ) {
    super(message);
    this.name = 'CurveApiError';
    this.code = code;
    this.status = status;
  }
}

export function getApiBaseUrl(): string {
  const raw =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL
      ? String(import.meta.env.VITE_API_URL).trim().replace(/\/+$/, '')
      : '';
  if (raw) {
    return raw;
  }
  if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
    return 'http://localhost:8000';
  }
  throw new CurveApiError(
    'Backend Python non configuré : définissez VITE_API_URL pour générer les courbes.',
    'CONFIG_ERROR'
  );
}

const DEFAULT_TIMEOUT_MS = 15000;

async function requestJson<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST';
    body?: unknown;
    query?: Record<string, string | number | boolean | undefined | null>;
    signal?: AbortSignal;
    timeoutMs?: number;
  } = {}
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const url = new URL(`${baseUrl}${path}`);

  if (options.query) {
    for (const [k, v] of Object.entries(options.query)) {
      if (v !== undefined && v !== null) {
        url.searchParams.set(k, String(v));
      }
    }
  }

  const controller = new AbortController();
  const externalSignal = options.signal;
  let timedOut = false;

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      throw new CurveApiError('Requête annulée.', 'ABORTED');
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  const timer = globalThis.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, options.timeoutMs ?? DEFAULT_TIMEOUT_MS);

  try {
    const response = await fetch(url.toString(), {
      method: options.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    if (!response.ok) {
      let detail = `Erreur HTTP ${response.status} du moteur scientifique Python.`;
      try {
        const errPayload = (await response.json()) as { detail?: string };
        if (errPayload?.detail) {
          detail = String(errPayload.detail);
        }
      } catch {
        // Keep HTTP fallback message
      }
      throw new CurveApiError(detail, 'HTTP_ERROR', response.status);
    }

    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof CurveApiError) {
      throw err;
    }
    if (timedOut) {
      throw new CurveApiError(
        'Délai dépassé lors de la communication avec l’API Python.',
        'TIMEOUT_ERROR'
      );
    }
    if (externalSignal?.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
      throw new CurveApiError('Requête annulée.', 'ABORTED');
    }
    throw new CurveApiError(
      'Impossible de joindre le moteur scientifique Python.',
      'NETWORK_ERROR'
    );
  } finally {
    globalThis.clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export interface StandardCurvePayload {
  x: Array<number | null>;
  y: Array<number | null>;
  series: Array<{
    id: string;
    name: string;
    x: Array<number | null>;
    y: Array<number | null>;
    color?: string | null;
    mode: 'line' | 'scatter' | 'line+markers';
    dashed?: boolean;
    stroke_width?: number | null;
    labels?: Array<string | null> | null;
  }>;
  markers: Array<{ x: number; y: number; label: string; color: string }>;
  meta: Record<string, unknown>;
}

export interface RegressionApiResponse {
  valid: boolean;
  x: Array<number | null>;
  y: Array<number | null>;
  points: Array<{ x: number; y: number }>;
  fit: PolynomialFit | null;
  meta: Record<string, unknown>;
}

export interface MoodyApiResponse extends StandardCurvePayload {
  laminar: { re: number[]; f: number[] };
  re_grid: number[];
  bands: Array<{ eps_d: number; f: number[] }>;
  active_roughness: number | null;
  active_f: number[] | null;
}

export interface PumpStudyApiResponse extends CentrifugalLiveSimulation {
  x: Array<number | null>;
  y: Array<number | null>;
  efficiencyHillGrid: EfficiencyHillGrid | null;
}

export interface PumpAffinityApiResponse extends AffinityResult {
  valid: boolean;
  networkPoints: Array<{ x: number; y: number }>;
  x: Array<number | null>;
  y: Array<number | null>;
}

export interface PumpCombineApiResponse {
  x: Array<number | null>;
  y: Array<number | null>;
  pumpA: PumpAnalysisOutput;
  pumpB: PumpAnalysisOutput;
  series: { points: CombinedPumpPoint[]; warnings: string[] };
  parallel: { points: CombinedPumpPoint[]; warnings: string[] };
  networkPoints: Array<{ x: number; y: number }>;
}

export interface HydraulicProfileApiResponse extends HydraulicProfileSummary {
  x: Array<number | null>;
  y: Array<number | null>;
  meta: Record<string, unknown>;
}

export interface SweepApiResponse {
  x: Array<number | null>;
  y: Array<number | null>;
  points: Array<{ x: number; y: number }>;
  meta: Record<string, unknown>;
}

export function fetchGenericCurve(
  params: {
    type: string;
    xmin: number;
    xmax: number;
    points?: number;
    amplitude?: number;
    frequency?: number;
    phase?: number;
    offset?: number;
    damping?: number;
    degree?: number;
    pole?: number;
    relative_roughness?: number;
  },
  signal?: AbortSignal
): Promise<StandardCurvePayload> {
  return requestJson<StandardCurvePayload>('/api/courbe', {
    method: 'GET',
    query: params,
    signal,
  });
}

export function fetchRegressionCurve(
  req: {
    x_data: Array<number | null>;
    y_data: Array<number | null>;
    degree: number;
    n_points?: number;
    xmin?: number;
    xmax?: number;
  },
  signal?: AbortSignal
): Promise<RegressionApiResponse> {
  return requestJson<RegressionApiResponse>('/api/curves/regression', {
    method: 'POST',
    body: req,
    signal,
  });
}

export function fetchMoodyDiagram(
  req: {
    relative_roughness?: number | null;
    re_min?: number;
    re_max?: number;
    n_points?: number;
    roughness_bands?: number[];
  },
  signal?: AbortSignal
): Promise<MoodyApiResponse> {
  return requestJson<MoodyApiResponse>('/api/curves/moody', {
    method: 'POST',
    body: req,
    signal,
  });
}

export function fetchHydraulicProfile(
  req: {
    geometry: FlowGeometryType;
    density_kg_m3: number;
    viscosity_pa_s: number;
    diameter_m: number;
    secondary_diameter_m?: number;
    length_m: number;
    roughness_m: number;
    flow_rate_m3_s: number;
    p_inlet_kpa: number;
    z_inlet_m?: number;
    z_outlet_m?: number;
    k_singular?: number;
    gravity?: number;
    n_points?: number;
  },
  signal?: AbortSignal
): Promise<HydraulicProfileApiResponse> {
  return requestJson<HydraulicProfileApiResponse>('/api/curves/hydraulic-profile', {
    method: 'POST',
    body: req,
    signal,
  });
}

export function fetchPipeSweep(
  req: {
    density_kg_m3: number;
    viscosity_pa_s: number;
    diameter_mm: number;
    length_m: number;
    roughness_mm: number;
    k_singular: number;
    gravity?: number;
    q_min_ls: number;
    q_max_ls: number;
    n_points?: number;
  },
  signal?: AbortSignal
): Promise<SweepApiResponse> {
  return requestJson<SweepApiResponse>('/api/curves/pipe-sweep', {
    method: 'POST',
    body: req,
    signal,
  });
}

export function fetchVenturiSweep(
  req: {
    d1_mm: number;
    d2_mm: number;
    density_kg_m3: number;
    cd: number;
    q_min_ls: number;
    q_max_ls: number;
    n_points?: number;
  },
  signal?: AbortSignal
): Promise<SweepApiResponse> {
  return requestJson<SweepApiResponse>('/api/curves/venturi-sweep', {
    method: 'POST',
    body: req,
    signal,
  });
}

export function fetchPumpStudyAnalysis(
  req: {
    study: PumpStudyRecord;
    gravity?: number;
    n_samples?: number;
    include_hill_grid?: boolean;
  },
  signal?: AbortSignal
): Promise<PumpStudyApiResponse> {
  return requestJson<PumpStudyApiResponse>('/api/curves/pump-study', {
    method: 'POST',
    body: req,
    signal,
  });
}

export function fetchPumpAffinity(
  req: {
    study: PumpStudyRecord;
    target_speed_rpm: number;
    target_diameter_mm: number;
    trimming_model?: 'constant_width_trim' | 'full_geometric_3d';
    gravity?: number;
    n_samples?: number;
  },
  signal?: AbortSignal
): Promise<PumpAffinityApiResponse> {
  return requestJson<PumpAffinityApiResponse>('/api/curves/pump-affinity', {
    method: 'POST',
    body: req,
    signal,
  });
}

export function fetchPumpCombine(
  req: {
    study_a: PumpStudyRecord;
    study_b: PumpStudyRecord;
    gravity?: number;
    n_samples?: number;
  },
  signal?: AbortSignal
): Promise<PumpCombineApiResponse> {
  return requestJson<PumpCombineApiResponse>('/api/curves/pump-combine', {
    method: 'POST',
    body: req,
    signal,
  });
}

export function fetchPumpFamily<T = Record<string, unknown>>(
  family: 'gear' | 'piston' | 'axial',
  spec: Record<string, unknown>,
  gravity = 9.80665,
  signal?: AbortSignal
): Promise<T> {
  return requestJson<T>('/api/curves/pump-family', {
    method: 'POST',
    body: { family, spec, gravity },
    signal,
  });
}

export function fetchTurbineCurves(
  type: TurbineType,
  spec: Record<string, unknown>,
  gravity = 9.80665,
  signal?: AbortSignal
): Promise<TurbineCommonMetrics> {
  return requestJson<TurbineCommonMetrics>('/api/curves/turbine', {
    method: 'POST',
    body: { type, spec, gravity },
    signal,
  });
}

export function fetchCompressorCurves(
  type: CompressorType,
  spec: Record<string, unknown>,
  signal?: AbortSignal
): Promise<CompressorMetrics> {
  return requestJson<CompressorMetrics>('/api/curves/compressor', {
    method: 'POST',
    body: { type, spec },
    signal,
  });
}

export function checkBackendHealth(signal?: AbortSignal): Promise<{ status: string; service: string; version: string }> {
  return requestJson('/health', { method: 'GET', signal, timeoutMs: 5000 });
}
