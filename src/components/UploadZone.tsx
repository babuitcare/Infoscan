import { useRef, useState } from 'react';
import { Camera, RotateCw, Trash2, Upload, ZoomIn } from 'lucide-react';
import { UI_STRINGS } from '../i18n/strings';
import { processImageFile, rotateImageDataUrl } from '../utils/imageUtils';
import type { UiLang } from '../types/scanner';

interface UploadZoneProps {
  side: 'front' | 'back';
  title: string;
  hint: string;
  imageDataUrl: string | null;
  lang: UiLang;
  onImageChange: (dataUrl: string | null) => void;
  onOpenCamera: (side: 'front' | 'back') => void;
  onInspectImage?: (dataUrl: string, title: string) => void;
  onError: (message: string) => void;
}

export function UploadZone({
  side,
  title,
  hint,
  imageDataUrl,
  lang,
  onImageChange,
  onOpenCamera,
  onInspectImage,
  onError,
}: UploadZoneProps) {
  const t = UI_STRINGS[lang];
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setIsBusy(true);
    try {
      const processed = await processImageFile(file);
      onImageChange(processed);
    } catch (err) {
      onError(err instanceof Error ? err.message : t.errorGeneric);
    } finally {
      setIsBusy(false);
    }
  };

  const handleRotate = async () => {
    if (!imageDataUrl) return;
    setIsBusy(true);
    try {
      const rotated = await rotateImageDataUrl(imageDataUrl, 90);
      onImageChange(rotated);
    } catch {
      onError(t.errorGeneric);
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {title}
        </h3>
        <span className="text-xs text-slate-500 dark:text-slate-400">{hint}</span>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          void handleFile(file);
          e.target.value = '';
        }}
      />

      {imageDataUrl ? (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="relative aspect-[16/10] w-full bg-slate-100 dark:bg-slate-950">
            <img
              src={imageDataUrl}
              alt={title}
              referrerPolicy="no-referrer"
              onClick={() => onInspectImage?.(imageDataUrl, title)}
              className="h-full w-full cursor-zoom-in object-contain p-2"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-3 py-2.5 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={handleRotate}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <RotateCw className="h-3.5 w-3.5" />
                {t.rotateRight}
              </button>
              {onInspectImage && (
                <button
                  type="button"
                  onClick={() => onInspectImage(imageDataUrl, title)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                  {t.zoomImage}
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Upload className="h-3.5 w-3.5" />
                {t.replaceImage}
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onImageChange(null)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50 disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 dark:border-rose-900/60 dark:bg-slate-800 dark:text-rose-400 dark:hover:bg-rose-950/40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t.removeImage}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer.files?.[0];
            void handleFile(file);
          }}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={`group flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-4 py-6 text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
            isDragging
              ? 'border-emerald-600 bg-emerald-50/70 dark:border-emerald-500 dark:bg-emerald-950/30'
              : 'border-slate-300 bg-slate-50/40 hover:border-emerald-600/50 hover:bg-emerald-50/20 dark:border-slate-700 dark:bg-slate-950/40 dark:hover:border-emerald-600/50 dark:hover:bg-emerald-950/20'
          }`}
        >
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-emerald-800 shadow-xs transition-transform group-hover:scale-105 dark:border-slate-700 dark:bg-slate-900 dark:text-emerald-400">
            <Upload className="h-4.5 w-4.5" />
          </div>
          <p className="max-w-xs text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {t.dropHint}
          </p>
          <div
            className="flex flex-wrap items-center justify-center gap-2.5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              disabled={isBusy}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 shadow-xs transition-colors hover:bg-slate-50 active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <Upload className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              {t.uploadBtn}
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onOpenCamera(side)}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 shadow-xs transition-colors hover:bg-slate-50 active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <Camera className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              {t.cameraBtn}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
