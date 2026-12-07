import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Crop,
  RotateCw,
  Scan,
  Sparkles,
  Trash2,
  Upload,
  ZoomIn,
} from 'lucide-react';
import { UI_STRINGS } from '../i18n/strings';
import {
  assessImageQuality,
  cropImageDataUrl,
  detectDocumentBounds,
  enhanceLowQualityImage,
  processImageFile,
  rotateImageDataUrl,
  type ImageQualityReport,
} from '../utils/imageUtils';
import type { UiLang } from '../types/scanner';
import { ImageCropModal } from './ImageCropModal';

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
  autoCropOnUpload?: boolean;
  autoEnhanceOnUpload?: boolean;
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
  autoCropOnUpload = false,
  autoEnhanceOnUpload = false,
}: UploadZoneProps) {
  const t = UI_STRINGS[lang];
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [isCropOpen, setIsCropOpen] = useState(false);
  const [isEnhanced, setIsEnhanced] = useState(false);
  const [preEnhanceUrl, setPreEnhanceUrl] = useState<string | null>(null);
  const [qualityReport, setQualityReport] = useState<ImageQualityReport | null>(null);

  useEffect(() => {
    if (!imageDataUrl) {
      setIsEnhanced(false);
      setPreEnhanceUrl(null);
      setQualityReport(null);
      return;
    }
    let cancelled = false;
    void assessImageQuality(imageDataUrl).then((rep) => {
      if (!cancelled) setQualityReport(rep);
    });
    return () => {
      cancelled = true;
    };
  }, [imageDataUrl]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setIsBusy(true);
    try {
      let processed = await processImageFile(file);
      let appliedEnhance = false;
      let rawBeforeEnhance: string | null = null;

      if (autoCropOnUpload) {
        rawBeforeEnhance = processed;
        const bounds = await detectDocumentBounds(processed);
        processed = await cropImageDataUrl(processed, bounds, {
          enhance: autoEnhanceOnUpload,
        });
        appliedEnhance = autoEnhanceOnUpload;
      } else if (autoEnhanceOnUpload) {
        rawBeforeEnhance = processed;
        processed = await enhanceLowQualityImage(processed);
        appliedEnhance = true;
      }

      setIsEnhanced(appliedEnhance);
      setPreEnhanceUrl(rawBeforeEnhance);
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
      setIsEnhanced(false);
      setPreEnhanceUrl(null);
      onImageChange(rotated);
    } catch {
      onError(t.errorGeneric);
    } finally {
      setIsBusy(false);
    }
  };

  const handleQuickAutoCrop = async () => {
    if (!imageDataUrl) return;
    setIsBusy(true);
    try {
      const bounds = await detectDocumentBounds(imageDataUrl);
      const cropped = await cropImageDataUrl(imageDataUrl, bounds, {
        enhance: true,
      });
      setPreEnhanceUrl(imageDataUrl);
      setIsEnhanced(true);
      onImageChange(cropped);
    } catch {
      onError(t.errorGeneric);
    } finally {
      setIsBusy(false);
    }
  };

  const handleToggleEnhance = async () => {
    if (!imageDataUrl) return;
    if (isEnhanced && preEnhanceUrl) {
      onImageChange(preEnhanceUrl);
      setPreEnhanceUrl(null);
      setIsEnhanced(false);
      return;
    }

    setIsBusy(true);
    try {
      const enhanced = await enhanceLowQualityImage(imageDataUrl);
      setPreEnhanceUrl(imageDataUrl);
      setIsEnhanced(true);
      onImageChange(enhanced);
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
            {isBusy && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-950/35 backdrop-blur-[1px]">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              </div>
            )}
          </div>

          {qualityReport?.isLowQuality && (
            <div className="flex items-center gap-2 border-t border-amber-200/80 bg-amber-50/70 px-3 py-1.5 text-[11px] font-medium text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                {lang === 'bn' ? qualityReport.reasonBn : qualityReport.reasonEn}
              </span>
            </div>
          )}

          <div className="space-y-2 border-t border-slate-200 px-3 py-2.5 dark:border-slate-800">
            {/* Primary Smart Crop & Low-Quality Enhance Row */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleQuickAutoCrop()}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              >
                <Scan className="h-3.5 w-3.5" />
                {t.autoCrop}
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => setIsCropOpen(true)}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800 transition-colors hover:border-emerald-600/40 hover:bg-emerald-50/60 hover:text-emerald-900 disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                <Crop className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                {t.cropImage}
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleToggleEnhance()}
                aria-pressed={isEnhanced}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                  isEnhanced
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {isEnhanced ? t.enhancedLabel : t.enhanceImage}
              </button>
            </div>

            {/* Secondary Image Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleRotate}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  {t.rotateRight}
                </button>
                {onInspectImage && (
                  <button
                    type="button"
                    onClick={() => onInspectImage(imageDataUrl, title)}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                    {t.zoomImage}
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {t.replaceImage}
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onImageChange(null)}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50 disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 dark:border-rose-900/60 dark:bg-slate-800 dark:text-rose-400 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t.removeImage}
                </button>
              </div>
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

      <ImageCropModal
        isOpen={isCropOpen}
        imageDataUrl={imageDataUrl}
        title={title}
        lang={lang}
        onApply={(croppedUrl, enhanced) => {
          setPreEnhanceUrl(imageDataUrl);
          setIsEnhanced(enhanced);
          onImageChange(croppedUrl);
        }}
        onClose={() => setIsCropOpen(false)}
      />
    </div>
  );
}
