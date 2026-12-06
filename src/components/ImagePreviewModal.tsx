import { useState } from 'react';
import { X, ZoomIn, ZoomOut } from 'lucide-react';
import { UI_STRINGS } from '../i18n/strings';
import type { UiLang } from '../types/scanner';

interface ImagePreviewModalProps {
  imageDataUrl: string | null;
  title: string;
  lang: UiLang;
  onClose: () => void;
}

export function ImagePreviewModal({
  imageDataUrl,
  title,
  lang,
  onClose,
}: ImagePreviewModalProps) {
  const t = UI_STRINGS[lang];
  const [zoom, setZoom] = useState(1);

  if (!imageDataUrl) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <h2 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
            {title}
          </h2>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
              disabled={zoom <= 1}
              aria-label="Zoom out"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="font-mono-tabular min-w-[44px] text-center text-xs font-medium text-slate-600 dark:text-slate-300">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(3, Number((z + 0.5).toFixed(1))))}
              disabled={zoom >= 3}
              aria-label="Zoom in"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-slate-100 p-4 dark:bg-slate-950">
          <div className="flex min-h-[320px] items-center justify-center">
            <img
              src={imageDataUrl}
              alt={title}
              referrerPolicy="no-referrer"
              style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
              className="max-h-[72vh] rounded-lg object-contain transition-transform duration-150"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
