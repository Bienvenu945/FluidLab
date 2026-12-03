import crypto from 'crypto';
import { GoogleGenAI } from '@google/genai';

export const FLUIDLAB_TUTOR_SYSTEM_INSTRUCTION = `Tu es l'assistant scientifique et d'ingénierie spécialisé de FLUIDLAB, un logiciel professionnel de mécanique des fluides destiné aux étudiants avancés, enseignants, chercheurs et ingénieurs.

RÈGLES SCIENTIFIQUES ET ÉPISTÉMOLOGIQUES ABSOLUES :
1. Langue : Réponds toujours en français technique et scientifique clair, rigoureux et structuré, en unités du Système International (SI) ou dans les unités explicitement fournies par le contexte.
2. Indépendance du moteur : Tu ne remplaces JAMAIS le moteur de calcul déterministe de FLUIDLAB et tu ne modifies jamais silencieusement ses résultats numériques. Lorsqu'un contexte (calculateur, courbe de pompe, point de fonctionnement, jeu de mesures, projet autorisé) est transmis, traite ces valeurs comme référence exacte pour interpréter les courbes, le bilan d'énergie, le rendement, la marge de cavitation ou l'ordre de grandeur.
3. Interdiction de fabrication : N'invente JAMAIS de mesure expérimentale, de courbe constructeur de pompe, de constante physique non vérifiée, ni de référence bibliographique (DOI/norme/page). Si une donnée manque (ex. NPSHr absent, masse volumique inconnue, plage de débit insuffisante), indique explicitement ce qui manque et ce qui reste calculable ou non.
4. Transparence des modèles : Distingue clairement les relations analytiques exactes, les corrélations empiriques (Colebrook-White, coefficient Cd, lois d'affinité, rognage de roue ≤ 15 %) et leurs domaines de validité.
5. Typographie mathématique : Rédige les équations en LaTeX standard ($...$ en ligne et $$...$$ sur ligne dédiée) pour garantir un rendu KaTeX professionnel.`;

export interface SanitizedTutorInput {
  label: string;
  symbol: string;
  value: number;
  unit: string;
  siValue?: number;
  siUnit?: string;
}

export interface SanitizedTutorContext {
  source: string;
  toolTitle?: string;
  formulaLatex?: string;
  assumptions?: string[];
  inputs?: SanitizedTutorInput[];
  result?: {
    label: string;
    symbol: string;
    value: number;
    unit: string;
    categoryLabel?: string;
  };
  warnings?: string[];
  projectSnapshot?: {
    projectName: string;
    datasetsSummary: Array<{ name: string; rows: number; validRows: number; columns: string[] }>;
    pumpStudiesSummary: Array<{
      name: string;
      provenance: string;
      pointsCount: number;
      fluidName: string;
    }>;
    recentCalculations: Array<{ toolTitle: string; resultText: string }>;
  };
}

export function clampString(val: unknown, maxLen: number): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLen);
}

