import type { IncomingMessage, ServerResponse } from 'http';
import { isOriginAllowedForApi, processTutorRequest } from './_tutorCore';

type VercelLikeRequest = IncomingMessage & {
  body?: unknown;
  method?: string;
};

type VercelLikeResponse = ServerResponse & {
  status?: (code: number) => VercelLikeResponse;
  json?: (data: unknown) => void;
};

const MAX_BODY_BYTES = 64 * 1024;

function setSecurityHeaders(res: ServerResponse): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cache-Control', 'no-store');
}

function sendJson(res: VercelLikeResponse, statusCode: number, payload: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: VercelLikeRequest): Promise<{ ok: true; body: unknown } | { ok: false; status: number; error: string }> {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body, 'utf8') > MAX_BODY_BYTES) {
        return { ok: false, status: 413, error: 'Charge utile trop volumineuse (max 64 Ko).' };
      }
      try {
        return { ok: true, body: JSON.parse(req.body) };
      } catch {
        return { ok: false, status: 400, error: 'Format de requête JSON invalide.' };
      }
    }
    return { ok: true, body: req.body };
  }

  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let settled = false;

    req.on('data', (chunk: Buffer | string) => {
      if (settled) return;
      const buf = typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk;
      totalBytes += buf.length;
      if (totalBytes > MAX_BODY_BYTES) {
        settled = true;
        resolve({ ok: false, status: 413, error: 'Charge utile trop volumineuse (max 64 Ko).' });
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      if (settled) return;
      settled = true;
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({ ok: true, body: {} });
        return;
      }
      try {
        resolve({ ok: true, body: JSON.parse(raw) });
      } catch {
        resolve({ ok: false, status: 400, error: 'Format de requête JSON invalide.' });
      }
    });

    req.on('error', () => {
      if (settled) return;
      settled = true;
      resolve({ ok: false, status: 400, error: 'Erreur de lecture du corps de requête.' });
    });
  });
}

function getClientIp(req: IncomingMessage): string {
  const vercelForwarded = req.headers['x-vercel-forwarded-for'];
  if (typeof vercelForwarded === 'string' && vercelForwarded.trim()) {
    return vercelForwarded.split(',')[0].trim().slice(0, 64);
  }
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim().slice(0, 64);
  }
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    const parts = forwarded.split(',').map((s) => s.trim()).filter(Boolean);
    return (parts[parts.length - 1] || 'unknown').slice(0, 64);
  }
  if (Array.isArray(forwarded) && forwarded.length > 0) {
    return forwarded[forwarded.length - 1].trim().slice(0, 64);
  }
  return req.socket?.remoteAddress || 'unknown';
}

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse): Promise<void> {
  setSecurityHeaders(res);

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Méthode non autorisée. Utilisez POST.' });
    return;
  }

  const effectiveHost = req.headers['x-forwarded-host'] || req.headers.host;
  if (!isOriginAllowedForApi(req.headers.origin, effectiveHost)) {
    sendJson(res, 403, { error: 'Origine de requête non autorisée.' });
    return;
  }

  const parsed = await readJsonBody(req);
  if (!parsed.ok) {
    sendJson(res, parsed.status, { error: parsed.error });
    return;
  }

  const { statusCode, payload } = await processTutorRequest({
    body: parsed.body,
    clientIp: getClientIp(req),
  });
  sendJson(res, statusCode, payload);
}
