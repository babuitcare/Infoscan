import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { ScanError, parseScanRequest, scanDocumentImages } from './server/scanCore.ts';

// ---- tiny in-memory per-IP rate limiter (protects the Gemini API key) ----
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_SCANS = Number(process.env.SCAN_RATE_LIMIT) || 20;
const hits = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX_SCANS) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  return false;
}

setInterval(() => {
  const now = Date.now();
  for (const [ip, times] of hits) {
    const recent = times.filter((t) => now - t < RATE_WINDOW_MS);
    if (recent.length === 0) hits.delete(ip);
    else hits.set(ip, recent);
  }
}, 5 * 60 * 1000).unref();

function securityHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()');
  next();
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  const server = http.createServer(app);

  app.use(securityHeaders);
  // Two compressed card images as base64 stay well below this limit.
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/scan', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      if (isRateLimited(req.ip || 'unknown')) {
        res.status(429).json({ error: 'Too many scans. Please wait a few minutes and try again.' });
        return;
      }
      const { images, documentType } = parseScanRequest(req.body);
      const result = await scanDocumentImages(images, documentType, {
        apiKey: process.env.GEMINI_API_KEY,
        model: process.env.GEMINI_MODEL,
      });
      res.json({ result });
    } catch (err) {
      if (err instanceof ScanError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      console.error('Unexpected scan error:', err instanceof Error ? err.message : err);
      res.status(500).json({ error: 'Failed to scan document. Please try again.' });
    }
  });

  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use(async (req, res, next) => {
      if (req.method !== 'GET') {
        next();
        return;
      }
      if (req.path.startsWith('/api/') || /\.[a-z0-9]+$/i.test(req.path)) {
        next();
        return;
      }
      try {
        const templatePath = path.resolve(__dirname, 'index.html');
        const template = fs.readFileSync(templatePath, 'utf8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const distTemplatePath = path.join(distDir, 'index.html');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      res.sendFile(distTemplatePath);
    });
  }

  // JSON error handler (body too large, malformed JSON, ...) instead of Express' HTML page
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    const e = err as { status?: number; type?: string };
    if (e?.type === 'entity.too.large' || e?.status === 413) {
      res.status(413).json({ error: 'Images are too large. Please use smaller photos.' });
      return;
    }
    if (e?.type === 'entity.parse.failed') {
      res.status(400).json({ error: 'Invalid request.' });
      return;
    }
    console.error('Server error:', err instanceof Error ? err.message : err);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  });

  const PORT = Number(process.env.PORT) || 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Info Scan server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
