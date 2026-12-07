import type { ExtractedField, ScannedDocumentResult } from '../types/scanner';

const MAX_DIMENSION = 2200;
const MIN_OCR_TARGET = 1400;

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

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

  // Upscale small/low-res images (e.g. compressed WhatsApp forwards) for sharper OCR
  const longest = Math.max(width, height);
  if (longest > MAX_DIMENSION) {
    const scale = MAX_DIMENSION / longest;
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  } else if (longest > 0 && longest < MIN_OCR_TARGET) {
    const scale = Math.min(2.2, MIN_OCR_TARGET / longest);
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
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', 0.94);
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

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((degrees * Math.PI) / 180);
  ctx.drawImage(img, -w / 2, -h / 2);
  return canvas.toDataURL('image/jpeg', 0.94);
}

/**
 * Automatically detects the bounding box of an ID card / document inside a photo
 * using multi-feature edge magnitude + border background separation.
 */
export async function detectDocumentBounds(dataUrl: string): Promise<CropRect> {
  try {
    const img = await loadImage(dataUrl);
    const naturalW = img.naturalWidth || img.width;
    const naturalH = img.naturalHeight || img.height;
    if (!naturalW || !naturalH) {
      return { x: 0.04, y: 0.04, width: 0.92, height: 0.92 };
    }

    const maxSample = 280;
    const scale = Math.min(1, maxSample / Math.max(naturalW, naturalH));
    const w = Math.max(32, Math.round(naturalW * scale));
    const h = Math.max(32, Math.round(naturalH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      return { x: 0.04, y: 0.04, width: 0.92, height: 0.92 };
    }
    ctx.drawImage(img, 0, 0, w, h);
    const { data } = ctx.getImageData(0, 0, w, h);

    // Sample outer border pixels to estimate table/background color
    let bgR = 0;
    let bgG = 0;
    let bgB = 0;
    let bgCount = 0;
    const margin = Math.max(2, Math.round(Math.min(w, h) * 0.03));

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (x < margin || x >= w - margin || y < margin || y >= h - margin) {
          const idx = (y * w + x) * 4;
          bgR += data[idx];
          bgG += data[idx + 1];
          bgB += data[idx + 2];
          bgCount++;
        }
      }
    }

    bgR /= Math.max(1, bgCount);
    bgG /= Math.max(1, bgCount);
    bgB /= Math.max(1, bgCount);

    const rowScores = new Float32Array(h);
    const colScores = new Float32Array(w);

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = (y * w + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];

        const idxRight = (y * w + (x + 1)) * 4;
        const idxDown = ((y + 1) * w + x) * 4;

        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const lumRight =
          0.299 * data[idxRight] + 0.587 * data[idxRight + 1] + 0.114 * data[idxRight + 2];
        const lumDown =
          0.299 * data[idxDown] + 0.587 * data[idxDown + 1] + 0.114 * data[idxDown + 2];

        const edge = Math.abs(lum - lumRight) + Math.abs(lum - lumDown);
        const bgDiff =
          (Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB)) / 3;

        // Weight sharp document text/edges and distinct card surface over flat background
        const score = edge * 1.35 + (bgDiff > 22 ? bgDiff * 0.75 : 0);
        rowScores[y] += score;
        colScores[x] += score;
      }
    }

    for (let y = 0; y < h; y++) rowScores[y] /= w;
    for (let x = 0; x < w; x++) colScores[x] /= h;

    const findSpan = (scores: Float32Array, len: number): [number, number] => {
      let maxVal = 0;
      let sum = 0;
      for (let i = 0; i < len; i++) {
        if (scores[i] > maxVal) maxVal = scores[i];
        sum += scores[i];
      }
      const mean = sum / len;
      const threshold = Math.max(mean * 0.52, maxVal * 0.18);

      let start = 0;
      while (start < len - 1 && scores[start] < threshold) start++;
      let end = len - 1;
      while (end > start && scores[end] < threshold) end--;

      return [start, end];
    };

    const [y0, y1] = findSpan(rowScores, h);
    const [x0, x1] = findSpan(colScores, w);

    const pad = 0.025;
    let nx = Math.max(0, x0 / w - pad);
    let ny = Math.max(0, y0 / h - pad);
    let nw = Math.min(1 - nx, (x1 - x0) / w + pad * 2);
    let nh = Math.min(1 - ny, (y1 - y0) / h + pad * 2);

    // Guard against degenerate tiny crops
    if (nw < 0.25 || nh < 0.22) {
      nx = 0.04;
      ny = 0.04;
      nw = 0.92;
      nh = 0.92;
    }

    return {
      x: Number(nx.toFixed(4)),
      y: Number(ny.toFixed(4)),
      width: Number(nw.toFixed(4)),
      height: Number(nh.toFixed(4)),
    };
  } catch {
    return { x: 0.04, y: 0.04, width: 0.92, height: 0.92 };
  }
}

