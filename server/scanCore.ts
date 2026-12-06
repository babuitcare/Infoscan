import type {
  DocumentType,
  ScanImageInput,
  ScannedDocumentResult,
} from '../src/types/scanner.ts';

/**
 * Runtime-agnostic scan core (no Node-only APIs): used by both the Express
 * server (server.ts) and the Cloudflare Worker (worker/index.ts).
 * Talks to the Gemini REST API with plain fetch, so no SDK is required.
 */

export class ScanError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'ScanError';
    this.status = status;
  }
}

export interface ScanConfig {
  apiKey: string | undefined;
  model?: string;
  timeoutMs?: number;
}

// Override with the GEMINI_MODEL environment variable if you want another model.
export const DEFAULT_MODEL = 'gemini-4-hydrogen';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_BASE64_LENGTH = 14_000_000;

export function parseDataUrl(dataUrl: string): { mimeType: string; data: string } {
  const match = /^data:([a-zA-Z0-9/+.-]+);base64,([A-Za-z0-9+/=\r\n]+)$/.exec(dataUrl.trim());
  if (!match) {
    throw new ScanError(400, 'Invalid image format. Please upload a valid JPEG, PNG, or WebP image.');
  }
  const rawMime = match[1].toLowerCase();
  const mimeType = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    throw new ScanError(400, `Unsupported image type (${mimeType}). Use JPEG, PNG, or WebP.`);
  }
  const data = match[2].replace(/\s+/g, '');
  if (data.length > MAX_BASE64_LENGTH) {
    throw new ScanError(400, 'Image file is too large. Please upload an image under 10 MB.');
  }
  return { mimeType, data };
}

/** Validates the untrusted JSON body of POST /api/scan. */
export function parseScanRequest(body: unknown): {
  images: ScanImageInput[];
  documentType: DocumentType;
} {
  const raw = (body ?? {}) as { images?: unknown; documentType?: unknown };
  const list = Array.isArray(raw.images) ? raw.images : [];
  const images: ScanImageInput[] = [];
  for (const item of list) {
    const candidate = item as Partial<ScanImageInput> | null;
    if (
      candidate &&
      typeof candidate.dataUrl === 'string' &&
      (candidate.side === 'front' || candidate.side === 'back')
    ) {
      images.push({ dataUrl: candidate.dataUrl, side: candidate.side });
    }
    if (images.length === 2) break;
  }
  if (images.length === 0) {
    throw new ScanError(400, 'Please upload at least one card image (Front or Back).');
  }
  const doc = raw.documentType;
  const documentType: DocumentType =
    doc === 'nid' || doc === 'birth_certificate' || doc === 'auto' ? doc : 'auto';
  return { images, documentType };
}

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    detectedDocumentType: {
      type: 'STRING',
      description:
        "Must be one of: 'nid_smart', 'nid_old', 'birth_certificate', or 'unknown'.",
    },
    documentTitleBn: {
      type: 'STRING',
      description: 'Short document type title in Bangla (e.g. স্মার্ট জাতীয় পরিচয়পত্র, জাতীয় পরিচয়পত্র, জন্ম নিবন্ধন সনদ).',
    },
    documentTitleEn: {
      type: 'STRING',
      description: 'Short document type title in English (e.g. Smart National ID Card, National ID Card, Birth Registration Certificate).',
    },
    summaryNameBn: {
      type: 'STRING',
      description: "Holder's full name in Bangla.",
    },
    summaryNameEn: {
      type: 'STRING',
      description: "Holder's full name in English.",
    },
    primaryIdNumber: {
      type: 'STRING',
      description: 'Primary NID or 17-digit Birth Registration Number in English digits.',
    },
    warnings: {
      type: 'ARRAY',
      items: { type: 'STRING' },
      description: 'Any legibility, glare, missing back-side, or verification warnings.',
    },
    fields: {
      type: 'ARRAY',
      description: 'Ordered list of all extracted fields from the document.',
      items: {
        type: 'OBJECT',
        properties: {
          key: {
            type: 'STRING',
            description: 'Stable snake_case identifier like full_name, nid_number, birth_reg_number, father_name, mother_name, spouse_name, date_of_birth, gender, blood_group, birth_place, nationality, issue_date, registration_date, address_full, address_house_holding, address_village_road, address_post_office, address_postal_code, address_upazila, address_district, issuing_authority, old_nid_or_pin.',
          },
          labelBn: {
            type: 'STRING',
            description: 'Human-readable field label in Bangla.',
          },
          labelEn: {
            type: 'STRING',
            description: 'Human-readable field label in English.',
          },
          category: {
            type: 'STRING',
            description: "One of: 'identity', 'family', 'address', 'document'.",
          },
          valueBn: {
            type: 'STRING',
            description: 'Field value in Bangla script (and Bengali numerals for numbers/dates).',
          },
          valueEn: {
            type: 'STRING',
            description: 'Field value in English script (and ASCII digits for numbers/dates).',
          },
          sourceBn: {
            type: 'STRING',
            description: "'printed' if directly printed in Bangla on the card, 'transliterated' if translated/transliterated from English, 'none' if unavailable.",
          },
          sourceEn: {
            type: 'STRING',
            description: "'printed' if directly printed in English on the card, 'transliterated' if translated/transliterated from Bangla, 'none' if unavailable.",
          },
          confidence: {
            type: 'STRING',
            description:
              "OCR certainty level based on image legibility: 'high', 'medium', or 'low'.",
          },
          isMonospace: {
            type: 'BOOLEAN',
            description: 'True for ID numbers, registration numbers, dates, and postal codes.',
          },
        },
        required: [
          'key',
          'labelBn',
          'labelEn',
          'category',
          'valueBn',
          'valueEn',
          'sourceBn',
          'sourceEn',
          'confidence',
          'isMonospace',
        ],
      },
    },
  },
  required: [
    'detectedDocumentType',
    'documentTitleBn',
    'documentTitleEn',
    'summaryNameBn',
    'summaryNameEn',
    'primaryIdNumber',
    'warnings',
    'fields',
  ],
};

