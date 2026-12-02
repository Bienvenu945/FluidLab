export interface ProjectSnapshotForTutor {
  projectName: string;
  datasetsSummary: Array<{
    name: string;
    rows: number;
    validRows: number;
    columns: string[];
  }>;
  pumpStudiesSummary: Array<{
    name: string;
    provenance: string;
    pointsCount: number;
    fluidName: string;
  }>;
  recentCalculations: Array<{
    toolTitle: string;
    resultText: string;
  }>;
}

export interface TutorContext {
  source: 'calculator' | 'lab' | 'exercise' | 'pump' | 'dataset' | 'project' | 'general';
  toolTitle?: string;
  formulaLatex?: string;
  assumptions?: string[];
  inputs?: Array<{
    label: string;
    symbol: string;
    value: number;
    unit: string;
    siValue?: number;
    siUnit?: string;
  }>;
  result?: {
    label: string;
    symbol: string;
    value: number;
    unit: string;
    categoryLabel?: string;
  };
  warnings?: string[];
  projectSnapshot?: ProjectSnapshotForTutor;
}

export interface TutorQuotaInfo {
  minuteRemaining: number;
  dailyRemaining: number;
  dailyLimit: number;
}

export type TutorErrorReason =
  | 'offline'
  | 'static_no_backend'
  | 'quota_exhausted'
  | 'unconfigured'
  | 'bad_request'
  | 'network';

export interface TutorMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  sourceMode?: 'gemini' | 'gemini_cached' | 'local_rag';
  citations?: string[];
  feedback?: 'helpful' | 'flagged';
}

export async function fetchTutorStatus(): Promise<{
  available: boolean;
  reason?: TutorErrorReason;
  quota?: { dailyRemaining: number; dailyLimit: number };
}> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { available: false, reason: 'offline' };
  }
  try {
    const response = await fetch('/api/tutor/status', {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json') || response.status === 404 || response.status === 405) {
      return { available: false, reason: 'static_no_backend' };
    }
    if (!response.ok) {
      return { available: false, reason: 'network' };
    }
    const data = (await response.json()) as {
      configured?: boolean;
      dailyRemaining?: number;
      dailyLimit?: number;
    };
    const quota =
      typeof data.dailyRemaining === 'number' && typeof data.dailyLimit === 'number'
        ? { dailyRemaining: data.dailyRemaining, dailyLimit: data.dailyLimit }
        : undefined;
    if (!data.configured) {
      return { available: false, reason: 'unconfigured', quota };
    }
    if (quota && quota.dailyRemaining <= 0) {
      return { available: false, reason: 'quota_exhausted', quota };
    }
    return { available: true, quota };
  } catch {
    return { available: false, reason: 'network' };
  }
}

export async function askFluidTutor(params: {
  question: string;
  history: Array<{ role: 'user' | 'model'; text: string }>;
  context?: TutorContext | null;
}): Promise<
  | {
      ok: true;
      answer: string;
      model: string;
      cached: boolean;
      quota?: TutorQuotaInfo;
    }
  | {
      ok: false;
      reason: TutorErrorReason;
      error: string;
    }
> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      ok: false,
      reason: 'offline',
      error:
        'Appareil hors ligne : Gemini est inaccessible sans connexion. Synthèse générée via la base documentaire RAG locale.',
    };
  }

  try {
    const response = await fetch('/api/tutor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json') || response.status === 404 || response.status === 405) {
      return {
        ok: false,
        reason: 'static_no_backend',
        error:
          'Hébergement statique sans serveur proxy (/api/tutor absent). Synthèse fournie via la base documentaire RAG locale.',
      };
    }

    const data = (await response.json()) as {
      answer?: string;
      model?: string;
      cached?: boolean;
      quota?: TutorQuotaInfo;
      quotaExhausted?: boolean;
      error?: string;
    };

    if (!response.ok || !data.answer) {
      let reason: TutorErrorReason = 'network';
      if (response.status === 429 || data.quotaExhausted) reason = 'quota_exhausted';
      else if (response.status === 503) reason = 'unconfigured';
      else if (response.status === 400) reason = 'bad_request';

      return {
        ok: false,
        reason,
        error: data.error || `Erreur serveur (${response.status}).`,
      };
    }

    return {
      ok: true,
      answer: data.answer,
      model: data.model || 'gemini-4-hydrogen',
      cached: Boolean(data.cached),
      quota: data.quota,
    };
  } catch {
    return {
      ok: false,
      reason: 'network',
      error:
        'Serveur assistant IA injoignable. Bascule automatique vers la base documentaire RAG locale.',
    };
  }
}