export interface ImageQualityReport {
  isLowQuality: boolean;
  reasonBn: string;
  reasonEn: string;
}

/**
 * Inspects resolution, brightness, contrast span, and edge sharpness
 * to detect blurry, dark, or low-resolution document uploads.
 */
export async function assessImageQuality(
  dataUrl: string
): Promise<ImageQualityReport> {
  try {
    const img = await loadImage(dataUrl);
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;

    const maxSample = 220;
    const scale = Math.min(1, maxSample / Math.max(natW, natH));
    const w = Math.max(24, Math.round(natW * scale));
    const h = Math.max(24, Math.round(natH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      return { isLowQuality: false, reasonBn: '', reasonEn: '' };
    }
    ctx.drawImage(img, 0, 0, w, h);
    const { data } = ctx.getImageData(0, 0, w, h);

    const hist = new Uint32Array(256);
    let sumLuma = 0;
    let edgeSum = 0;
    const total = w * h;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const luma = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
        const bin = Math.min(255, Math.max(0, Math.round(luma)));
        hist[bin]++;
        sumLuma += luma;

        if (x < w - 1 && y < h - 1) {
          const rIdx = (y * w + x + 1) * 4;
          const dIdx = ((y + 1) * w + x) * 4;
          const lR = 0.299 * data[rIdx] + 0.587 * data[rIdx + 1] + 0.114 * data[rIdx + 2];
          const lD = 0.299 * data[dIdx] + 0.587 * data[dIdx + 1] + 0.114 * data[dIdx + 2];
          edgeSum += Math.abs(luma - lR) + Math.abs(luma - lD);
        }
      }
    }

    const meanLuma = sumLuma / total;
    const avgEdge = edgeSum / total;

    let lowClip = 0;
    let highClip = 255;
    let acc = 0;
    for (let v = 0; v < 256; v++) {
      acc += hist[v];
      if (acc >= total * 0.03) {
        lowClip = v;
        break;
      }
    }
    acc = 0;
    for (let v = 0; v < 256; v++) {
      acc += hist[v];
      if (acc >= total * 0.97) {
        highClip = v;
        break;
      }
    }

    const contrastSpan = highClip - lowClip;

    if (meanLuma < 82) {
      return {
        isLowQuality: true,
        reasonBn: 'ছবিটি কিছুটা অন্ধকার — অটো ক্লিয়ার বুস্ট সক্রিয় থাকবে',
        reasonEn: 'Dark / low-light image — Auto Clarity Boost active',
      };
    }
    if (contrastSpan < 105) {
      return {
        isLowQuality: true,
        reasonBn: 'কনট্রাস্ট কম — স্ক্যানের সময় অটো হাই-কনট্রাস্ট বুস্ট যুক্ত হবে',
        reasonEn: 'Low contrast detected — High-Contrast OCR assist active',
      };
    }
    if (avgEdge < 14 || Math.min(natW, natH) < 700) {
      return {
        isLowQuality: true,
        reasonBn: 'লো-রেজোলিউশন / ঝাপসা ছবি — ডুয়াল-ভিউ শার্প ওসিআর সক্রিয়',
        reasonEn: 'Soft / low-res photo — Dual-view sharp OCR active',
      };
    }

    return { isLowQuality: false, reasonBn: '', reasonEn: '' };
  } catch {
    return { isLowQuality: false, reasonBn: '', reasonEn: '' };
  }
}

/**
 * Enhances blurry, dark, shadowed, or low-contrast images using adaptive shadow
 * gamma lift, percentile contrast stretching, and 3x3 unsharp mask sharpening.
 */