const SYSTEM_INSTRUCTION = `You are an expert OCR and structured data extraction engine specialized in Bangladeshi official identity documents:
1. Bangladesh Smart National ID Card (স্মার্ট জাতীয় পরিচয়পত্র - 10-digit NID)
2. Bangladesh Old / Paper Laminated National ID Card (জাতীয় পরিচয়পত্র - 13-digit or 17-digit NID/PIN)
3. Bangladesh Birth Registration Certificate (জন্ম নিবন্ধন সনদ / BDRIS - 17-digit Birth Registration Number, Bangla, English, or Bilingual)

Extraction Rules:
- Read EVERY visible detail carefully and accurately from all provided sides (front and/or back).
- NEVER fabricate or hallucinate any ID numbers, names, or dates. Only extract what is genuinely visible in the image(s).
- If the image is NOT an NID or Birth Registration Card, set detectedDocumentType to "unknown", explain the issue in warnings, and return an empty fields array.
- For every extracted field that has a visible value:
  - Always provide BOTH Bangla (valueBn) and English (valueEn).
  - If the card prints both Bangla and English for that field (e.g. Name on NID or Bilingual BDRIS), copy both exact printed values and set sourceBn="printed", sourceEn="printed".
  - If the card only prints Bangla (e.g. Father's Name, Mother's Name, or Address on NID, or a Bangla-only Birth Certificate), put the exact Bangla text in valueBn (sourceBn="printed") and provide a clean, accurate standard Bangladeshi English transliteration/translation in valueEn (sourceEn="transliterated"). For example: "মোঃ" -> "MD", "পিতা" -> Father's Name, "গ্রাম/রাস্তা" -> "Vill/Road", "ডাকঘর" -> "Post Office", "উপজেলা" -> "Upazila", "জেলা" -> "District".
  - If the card only prints English (e.g. Blood Group, Issue Date, or an English-only Birth Certificate), put the exact English text in valueEn (sourceEn="printed") and provide an accurate Bangla version in valueBn (sourceBn="transliterated").
  - For ID numbers, postal codes, and dates: valueEn MUST use standard ASCII digits (0-9), and valueBn MUST use Bengali numerals (০-৯) with Bengali month names when displaying dates (e.g. "15 Aug 1996" / "১৫ আগস্ট ১৯৯৬").
- For Smart NID back side: check the MRZ lines at the bottom if visible to verify English Name, Gender (M/F -> Male/Female & পুরুষ/মহিলা), Date of Birth, and NID number.
- For Address: extract "address_full" (complete address line) AND also break down any visible sub-parts into separate fields when clearly identifiable:
  - address_house_holding (বাসা/হোল্ডিং / House/Holding)
  - address_village_road (গ্রাম/রাস্তা / Village/Road)
  - address_post_office (ডাকঘর / Post Office)
  - address_postal_code (পোস্ট কোড / Postal Code)
  - address_upazila (উপজেলা/থানা / Upazila/Thana)
  - address_district (জেলা / District)
- Order fields logically:
  1. category "identity": full_name, nid_number or birth_reg_number, old_nid_or_pin (if visible), date_of_birth, gender, blood_group, birth_place, nationality
  2. category "family": father_name, father_nationality (if on birth cert), mother_name, mother_nationality (if on birth cert), spouse_name (if on old NID)
  3. category "address": address_full, address_house_holding, address_village_road, address_post_office, address_postal_code, address_upazila, address_district
  4. category "document": issuing_authority, registration_date, issue_date
- For each extracted field, assess OCR visual certainty and set "confidence":
  - "high": text is sharp, clearly legible, and unambiguous (or verified against MRZ).
  - "medium": slight blur, minor glare, small font, or transliterated spelling inference.
  - "low": blurry, faded ink, cropped edge, heavy glare, or uncertain characters that the user should verify.
- Omit fields that are completely absent from the document rather than outputting empty placeholders.`;

