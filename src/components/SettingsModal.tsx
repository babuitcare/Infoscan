import { useEffect } from 'react';
import {
  Check,
  Moon,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import type { AppSettings, UiLang } from '../types/scanner';

interface SettingsModalProps {
  isOpen: boolean;
  lang: UiLang;
  isDark: boolean;
  settings: AppSettings;
  historyCount: number;
  onLangChange: (lang: UiLang) => void;
  onDarkChange: (dark: boolean) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onClearHistory: () => void;
  onResetDefaults: () => void;
  onClose: () => void;
}

interface ToggleRowProps {
  title: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}

function ToggleRow({ title, description, checked, onToggle }: ToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <div className="text-xs font-semibold text-slate-900 sm:text-sm dark:text-slate-100">
          {title}
        </div>
        <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          {description}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
          checked
            ? 'bg-emerald-700 dark:bg-emerald-600'
            : 'bg-slate-200 dark:bg-slate-700'
        }`}
      >
        <span
          className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform ${
            checked ? 'translate-x-5.5' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsModal({
  isOpen,
  lang,
  isDark,
  settings,
  historyCount,
  onLangChange,
  onDarkChange,
  onUpdateSettings,
  onClearHistory,
  onResetDefaults,
  onClose,
}: SettingsModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'bn' ? 'অ্যাপ সেটিংস' : 'App Settings'}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-app-view flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400">
              <SlidersHorizontal className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-950 sm:text-base dark:text-white">
                {lang === 'bn' ? 'সিস্টেম ও স্ক্যানার সেটিংস' : 'System & Scanner Settings'}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {lang === 'bn'
                  ? 'Info Scan-এর অটোমেশন ও ইন্টারফেস কাস্টমাইজ করুন'
                  : 'Customize Info Scan automation and workspace behavior'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'bn' ? 'বন্ধ করুন' : 'Close'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {/* Appearance & Language */}
          <div className="space-y-3">
            <h3 className="text-[11px] font-bold tracking-wider text-slate-400 uppercase dark:text-slate-500">
              {lang === 'bn' ? 'ভাষা ও থিম' : 'Interface & Theme'}
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/50">
                <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {lang === 'bn' ? 'অ্যাপের ভাষা' : 'App Language'}
                </div>
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-200/80 p-1 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => onLangChange('bn')}
                    className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                      lang === 'bn'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    বাংলা
                  </button>
                  <button
                    type="button"
                    onClick={() => onLangChange('en')}
                    className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                      lang === 'en'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/50">
                <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {lang === 'bn' ? 'ডিসপ্লে মোড' : 'Appearance'}
                </div>
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-200/80 p-1 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => onDarkChange(false)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition-colors ${
                      !isDark
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-400'
                    }`}
                  >
                    <Sun className="h-3.5 w-3.5" />
                    <span>{lang === 'bn' ? 'লাইট' : 'Light'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDarkChange(true)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition-colors ${
                      isDark
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    <Moon className="h-3.5 w-3.5" />
                    <span>{lang === 'bn' ? 'ডার্ক' : 'Dark'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Image & Scanner Automation */}
          <div className="space-y-1">
            <h3 className="text-[11px] font-bold tracking-wider text-slate-400 uppercase dark:text-slate-500">
              {lang === 'bn' ? 'স্ক্যানার ও ইমেজ সিস্টেম' : 'Scanner & Image Engine'}
            </h3>
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white px-4 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-950/40">
              <ToggleRow
                title={
                  lang === 'bn'
                    ? 'আপলোডের সাথে সাথে অটো ক্রপ'
                    : 'Auto-Crop on Image Upload'
                }
                description={
                  lang === 'bn'
                    ? 'ছবি দেওয়ার সাথে সাথে অটোমেটিক কার্ড শনাক্ত করে ব্যাকগ্রাউন্ড বাদ দেবে'
                    : 'Automatically detect card borders and trim background right after upload'
                }
                checked={settings.autoCropOnUpload}
                onToggle={() =>
                  onUpdateSettings({ autoCropOnUpload: !settings.autoCropOnUpload })
                }
              />
              <ToggleRow
                title={
                  lang === 'bn'
                    ? 'লো-কোয়ালিটি অটো ক্লিয়ার বুস্ট'
                    : 'Auto Clarity Boost (Low-Quality)'
                }
                description={
                  lang === 'bn'
                    ? 'ঝাপসা বা কম আলোর ছবির শার্পনেস ও কনট্রাস্ট স্বয়ংক্রিয়ভাবে বাড়াবে'
                    : 'Automatically enhance contrast and sharpen blurry or dark photos'
                }
                checked={settings.autoEnhanceOnUpload}
                onToggle={() =>
                  onUpdateSettings({
                    autoEnhanceOnUpload: !settings.autoEnhanceOnUpload,
                  })
                }
              />
              <ToggleRow
                title={
                  lang === 'bn'
                    ? 'এনআইডি পেছনের অংশ (Back Side) আপলোড'
                    : 'Show NID Back Side Upload'
                }
                description={
                  lang === 'bn'
                    ? 'প্রয়োজন হলে ২-পাশ একসাথে স্ক্যান করতে চালু করুন (ডিফল্ট বন্ধ)'
                    : 'Enable dual-side upload box if you also want to attach NID back side'
                }
                checked={settings.enableBackSideUpload}
                onToggle={() =>
                  onUpdateSettings({
                    enableBackSideUpload: !settings.enableBackSideUpload,
                  })
                }
              />
            </div>
          </div>

          {/* OCR Productivity & System */}
          <div className="space-y-1">
            <h3 className="text-[11px] font-bold tracking-wider text-slate-400 uppercase dark:text-slate-500">
              {lang === 'bn' ? 'প্রোডাক্টিভিটি ও আউটপুট' : 'Productivity & Output'}
            </h3>
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white px-4 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-950/40">
              <ToggleRow
                title={
                  lang === 'bn'
                    ? 'অটো ফরম্যাটিং (DD/MM/YYYY ও নম্বর)'
                    : 'Smart Auto-Formatting'
                }
                description={
                  lang === 'bn'
                    ? 'জন্ম তারিখ ও এনআইডি/জন্ম নিবন্ধন নম্বর পড়ার সুবিধার্থে ফরম্যাট করবে'
                    : 'Format dates as DD/MM/YYYY and group ID digits cleanly by default'
                }
                checked={settings.autoFormatFields}
                onToggle={() =>
                  onUpdateSettings({ autoFormatFields: !settings.autoFormatFields })
                }
              />
              <ToggleRow
                title={
                  lang === 'bn'
                    ? 'স্ক্যানের পর মূল নম্বর অটো কপি'
                    : 'Auto-Copy Primary ID After Scan'
                }
                description={
                  lang === 'bn'
                    ? 'তথ্য বের হওয়া মাত্র এনআইডি বা জন্ম নিবন্ধন নম্বর ক্লিপবোর্ডে কপি হবে'
                    : 'Automatically copy the extracted NID or Birth Reg. number on completion'
                }
                checked={settings.autoCopyPrimaryId}
                onToggle={() =>
                  onUpdateSettings({
                    autoCopyPrimaryId: !settings.autoCopyPrimaryId,
                  })
                }
              />
              <ToggleRow
                title={
                  lang === 'bn'
                    ? 'স্ক্যান ইতিহাস স্বয়ংক্রিয় সংরক্ষণ'
                    : 'Auto-Save Scan History'
                }
                description={
                  lang === 'bn'
                    ? 'দ্রুত খুঁজে পেতে আপনার ব্রাউজারে সর্বশেষ ২০টি স্ক্যান সংরক্ষণ করবে'
                    : 'Store up to 20 recent scans locally in your browser'
                }
                checked={settings.autoSaveHistory}
                onToggle={() =>
                  onUpdateSettings({ autoSaveHistory: !settings.autoSaveHistory })
                }
              />
              <ToggleRow
                title={
                  lang === 'bn' ? 'কনফার্মেশন সাউন্ড' : 'Completion Sound Feedback'
                }
                description={
                  lang === 'bn'
                    ? 'স্ক্যান সম্পন্ন হলে মৃদু অডিও সংকেত দেবে'
                    : 'Play a subtle chime when OCR extraction finishes'
                }
                checked={settings.soundFeedback}
                onToggle={() =>
                  onUpdateSettings({ soundFeedback: !settings.soundFeedback })
                }
              />
            </div>
          </div>

          {/* Data & Reset */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/50">
            <div className="text-xs text-slate-600 dark:text-slate-400">
              {lang === 'bn' ? 'সংরক্ষিত ইতিহাস:' : 'Saved History:'}{' '}
              <span className="font-mono-tabular font-bold text-slate-900 dark:text-slate-100">
                {historyCount}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {historyCount > 0 && (
                <button
                  type="button"
                  onClick={onClearHistory}
                  className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50 dark:border-rose-900/60 dark:bg-slate-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{lang === 'bn' ? 'ইতিহাস মুছুন' : 'Clear History'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onResetDefaults}
                className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{lang === 'bn' ? 'ডিফল্ট' : 'Defaults'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end border-t border-slate-200 px-5 py-3 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
          >
            <Check className="h-4 w-4" />
            <span>{lang === 'bn' ? 'সম্পন্ন' : 'Done'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
