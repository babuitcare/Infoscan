import { useEffect, useMemo, useState } from 'react';
import { Calendar, Check, Copy, Hash, MapPin, ShieldCheck } from 'lucide-react';
import { UI_STRINGS } from '../i18n/strings';
import type { ScannedDocumentResult, UiLang } from '../types/scanner';
import {
  formatDateToDDMMYYYY,
  formatIdNumber,
  toBanglaDigits,
  toEnglishDigits,
} from '../utils/fieldFormatter';
import { copyToClipboard } from '../utils/imageUtils';

interface ToolsViewProps {
  lang: UiLang;
  activeResult: ScannedDocumentResult | null;
}

function getFieldVal(
  result: ScannedDocumentResult | null,
  key: string,
  side: 'bn' | 'en'
): string {
  const f = result?.fields.find((item) => item.key === key);
  if (!f) return '';
  return side === 'bn' ? f.valueBn : f.valueEn;
}

function parseIsoFromResult(result: ScannedDocumentResult | null): string {
  const raw =
    getFieldVal(result, 'date_of_birth', 'en') ||
    getFieldVal(result, 'date_of_birth', 'bn');
  if (!raw) return '';
  const dmy = formatDateToDDMMYYYY(raw, 'en');
  if (!dmy) return '';
  const [dd, mm, yyyy] = dmy.split('/');
  return `${yyyy}-${mm}-${dd}`;
}

