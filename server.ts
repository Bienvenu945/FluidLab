import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { getTutorStatusPayload, isOriginAllowedForApi, processTutorRequest } from './api/_tutorCore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function createServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Defensive security headers compatible with preview iframe embedding
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    if (isProduction) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  app.use('/api', express.json({ limit: '64kb' }));

  // Handle malformed JSON payloads cleanly without stack traces
  app.use('/api', (err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError) {
      res.status(400).json({ error: 'Format de requête JSON invalide.' });
      return;
    }
    next(err);
  });

  app.use('/api', (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.get('/api/tutor/status', (_req: Request, res: Response) => {
    res.json(getTutorStatusPayload());
  });

  app.post('/api/tutor', async (req: Request, res: Response) => {
    const effectiveHost = req.headers['x-forwarded-host'] || req.headers.host;
    if (!isOriginAllowedForApi(req.headers.origin, effectiveHost)) {
      res.status(403).json({ error: 'Origine de requête non autorisée.' });
      return;
    }
    const { statusCode, payload } = await processTutorRequest({
      body: req.body,
      clientIp: req.ip || 'unknown',
    });
    res.status(statusCode).json(payload);
  });

  if (!isProduction) {
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: !disableHmr,
        ws: { server: httpServer },
        allowedHosts: ['.run.app', '.usercontent.goog'],
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`FLUIDLAB server running on http://0.0.0.0:${PORT}`);
  });
}

createServer();
