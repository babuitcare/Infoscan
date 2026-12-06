# Info Scan

Bilingual (Bangla + English) OCR for Bangladesh **NID** and **Birth Registration** cards.
React + Vite front end, Gemini for the extraction.

> Privacy: card images are sent to the Gemini API for processing. Scan history and
> edit drafts are kept **only in this browser's localStorage** (use "Clear history" on shared devices).

## Run locally (Node server)
    npm install
    cp .env.example .env     # then put your GEMINI_API_KEY inside
    npm run dev              # http://localhost:3000

Production on your own server: `npm run build && npm start`.

## Deploy on Cloudflare (Workers + static assets)
The scan API runs as a Cloudflare Worker (`worker/index.ts`); the site is served from `dist/`.

1. Push this repo to GitHub, then Cloudflare -> Workers & Pages -> Create -> Import a repository.
2. Build command: `npm run build`   Deploy command: `npx wrangler deploy`
3. Settings -> Variables and Secrets -> add **Secret** `GEMINI_API_KEY` (optional: `GEMINI_MODEL`).
4. (Recommended) Cloudflare -> Security -> WAF -> Rate limiting rule for `/api/scan`
   (the Worker cannot rate-limit by itself).
5. Turn OFF "Protect with Cloudflare Access" if you want the app public.

## Layout
- `src/` React app          - `server/scanCore.ts` Gemini call + validation (shared)
- `server.ts` Node/Express  - `worker/index.ts` Cloudflare Worker
