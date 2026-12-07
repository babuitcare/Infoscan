import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  DocumentType,
  ScanImageInput,
  ScannedDocumentResult,
} from '../src/types/scanner.ts';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

let cachedClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets.'
    );
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } {
  const match = /^data:([a-zA-Z0-9/+.-]+);base64,([A-Za-z0-9+/=\r\n]+)$/.exec(
    dataUrl.trim()
  );
  if (!match) {
    throw new Error('Invalid image format. Please upload a valid JPEG, PNG, or WebP image.');
  }
  const mimeType = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    throw new Error(`Unsupported image type (${mimeType}). Use JPEG, PNG, or WebP.`);
  }
  const data = match[2].replace(/\s+/g, '');
  if (data.length > 14_000_000) {
    throw new Error('Image file is too large. Please upload an image under 10 MB.');
  }
  return { mimeType, data };
}

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    detectedDocumentType: {
      type: Type.STRING,
      description:
        "Must be one of: 'nid_smart', 'nid_old', 'birth_certificate', or 'unknown'.",
    },
    documentTitleBn: {
      type: Type.STRING,
      description: 'Short document type title in Bangla (e.g. স্মার্ট জাতীয় পরিচয়পত্র, জাতীয় পরিচয়পত্র, জন্ম নিবন্ধন সনদ).',
    },
    documentTitleEn: {
      type: Type.STRING,
      description: 'Short document type title in English (e.g. Smart National ID Card, National ID Card, Birth Registration Certificate).',
    },
    summaryNameBn: {
      type: Type.STRING,
      description: "Holder's full name in Bangla.",
    },
    summaryNameEn: {
      type: Type.STRING,
      description: "Holder's full name in English.",
    },
    primaryIdNumber: {
      type: Type.STRING,
      description: 'Primary NID or 17-digit Birth Registration Number in English digits.',
    },
    warnings: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Any legibility, glare, missing back-side, or verification warnings.',
    },
    fields: {
      type: Type.ARRAY,
      description: 'Ordered list of all extracted fields from the document.',
      items: {
        type: Type.OBJECT,
        properties: {
          key: {
            type: Type.STRING,
            description: 'Stable snake_case identifier like full_name, nid_number, birth_reg_number, father_name, mother_name, spouse_name, date_of_birth, gender, blood_group, birth_place, nationality, issue_date, registration_date, address_full, address_house_holding, address_village_road, address_post_office, address_postal_code, address_upazila, address_district, issuing_authority, old_nid_or_pin.',
          },
          labelBn: {
            type: Type.STRING,
            description: 'Human-readable field label in Bangla.',
          },
          labelEn: {
            type: Type.STRING,
            description: 'Human-readable field label in English.',
          },
          category: {
            type: Type.STRING,
            description: "One of: 'identity', 'family', 'address', 'document'.",
          },
          valueBn: {
            type: Type.STRING,
            description: 'Field value in Bangla script (and Bengali numerals for numbers/dates).',
          },
          valueEn: {
            type: Type.STRING,
            description: 'Field value in English script (and ASCII digits for numbers/dates).',
          },
          sourceBn: {
            type: Type.STRING,
            description: "'printed' if directly printed in Bangla on the card, 'transliterated' if translated/transliterated from English, 'none' if unavailable.",
          },
          sourceEn: {
            type: Type.STRING,
            description: "'printed' if directly printed in English on the card, 'transliterated' if translated/transliterated from Bangla, 'none' if unavailable.",
          },
          confidence: {
            type: Type.STRING,
            description:
              "OCR certainty level based on image legibility: 'high', 'medium', or 'low'.",
          },
          isMonospace: {
            type: Type.BOOLEAN,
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
- Low-Quality / Degraded Image Recovery Rules:
  - Photos may be low-resolution, WhatsApp-compressed, blurry, dimly lit, skewed/angled, rotated, or contain background clutter (desk, hand, fabric) or plastic lamination glare.
  - Carefully locate the NID or Birth Registration card inside the frame even if uncropped, tilted, or partially shadowed.
  - Cross-verify ambiguous digits and characters across fields whenever possible:
    - If back-side MRZ lines ("I<BGD...") are visible, cross-check English Name, Gender, Date of Birth, and NID number against them.
    - For 17-digit Old NID/PIN and 17-digit Birth Registration Numbers, remember they normally start with the 4-digit Birth Year matching date_of_birth — use this consistency check to disambiguate blurry digits (e.g. 1 vs 7, 3 vs 8, 5 vs 6, 0 vs 8).
    - Use standard Bangladeshi administrative context (মোঃ, মোসাঃ, পিতা, মাতা, গ্রাম/রাস্তা, ডাকঘর, উপজেলা, জেলা) to accurately resolve slightly faded Bengali diacritics and conjuncts without inventing unseen names or numbers.
  - Only return detectedDocumentType="unknown" when the image clearly does NOT depict a Bangladesh NID or Birth Registration Certificate. If it IS a valid card despite poor quality, extract every readable field and assign confidence="low" or "medium" on uncertain characters plus a brief warning.
- Omit fields that are completely absent from the document rather than outputting empty placeholders.`;

export async function scanDocumentImages(
  images: ScanImageInput[],
  documentType: DocumentType
): Promise<ScannedDocumentResult> {
  if (!images || images.length === 0 || images.length > 3) {
    throw new Error('Please provide 1 to 3 document images.');
  }

  const parts: Array<
    | { inlineData: { mimeType: string; data: string } }
    | { text: string }
  > = [];

  for (const img of images) {
    const parsed = parseDataUrl(img.dataUrl);
    const sideLabel =
      img.side === 'back'
        ? 'Back Side'
        : img.side === 'enhanced'
          ? 'Enhanced High-Contrast Sharpened Companion View of the Same Document (use alongside the original image to decipher faint, blurry, or shadowed characters)'
          : 'Front Side';
    parts.push({
      text: `Document image (${sideLabel}):`,
    });
    parts.push({
      inlineData: {
        mimeType: parsed.mimeType,
        data: parsed.data,
      },
    });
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

  const ai = getGeminiClient();

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: { parts },
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: 'application/json',
      responseSchema: RESPONSE_SCHEMA,
      thinkingConfig: {
        thinkingLevel: ThinkingLevel.MEDIUM,
      },
    },
  });

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error('Empty response received from document scanner.');
  }

  let parsedResult: ScannedDocumentResult;
  try {
    parsedResult = JSON.parse(rawText) as ScannedDocumentResult;
  } catch {
    throw new Error('Failed to parse extracted document data. Please try a clearer image.');
  }

  // Filter out completely empty fields and normalize confidence values
  const cleanedFields = (parsedResult.fields || [])
    .filter(
      (f) => (f.valueBn && f.valueBn.trim() !== '') || (f.valueEn && f.valueEn.trim() !== '')
    )
    .map((f) => {
      const rawConf = typeof f.confidence === 'string' ? f.confidence.toLowerCase().trim() : '';
      const confidence: 'high' | 'medium' | 'low' =
        rawConf === 'high' || rawConf === 'medium' || rawConf === 'low'
          ? rawConf
          : 'medium';
      return {
        ...f,
        confidence,
      };
    });

  return {
    detectedDocumentType: parsedResult.detectedDocumentType || 'unknown',
    documentTitleBn: parsedResult.documentTitleBn || 'শনাক্তকৃত ডকুমেন্ট',
    documentTitleEn: parsedResult.documentTitleEn || 'Scanned Document',
    summaryNameBn: parsedResult.summaryNameBn || '',
    summaryNameEn: parsedResult.summaryNameEn || '',
    primaryIdNumber: parsedResult.primaryIdNumber || '',
    warnings: Array.isArray(parsedResult.warnings) ? parsedResult.warnings : [],
    fields: cleanedFields,
  };
}


// ---------------------------------------------------------------------------
// Vercel Function entry: POST /api/scan
// (This file embeds server/scanService.ts so the function is self-contained.)
// ---------------------------------------------------------------------------
const ALLOWED_DOC_TYPES = new Set<DocumentType>(['auto', 'nid', 'birth_certificate']);
const ALLOWED_SIDES = new Set(['front', 'back', 'enhanced']);

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

export async function POST(request: Request): Promise<Response> {
  try {
    let body: { images?: unknown; documentType?: unknown } = {};
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return jsonResponse({ error: 'Invalid request.' }, 400);
    }

    const rawImages = Array.isArray(body.images) ? body.images : [];
    const images: ScanImageInput[] = rawImages
      .filter(
        (item: unknown): item is ScanImageInput =>
          Boolean(item) &&
          typeof (item as ScanImageInput).dataUrl === 'string' &&
          ALLOWED_SIDES.has((item as ScanImageInput).side)
      )
      .slice(0, 3);

    if (images.length === 0) {
      return jsonResponse({ error: 'Please upload at least one card image (Front or Back).' }, 400);
    }

    const rawDocType = body.documentType;
    const documentType: DocumentType =
      typeof rawDocType === 'string' && ALLOWED_DOC_TYPES.has(rawDocType as DocumentType)
        ? (rawDocType as DocumentType)
        : 'auto';

    const result = await scanDocumentImages(images, documentType);
    return jsonResponse({ result });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'Failed to scan document. Please try again with a clearer image.';
    const status = message.includes('GEMINI_API_KEY')
      ? 500
      : message.includes('Invalid image') ||
          message.includes('Unsupported image') ||
          message.includes('too large') ||
          message.includes('Please provide')
        ? 400
        : 502;
    return jsonResponse({ error: message }, status);
  }
}