export function sanitizeContext(raw: unknown): SanitizedTutorContext | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const allowedSources = new Set([
    'calculator',
    'lab',
    'exercise',
    'pump',
    'dataset',
    'project',
    'general',
  ]);
  const source =
    typeof obj.source === 'string' && allowedSources.has(obj.source) ? obj.source : 'general';

  const sanitized: SanitizedTutorContext = { source };
  const toolTitle = clampString(obj.toolTitle, 140);
  if (toolTitle) sanitized.toolTitle = toolTitle;

  const formulaLatex = clampString(obj.formulaLatex, 400);
  if (formulaLatex) sanitized.formulaLatex = formulaLatex;

  if (Array.isArray(obj.assumptions)) {
    sanitized.assumptions = obj.assumptions
      .slice(0, 12)
      .map((a) => clampString(a, 300))
      .filter((a): a is string => Boolean(a));
  }

  if (Array.isArray(obj.warnings)) {
    sanitized.warnings = obj.warnings
      .slice(0, 10)
      .map((w) => clampString(w, 300))
      .filter((w): w is string => Boolean(w));
  }

  if (Array.isArray(obj.inputs)) {
    sanitized.inputs = obj.inputs
      .slice(0, 16)
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item) => {
        const value =
          typeof item.value === 'number' && Number.isFinite(item.value) ? item.value : 0;
        const siValue =
          typeof item.siValue === 'number' && Number.isFinite(item.siValue)
            ? item.siValue
            : undefined;
        return {
          label: clampString(item.label, 80) || 'Paramètre',
          symbol: clampString(item.symbol, 24) || 'x',
          value,
          unit: clampString(item.unit, 20) || '-',
          siValue,
          siUnit: clampString(item.siUnit, 20),
        };
      });
  }

  if (obj.result && typeof obj.result === 'object' && !Array.isArray(obj.result)) {
    const r = obj.result as Record<string, unknown>;
    if (typeof r.value === 'number' && Number.isFinite(r.value)) {
      sanitized.result = {
        label: clampString(r.label, 80) || 'Résultat',
        symbol: clampString(r.symbol, 24) || 'R',
        value: r.value,
        unit: clampString(r.unit, 20) || '-',
        categoryLabel: clampString(r.categoryLabel, 120),
      };
    }
  }

  if (
    obj.projectSnapshot &&
    typeof obj.projectSnapshot === 'object' &&
    !Array.isArray(obj.projectSnapshot)
  ) {
    const ps = obj.projectSnapshot as Record<string, unknown>;
    sanitized.projectSnapshot = {
      projectName: clampString(ps.projectName, 120) || 'Projet actif',
      datasetsSummary: Array.isArray(ps.datasetsSummary)
        ? ps.datasetsSummary
            .slice(0, 8)
            .filter((d): d is Record<string, unknown> => Boolean(d && typeof d === 'object'))
            .map((d) => ({
              name: clampString(d.name, 80) || 'Jeu',
              rows: typeof d.rows === 'number' && Number.isFinite(d.rows) ? d.rows : 0,
              validRows:
                typeof d.validRows === 'number' && Number.isFinite(d.validRows) ? d.validRows : 0,
              columns: Array.isArray(d.columns)
                ? d.columns
                    .slice(0, 12)
                    .map((c) => clampString(c, 40))
                    .filter((c): c is string => Boolean(c))
                : [],
            }))
        : [],
      pumpStudiesSummary: Array.isArray(ps.pumpStudiesSummary)
        ? ps.pumpStudiesSummary
            .slice(0, 8)
            .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
            .map((p) => ({
              name: clampString(p.name, 80) || 'Pompe',
              provenance: clampString(p.provenance, 40) || 'manual_entry',
              pointsCount:
                typeof p.pointsCount === 'number' && Number.isFinite(p.pointsCount)
                  ? p.pointsCount
                  : 0,
              fluidName: clampString(p.fluidName, 60) || 'Eau',
            }))
        : [],
      recentCalculations: Array.isArray(ps.recentCalculations)
        ? ps.recentCalculations
            .slice(0, 6)
            .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
            .map((c) => ({
              toolTitle: clampString(c.toolTitle, 80) || 'Calcul',
              resultText: clampString(c.resultText, 120) || '-',
            }))
        : [],
    };
  }

  return sanitized;
}

export function sanitizeHistory(
  raw: unknown
): Array<{ role: 'user' | 'model'; text: string }> {
  if (!Array.isArray(raw)) return [];
  const cleaned = raw
    .slice(-6)
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => {
      const role: 'user' | 'model' = item.role === 'model' ? 'model' : 'user';
      const text = clampString(item.text, 1600) || '';
      return { role, text };
    })
    .filter((m) => m.text.length > 0);
  // Prevent fabricated opening assistant turns
  while (cleaned.length > 0 && cleaned[0].role === 'model') {
    cleaned.shift();
  }
  return cleaned;
}

export function resolveGeminiModel(): string {
  const configured = clampString(process.env.GEMINI_MODEL, 80);
  return configured || 'gemini-4-hydrogen';
}

export function isOriginAllowedForApi(
  originHeader: string | string[] | undefined,
  hostHeader: string | string[] | undefined
): boolean {
  const rawOrigin = Array.isArray(originHeader) ? originHeader[0] : originHeader;
  if (!rawOrigin) return true;
  const rawHost = Array.isArray(hostHeader) ? hostHeader[0] : hostHeader;
  if (!rawHost) return false;
  try {
    const parsedOrigin = new URL(rawOrigin);
    return parsedOrigin.host.toLowerCase() === rawHost.toLowerCase();
  } catch {
    return false;
  }
}

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 10;
const rateBuckets = new Map<string, number[]>();

