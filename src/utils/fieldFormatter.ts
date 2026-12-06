import type { ExtractedField } from '../types/scanner';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toEnglishDigits(input: string): string {
  return input.replace(/[০-৯]/g, (ch) => {
    const idx = BN_DIGITS.indexOf(ch);
    return idx >= 0 ? String(idx) : ch;
  });
}

export function toBanglaDigits(input: string): string {
  return input.replace(/[0-9]/g, (ch) => BN_DIGITS[Number(ch)] ?? ch);
}

const MONTH_MAP: Record<string, number> = {
  jan: 1,
  january: 1,
  'জানুয়ারি': 1,
  'জানুয়ারি': 1,
  'জানুয়ারী': 1,
  'জানু': 1,
  feb: 2,
  february: 2,
  'ফেব্রুয়ারি': 2,
  'ফেব্রুয়ারি': 2,
  'ফেব্রুয়ারী': 2,
  'ফেব': 2,
  mar: 3,
  march: 3,
  'মার্চ': 3,
  apr: 4,
  april: 4,
  'এপ্রিল': 4,
  may: 5,
  'মে': 5,
  jun: 6,
  june: 6,
  'জুন': 6,
  jul: 7,
  july: 7,
  'জুলাই': 7,
  aug: 8,
  august: 8,
  'আগস্ট': 8,
  'আগষ্ট': 8,
  'অগাস্ট': 8,
  sep: 9,
  sept: 9,
  september: 9,
  'সেপ্টেম্বর': 9,
  oct: 10,
  october: 10,
  'অক্টোবর': 10,
  nov: 11,
  november: 11,
  'নভেম্বর': 11,
  dec: 12,
  december: 12,
  'ডিসেম্বর': 12,
};

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function isValidDateParts(day: number, month: number, year: number): boolean {
  return (
    Number.isInteger(day) &&
    Number.isInteger(month) &&
    Number.isInteger(year) &&
    day >= 1 &&
    day <= 31 &&
    month >= 1 &&
    month <= 12 &&
    year >= 1900 &&
    year <= 2100
  );
}

export function formatDateToDDMMYYYY(raw: string, script: 'bn' | 'en'): string | null {
  const normalized = toEnglishDigits(raw).trim();
  if (!normalized) return null;

  let day: number | null = null;
  let month: number | null = null;
  let year: number | null = null;

  // 1. YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(normalized);
  if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  }

  // 2. DD-MM-YYYY or DD/MM/YYYY or DD.MM.YYYY
  if (day === null) {
    const dmyMatch = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(normalized);
    if (dmyMatch) {
      day = Number(dmyMatch[1]);
      month = Number(dmyMatch[2]);
      year = Number(dmyMatch[3]);
    }
  }

  // 3. DD Month YYYY (e.g. "15 Aug 1996", "১৫ আগস্ট ১৯৯৬")
  if (day === null) {
    const textDmy = /^(\d{1,2})[\s,.-]+([^\s\d,.-]+)[\s,.-]+(\d{4})$/.exec(normalized);
    if (textDmy) {
      const m = MONTH_MAP[textDmy[2].toLowerCase()];
      if (m) {
        day = Number(textDmy[1]);
        month = m;
        year = Number(textDmy[3]);
      }
    }
  }

  // 4. Month DD, YYYY (e.g. "August 15, 1996")
  if (day === null) {
    const textMdy = /^([^\s\d,.-]+)[\s,.-]+(\d{1,2})[\s,.-]+(\d{4})$/.exec(normalized);
    if (textMdy) {
      const m = MONTH_MAP[textMdy[1].toLowerCase()];
      if (m) {
        month = m;
        day = Number(textMdy[2]);
        year = Number(textMdy[3]);
      }
    }
  }

  if (day === null || month === null || year === null || !isValidDateParts(day, month, year)) {
    return null;
  }

  const formattedEn = `${pad2(day)}/${pad2(month)}/${year}`;
  return script === 'bn' ? toBanglaDigits(formattedEn) : formattedEn;
}

export function formatIdNumber(raw: string, script: 'bn' | 'en'): string | null {
  const digitsOnly = toEnglishDigits(raw).replace(/[\s-]+/g, '');
  if (!/^\d{8,20}$/.test(digitsOnly)) {
    return null;
  }

  let formattedEn: string;
  if (digitsOnly.length === 10) {
    // Bangladesh Smart NID standard: XXX XXX XXXX
    formattedEn = `${digitsOnly.slice(0, 3)} ${digitsOnly.slice(3, 6)} ${digitsOnly.slice(6)}`;
  } else if (digitsOnly.length === 13) {
    // 13-digit Old NID: XXXX-XXX-XXXXXX
    formattedEn = `${digitsOnly.slice(0, 4)}-${digitsOnly.slice(4, 7)}-${digitsOnly.slice(7)}`;
  } else if (digitsOnly.length === 17) {
    // 17-digit Old NID / Birth Registration Number: XXXX-XXXX-XXXX-XXXXX
    formattedEn = `${digitsOnly.slice(0, 4)}-${digitsOnly.slice(4, 8)}-${digitsOnly.slice(8, 12)}-${digitsOnly.slice(12)}`;
  } else {
    formattedEn = digitsOnly.replace(/(.{4})/g, '$1 ').trim();
  }

  return script === 'bn' ? toBanglaDigits(formattedEn) : formattedEn;
}

const DATE_FIELD_KEYS = new Set([
  'date_of_birth',
  'issue_date',
  'registration_date',
]);

const ID_FIELD_KEYS = new Set([
  'nid_number',
  'birth_reg_number',
  'old_nid_or_pin',
  'pin_or_old_nid',
]);

export function formatExtractedField(
  field: ExtractedField,
  enabled: boolean
): ExtractedField {
  if (!enabled) return field;

  if (DATE_FIELD_KEYS.has(field.key)) {
    const nextEn = field.valueEn
      ? formatDateToDDMMYYYY(field.valueEn, 'en') ??
        (field.valueBn ? formatDateToDDMMYYYY(field.valueBn, 'en') : null) ??
        field.valueEn
      : field.valueEn;
    const nextBn = field.valueBn
      ? formatDateToDDMMYYYY(field.valueBn, 'bn') ??
        (field.valueEn ? formatDateToDDMMYYYY(field.valueEn, 'bn') : null) ??
        field.valueBn
      : field.valueBn;

    return {
      ...field,
      valueEn: nextEn,
      valueBn: nextBn,
    };
  }

  if (ID_FIELD_KEYS.has(field.key)) {
    const nextEn = field.valueEn
      ? formatIdNumber(field.valueEn, 'en') ?? field.valueEn
      : field.valueEn;
    const nextBn = field.valueBn
      ? formatIdNumber(field.valueBn, 'bn') ?? field.valueBn
      : field.valueBn;

    return {
      ...field,
      valueEn: nextEn,
      valueBn: nextBn,
    };
  }

  return field;
}
