import { useMemo, useState } from 'react';
import { Clock, FolderOpen, Search, Trash2, X } from 'lucide-react';
import { UI_STRINGS } from '../i18n/strings';
import { toEnglishDigits } from '../utils/fieldFormatter';
import type { ScanHistoryItem, UiLang } from '../types/scanner';

interface HistoryViewProps {
  lang: UiLang;
  items: ScanHistoryItem[];
  onLoadItem: (item: ScanHistoryItem) => void;
  onDeleteItem: (id: string) => void;
  onClearAll: () => void;
}

type HistoryDocFilter = 'all' | 'nid' | 'birth_certificate';

function normalizeCompactId(value: string): string {
  return toEnglishDigits(value).toLowerCase().replace(/[\s-]+/g, '');
}

function matchesSearchQuery(item: ScanHistoryItem, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;

  const qEnglish = toEnglishDigits(q);
  const qCompact = normalizeCompactId(rawQuery);

  const searchableTexts = [
    item.summaryNameBn,
    item.summaryNameEn,
    item.primaryIdNumber,
    item.result.documentTitleBn,
    item.result.documentTitleEn,
  ];

  // Also include extracted identity / ID fields so old NID / PIN or alternate name fields match
  for (const field of item.result.fields) {
    if (
      field.category === 'identity' ||
      field.key === 'nid_number' ||
      field.key === 'birth_reg_number' ||
      field.key === 'old_nid_or_pin' ||
      field.key === 'pin_or_old_nid'
    ) {
      if (field.valueBn) searchableTexts.push(field.valueBn);
      if (field.valueEn) searchableTexts.push(field.valueEn);
    }
  }

  for (const text of searchableTexts) {
    const lower = text.toLowerCase();
    if (lower.includes(q) || toEnglishDigits(lower).includes(qEnglish)) {
      return true;
    }
    if (qCompact.length > 0 && normalizeCompactId(text).includes(qCompact)) {
      return true;
    }
  }

  return false;
}

export function HistoryView({
  lang,
  items,
  onLoadItem,
  onDeleteItem,
  onClearAll,
}: HistoryViewProps) {
  const t = UI_STRINGS[lang];
  const [query, setQuery] = useState('');
  const [docFilter, setDocFilter] = useState<HistoryDocFilter>('all');

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (docFilter === 'nid') {
        if (item.documentType !== 'nid_smart' && item.documentType !== 'nid_old') {
          return false;
        }
      } else if (docFilter === 'birth_certificate') {
        if (item.documentType !== 'birth_certificate') {
          return false;
        }
      }

      return matchesSearchQuery(item, query);
    });
  }, [items, query, docFilter]);

  const hasActiveFilter = query.trim().length > 0 || docFilter !== 'all';

  const resetFilters = () => {
    setQuery('');
    setDocFilter('all');
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {t.historyTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {lang === 'bn'
              ? 'স্ক্যান করা কার্ডগুলো দ্রুত কপি করার জন্য আপনার ব্রাউজারে সংরক্ষিত আছে।'
              : 'Recently scanned cards stored locally in your browser for quick copying.'}
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-rose-200 bg-white px-4 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50 whitespace-nowrap shrink-0 dark:border-rose-900/60 dark:bg-slate-900 dark:text-rose-400 dark:hover:bg-rose-950/30"
          >
            <Trash2 className="h-4 w-4" />
            {t.clearHistory}
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
            <Clock className="h-5 w-5" />
          </div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.historyEmpty}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
            {t.historyEmptyDesc}
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
            <div className="relative flex-1 sm:max-w-md">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && query) {
                    setQuery('');
                  }
                }}
                aria-label={t.historySearchPlaceholder}
                placeholder={t.historySearchPlaceholder}
                className="min-h-10 w-full rounded-lg border border-slate-200 bg-slate-50/70 py-2 pr-9 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-emerald-500 dark:focus:bg-slate-900 [&::-webkit-search-cancel-button]:hidden"
              />
              {query.length > 0 && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label={t.historyClearSearch}
                  title={t.historyClearSearch}
                  className="absolute top-1/2 right-2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
              <div
                role="tablist"
                aria-label={t.docTypeLabel}
                className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-800 dark:bg-slate-950/70"
              >
                {(
                  [
                    { id: 'all', label: t.historyFilterAll },
                    { id: 'nid', label: t.historyFilterNid },
                    { id: 'birth_certificate', label: t.historyFilterBirth },
                  ] as const
                ).map((tab) => {
                  const active = docFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setDocFilter(tab.id)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <span className="text-xs font-medium text-slate-500 tabular-nums whitespace-nowrap shrink-0 dark:text-slate-400">
                {filtered.length} / {items.length}
              </span>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <div className="mx-auto mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-700 dark:bg-slate-800">
                <Search className="h-4 w-4" />
              </div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.historyNoMatches}
              </h2>
              <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                {t.historyNoMatchesDesc}
              </p>
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                  {t.historyClearSearch}
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((item) => {
                const formattedDate = new Intl.DateTimeFormat(
                  lang === 'bn' ? 'bn-BD' : 'en-US',
                  {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  }
                ).format(new Date(item.scannedAt));

                return (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                  >
                    <div className="flex items-center gap-4">
                      {item.thumbnailDataUrl ? (
                        <img
                          src={item.thumbnailDataUrl}
                          alt={item.summaryNameEn || item.summaryNameBn}
                          referrerPolicy="no-referrer"
                          className="h-12 w-18 rounded-md border border-slate-200 object-cover dark:border-slate-700"
                        />
                      ) : (
                        <div className="flex h-12 w-18 items-center justify-center rounded-md border border-slate-200 bg-slate-100 text-xs font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-800">
                          ID
                        </div>
                      )}

                      <div className="space-y-0.5">
                        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {lang === 'bn'
                            ? item.summaryNameBn || item.summaryNameEn
                            : item.summaryNameEn || item.summaryNameBn}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span>
                            {lang === 'bn'
                              ? item.result.documentTitleBn
                              : item.result.documentTitleEn}
                          </span>
                          {item.primaryIdNumber && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-tabular font-medium text-slate-700 dark:text-slate-300">
                                {item.primaryIdNumber}
                              </span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{formattedDate}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onLoadItem(item)}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0"
                      >
                        <FolderOpen className="h-3.5 w-3.5" />
                        {t.loadScan}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {t.deleteScan}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