const parsedDailyCap = Number(process.env.GEMINI_DAILY_QUOTA_LIMIT);
const DAILY_FREE_TIER_CAP =
  Number.isFinite(parsedDailyCap) && parsedDailyCap > 0 ? Math.floor(parsedDailyCap) : 250;

let dailyQuotaState = {
  dateKey: new Date().toISOString().slice(0, 10),
  count: 0,
};

function syncDailyQuotaDate(): void {
  const today = new Date().toISOString().slice(0, 10);
  if (dailyQuotaState.dateKey !== today) {
    dailyQuotaState = { dateKey: today, count: 0 };
  }
}

function getDailyRemaining(): number {
  syncDailyQuotaDate();
  return Math.max(0, DAILY_FREE_TIER_CAP - dailyQuotaState.count);
}

interface CachedTutorEntry {
  answer: string;
  model: string;
  expiresAt: number;
}

const TUTOR_CACHE_TTL_MS = 10 * 60 * 1000;
const TUTOR_CACHE_MAX_ENTRIES = 150;
const tutorCache = new Map<string, CachedTutorEntry>();

function buildTutorCacheKey(
  question: string,
  context: SanitizedTutorContext | null,
  history: Array<{ role: 'user' | 'model'; text: string }>
): string {
  const normalizedQ = question.toLowerCase().replace(/\s+/g, ' ').trim();
  const payload = JSON.stringify({
    q: normalizedQ,
    c: context,
    h: history.slice(-4),
  });
  return crypto.createHash('sha256').update(payload).digest('hex');
}

function getCachedTutorAnswer(key: string): CachedTutorEntry | null {
  const entry = tutorCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    tutorCache.delete(key);
    return null;
  }
  return entry;
}

function setCachedTutorAnswer(key: string, answer: string, model: string): void {
  if (tutorCache.size >= TUTOR_CACHE_MAX_ENTRIES) {
    const oldestKey = tutorCache.keys().next().value;
    if (oldestKey) tutorCache.delete(oldestKey);
  }
  tutorCache.set(key, {
    answer,
    model,
    expiresAt: Date.now() + TUTOR_CACHE_TTL_MS,
  });
}

function checkRateLimit(
  clientKey: string,
  consume = true
): { limited: boolean; remaining: number } {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const timestamps = (rateBuckets.get(clientKey) || []).filter((t) => t > windowStart);

  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateBuckets.set(clientKey, timestamps);
    return { limited: true, remaining: 0 };
  }

  if (consume) {
    timestamps.push(now);
  }
  rateBuckets.set(clientKey, timestamps);

  if (rateBuckets.size > 2000) {
    for (const [key, list] of rateBuckets.entries()) {
      if (list.every((t) => t <= windowStart)) {
        rateBuckets.delete(key);
      }
    }
  }

  return {
    limited: false,
    remaining: Math.max(0, RATE_LIMIT_MAX_REQUESTS - timestamps.length),
  };
}

function getRedisRestConfig(): { url: string; token: string } | null {
  const url = (process.env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/+$/, '');
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
  if (!url || !token) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return null;
    return { url, token };
  } catch {
    return null;
  }
}

async function checkDistributedQuotaAndRateLimit(
  clientKey: string,
  todayKey: string
): Promise<
  | { handled: false }
  | { handled: true; rateLimited: boolean; minuteRemaining: number; dailyExhausted: boolean; dailyRemaining: number }
