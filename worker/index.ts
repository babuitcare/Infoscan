import { ScanError, parseScanRequest, scanDocumentImages } from '../server/scanCore.ts';

/**
 * Cloudflare Worker entry: serves POST /api/scan and /api/health.
 * Every other request is served from the static build (dist) by the
 * assets binding configured in wrangler.jsonc.
 *
 * Secrets (Cloudflare dashboard -> Settings -> Variables and Secrets):
 *   GEMINI_API_KEY   (required)  - set as a *Secret*
 *   GEMINI_MODEL     (optional)
 */
interface Env {
  ASSETS: { fetch: (request: Request) => Promise<Response> };
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
}

const MAX_BODY_BYTES = 16 * 1024 * 1024;

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/health') {
      return json({ ok: true });
    }

    if (url.pathname === '/api/scan') {
      if (request.method !== 'POST') {
        return json({ error: 'Method not allowed.' }, 405);
      }
      // Only accept calls coming from this site's own pages.
      const origin = request.headers.get('Origin');
      if (origin && new URL(origin).host !== url.host) {
        return json({ error: 'Forbidden.' }, 403);
      }
      const declared = Number(request.headers.get('Content-Length') || 0);
      if (declared > MAX_BODY_BYTES) {
        return json({ error: 'Images are too large. Please use smaller photos.' }, 413);
      }
      try {
        const body = await request.json().catch(() => {
          throw new ScanError(400, 'Invalid request.');
        });
        const { images, documentType } = parseScanRequest(body);
        const result = await scanDocumentImages(images, documentType, {
          apiKey: env.GEMINI_API_KEY,
          model: env.GEMINI_MODEL,
        });
        return json({ result });
      } catch (err) {
        if (err instanceof ScanError) {
          return json({ error: err.message }, err.status);
        }
        console.error('Unexpected scan error:', err instanceof Error ? err.message : err);
        return json({ error: 'Failed to scan document. Please try again.' }, 500);
      }
    }

    if (url.pathname.startsWith('/api/')) {
      return json({ error: 'Not found.' }, 404);
    }

    return env.ASSETS.fetch(request);
  },
};
