import { useEffect, useRef, useState } from 'react';
import { BrandLogo } from './BrandLogo';

interface PreloaderProps {
  onComplete: () => void;
}

export function Preloader({ onComplete }: PreloaderProps) {
  const [progress, setProgress] = useState(25);
  const [stageIndex, setStageIndex] = useState(0);
  const [isFading, setIsFading] = useState(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const stages = [
    'Initializing OCR Workspace',
    'Loading Bilingual Engine',
    'Ready',
  ];

  useEffect(() => {
    const t1 = window.setTimeout(() => {
      setProgress(68);
      setStageIndex(1);
    }, 100);
    const t2 = window.setTimeout(() => {
      setProgress(100);
      setStageIndex(2);
    }, 300);
    const t3 = window.setTimeout(() => setIsFading(true), 480);
    const t4 = window.setTimeout(() => onCompleteRef.current(), 680);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-between overflow-hidden bg-[#F8FAFC] px-6 py-10 transition-opacity duration-200 dark:bg-[#080C14] ${
        isFading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      role="status"
      aria-label="Loading Info Scan"
    >
      {/* Subtle Ambient Optical Diffusion */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-500/10 blur-3xl dark:bg-emerald-500/15"
      />

      <div className="h-6" />

      {/* Center Emblem & Scanner Sweep */}
      <div className="relative flex w-full max-w-xs flex-col items-center text-center">
        <div className="relative mb-6 flex h-24 w-24 items-center justify-center rounded-3xl border border-slate-200/80 bg-white/90 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
          <BrandLogo size="lg" />
          {/* Optical Scan Line Sweep */}
          <div
            aria-hidden="true"
            className="animate-scan-sweep pointer-events-none absolute inset-x-3 top-1/2 h-0.5 rounded-full bg-gradient-to-r from-transparent via-emerald-400 to-transparent"
          />
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Info Scan
        </h1>
        <p className="mt-1.5 text-xs font-medium tracking-wide text-slate-500 dark:text-slate-400">
          NID &amp; Birth Registration Bilingual OCR
        </p>

        {/* Sleek Linear Progress */}
        <div className="mt-7 w-56 space-y-2">
          <div className="h-1 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-700 to-emerald-500 transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-400 dark:text-slate-500">
            <span>{stages[stageIndex]}</span>
            <span className="font-mono-tabular">{progress}%</span>
          </div>
        </div>
      </div>

      {/* Modern Developer Signature */}
      <div className="relative flex flex-col items-center text-center">
        <div className="mb-3 h-px w-12 bg-slate-200 dark:bg-slate-800" />
        <p className="text-[11px] font-medium tracking-wide text-slate-400 dark:text-slate-500">
          Developed by
        </p>
        <p className="mt-0.5 text-base font-bold tracking-tight text-emerald-800 dark:text-emerald-400">
          Srijon Soft
        </p>
        <p className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
          srijonsoft.tech
        </p>
      </div>
    </div>
  );
}
