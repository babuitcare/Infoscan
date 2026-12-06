import type { ExtractedField, ScannedDocumentResult } from '../types/scanner';

const MAX_DIMENSION = 2000;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read file'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Invalid or corrupted image file'));
    img.src = src;
  });
}

export async function processImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file (JPG, PNG, or WebP).');
  }
  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawDataUrl);

  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;

  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    const scale = MAX_DIMENSION / Math.max(width, height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return rawDataUrl;
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', 0.92);
}

export async function rotateImageDataUrl(
  dataUrl: string,
  degrees: 90 | -90
): Promise<string> {
  const img = await loadImage(dataUrl);
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;

  const canvas = document.createElement('canvas');
  canvas.width = h;
  canvas.height = w;
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;

  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((degrees * Math.PI) / 180);
  ctx.drawImage(img, -w / 2, -h / 2);
  return canvas.toDataURL('image/jpeg', 0.92);
}

export async function makeThumbnailDataUrl(dataUrl: string): Promise<string> {
  try {
    const img = await loadImage(dataUrl);
    const maxW = 180;
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const scale = Math.min(1, maxW / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.7);
  } catch {
    return '';
  }
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function formatFieldsAsText(
  result: ScannedDocumentResult,
  fields: ExtractedField[],
  mode: 'both' | 'bn' | 'en'
): string {
  const header =
    mode === 'bn'
      ? `${result.documentTitleBn}`
      : mode === 'en'
        ? `${result.documentTitleEn}`
        : `${result.documentTitleEn} (${result.documentTitleBn})`;

  const lines = fields.map((f) => {
    if (mode === 'bn') {
      return `${f.labelBn}: ${f.valueBn || f.valueEn}`;
    }
    if (mode === 'en') {
      return `${f.labelEn}: ${f.valueEn || f.valueBn}`;
    }
    const bn = f.valueBn ? `বাংলা: ${f.valueBn}` : '';
    const en = f.valueEn ? `EN: ${f.valueEn}` : '';
    return `${f.labelEn} / ${f.labelBn}\n  ${[bn, en].filter(Boolean).join(' | ')}`;
  });

  return [header, '─'.repeat(32), ...lines].join('\n');
}

function escapeCsvCell(value: string): string {
  // Neutralise spreadsheet formula injection (=, +, -, @, tab, CR at the start)
  const guarded = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  const safe = guarded.replace(/"/g, '""');
  return `"${safe}"`;
}

function escapeVcardText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function formatFieldsAsCsv(fields: ExtractedField[]): string {
  const header = ['Field Key', 'Label (Bangla)', 'Label (English)', 'Value (Bangla)', 'Value (English)']
    .map(escapeCsvCell)
    .join(',');
  const rows = fields.map((f) =>
    [f.key, f.labelBn, f.labelEn, f.valueBn, f.valueEn].map(escapeCsvCell).join(',')
  );
  return `\uFEFF${[header, ...rows].join('\n')}`;
}

export function formatFieldsAsVcard(result: ScannedDocumentResult): string {
  const findVal = (key: string) => {
    const f = result.fields.find((item) => item.key === key);
    return f?.valueEn || f?.valueBn || '';
  };

  const fullName = result.summaryNameEn || result.summaryNameBn || findVal('full_name') || 'Citizen Record';
  const address = findVal('address_full');
  const dob = findVal('date_of_birth');
  const father = findVal('father_name');
  const mother = findVal('mother_name');
  const blood = findVal('blood_group');
  const idNum = result.primaryIdNumber || findVal('nid_number') || findVal('birth_reg_number');

  const noteParts = [
    idNum ? `ID: ${idNum}` : '',
    dob ? `DOB: ${dob}` : '',
    father ? `Father: ${father}` : '',
    mother ? `Mother: ${mother}` : '',
    blood ? `Blood Group: ${blood}` : '',
  ].filter(Boolean);

  return [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${escapeVcardText(fullName)}`,
    address ? `ADR;TYPE=HOME:;;${escapeVcardText(address)};;;;Bangladesh` : '',
    noteParts.length > 0 ? `NOTE:${escapeVcardText(noteParts.join(' | '))}` : '',
    'END:VCARD',
  ]
    .filter(Boolean)
    .join('\r\n');
}