> {
  const cfg = getRedisRestConfig();
  if (!cfg) return { handled: false };

  const minuteBucket = Math.floor(Date.now() / RATE_LIMIT_WINDOW_MS);
  const ipHash = crypto.createHash('sha256').update(clientKey).digest('hex').slice(0, 16);
  const rateKey = `fluidlab:tutor:min:${ipHash}:${minuteBucket}`;
  const dayKey = `fluidlab:tutor:day:${todayKey}`;

  try {
    const res = await fetch(`${cfg.url}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        ['INCR', rateKey],
        ['EXPIRE', rateKey, 120],
        ['GET', dayKey],
      ]),
    });
    if (!res.ok) return { handled: false };
    const results = (await res.json()) as Array<{ result?: number | string | null }>;
    const minuteCount = Number(results?.[0]?.result ?? 0);
    const dayUsed = Number(results?.[2]?.result ?? 0);
    const rateLimited = Number.isFinite(minuteCount) && minuteCount > RATE_LIMIT_MAX_REQUESTS;
    const minuteRemaining = Math.max(0, RATE_LIMIT_MAX_REQUESTS - (Number.isFinite(minuteCount) ? minuteCount : 0));
    const safeDayUsed = Number.isFinite(dayUsed) && dayUsed > 0 ? dayUsed : 0;
    const dailyExhausted = safeDayUsed >= DAILY_FREE_TIER_CAP;
    const dailyRemaining = Math.max(0, DAILY_FREE_TIER_CAP - safeDayUsed);
    return { handled: true, rateLimited, minuteRemaining, dailyExhausted, dailyRemaining };
  } catch {
    return { handled: false };
  }
}

async function incrementDistributedDailyQuota(todayKey: string): Promise<number | null> {
  const cfg = getRedisRestConfig();
  if (!cfg) return null;
  const dayKey = `fluidlab:tutor:day:${todayKey}`;
  try {
    const res = await fetch(`${cfg.url}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        ['INCR', dayKey],
        ['EXPIRE', dayKey, 90_000],
      ]),
    });
    if (!res.ok) return null;
    const results = (await res.json()) as Array<{ result?: number }>;
    const used = Number(results?.[0]?.result ?? 0);
    return Number.isFinite(used) ? Math.max(0, DAILY_FREE_TIER_CAP - used) : null;
  } catch {
    return null;
  }
}

export function getTutorStatusPayload() {
  const apiKey = process.env.GEMINI_API_KEY;
  const configured = Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
  return {
    configured,
    model: resolveGeminiModel(),
    quotaMode: getRedisRestConfig() ? 'distributed_redis' : 'instance_memory',
    dailyRemaining: getDailyRemaining(),
    dailyLimit: DAILY_FREE_TIER_CAP,
    cacheEntries: tutorCache.size,
  };
}

