import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Contact,
  Copy,
  Download,
  FileJson,
  FileText,
  Printer,
  Search,
  Share2,
  Wrench,
} from 'lucide-react';
import { UI_STRINGS } from '../i18n/strings';
import {
  copyToClipboard,
  formatFieldsAsCsv,
  formatFieldsAsText,
  formatFieldsAsVcard,
} from '../utils/imageUtils';
import { formatExtractedField, formatIdNumber } from '../utils/fieldFormatter';
import type {
  ExtractedField,
  FieldCategory,
  ScannedDocumentResult,
  UiLang,
} from '../types/scanner';
import { FieldCopyRow, type ScriptFilter } from './FieldCopyRow';

interface ResultsPanelProps {
  lang: UiLang;
  isScanning: boolean;
  errorMessage: string | null;
  result: ScannedDocumentResult | null;
  originalResult: ScannedDocumentResult | null;
  onFieldChange: (key: string, side: 'bn' | 'en', value: string) => void;
  onResetField: (key: string) => void;
  onOpenTools?: () => void;
}

type CategoryTab = 'all' | FieldCategory;

export function ResultsPanel({
  lang,
  isScanning,
  errorMessage,
  result,
  originalResult,
  onFieldChange,
  onResetField,
  onOpenTools,
}: ResultsPanelProps) {
  const t = UI_STRINGS[lang];
  const [categoryTab, setCategoryTab] = useState<CategoryTab>('all');
  const [scriptFilter, setScriptFilter] = useState<ScriptFilter>('both');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedKeys, setCopiedKeys] = useState<Set<string>>(() => new Set());
  const [bulkStatus, setBulkStatus] = useState<
    'text' | 'json' | 'shared' | 'share-copied' | null
  >(null);
  const [idCopied, setIdCopied] = useState(false);
  const [autoFormat, setAutoFormat] = useState(true);

  const originalByKey = useMemo(() => {
    const map = new Map<string, ExtractedField>();
    if (originalResult) {
      for (const f of originalResult.fields) {
        map.set(f.key, f);
      }
    }
    return map;
  }, [originalResult]);

  const formattedFields = useMemo(() => {
    if (!result) return [];
    return result.fields.map((f) => {
      const orig = originalByKey.get(f.key);
      // Preserve manual user edits verbatim; otherwise apply automatic formatting when enabled
      const isManuallyEdited =
        Boolean(orig) && (orig?.valueBn !== f.valueBn || orig?.valueEn !== f.valueEn);
      if (isManuallyEdited) return f;
      return formatExtractedField(f, autoFormat);
    });
  }, [result, originalByKey, autoFormat]);

  const formattedOriginalByKey = useMemo(() => {
    const map = new Map<string, ExtractedField>();
    if (originalResult) {
      for (const f of originalResult.fields) {
        map.set(f.key, formatExtractedField(f, autoFormat));
      }
    }
    return map;
  }, [originalResult, autoFormat]);

  const displayPrimaryId = useMemo(() => {
    if (!result?.primaryIdNumber) return '';
    if (!autoFormat) return result.primaryIdNumber;
    return formatIdNumber(result.primaryIdNumber, 'en') ?? result.primaryIdNumber;
  }, [result?.primaryIdNumber, autoFormat]);

  const filteredFields = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return formattedFields.filter((f) => {
      if (categoryTab !== 'all' && f.category !== categoryTab) return false;
      if (!q) return true;
      return (
        f.labelBn.toLowerCase().includes(q) ||
        f.labelEn.toLowerCase().includes(q) ||
        f.valueBn.toLowerCase().includes(q) ||
        f.valueEn.toLowerCase().includes(q)
      );
    });
  }, [formattedFields, categoryTab, searchQuery]);

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryTab, number> = {
      all: 0,
      identity: 0,
      family: 0,
      address: 0,
      document: 0,
    };
    if (!result) return counts;
    counts.all = result.fields.length;
    for (const f of result.fields) {
      if (f.category in counts) {
        counts[f.category] += 1;
      }
    }
    return counts;
  }, [result]);

  const handleMarkCopied = (copyId: string) => {
    setCopiedKeys((prev) => {
      const next = new Set(prev);
      next.add(copyId);
      return next;
    });
  };

  const handleCopyAllText = async () => {
    if (!result) return;
    const text = formatFieldsAsText(result, filteredFields, scriptFilter);
    const ok = await copyToClipboard(text);
    if (ok) {
      setBulkStatus('text');
      window.setTimeout(() => setBulkStatus(null), 1800);
    }
  };

  const handleCopyJson = async () => {
    if (!result) return;
    const payload = filteredFields.reduce<
      Record<string, { labelBn: string; labelEn: string; bn: string; en: string }>
    >((acc, f) => {
      acc[f.key] = {
        labelBn: f.labelBn,
        labelEn: f.labelEn,
        bn: f.valueBn,
        en: f.valueEn,
      };
      return acc;
    }, {});
    const ok = await copyToClipboard(JSON.stringify(payload, null, 2));
    if (ok) {
      setBulkStatus('json');
      window.setTimeout(() => setBulkStatus(null), 1800);
    }
  };

  const handleDownloadCsv = () => {
    if (!result) return;
    const csv = formatFieldsAsCsv(filteredFields);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${result.primaryIdNumber || 'scanned-document'}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const handleDownloadVcard = () => {
    if (!result) return;
    const vcf = formatFieldsAsVcard({
      ...result,
      fields: formattedFields,
    });
    const blob = new Blob([vcf], { type: 'text/vcard;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${result.primaryIdNumber || 'contact'}.vcf`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleShareText = async () => {
    if (!result || filteredFields.length === 0) return;
    const text = formatFieldsAsText(result, filteredFields, scriptFilter);
    const title =
      lang === 'bn'
        ? result.summaryNameBn || result.documentTitleBn
        : result.summaryNameEn || result.documentTitleEn;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      const shareData: ShareData = { title, text };
      const canShare =
        typeof navigator.canShare !== 'function' || navigator.canShare(shareData);

      if (canShare) {
        try {
          await navigator.share(shareData);
          setBulkStatus('shared');
          window.setTimeout(() => setBulkStatus(null), 1800);
          return;
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') {
            return;
          }
          // Fall back to clipboard if Web Share is blocked (e.g. iframe policy or desktop browser)
        }
      }
    }

    const ok = await copyToClipboard(text);
    if (ok) {
      setBulkStatus('share-copied');
      window.setTimeout(() => setBulkStatus(null), 1800);
    }
  };

  if (isScanning) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-6 space-y-1.5">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {t.scanningTitle}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t.scanningDesc}</p>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="space-y-2.5 py-4 first:pt-0 last:pb-0">
              <div className="h-4 w-44 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="h-10 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/70" />
                <div className="h-10 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/70" />
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (errorMessage) {
    return (
      <section className="rounded-xl border border-rose-200 bg-rose-50/70 p-6 dark:border-rose-900/60 dark:bg-rose-950/20">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-rose-900 dark:text-rose-200">
              {lang === 'bn' ? 'স্ক্যান সম্পন্ন হয়নি' : 'Scan Error'}
            </h2>
            <p className="text-sm text-rose-800 dark:text-rose-300">{errorMessage}</p>
          </div>
        </div>
      </section>
    );
  }

  if (!result) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-6 md:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="max-w-xl space-y-4">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-emerald-400">
            <FileText className="h-5 w-5" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t.emptyTitle}
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {t.emptyDesc}
            </p>
          </div>
          <ul className="space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-700 dark:border-slate-800 dark:text-slate-300">
            {t.emptyChecklist.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    );
  }

  if (result.detectedDocumentType === 'unknown' || result.fields.length === 0) {
    return (
      <section className="rounded-xl border border-amber-200 bg-amber-50/70 p-6 dark:border-amber-900/60 dark:bg-amber-950/20">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400" />
          <div className="space-y-2">
            <h2 className="text-base font-semibold text-amber-950 dark:text-amber-200">
              {t.unknownDocTitle}
            </h2>
            <p className="text-sm text-amber-900 dark:text-amber-300">
              {t.unknownDocDesc}
            </p>
            {result.warnings.length > 0 && (
              <ul className="list-disc space-y-1 pl-5 text-xs text-amber-800 dark:text-amber-300">
                {result.warnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    );
  }

  const allTabs: Array<{ id: CategoryTab; label: string; count: number }> = [
    { id: 'all', label: t.filterAll, count: categoryCounts.all },
    { id: 'identity', label: t.filterIdentity, count: categoryCounts.identity },
    { id: 'family', label: t.filterFamily, count: categoryCounts.family },
    { id: 'address', label: t.filterAddress, count: categoryCounts.address },
    { id: 'document', label: t.filterDocument, count: categoryCounts.document },
  ];
  const tabs = allTabs.filter((tab) => tab.id === 'all' || tab.count > 0);

  const totalCopyTargets = Math.max(
    1,
    result.fields.length * (scriptFilter === 'both' ? 2 : 1)
  );
  const copyProgressPct = Math.min(
    100,
    Math.round((copiedKeys.size / totalCopyTargets) * 100)
  );

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      {/* Document Summary Header */}
      <div className="relative border-b border-slate-200 px-5 py-5 md:px-6 dark:border-slate-800">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <span>{lang === 'bn' ? result.documentTitleBn : result.documentTitleEn}</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-500 dark:text-slate-400">
                {result.fields.length} {t.fieldsCount}
              </span>
              {copiedKeys.size > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-700 dark:text-emerald-400">
                    {copiedKeys.size} {t.copiedCount}
                  </span>
                </>
              )}
              {originalResult &&
                result.fields.some((f) => {
                  const orig = originalByKey.get(f.key);
                  return Boolean(orig) && (orig?.valueBn !== f.valueBn || orig?.valueEn !== f.valueEn);
                }) && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-700 dark:text-amber-400">
                      {t.draftSavedNote}
                    </span>
                  </>
                )}
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {lang === 'bn'
                ? result.summaryNameBn || result.summaryNameEn || t.resultsTitle
                : result.summaryNameEn || result.summaryNameBn || t.resultsTitle}
            </h2>
          </div>

          {displayPrimaryId && (
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-950/60">
              <span className="font-mono-tabular text-sm font-semibold text-slate-900 dark:text-slate-100">
                {displayPrimaryId}
              </span>
              <button
                type="button"
                onClick={async () => {
                  const ok = await copyToClipboard(displayPrimaryId);
                  if (ok) {
                    setIdCopied(true);
                    window.setTimeout(() => setIdCopied(false), 1800);
                  }
                }}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100/70 whitespace-nowrap shrink-0 dark:text-emerald-400 dark:hover:bg-emerald-950/60"
              >
                {idCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {idCopied ? t.copied : t.copy}
              </button>
            </div>
          )}
        </div>

        {result.warnings.length > 0 && (
          <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/60 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-300">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="space-y-0.5">
              {result.warnings.map((warning, i) => (
                <p key={i}>{warning}</p>
              ))}
            </div>
          </div>
        )}

        {/* Slim Copy Progress Indicator */}
        {copiedKeys.size > 0 && (
          <div className="no-print absolute right-0 bottom-0 left-0 h-0.5 bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full bg-emerald-600 transition-all duration-200 dark:bg-emerald-500"
              style={{ width: `${copyProgressPct}%` }}
            />
          </div>
        )}
      </div>

      {/* Filter & Bulk Export Toolbar */}
      <div className="no-print flex flex-col gap-3 border-b border-slate-200 px-5 py-3.5 md:px-6 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Category Segmented Tabs */}
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80">
            {tabs.map((tab) => {
              const active = categoryTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryTab(tab.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              );
            })}
          </div>

          {/* Script Display Switch */}
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80">
            {(
              [
                ['both', t.scriptBoth],
                ['bn', t.scriptBn],
                ['en', t.scriptEn],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setScriptFilter(id)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  scriptFilter === id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchFieldsPlaceholder}
              className="min-h-9 w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-emerald-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={autoFormat}
              onClick={() => setAutoFormat((prev) => !prev)}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                autoFormat
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {autoFormat && <Check className="h-3.5 w-3.5" />}
              {t.autoFormatLabel}
            </button>
            <button
              type="button"
              onClick={() => void handleCopyAllText()}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {bulkStatus === 'text' ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {bulkStatus === 'text' ? t.copied : t.copyAllText}
            </button>
            <button
              type="button"
              onClick={() => void handleCopyJson()}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {bulkStatus === 'json' ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <FileJson className="h-3.5 w-3.5" />
              )}
              {bulkStatus === 'json' ? t.copied : t.copyJson}
            </button>
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" />
              {t.downloadCsv}
            </button>
            <button
              type="button"
              onClick={handleDownloadVcard}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Contact className="h-3.5 w-3.5" />
              {t.downloadVcard}
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Printer className="h-3.5 w-3.5" />
              {t.printSummary}
            </button>
            {onOpenTools && (
              <button
                type="button"
                onClick={onOpenTools}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Wrench className="h-3.5 w-3.5" />
                {t.sendToTools}
              </button>
            )}
            <button
              type="button"
              disabled={filteredFields.length === 0}
              onClick={() => void handleShareText()}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-emerald-700 bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              {bulkStatus === 'shared' || bulkStatus === 'share-copied' ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Share2 className="h-3.5 w-3.5" />
              )}
              {bulkStatus === 'shared'
                ? t.shared
                : bulkStatus === 'share-copied'
                  ? t.shareFallbackCopied
                  : t.shareText}
            </button>
          </div>
        </div>
      </div>

      {/* Individual Field-by-Field List */}
      <div className="divide-y divide-slate-100 px-5 py-2 md:px-6 dark:divide-slate-800">
        {filteredFields.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            {lang === 'bn' ? 'কোনো মিল পাওয়া যায়নি।' : 'No matching fields found.'}
          </div>
        ) : (
          filteredFields.map((field) => (
            <FieldCopyRow
              key={field.key}
              field={field}
              originalField={formattedOriginalByKey.get(field.key)}
              lang={lang}
              scriptFilter={scriptFilter}
              copiedKeys={copiedKeys}
              onMarkCopied={handleMarkCopied}
              onFieldChange={onFieldChange}
              onResetField={onResetField}
            />
          ))
        )}
      </div>

      {/* Print-only verification credit */}
      <div className="print-only border-t border-slate-200 px-6 py-4 text-xs text-slate-500">
        Info Scan · Developed by Srijon Soft (https://srijonsoft.tech/?i=1)
      </div>
    </section>
  );
}
