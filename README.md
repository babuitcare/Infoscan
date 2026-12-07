# Info Scan

Bilingual (Bangla + English) OCR for Bangladesh NID and Birth Registration cards (React + Vite + Express + Gemini).

    npm install
    cp .env.example .env     # put your GEMINI_API_KEY in .env
    npm run dev              # http://localhost:3000

Production: `npm run build && npm start`

Vercel: push to GitHub, import the repo in Vercel (framework: Vite), add the environment variable GEMINI_API_KEY, redeploy. The scan API runs as the serverless function api/scan.ts.
