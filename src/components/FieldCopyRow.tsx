import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Copy,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { UI_STRINGS } from '../i18n/strings';
import { copyToClipboard } from '../utils/imageUtils';
import type { ExtractedField, FieldConfidence, UiLang } from '../types/scanner';

export type ScriptFilter = 'both' | 'bn' | 'en';

interface FieldCopyRowProps {
  field: ExtractedField;
  originalField?: ExtractedField;
  lang: UiLang;
  scriptFilter: ScriptFilter;
  copiedKeys: Set<string>;
  onMarkCopied: (copyId: string) => void;
  onFieldChange: (key: string, side: 'bn' | 'en', newValue: string) => void;
  onResetField: (key: string) => void;
}

export function FieldCopyRow({
  field,
  originalField,
  lang,
  scriptFilter,
  copiedKeys,
  onMarkCopied,
  onFieldChange,
  onResetField,
}: FieldCopyRowProps) {
  const t = UI_STRINGS[lang];
  const [justCopiedSide, setJustCopiedSide] = useState<'bn' | 'en' | null>(null);

  const isEdited =
    Boolean(originalField) &&
    (originalField?.valueBn !== field.valueBn || originalField?.valueEn !== field.valueEn);

  const isMultiline =
    field.key === 'address_full' ||
    field.valueBn.length > 52 ||
    field.valueEn.length > 52;

  const handleCopy = async (side: 'bn' | 'en') => {
    const text = side === 'bn' ? field.valueBn : field.valueEn;
    if (!text.trim()) return;
    const ok = await copyToClipboard(text);
    if (ok) {
      onMarkCopied(`${field.key}:${side}`);
      setJustCopiedSide(side);
      window.setTimeout(() => {
        setJustCopiedSide((curr) => (curr === side ? null : curr));
      }, 1800);
    }
  };

  const primaryLabel = lang === 'bn' ? field.labelBn : field.labelEn;
  const secondaryLabel = lang === 'bn' ? field.labelEn : field.labelBn;

  const renderValueCell = (side: 'bn' | 'en') => {
    const value = side === 'bn' ? field.valueBn : field.valueEn;
    const source = side === 'bn' ? field.sourceBn : field.sourceEn;
    const copyId = `${field.key}:${side}`;
    const isJustCopied = justCopiedSide === side;
    const wasCopiedBefore = copiedKeys.has(copyId);
    const scriptTitle = side === 'bn' ? t.banglaLabel : t.englishLabel;
    const sourceText =
      source === 'printed'
        ? t.sourcePrinted
        : source === 'transliterated'
          ? t.sourceTransliterated
          : '';

    return (
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-1.5">
            <span className="font-medium text-slate-700 dark:text-slate-300">
              {scriptTitle}
            </span>
            {sourceText && (
              <>
                <span aria-hidden="true">·</span>
                <span>{sourceText}</span>
              </>
            )}
          </div>
          {wasCopiedBefore && !isJustCopied && (
            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
              <Check className="h-3 w-3" />
              {t.copied}
            </span>
          )}
        </div>

        <div className="flex items-stretch gap-2">
          {isMultiline ? (
            <textarea
              rows={2}
              value={value}
              onChange={(e) => onFieldChange(field.key, side, e.target.value)}
              aria-label={`${primaryLabel} (${scriptTitle})`}
              className={`min-h-[42px] w-full resize-y rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 transition-colors focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-emerald-500 dark:focus:bg-slate-900 ${
                field.isMonospace ? 'font-mono-tabular' : ''
              }`}
            />
          ) : (
            <input
              type="text"
              value={value}
              onChange={(e) => onFieldChange(field.key, side, e.target.value)}
              aria-label={`${primaryLabel} (${scriptTitle})`}
              className={`min-h-[42px] w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 transition-colors focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-emerald-500 dark:focus:bg-slate-900 ${
                field.isMonospace ? 'font-mono-tabular' : ''
              }`}
            />
          )}

          <button
            type="button"
            disabled={!value.trim()}
            onClick={() => void handleCopy(side)}
            className={`inline-flex min-h-[42px] min-w-[92px] items-center justify-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-all duration-150 active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:cursor-not-allowed disabled:opacity-40 ${
              isJustCopied
                ? 'border-emerald-600 bg-emerald-700 text-white dark:border-emerald-500 dark:bg-emerald-600'
                : wasCopiedBefore
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70'
                  : 'border-slate-300 bg-white text-slate-800 hover:border-emerald-600 hover:bg-emerald-50/50 hover:text-emerald-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-emerald-500 dark:hover:bg-slate-700'
            }`}
          >
            {isJustCopied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                {t.copied}
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                {t.copy}
              </>
            )}
          </button>
        </div>
      </div>
    );
  };

  const renderConfidenceBadge = (confidence?: FieldConfidence) => {
    if (!confidence) return null;
    const config = {
      high: {
        label: t.confidenceHigh,
        Icon: ShieldCheck,
        classes:
          'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-300',
      },
      medium: {
        label: t.confidenceMedium,
        Icon: AlertCircle,
        classes:
          'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-300',
      },
      low: {
        label: t.confidenceLow,
        Icon: AlertTriangle,
        classes:
          'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-300',
      },
    }[confidence];

    const { Icon } = config;
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap shrink-0 ${config.classes}`}
        title={
          lang === 'bn'
            ? `ওসিআর নিশ্চয়তা: ${config.label}`
            : `OCR certainty: ${config.label}`
        }
      >
        <Icon className="h-3 w-3 shrink-0" />
        {config.label}
      </span>
    );
  };

  return (
    <div className="-mx-5 px-5 py-4 transition-colors first:pt-3 last:pb-3 hover:bg-slate-50/70 md:-mx-6 md:px-6 dark:hover:bg-slate-800/20">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {primaryLabel}
          </span>
          <span className="text-xs text-slate-400 dark:text-slate-500" aria-hidden="true">
            /
          </span>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {secondaryLabel}
          </span>
          {renderConfidenceBadge(field.confidence)}
          {isEdited && (
            <>
              <span className="text-xs text-slate-400" aria-hidden="true">
                ·
              </span>
              <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                {t.editedLabel}
              </span>
            </>
          )}
        </div>

        {isEdited && (
          <button
            type="button"
            onClick={() => onResetField(field.key)}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900 whitespace-nowrap shrink-0 dark:text-slate-400 dark:hover:text-slate-200"
          >
            <RotateCcw className="h-3 w-3" />
            {t.resetField}
          </button>
        )}
      </div>

      <div
        className={`grid gap-3 ${
          scriptFilter === 'both' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
        }`}
      >
        {(scriptFilter === 'both' || scriptFilter === 'bn') && renderValueCell('bn')}
        {(scriptFilter === 'both' || scriptFilter === 'en') && renderValueCell('en')}
      </div>
    </div>
  );
}