const DOC_TYPES = new Set(['nid_smart', 'nid_old', 'birth_certificate', 'unknown']);
const CATEGORIES = new Set(['identity', 'family', 'address', 'document']);
const SOURCES = new Set(['printed', 'transliterated', 'none']);
const CONFIDENCES = new Set(['high', 'medium', 'low']);

function str(value: unknown, max = 600): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function normalizeResult(parsed: Record<string, unknown>): ScannedDocumentResult {
  const rawFields = Array.isArray(parsed.fields) ? parsed.fields : [];
  const seenKeys = new Set<string>();
  const fields = rawFields
    .map((item, index) => {
      const f = (item ?? {}) as Record<string, unknown>;
      let key = str(f.key, 80) || `field_${index + 1}`;
      while (seenKeys.has(key)) key = `${key}_${index + 1}`;
      seenKeys.add(key);
      const category = str(f.category, 20).toLowerCase();
      const confidence = str(f.confidence, 12).toLowerCase();
      const sourceBn = str(f.sourceBn, 20).toLowerCase();
      const sourceEn = str(f.sourceEn, 20).toLowerCase();
      return {
        key,
        labelBn: str(f.labelBn, 120),
        labelEn: str(f.labelEn, 120),
        category: (CATEGORIES.has(category) ? category : 'identity') as 'identity',
        valueBn: str(f.valueBn),
        valueEn: str(f.valueEn),
        sourceBn: (SOURCES.has(sourceBn) ? sourceBn : 'none') as 'none',
        sourceEn: (SOURCES.has(sourceEn) ? sourceEn : 'none') as 'none',
        confidence: (CONFIDENCES.has(confidence) ? confidence : 'medium') as 'medium',
        isMonospace: Boolean(f.isMonospace),
      };
    })
    .filter((f) => f.valueBn !== '' || f.valueEn !== '');

  const type = str(parsed.detectedDocumentType, 30);
  return {
    detectedDocumentType: (DOC_TYPES.has(type) ? type : 'unknown') as 'unknown',
    documentTitleBn: str(parsed.documentTitleBn, 120) || 'শনাক্তকৃত ডকুমেন্ট',
    documentTitleEn: str(parsed.documentTitleEn, 120) || 'Scanned Document',
    summaryNameBn: str(parsed.summaryNameBn, 200),
    summaryNameEn: str(parsed.summaryNameEn, 200),
    primaryIdNumber: str(parsed.primaryIdNumber, 40),
    warnings: (Array.isArray(parsed.warnings) ? parsed.warnings : [])
      .map((w) => str(w, 300))
      .filter(Boolean)
      .slice(0, 12),
    fields,
  };
}

