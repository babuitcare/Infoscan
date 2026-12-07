import 'dotenv/config';
import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { scanDocumentImages } from './server/scanService.ts';
import type { DocumentType, ScanImageInput } from './src/types/scanner.ts';

const ALLOWED_DOC_TYPES = new Set<DocumentType>(['auto', 'nid', 'birth_certificate']);

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  const server = http.createServer(app);

  // Support base64 front + back document images up to 16MB
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/scan', async (req, res) => {
    try {
      const rawImages = Array.isArray(req.body?.images) ? req.body.images : [];
      const images: ScanImageInput[] = rawImages
        .filter(
          (item: unknown): item is ScanImageInput =>
            Boolean(item) &&
            typeof (item as ScanImageInput).dataUrl === 'string' &&
            ((item as ScanImageInput).side === 'front' ||
              (item as ScanImageInput).side === 'back' ||
              (item as ScanImageInput).side === 'enhanced')
        )
        .slice(0, 3);

      if (images.length === 0) {
        res.status(400).json({
          error: 'Please upload at least one card image (Front or Back).',
        });
        return;
      }

      const rawDocType = req.body?.documentType;
      const documentType: DocumentType =
        typeof rawDocType === 'string' && ALLOWED_DOC_TYPES.has(rawDocType as DocumentType)
          ? (rawDocType as DocumentType)
          : 'auto';

      const result = await scanDocumentImages(images, documentType);
      res.json({ result });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Failed to scan document. Please try again with a clearer image.';
      const status =
        message.includes('GEMINI_API_KEY')
          ? 500
          : message.includes('Invalid image') ||
              message.includes('Unsupported image') ||
              message.includes('too large') ||
              message.includes('Please provide')
            ? 400
            : 502;
      res.status(status).json({ error: message });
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

  const PORT = Number(process.env.PORT) || 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Info Scan server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