export async function enhanceLowQualityImage(dataUrl: string): Promise<string> {
  const img = await loadImage(dataUrl);
  let w = img.naturalWidth || img.width;
  let h = img.naturalHeight || img.height;

  const longest = Math.max(w, h);
  if (longest > 0 && longest < MIN_OCR_TARGET) {
    const scale = Math.min(2.4, MIN_OCR_TARGET / longest);
    w = Math.round(w * scale);
    h = Math.round(h * scale);
  } else if (longest > MAX_DIMENSION) {
    const scale = MAX_DIMENSION / longest;
    w = Math.round(w * scale);
    h = Math.round(h * scale);
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return dataUrl;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);

  const imageData = ctx.getImageData(0, 0, w, h);
  const src = imageData.data;

  const hist = new Uint32Array(256);
  const totalPixels = w * h;
  let sumLuma = 0;

  for (let i = 0; i < src.length; i += 4) {
    const luma = 0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2];
    sumLuma += luma;
    hist[Math.min(255, Math.max(0, Math.round(luma)))]++;
  }

  const meanLuma = sumLuma / Math.max(1, totalPixels);
  const gamma = meanLuma < 95 ? 0.78 : meanLuma < 125 ? 0.88 : 1;

  let lowClip = 0;
  let highClip = 255;
  let acc = 0;
  const lowTarget = totalPixels * 0.015;
  const highTarget = totalPixels * 0.985;

  for (let v = 0; v < 256; v++) {
    acc += hist[v];
    if (acc >= lowTarget) {
      lowClip = v;
      break;
    }
  }
  acc = 0;
  for (let v = 0; v < 256; v++) {
    acc += hist[v];
    if (acc >= highTarget) {
      highClip = v;
      break;
    }
  }

  const span = Math.max(24, highClip - lowClip);
  const stretched = new Uint8ClampedArray(src.length);

  for (let i = 0; i < src.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      let val = ((src[i + c] - lowClip) * 255) / span;
      val = Math.min(255, Math.max(0, val));
      if (gamma !== 1) {
        val = Math.pow(val / 255, gamma) * 255;
      }
      stretched[i + c] = Math.round(val);
    }
    stretched[i + 3] = 255;
  }

  // 3x3 unsharp mask sharpening for Bengali vowel diacritics & digits
  const out = new Uint8ClampedArray(src.length);
  const sharpAmount = 0.7;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      if (x === 0 || x === w - 1 || y === 0 || y === h - 1) {
        out[idx] = stretched[idx];
        out[idx + 1] = stretched[idx + 1];
        out[idx + 2] = stretched[idx + 2];
        out[idx + 3] = 255;
        continue;
      }

      const up = ((y - 1) * w + x) * 4;
      const down = ((y + 1) * w + x) * 4;
      const left = (y * w + (x - 1)) * 4;
      const right = (y * w + (x + 1)) * 4;

      for (let c = 0; c < 3; c++) {
        const blur =
          (stretched[up + c] +
            stretched[down + c] +
            stretched[left + c] +
            stretched[right + c] +
            stretched[idx + c]) /
          5;
        const val = stretched[idx + c] + sharpAmount * (stretched[idx + c] - blur);
        out[idx + c] = Math.min(255, Math.max(0, Math.round(val)));
      }
      out[idx + 3] = 255;
    }
  }

  imageData.data.set(out);
  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL('image/jpeg', 0.95);
}

/**
 * Generates a crisp high-contrast monochrome OCR companion image
 * sent alongside low-quality photos to help Gemini decipher faint ink & glare.
 */
export async function createOcrHighContrastVariant(
  dataUrl: string
): Promise<string> {
  const enhancedColor = await enhanceLowQualityImage(dataUrl);
  const img = await loadImage(enhancedColor);
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return enhancedColor;

  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const d = imageData.data;

  // Luminance-based contrast curve (S-curve) to separate dark ink from colored/hologram card backgrounds
  for (let i = 0; i < d.length; i += 4) {
    const luma = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    const norm = luma / 255;
    const boosted =
      norm < 0.5
        ? 0.5 * Math.pow(2 * norm, 1.32)
        : 1 - 0.5 * Math.pow(2 * (1 - norm), 1.32);
    const v = Math.min(255, Math.max(0, Math.round(boosted * 255)));
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL('image/jpeg', 0.92);
}

export async function cropImageDataUrl(
  dataUrl: string,
  crop: CropRect,
  options?: { enhance?: boolean }
): Promise<string> {
  const img = await loadImage(dataUrl);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;

  const sx = Math.max(0, Math.round(crop.x * srcW));
  const sy = Math.max(0, Math.round(crop.y * srcH));
  const sw = Math.max(16, Math.min(srcW - sx, Math.round(crop.width * srcW)));
  const sh = Math.max(16, Math.min(srcH - sy, Math.round(crop.height * srcH)));

  let outW = sw;
  let outH = sh;
  const longest = Math.max(outW, outH);
  if (longest < MIN_OCR_TARGET) {
    const scale = Math.min(2.4, MIN_OCR_TARGET / longest);
    outW = Math.round(outW * scale);
    outH = Math.round(outH * scale);
  } else if (longest > MAX_DIMENSION) {
    const scale = MAX_DIMENSION / longest;
    outW = Math.round(outW * scale);
    outH = Math.round(outH * scale);
  }

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, outW, outH);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);

  const croppedUrl = canvas.toDataURL('image/jpeg', 0.94);
  if (options?.enhance) {
    return enhanceLowQualityImage(croppedUrl);
  }
  return croppedUrl;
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
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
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
    `FN:${fullName}`,
    address ? `ADR;TYPE=HOME:;;${address.replace(/\n/g, ', ')};;;;Bangladesh` : '',
    noteParts.length > 0 ? `NOTE:${noteParts.join(' | ')}` : '',
    'END:VCARD',
  ]
    .filter(Boolean)
    .join('\r\n');
}