interface GeminiPart {
  text?: string;
  thought?: boolean;
}

interface GeminiResponse {
  candidates?: Array<{ content?: { parts?: GeminiPart[] }; finishReason?: string }>;
  promptFeedback?: { blockReason?: string };
}

export async function scanDocumentImages(
  images: ScanImageInput[],
  documentType: DocumentType,
  config: ScanConfig
): Promise<ScannedDocumentResult> {
  if (!images || images.length === 0 || images.length > 2) {
    throw new ScanError(400, 'Please provide 1 or 2 document images (front and/or back).');
  }
  const apiKey = config.apiKey?.trim();
  if (!apiKey) {
    console.error('GEMINI_API_KEY is not configured.');
    throw new ScanError(500, 'Scanner is not configured on the server (missing API key).');
  }
  const model = (config.model?.trim() || DEFAULT_MODEL).replace(/[^a-zA-Z0-9._-]/g, '');

  const parts: Array<Record<string, unknown>> = [];
  for (const img of images) {
    const parsed = parseDataUrl(img.dataUrl);
    parts.push({ text: `Document image (${img.side === 'back' ? 'Back Side' : 'Front Side'}):` });
    parts.push({ inlineData: { mimeType: parsed.mimeType, data: parsed.data } });
  }

  const hint =
    documentType === 'nid'
      ? 'User indicated this is a Bangladesh National ID (NID) Card.'
      : documentType === 'birth_certificate'
        ? 'User indicated this is a Bangladesh Birth Registration Certificate (জন্ম নিবন্ধন সনদ).'
        : 'Auto-detect whether this is a Bangladesh NID Card (Smart or Old) or Birth Registration Certificate.';
  parts.push({
    text: `${hint} Extract every visible field cleanly in both Bangla and English following the JSON schema.`,
  });

  const buildBody = (withThinking: boolean) =>
    JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
      contents: [{ role: 'user', parts }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: RESPONSE_SCHEMA,
        ...(withThinking ? { thinkingConfig: { thinkingLevel: 'LOW' } } : {}),
      },
    });

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const timeoutMs = config.timeoutMs ?? 60_000;

  const call = async (withThinking: boolean): Promise<Response> =>
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: buildBody(withThinking),
      signal: AbortSignal.timeout(timeoutMs),
    });

  let res: Response;
  try {
    res = await call(true);
    // Some models reject thinkingConfig: retry once without it.
    if (res.status === 400) {
      const detail = await res.text();
      if (/thinking/i.test(detail)) {
        res = await call(false);
      } else {
        console.error('Gemini 400:', detail.slice(0, 500));
        throw new ScanError(502, 'The scanning service rejected the request. Please try a clearer image.');
      }
    }
  } catch (err) {
    if (err instanceof ScanError) throw err;
    const timedOut = err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
    console.error('Gemini request failed:', err instanceof Error ? err.message : err);
    throw new ScanError(
      timedOut ? 504 : 502,
      timedOut
        ? 'The scan took too long. Please try again.'
        : 'Could not reach the scanning service. Please try again.'
    );
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    console.error(`Gemini HTTP ${res.status}:`, detail.slice(0, 500));
    if (res.status === 429) {
      throw new ScanError(429, 'The scanner is busy right now. Please wait a minute and try again.');
    }
    if (res.status === 401 || res.status === 403) {
      throw new ScanError(500, 'Scanner is not configured correctly on the server.');
    }
    throw new ScanError(502, 'The scanning service is unavailable. Please try again.');
  }

  const data = (await res.json()) as GeminiResponse;
  if (data.promptFeedback?.blockReason) {
    throw new ScanError(422, 'This image could not be processed. Please try a different photo.');
  }
  const text = (data.candidates?.[0]?.content?.parts ?? [])
    .filter((p) => !p.thought && typeof p.text === 'string')
    .map((p) => p.text)
    .join('')
    .trim();
  if (!text) {
    throw new ScanError(502, 'Empty response received from document scanner.');
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new ScanError(502, 'Failed to parse extracted document data. Please try a clearer image.');
  }
  return normalizeResult(parsed);
}
