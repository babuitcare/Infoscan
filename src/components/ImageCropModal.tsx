import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Crop,
  RotateCcw,
  RotateCw,
  Scan,
  Sparkles,
  X,
} from 'lucide-react';
import { UI_STRINGS } from '../i18n/strings';
import type { UiLang } from '../types/scanner';
import {
  cropImageDataUrl,
  detectDocumentBounds,
  rotateImageDataUrl,
  type CropRect,
} from '../utils/imageUtils';

interface ImageCropModalProps {
  isOpen: boolean;
  imageDataUrl: string | null;
  title: string;
  lang: UiLang;
  onApply: (croppedDataUrl: string, enhanced: boolean) => void;
  onClose: () => void;
}

type DragHandle =
  | 'move'
  | 'nw'
  | 'ne'
  | 'sw'
  | 'se'
  | 'n'
  | 's'
  | 'w'
  | 'e';

type AspectPreset = 'free' | 'nid' | 'doc';

const FULL_CROP: CropRect = { x: 0.03, y: 0.03, width: 0.94, height: 0.94 };
const MIN_SIZE = 0.12;

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function ImageCropModal({
  isOpen,
  imageDataUrl,
  title,
  lang,
  onApply,
  onClose,
}: ImageCropModalProps) {
  const t = UI_STRINGS[lang];
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [workingUrl, setWorkingUrl] = useState<string | null>(imageDataUrl);
  const [crop, setCrop] = useState<CropRect>(FULL_CROP);
  const [aspectPreset, setAspectPreset] = useState<AspectPreset>('free');
  const [enhanceOnApply, setEnhanceOnApply] = useState(true);
  const [isDetecting, setIsDetecting] = useState(false);
  const [isApplying, setIsApplying] = useState(false);

  const dragRef = useRef<{
    handle: DragHandle;
    startX: number;
    startY: number;
    startCrop: CropRect;
    stageW: number;
    stageH: number;
  } | null>(null);

  const runAutoDetect = useCallback(async (src: string) => {
    setIsDetecting(true);
    try {
      const detected = await detectDocumentBounds(src);
      setCrop(detected);
      setAspectPreset('free');
    } finally {
      setIsDetecting(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen && imageDataUrl) {
      setWorkingUrl(imageDataUrl);
      setAspectPreset('free');
      void runAutoDetect(imageDataUrl);
    }
  }, [isOpen, imageDataUrl, runAutoDetect]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen || !workingUrl) return null;

  const applyAspectPreset = (preset: AspectPreset) => {
    setAspectPreset(preset);
    if (preset === 'free' || !stageRef.current) return;

    const rect = stageRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const targetRatio = preset === 'nid' ? 85.6 / 54 : 1 / 1.414;
    const stageRatio = rect.width / rect.height;
    // Normalized height corresponding to targetRatio at current width
    const desiredRatioNorm = targetRatio / stageRatio;

    let nw = crop.width;
    let nh = nw / desiredRatioNorm;
    if (nh > 0.92) {
      nh = 0.92;
      nw = nh * desiredRatioNorm;
    }
    if (nw > 0.94) {
      nw = 0.94;
      nh = nw / desiredRatioNorm;
    }

    const cx = crop.x + crop.width / 2;
    const cy = crop.y + crop.height / 2;
    const nx = clamp(cx - nw / 2, 0, 1 - nw);
    const ny = clamp(cy - nh / 2, 0, 1 - nh);

    setCrop({ x: nx, y: ny, width: nw, height: nh });
  };

  const handlePointerDown = (
    e: React.PointerEvent<HTMLElement>,
    handle: DragHandle
  ) => {
    e.preventDefault();
    e.stopPropagation();
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      handle,
      startX: e.clientX,
      startY: e.clientY,
      startCrop: crop,
      stageW: rect.width,
      stageH: rect.height,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag) return;

    const dx = (e.clientX - drag.startX) / drag.stageW;
    const dy = (e.clientY - drag.startY) / drag.stageH;
    const s = drag.startCrop;

    if (drag.handle === 'move') {
      const nx = clamp(s.x + dx, 0, 1 - s.width);
      const ny = clamp(s.y + dy, 0, 1 - s.height);
      setCrop({ ...s, x: nx, y: ny });
      return;
    }

    let left = s.x;
    let top = s.y;
    let right = s.x + s.width;
    let bottom = s.y + s.height;

    if (drag.handle.includes('w')) {
      left = clamp(s.x + dx, 0, right - MIN_SIZE);
    }
    if (drag.handle.includes('e')) {
      right = clamp(s.x + s.width + dx, left + MIN_SIZE, 1);
    }
    if (drag.handle.includes('n')) {
      top = clamp(s.y + dy, 0, bottom - MIN_SIZE);
    }
    if (drag.handle.includes('s')) {
      bottom = clamp(s.y + s.height + dy, top + MIN_SIZE, 1);
    }

    setCrop({
      x: left,
      y: top,
      width: right - left,
      height: bottom - top,
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const handleRotateInModal = async () => {
    if (!workingUrl) return;
    setIsDetecting(true);
    try {
      const rotated = await rotateImageDataUrl(workingUrl, 90);
      setWorkingUrl(rotated);
      const detected = await detectDocumentBounds(rotated);
      setCrop(detected);
    } finally {
      setIsDetecting(false);
    }
  };

  const handleConfirmCrop = async () => {
    if (!workingUrl) return;
    setIsApplying(true);
    try {
      const cropped = await cropImageDataUrl(workingUrl, crop, {
        enhance: enhanceOnApply,
      });
      onApply(cropped, enhanceOnApply);
      onClose();
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-xs sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={t.cropModalTitle}
    >
      <div className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900 text-slate-100 shadow-2xl">
        {/* Top Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Crop className="h-4 w-4 text-emerald-400 shrink-0" />
              <span className="truncate">{t.cropModalTitle}</span>
              {title && (
                <span className="hidden text-xs font-medium text-slate-400 sm:inline">
                  · {title}
                </span>
              )}
            </div>
            <p className="mt-0.5 truncate text-[11px] text-slate-400">
              {t.cropModalHint}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300 transition-colors hover:bg-slate-700 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-4 py-2.5 sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isDetecting || isApplying}
              onClick={() => void runAutoDetect(workingUrl)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-600 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Scan className="h-3.5 w-3.5" />
              <span>{t.autoCrop}</span>
            </button>

            <button
              type="button"
              disabled={isDetecting || isApplying}
              onClick={() => void handleRotateInModal()}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span>{t.rotateRight}</span>
            </button>

            <button
              type="button"
              disabled={isDetecting || isApplying}
              onClick={() => {
                setAspectPreset('free');
                setCrop({ x: 0, y: 0, width: 1, height: 1 });
              }}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t.cropReset}</span>
            </button>
          </div>

          {/* Aspect Presets */}
          <div className="flex items-center gap-1 rounded-lg bg-slate-800 p-1">
            {(
              [
                { id: 'free', label: t.cropAspectFree },
                { id: 'nid', label: t.cropAspectNid },
                { id: 'doc', label: t.cropAspectDoc },
              ] as const
            ).map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyAspectPreset(preset.id)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  aspectPreset === preset.id
                    ? 'bg-slate-950 text-emerald-400 shadow-xs'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Interactive Crop Stage */}
        <div className="flex min-h-[260px] flex-1 items-center justify-center overflow-hidden bg-slate-950 p-4 sm:p-6">
          <div
            ref={stageRef}
            className="relative inline-block max-h-[54vh] select-none touch-none overflow-hidden rounded-lg"
          >
            <img
              src={workingUrl}
              alt={title}
              draggable={false}
              className="pointer-events-none block max-h-[54vh] w-auto max-w-full select-none object-contain"
            />

            {/* Crop Selection Overlay */}
            <div
              onPointerDown={(e) => handlePointerDown(e, 'move')}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              style={{
                left: `${crop.x * 100}%`,
                top: `${crop.y * 100}%`,
                width: `${crop.width * 100}%`,
                height: `${crop.height * 100}%`,
                boxShadow: '0 0 0 9999px rgba(2, 6, 23, 0.64)',
              }}
              className="absolute cursor-move border-2 border-emerald-400"
            >
              {/* Rule-of-thirds precision guides */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3"
              >
                <div className="border-r border-b border-white/25" />
                <div className="border-r border-b border-white/25" />
                <div className="border-b border-white/25" />
                <div className="border-r border-b border-white/25" />
                <div className="border-r border-b border-white/25" />
                <div className="border-b border-white/25" />
                <div className="border-r border-white/25" />
                <div className="border-r border-white/25" />
                <div />
              </div>

              {/* 4 Corner Handles */}
              {(
                [
                  { id: 'nw', cls: '-top-2 -left-2 cursor-nwse-resize' },
                  { id: 'ne', cls: '-top-2 -right-2 cursor-nesw-resize' },
                  { id: 'sw', cls: '-bottom-2 -left-2 cursor-nesw-resize' },
                  { id: 'se', cls: '-bottom-2 -right-2 cursor-nwse-resize' },
                ] as const
              ).map(({ id, cls }) => (
                <button
                  key={id}
                  type="button"
                  aria-label={`Resize ${id}`}
                  onPointerDown={(e) => handlePointerDown(e, id)}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  className={`absolute h-5 w-5 rounded-full border-2 border-slate-950 bg-emerald-400 shadow-md touch-none ${cls}`}
                />
              ))}

              {/* 4 Edge Handles */}
              <button
                type="button"
                aria-label="Resize top"
                onPointerDown={(e) => handlePointerDown(e, 'n')}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="absolute -top-1.5 left-1/2 h-2.5 w-8 -translate-x-1/2 cursor-ns-resize rounded-full bg-emerald-300 shadow touch-none"
              />
              <button
                type="button"
                aria-label="Resize bottom"
                onPointerDown={(e) => handlePointerDown(e, 's')}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="absolute -bottom-1.5 left-1/2 h-2.5 w-8 -translate-x-1/2 cursor-ns-resize rounded-full bg-emerald-300 shadow touch-none"
              />
              <button
                type="button"
                aria-label="Resize left"
                onPointerDown={(e) => handlePointerDown(e, 'w')}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="absolute top-1/2 -left-1.5 h-8 w-2.5 -translate-y-1/2 cursor-ew-resize rounded-full bg-emerald-300 shadow touch-none"
              />
              <button
                type="button"
                aria-label="Resize right"
                onPointerDown={(e) => handlePointerDown(e, 'e')}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="absolute top-1/2 -right-1.5 h-8 w-2.5 -translate-y-1/2 cursor-ew-resize rounded-full bg-emerald-300 shadow touch-none"
              />
            </div>
          </div>
        </div>

        {/* Bottom Footer: Low-Quality Clarity Boost + Apply */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-slate-900 px-4 py-3 sm:px-5">
          <button
            type="button"
            onClick={() => setEnhanceOnApply((prev) => !prev)}
            className={`inline-flex min-h-9 items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              enhanceOnApply
                ? 'border-emerald-500/60 bg-emerald-950/60 text-emerald-300'
                : 'border-slate-700 bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{t.enhanceImage}</span>
            <span className="text-[10px] opacity-80">
              {enhanceOnApply ? 'ON' : 'OFF'}
            </span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-10 items-center rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              {t.close}
            </button>
            <button
              type="button"
              disabled={isApplying || isDetecting}
              onClick={() => void handleConfirmCrop()}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Check className="h-4 w-4" />
              <span>{t.cropApply}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