export function ToolsView({ lang, activeResult }: ToolsViewProps) {
  const t = UI_STRINGS[lang];
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // 1. NID / BDRIS Analyzer & 13->17 Converter
  const [idInput, setIdInput] = useState('');
  const [birthYearInput, setBirthYearInput] = useState('');

  // 2. Age Calculator
  const [dobIso, setDobIso] = useState('');

  // 3. Digit Converter
  const [digitSource, setDigitSource] = useState('');

  // 4. Address Assembler
  const [addrLang, setAddrLang] = useState<'bn' | 'en'>(lang);
  const [addrHouse, setAddrHouse] = useState('');
  const [addrVillage, setAddrVillage] = useState('');
  const [addrPostOffice, setAddrPostOffice] = useState('');
  const [addrPostalCode, setAddrPostalCode] = useState('');
  const [addrUpazila, setAddrUpazila] = useState('');
  const [addrDistrict, setAddrDistrict] = useState('');

  // Sync from latest scanned card whenever activeResult updates
  useEffect(() => {
    if (!activeResult) return;
    const rawId =
      activeResult.primaryIdNumber ||
      getFieldVal(activeResult, 'nid_number', 'en') ||
      getFieldVal(activeResult, 'birth_reg_number', 'en');
    if (rawId) setIdInput(rawId);

    const parsedDob = parseIsoFromResult(activeResult);
    if (parsedDob) {
      setDobIso(parsedDob);
      setBirthYearInput(parsedDob.slice(0, 4));
    }

    setAddrHouse(getFieldVal(activeResult, 'address_house_holding', addrLang));
    setAddrVillage(getFieldVal(activeResult, 'address_village_road', addrLang));
    setAddrPostOffice(getFieldVal(activeResult, 'address_post_office', addrLang));
    setAddrPostalCode(getFieldVal(activeResult, 'address_postal_code', addrLang));
    setAddrUpazila(getFieldVal(activeResult, 'address_upazila', addrLang));
    setAddrDistrict(getFieldVal(activeResult, 'address_district', addrLang));
  }, [activeResult, addrLang]);

  const handleCopy = async (id: string, text: string) => {
    if (!text.trim()) return;
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1600);
    }
  };

  // ID Analysis
  const idAnalysis = useMemo(() => {
    const digits = toEnglishDigits(idInput).replace(/\D/g, '');
    if (!digits) return null;

    const len = digits.length;
    let typeLabel = '';
    let valid = false;
    let embeddedYear: string | null = null;
    let converted17: string | null = null;

    if (len === 10) {
      valid = true;
      typeLabel =
        lang === 'bn'
          ? 'স্মার্ট জাতীয় পরিচয়পত্র (১০ ডিজিট)'
          : 'Smart NID Number (10 digits)';
    } else if (len === 13) {
      valid = true;
      typeLabel =
        lang === 'bn'
          ? 'পুরাতন এনআইডি নম্বর (১৩ ডিজিট)'
          : 'Old NID Number (13 digits)';
      const yr = toEnglishDigits(birthYearInput).replace(/\D/g, '');
      if (/^(19|20)\d{2}$/.test(yr)) {
        converted17 = `${yr}${digits}`;
      }
    } else if (len === 17) {
      valid = true;
      const prefixYear = Number(digits.slice(0, 4));
      if (prefixYear >= 1900 && prefixYear <= 2030) {
        embeddedYear = String(prefixYear);
      }
      typeLabel =
        lang === 'bn'
          ? '১৭ ডিজিট জন্ম নিবন্ধন / এনআইডি পিন'
          : '17-Digit Birth Reg. / NID PIN';
    } else {
      typeLabel =
        lang === 'bn'
          ? `অসম্পূর্ণ নম্বর (${toBanglaDigits(String(len))} ডিজিট)`
          : `Unrecognized length (${len} digits — expected 10, 13, or 17)`;
    }

    return {
      digits,
      len,
      valid,
      typeLabel,
      embeddedYear,
      converted17,
      formattedEn: formatIdNumber(digits, 'en') ?? digits,
      formattedBn: formatIdNumber(digits, 'bn') ?? toBanglaDigits(digits),
    };
  }, [idInput, birthYearInput, lang]);

  // Age Calculation
  const ageSummary = useMemo(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dobIso)) return null;
    const [y, m, d] = dobIso.split('-').map(Number);
    const dob = new Date(y, m - 1, d);
    const now = new Date();
    if (Number.isNaN(dob.getTime()) || dob > now) return null;

    let years = now.getFullYear() - dob.getFullYear();
    let months = now.getMonth() - dob.getMonth();
    let days = now.getDate() - dob.getDate();

    if (days < 0) {
      const prevMonthDays = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
      days += prevMonthDays;
      months -= 1;
    }
    if (months < 0) {
      months += 12;
      years -= 1;
    }

    const weekday = new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-US', {
      weekday: 'long',
    }).format(dob);

    const exactTextEn = `${years} years, ${months} months, ${days} days`;
    const exactTextBn = `${toBanglaDigits(String(years))} বছর ${toBanglaDigits(String(months))} মাস ${toBanglaDigits(String(days))} দিন`;

    return {
      years,
      months,
      days,
      weekday,
      exactTextEn,
      exactTextBn,
      isVoterEligible: years >= 18,
      isSeniorCitizen: years >= 60,
    };
  }, [dobIso, lang]);

  // Assembled Address
  const assembledAddress = useMemo(() => {
    const parts = [
      addrHouse.trim(),
      addrVillage.trim(),
      addrPostOffice.trim()
        ? addrLang === 'bn'
          ? `ডাকঘর: ${addrPostOffice.trim()}${addrPostalCode.trim() ? `-${toBanglaDigits(addrPostalCode.trim())}` : ''}`
          : `PO: ${addrPostOffice.trim()}${addrPostalCode.trim() ? `-${toEnglishDigits(addrPostalCode.trim())}` : ''}`
        : addrPostalCode.trim(),
      addrUpazila.trim(),
      addrDistrict.trim(),
    ].filter(Boolean);
    return parts.join(', ');
  }, [
    addrHouse,
    addrVillage,
    addrPostOffice,
    addrPostalCode,
    addrUpazila,
    addrDistrict,
    addrLang,
  ]);

  const convertedBnDigits = toBanglaDigits(digitSource);
  const convertedEnDigits = toEnglishDigits(digitSource);

  return (
    <section className="space-y-6">
      <div className="border-b border-slate-200 pb-5 dark:border-slate-800">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          {t.toolsTitle}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {t.toolsSubtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Tool 1: NID 13->17 Converter & ID Validator */}
        <article className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 md:p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {lang === 'bn'
                  ? 'এনআইডি যাচাই ও ১৩→১৭ ডিজিট কনভার্টার'
                  : 'NID / BDRIS Validator & 13→17 PIN Converter'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'bn'
                  ? '১০, ১৩ বা ১৭ ডিজিট নম্বর পরীক্ষা ও পিন তৈরি করুন'
                  : 'Validate 10/13/17-digit IDs or convert 13-digit Old NID to 17-digit PIN'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                {lang === 'bn' ? 'এনআইডি / জন্ম নিবন্ধন নম্বর' : 'NID / Birth Reg. Number'}
              </label>
              <input
                type="text"
                value={idInput}
                onChange={(e) => setIdInput(e.target.value)}
                placeholder="e.g. 5523489123 or 199526..."
                className="font-mono-tabular min-h-10 w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                {lang === 'bn' ? 'জন্ম সাল (১৩ ডিজিটের জন্য)' : 'Birth Year (for 13-digit)'}
              </label>
              <input
                type="text"
                maxLength={4}
                value={birthYearInput}
                onChange={(e) => setBirthYearInput(e.target.value)}
                placeholder="1992"
                className="font-mono-tabular min-h-10 w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100"
              />
            </div>
          </div>

          {idAnalysis && (
            <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span
                  className={`font-semibold ${
                    idAnalysis.valid
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {idAnalysis.typeLabel}
                </span>
                {idAnalysis.embeddedYear && (
                  <span className="text-slate-500 dark:text-slate-400">
                    {lang === 'bn' ? 'জন্ম সাল:' : 'Birth Year:'}{' '}
                    <strong className="font-mono-tabular text-slate-800 dark:text-slate-200">
                      {idAnalysis.embeddedYear}
                    </strong>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 dark:border-slate-700 dark:bg-slate-950/50">
                  <span className="font-mono-tabular truncate text-xs font-medium text-slate-800 dark:text-slate-200">
                    {idAnalysis.formattedEn}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopy('id-en', idAnalysis.digits)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 whitespace-nowrap shrink-0 dark:text-emerald-400"
                  >
                    {copiedId === 'id-en' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedId === 'id-en' ? t.copied : 'EN'}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 dark:border-slate-700 dark:bg-slate-950/50">
                  <span className="font-mono-tabular truncate text-xs font-medium text-slate-800 dark:text-slate-200">
                    {idAnalysis.formattedBn}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopy('id-bn', toBanglaDigits(idAnalysis.digits))}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 whitespace-nowrap shrink-0 dark:text-emerald-400"
                  >
                    {copiedId === 'id-bn' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedId === 'id-bn' ? t.copied : 'বাংলা'}
                  </button>
                </div>
              </div>

              {idAnalysis.converted17 && (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 dark:border-emerald-800/70 dark:bg-emerald-950/30">
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                      {lang === 'bn' ? '১৭ ডিজিট স্মার্ট/অনলাইন পিন' : '17-Digit Converted PIN'}
                    </div>
                    <div className="font-mono-tabular truncate text-sm font-bold text-emerald-950 dark:text-emerald-100">
                      {idAnalysis.converted17}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopy('pin-17', idAnalysis.converted17!)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap shrink-0"
                  >
                    {copiedId === 'pin-17' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedId === 'pin-17' ? t.copied : t.copy}
                  </button>
                </div>
              )}
            </div>
          )}
        </article>

        {/* Tool 2: Exact Age & Eligibility Calculator */}
        <article className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 md:p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {lang === 'bn' ? 'সঠিক বয়স ক্যালকুলেটর' : 'Exact Age & Eligibility Calculator'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'bn'
                  ? 'স্ক্যান করা জন্মতারিখ থেকে বছর, মাস, দিন হিসাব করুন'
                  : 'Compute exact years, months, days and civic milestones'}
              </p>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
              {lang === 'bn' ? 'জন্ম তারিখ' : 'Date of Birth'}
            </label>
            <input
              type="date"
              value={dobIso}
              onChange={(e) => setDobIso(e.target.value)}
              className="font-mono-tabular min-h-10 w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100"
            />
          </div>

          {ageSummary && (
            <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {lang === 'bn' ? 'বর্তমান বয়স' : 'Exact Age'}
                  </div>
                  <div className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {lang === 'bn' ? ageSummary.exactTextBn : ageSummary.exactTextEn}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void handleCopy(
                      'age-copy',
                      lang === 'bn' ? ageSummary.exactTextBn : ageSummary.exactTextEn
                    )
                  }
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {copiedId === 'age-copy' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedId === 'age-copy' ? t.copied : t.copy}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                <span>
                  {lang === 'bn' ? 'জন্মবার:' : 'Birth Day:'}{' '}
                  <strong className="text-slate-900 dark:text-slate-200">{ageSummary.weekday}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className={ageSummary.isVoterEligible ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}>
                  {ageSummary.isVoterEligible
                    ? lang === 'bn'
                      ? 'ভোটার/এনআইডি যোগ্য (১৮+)'
                      : 'Voter / NID Eligible (18+)'
                    : lang === 'bn'
                      ? '১৮ বছরের নিচে'
                      : 'Under 18'}
                </span>
                {ageSummary.isSeniorCitizen && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-700 dark:text-emerald-400">
                      {lang === 'bn' ? 'জ্যেষ্ঠ নাগরিক (৬০+)' : 'Senior Citizen (60+)'}
                    </span>
                  </>
                )}
              </div>
            </div>
          )}
        </article>

        {/* Tool 3: Bangla <-> English Digit Converter */}
        <article className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 md:p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
              <Hash className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {lang === 'bn'
                  ? 'বাংলা ↔ ইংরেজি সংখ্যা রূপান্তর'
                  : 'Bangla ↔ English Digit Converter'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'bn'
                  ? 'যেকোনো নম্বর বা তারিখ দুই ভাষায় রূপান্তর ও কপি করুন'
                  : 'Convert any ID number, phone, or date between বাংলা and English numerals'}
              </p>
            </div>
          </div>

          <input
            type="text"
            value={digitSource}
            onChange={(e) => setDigitSource(e.target.value)}
            placeholder={
              lang === 'bn'
                ? 'এখানে সংখ্যা লিখুন বা পেস্ট করুন (যেমন: ১৯৯৬-০৮-১৫)...'
                : 'Type or paste digits (e.g. 1996-08-15 or ১৯৯৬)...'
            }
            className="font-mono-tabular min-h-10 w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100"
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-950/50">
              <div className="min-w-0">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">বাংলা</div>
                <div className="font-mono-tabular truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                  {convertedBnDigits || '—'}
                </div>
              </div>
              <button
                type="button"
                disabled={!convertedBnDigits}
                onClick={() => void handleCopy('conv-bn', convertedBnDigits)}
                className="inline-flex min-h-8 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-700 disabled:opacity-40 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-emerald-400"
              >
                {copiedId === 'conv-bn' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedId === 'conv-bn' ? t.copied : t.copy}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-950/50">
              <div className="min-w-0">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">English</div>
                <div className="font-mono-tabular truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                  {convertedEnDigits || '—'}
                </div>
              </div>
              <button
                type="button"
                disabled={!convertedEnDigits}
                onClick={() => void handleCopy('conv-en', convertedEnDigits)}
                className="inline-flex min-h-8 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-700 disabled:opacity-40 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-emerald-400"
              >
                {copiedId === 'conv-en' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedId === 'conv-en' ? t.copied : t.copy}
              </button>
            </div>
          </div>
        </article>

        {/* Tool 4: Form Address Assembler */}
        <article className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 md:p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
                <MapPin className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {lang === 'bn' ? 'ফর্ম ঠিকানা বিল্ডার' : 'Form Address Assembler'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'bn'
                    ? 'পাসপোর্ট বা ব্যাংক ফর্মের জন্য ঠিকানা সাজিয়ে নিন'
                    : 'Assemble clean formatted address for Passport / Bank forms'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              {(['bn', 'en'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setAddrLang(code)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    addrLang === code
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {code === 'bn' ? 'বাংলা' : 'EN'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <input
              type="text"
              value={addrHouse}
              onChange={(e) => setAddrHouse(e.target.value)}
              placeholder={addrLang === 'bn' ? 'বাসা / হোল্ডিং' : 'House / Holding'}
              className="min-h-9 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100"
            />
            <input
              type="text"
              value={addrVillage}
              onChange={(e) => setAddrVillage(e.target.value)}
              placeholder={addrLang === 'bn' ? 'গ্রাম / রাস্তা' : 'Village / Road'}
              className="min-h-9 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100"
            />
            <input
              type="text"
              value={addrPostOffice}
              onChange={(e) => setAddrPostOffice(e.target.value)}
              placeholder={addrLang === 'bn' ? 'ডাকঘর' : 'Post Office'}
              className="min-h-9 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100"
            />
            <input
              type="text"
              value={addrPostalCode}
              onChange={(e) => setAddrPostalCode(e.target.value)}
              placeholder={addrLang === 'bn' ? 'পোস্ট কোড' : 'Postal Code'}
              className="font-mono-tabular min-h-9 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100"
            />
            <input
              type="text"
              value={addrUpazila}
              onChange={(e) => setAddrUpazila(e.target.value)}
              placeholder={addrLang === 'bn' ? 'উপজেলা / থানা' : 'Upazila / Thana'}
              className="min-h-9 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100"
            />
            <input
              type="text"
              value={addrDistrict}
              onChange={(e) => setAddrDistrict(e.target.value)}
              placeholder={addrLang === 'bn' ? 'জেলা' : 'District'}
              className="min-h-9 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-950/50">
            <p className="min-w-0 flex-1 text-xs leading-relaxed text-slate-800 dark:text-slate-200">
              {assembledAddress ||
                (lang === 'bn'
                  ? 'উপরের ঘরগুলো পূরণ করলে সম্পূর্ণ ঠিকানা এখানে তৈরি হবে।'
                  : 'Fill the fields above to generate a formatted address line.')}
            </p>
            <button
              type="button"
              disabled={!assembledAddress}
              onClick={() => void handleCopy('addr-assembled', assembledAddress)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              {copiedId === 'addr-assembled' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedId === 'addr-assembled' ? t.copied : t.copy}
            </button>
          </div>
        </article>
      </div>
    </section>
  );
}