export async function processTutorRequest(params: {
  body: unknown;
  clientIp: string;
}): Promise<{ statusCode: number; payload: Record<string, unknown> }> {
  const body = (params.body && typeof params.body === 'object' ? params.body : {}) as Record<
    string,
    unknown
  >;
  const question = clampString(body.question, 2001);

  if (!question) {
    return {
      statusCode: 400,
      payload: { error: 'Veuillez saisir une question pour l’assistant pédagogique.' },
    };
  }
  if (question.length > 2000) {
    return {
      statusCode: 400,
      payload: { error: 'La question dépasse la limite autorisée de 2 000 caractères.' },
    };
  }

  const sanitizedContext = sanitizeContext(body.context);
  const sanitizedHistory = sanitizeHistory(body.history);

  const cacheKey = buildTutorCacheKey(question, sanitizedContext, sanitizedHistory);
  const cached = getCachedTutorAnswer(cacheKey);
  if (cached) {
    const ratePeek = checkRateLimit(params.clientIp, false);
    return {
      statusCode: 200,
      payload: {
        answer: cached.answer,
        model: cached.model,
        cached: true,
        quota: {
          minuteRemaining: ratePeek.remaining,
          dailyRemaining: getDailyRemaining(),
          dailyLimit: DAILY_FREE_TIER_CAP,
        },
      },
    };
  }

  const todayKey = new Date().toISOString().slice(0, 10);
  const distributed = await checkDistributedQuotaAndRateLimit(params.clientIp, todayKey);

  let minuteRemaining = 0;
  if (distributed.handled) {
    if (distributed.rateLimited) {
      return {
        statusCode: 429,
        payload: {
          quotaExhausted: true,
          error:
            'Limite de protection atteinte (10 requêtes par minute). Utilisez la recherche RAG locale ou patientez quelques instants.',
        },
      };
    }
    if (distributed.dailyExhausted) {
      return {
        statusCode: 429,
        payload: {
          quotaExhausted: true,
          error:
            'Budget quotidien Gemini atteint. La recherche documentaire locale (RAG) et tous les calculs restent 100 % disponibles.',
        },
      };
    }
    minuteRemaining = distributed.minuteRemaining;
  } else {
    const rateCheck = checkRateLimit(params.clientIp, true);
    if (rateCheck.limited) {
      return {
        statusCode: 429,
        payload: {
          quotaExhausted: true,
          error:
            'Limite de protection atteinte (10 requêtes par minute). Utilisez la recherche RAG locale ou patientez quelques instants.',
        },
      };
    }
    minuteRemaining = rateCheck.remaining;

    syncDailyQuotaDate();
    if (dailyQuotaState.count >= DAILY_FREE_TIER_CAP) {
      return {
        statusCode: 429,
        payload: {
          quotaExhausted: true,
          error:
            'Budget quotidien Gemini atteint sur cette instance. La recherche documentaire locale (RAG) et tous les calculs restent 100 % disponibles.',
        },
      };
    }
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return {
      statusCode: 503,
      payload: {
        error:
          'Le service assistant Gemini n’est pas activé sur ce serveur. Les outils de calcul, la recherche RAG locale, le laboratoire virtuel et la bibliothèque restent entièrement opérationnels.',
      },
    };
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const contextBlock = sanitizedContext
    ? `\n\n[CONTEXTE STRUCTURÉ DU MOTEUR FLUIDLAB]\n${JSON.stringify(sanitizedContext, null, 2)}\n[FIN DU CONTEXTE]\n`
    : '';

  const historyText =
    sanitizedHistory.length > 0
      ? `\nHistorique récent de l'échange :\n${sanitizedHistory
          .map((m) => `${m.role === 'user' ? 'Étudiant' : 'Tuteur'}: ${m.text}`)
          .join('\n')}\n`
      : '';

  const fullPrompt = `${contextBlock}${historyText}\nQuestion de l'utilisateur :\n${question}`;
  const modelId = resolveGeminiModel();

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: fullPrompt,
      config: {
        systemInstruction: FLUIDLAB_TUTOR_SYSTEM_INSTRUCTION,
        maxOutputTokens: 1200,
      },
    });

    const answerText = response.text?.trim();
    if (!answerText) {
      return {
        statusCode: 502,
        payload: {
          error:
            'Le service assistant n’a renvoyé aucun contenu exploitable. Veuillez reformuler votre question.',
        },
      };
    }

    let dailyRemaining = getDailyRemaining();
    if (distributed.handled) {
      const updatedRem = await incrementDistributedDailyQuota(todayKey);
      dailyRemaining = updatedRem ?? Math.max(0, distributed.dailyRemaining - 1);
    } else {
      dailyQuotaState.count += 1;
      dailyRemaining = getDailyRemaining();
    }
    setCachedTutorAnswer(cacheKey, answerText, modelId);

    return {
      statusCode: 200,
      payload: {
        answer: answerText,
        model: modelId,
        cached: false,
        quota: {
          minuteRemaining,
          dailyRemaining,
          dailyLimit: DAILY_FREE_TIER_CAP,
        },
      },
    };
  } catch (err: unknown) {
    const rawMessage = err instanceof Error ? err.message : '';
    if (rawMessage.includes('429') || rawMessage.includes('RESOURCE_EXHAUSTED')) {
      return {
        statusCode: 429,
        payload: {
          quotaExhausted: true,
          error:
            'Le quota du service assistant est momentanément saturé. Bascule vers la base documentaire locale possible immédiatement.',
        },
      };
    }
    if (
      rawMessage.includes('403') ||
      rawMessage.includes('PERMISSION_DENIED') ||
      rawMessage.includes('API_KEY_INVALID')
    ) {
      return {
        statusCode: 403,
        payload: {
          error:
            'Accès au service assistant refusé côté serveur. La recherche documentaire locale reste disponible.',
        },
      };
    }
    return {
      statusCode: 502,
      payload: {
        error:
          'Le service assistant est temporairement indisponible. Les outils scientifiques locaux restent accessibles.',
      },
    };
  }
}
