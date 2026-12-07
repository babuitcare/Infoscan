import { Suspense, lazy, useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  Moon,
  RotateCcw,
  ScanLine,
  Settings,
  Sun,
  User,
  Wrench,
} from 'lucide-react';
import { BrandLogo } from './components/BrandLogo';
import { Preloader } from './components/Preloader';
import { ResultsPanel } from './components/ResultsPanel';
import { WhatsAppIcon } from './components/SocialIcons';
import { UploadZone } from './components/UploadZone';
import { UI_STRINGS } from './i18n/strings';

const CameraModal = lazy(() =>
  import('./components/CameraModal').then((m) => ({ default: m.CameraModal }))
);
const DeveloperSection = lazy(() =>
  import('./components/DeveloperSection').then((m) => ({ default: m.DeveloperSection }))
);
const GuideView = lazy(() =>
  import('./components/GuideView').then((m) => ({ default: m.GuideView }))
);
const HistoryView = lazy(() =>
  import('./components/HistoryView').then((m) => ({ default: m.HistoryView }))
);
const ImagePreviewModal = lazy(() =>
  import('./components/ImagePreviewModal').then((m) => ({
    default: m.ImagePreviewModal,
  }))
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({
    default: m.SettingsModal,
  }))
);
const ToolsView = lazy(() =>
  import('./components/ToolsView').then((m) => ({ default: m.ToolsView }))
);
import type {
  AppSettings,
  DocumentType,
  DraftScanState,
  ScanHistoryItem,
  ScanImageInput,
  ScannedDocumentResult,
  UiLang,
} from './types/scanner';
import {
  assessImageQuality,
  copyToClipboard,
  createOcrHighContrastVariant,
  makeThumbnailDataUrl,
  processImageFile,
} from './utils/imageUtils';
import { playConfirmationTone } from './utils/soundUtils';

type ActiveView = 'scanner' | 'tools' | 'history' | 'guide' | 'developer';

const HISTORY_STORAGE_KEY = 'porichoy_scan_history_v1';
const DRAFT_STORAGE_KEY = 'info_scan_draft_v1';
const SETTINGS_STORAGE_KEY = 'info_scan_settings_v1';
const LANG_STORAGE_KEY = 'porichoy_lang_v1';
const THEME_STORAGE_KEY = 'porichoy_theme_v1';
const SRIJON_SOFT_URL = 'https://srijonsoft.tech/?i=1';
const WHATSAPP_URL = 'https://wa.me/8801331352904';

const DEFAULT_SETTINGS: AppSettings = {
  enableBackSideUpload: false,
  autoCropOnUpload: false,
  autoEnhanceOnUpload: false,
  autoFormatFields: true,
  autoSaveHistory: true,
  autoCopyPrimaryId: false,
  soundFeedback: true,
};

function loadStoredSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadStoredHistory(): ScanHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadStoredDraft(): DraftScanState | null {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DraftScanState>;
    if (
      parsed &&
      typeof parsed.savedAt === 'number' &&
      parsed.result &&
      Array.isArray(parsed.result.fields) &&
      parsed.originalResult &&
      Array.isArray(parsed.originalResult.fields)
    ) {
      return parsed as DraftScanState;
    }
    return null;
  } catch {
    return null;
  }
}

function hasManualEdits(
  current: ScannedDocumentResult,
  original: ScannedDocumentResult | null
): boolean {
  if (!original) return false;
  return current.fields.some((f) => {
    const orig = original.fields.find((o) => o.key === f.key);
    return Boolean(orig) && (orig?.valueBn !== f.valueBn || orig?.valueEn !== f.valueEn);
  });
}

export function App() {
  const [lang, setLang] = useState<UiLang>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === 'en' ? 'en' : 'bn';
    } catch {
      return 'bn';
    }
  });

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [activeView, setActiveView] = useState<ActiveView>('scanner');
  const [documentType, setDocumentType] = useState<DocumentType>('auto');
  const [frontImage, setFrontImage] = useState<string | null>(null);
  const [backImage, setBackImage] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [result, setResult] = useState<ScannedDocumentResult | null>(null);
  const [originalResult, setOriginalResult] =
    useState<ScannedDocumentResult | null>(null);
  const [scanSessionId, setScanSessionId] = useState<number>(0);

  const [settings, setSettings] = useState<AppSettings>(loadStoredSettings);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [history, setHistory] = useState<ScanHistoryItem[]>(loadStoredHistory);
  const [pendingDraft, setPendingDraft] = useState<DraftScanState | null>(loadStoredDraft);
  const [cameraSide, setCameraSide] = useState<'front' | 'back' | null>(null);
  const [inspectTarget, setInspectTarget] = useState<{
    dataUrl: string;
    title: string;
  } | null>(null);
  const [showPreloader, setShowPreloader] = useState(true);

  const t = UI_STRINGS[lang];

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2600);
  };

  const updateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      if (patch.enableBackSideUpload === false) {
        setBackImage(null);
      }
      return next;
    });
  };

  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage quota errors
    }
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  // Global Ctrl+V screenshot paste support on scanner view
  useEffect(() => {
    if (activeView !== 'scanner') return;

    const handlePaste = async (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (!file) continue;
          e.preventDefault();
          try {
            const processed = await processImageFile(file);
            if (!settings.enableBackSideUpload) {
              setFrontImage(processed);
            } else {
              setFrontImage((currFront) => {
                if (!currFront) return processed;
                setBackImage((currBack) => currBack || processed);
                return currFront;
              });
            }
          } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : t.errorGeneric);
          }
          break;
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [activeView, settings.enableBackSideUpload, t.errorGeneric]);

  // Idle prefetch secondary routes after initial render for instant tab switching
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void import('./components/ToolsView');
      void import('./components/HistoryView');
      void import('./components/GuideView');
      void import('./components/DeveloperSection');
      void import('./components/SettingsModal');
    }, 750);
    return () => window.clearTimeout(timer);
  }, []);

  // Ctrl+Enter / Cmd+Enter shortcut to scan on scanner view
  useEffect(() => {
    if (activeView !== 'scanner') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        if (!isScanning && (frontImage || backImage)) {
          e.preventDefault();
          void handleScan();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const persistHistory = (items: ScanHistoryItem[]) => {
    setHistory(items);
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(items.slice(0, 20)));
    } catch {
      // Ignore quota exceeded
    }
  };

  const clearSavedDraft = () => {
    setPendingDraft(null);
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const syncDraftToStorage = (
    nextResult: ScannedDocumentResult,
    origResult: ScannedDocumentResult | null
  ) => {
    if (!origResult) return;
    if (hasManualEdits(nextResult, origResult)) {
      const draft: DraftScanState = {
        savedAt: Date.now(),
        result: nextResult,
        originalResult: origResult,
      };
      try {
        localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
      } catch {
        // Ignore storage quota errors
      }
      setPendingDraft(null);
    } else {
      clearSavedDraft();
    }
  };

  const handleReset = () => {
    setFrontImage(null);
    setBackImage(null);
    setResult(null);
    setOriginalResult(null);
    setErrorMessage(null);
    clearSavedDraft();
    setActiveView('scanner');
  };

  const handleScan = async (forceEnhanced = false) => {
    const images: ScanImageInput[] = [];
    if (frontImage) images.push({ dataUrl: frontImage, side: 'front' });
    if (settings.enableBackSideUpload && backImage) {
      images.push({ dataUrl: backImage, side: 'back' });
    }

    if (images.length === 0) {
      setErrorMessage(t.errorMissingFront);
      return;
    }

    setIsScanning(true);
    setErrorMessage(null);

    try {
      // Automatically generate a high-contrast sharpened OCR companion view for low-quality photos
      if (frontImage) {
        const quality = forceEnhanced
          ? { isLowQuality: true }
          : await assessImageQuality(frontImage);
        if (quality.isLowQuality) {
          const companion = await createOcrHighContrastVariant(frontImage);
          images.push({ dataUrl: companion, side: 'enhanced' });
        }
      }
      const response = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          images,
          documentType,
        }),
      });

      const payload = (await response.json()) as {
        result?: ScannedDocumentResult;
        error?: string;
      };

      if (!response.ok || !payload.result) {
        throw new Error(payload.error || t.errorGeneric);
      }

      const scanned = payload.result;
      setResult(scanned);
      setOriginalResult(structuredClone(scanned));
      setScanSessionId((prev) => prev + 1);
      clearSavedDraft();

      if (scanned.detectedDocumentType !== 'unknown' && scanned.fields.length > 0) {
        if (settings.soundFeedback) {
          playConfirmationTone();
        }

        if (settings.autoCopyPrimaryId && scanned.primaryIdNumber) {
          const copied = await copyToClipboard(scanned.primaryIdNumber);
          if (copied) {
            showToast(
              lang === 'bn'
                ? `নম্বর কপি হয়েছে: ${scanned.primaryIdNumber}`
                : `Primary ID copied: ${scanned.primaryIdNumber}`
            );
          }
        } else {
          showToast(
            lang === 'bn'
              ? `${scanned.fields.length}টি তথ্য শনাক্ত হয়েছে`
              : `${scanned.fields.length} fields extracted`
          );
        }

        if (settings.autoSaveHistory) {
          const thumb = frontImage
            ? await makeThumbnailDataUrl(frontImage)
            : backImage
              ? await makeThumbnailDataUrl(backImage)
              : '';

          const newItem: ScanHistoryItem = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            scannedAt: Date.now(),
            documentType: scanned.detectedDocumentType,
            summaryNameBn: scanned.summaryNameBn,
            summaryNameEn: scanned.summaryNameEn,
            primaryIdNumber: scanned.primaryIdNumber,
            thumbnailDataUrl: thumb,
            result: scanned,
          };
          persistHistory([newItem, ...history].slice(0, 20));
        }
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : t.errorGeneric);
    } finally {
      setIsScanning(false);
    }
  };

  const handleFieldChange = (key: string, side: 'bn' | 'en', value: string) => {
    setResult((prev) => {
      if (!prev) return prev;
      const next: ScannedDocumentResult = {
        ...prev,
        fields: prev.fields.map((f) => {
          if (f.key !== key) return f;
          return side === 'bn' ? { ...f, valueBn: value } : { ...f, valueEn: value };
        }),
      };
      syncDraftToStorage(next, originalResult);
      return next;
    });
  };

  const handleResetField = (key: string) => {
    if (!originalResult) return;
    const orig = originalResult.fields.find((f) => f.key === key);
    if (!orig) return;
    setResult((prev) => {
      if (!prev) return prev;
      const next: ScannedDocumentResult = {
        ...prev,
        fields: prev.fields.map((f) => (f.key === key ? { ...orig } : f)),
      };
      syncDraftToStorage(next, originalResult);
      return next;
    });
  };

  const handleRecoverDraft = () => {
    if (!pendingDraft) return;
    setResult(structuredClone(pendingDraft.result));
    setOriginalResult(structuredClone(pendingDraft.originalResult));
    setScanSessionId((prev) => prev + 1);
    setErrorMessage(null);
    setPendingDraft(null);
    setActiveView('scanner');
  };

  const handleLoadHistoryItem = (item: ScanHistoryItem) => {
    setResult(structuredClone(item.result));
    setOriginalResult(structuredClone(item.result));
    setScanSessionId((prev) => prev + 1);
    setErrorMessage(null);
    clearSavedDraft();
    setActiveView('scanner');
  };

  const navItems: Array<{
    id: ActiveView;
    label: string;
    Icon: typeof ScanLine;
    count?: number;
  }> = [
    { id: 'scanner', label: t.navScanner, Icon: ScanLine },
    { id: 'tools', label: t.navTools, Icon: Wrench },
    {
      id: 'history',
      label: t.navHistory,
      Icon: Clock,
      count: history.length > 0 ? history.length : undefined,
    },
    { id: 'guide', label: t.navGuide, Icon: BookOpen },
    { id: 'developer', label: t.navDeveloper, Icon: User },
  ];

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-slate-900 lg:flex dark:bg-[#0B0F17] dark:text-slate-100">
      {showPreloader && <Preloader onComplete={() => setShowPreloader(false)} />}
      {/* Desktop App Rail Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 flex-col justify-between border-r border-slate-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-dvh dark:border-slate-800 dark:bg-slate-900">
        <div className="space-y-6 p-5">
          <div className="space-y-1 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <BrandLogo size="md" />
              <div className="min-w-0">
                <div className="truncate text-lg font-extrabold tracking-tight text-slate-950 dark:text-white">
                  <span>Info </span>
                  <span className="text-emerald-800 dark:text-emerald-400">Scan</span>
                </div>
                <div className="truncate text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  {t.brandTagline}
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <ScanLine className="h-4 w-4" />
            {t.newScan}
          </button>

          <nav aria-label="App Navigation" className="space-y-1">
            {navItems.map(({ id, label, Icon, count }) => {
              const active = activeView === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveView(id)}
                  className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                    active
                      ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{label}</span>
                  </span>
                  {count !== undefined && (
                    <span className="font-mono-tabular text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Desktop Sidebar Footer: Settings + Srijon Soft Credit */}
        <div className="space-y-2.5 border-t border-slate-100 p-5 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            className="flex min-h-10 w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-600/40 hover:bg-emerald-50/40 hover:text-emerald-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <span className="flex items-center gap-2.5">
              <Settings className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              <span>{lang === 'bn' ? 'সিস্টেম সেটিংস' : 'System Settings'}</span>
            </span>
            <span className="text-[10px] font-medium text-slate-400">
              {settings.enableBackSideUpload ? '2-Side' : 'Fast'}
            </span>
          </button>

          <a
            href={SRIJON_SOFT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 transition-colors hover:border-emerald-600/40 hover:bg-emerald-50/40 dark:border-slate-800 dark:bg-slate-950/50 dark:hover:border-emerald-700"
          >
            <div className="min-w-0">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {t.developedBy}
              </div>
              <div className="truncate text-xs font-bold text-slate-900 group-hover:text-emerald-800 dark:text-slate-100 dark:group-hover:text-emerald-300">
                {t.developerName}
              </div>
            </div>
            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-emerald-700 dark:group-hover:text-emerald-400" />
          </a>
        </div>
      </aside>

      {/* Main App Container */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Compact App Header */}
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md lg:hidden dark:border-slate-800 dark:bg-slate-900/90">
          <a
            href="#scanner"
            onClick={(e) => {
              e.preventDefault();
              setActiveView('scanner');
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <BrandLogo size="sm" />
            <span className="text-lg font-extrabold tracking-tight text-slate-950 dark:text-white">
              Info <span className="text-emerald-800 dark:text-emerald-400">Scan</span>
            </span>
          </a>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'bn' ? 'en' : 'bn'))}
              className="inline-flex min-h-9 items-center rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {lang === 'bn' ? 'EN' : 'বাংলা'}
            </button>
            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label={isDark ? t.lightMode : t.darkMode}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              aria-label={lang === 'bn' ? 'সেটিংস' : 'Settings'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Settings className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0"
            >
              <ScanLine className="h-3.5 w-3.5" />
              {t.newScan}
            </button>
          </div>
        </header>

        {/* Desktop Workspace Top Bar */}
        <div className="no-print hidden items-center justify-between gap-6 border-b border-slate-200 bg-white px-6 py-3 lg:flex dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600 dark:text-slate-300">
            <BrandLogo size="sm" />
            <span className="text-base font-extrabold tracking-tight text-slate-950 dark:text-white">
              Info <span className="text-emerald-800 dark:text-emerald-400">Scan</span>
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">/</span>
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {navItems.find((item) => item.id === activeView)?.label}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {activeView === 'scanner' && (
              <div
                role="group"
                aria-label={t.docTypeLabel}
                className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
              >
                {(
                  [
                    ['auto', t.docAuto],
                    ['nid', t.docNid],
                    ['birth_certificate', t.docBirth],
                  ] as const
                ).map(([typeId, label]) => (
                  <button
                    key={typeId}
                    type="button"
                    onClick={() => setDocumentType(typeId)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      documentType === typeId
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            <div
              role="group"
              aria-label="Language"
              className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
            >
              <button
                type="button"
                onClick={() => setLang('bn')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  lang === 'bn'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  lang === 'en'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                English
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label={isDark ? t.lightMode : t.darkMode}
              title={isDark ? t.lightMode : t.darkMode}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              aria-label={lang === 'bn' ? 'সেটিংস' : 'Settings'}
              title={lang === 'bn' ? 'সিস্টেম সেটিংস' : 'System Settings'}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Settings className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              <span>{lang === 'bn' ? 'সেটিংস' : 'Settings'}</span>
            </button>
          </div>
        </div>

        {/* Main Viewport */}
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-5 pb-24 sm:px-6 lg:py-6 lg:pb-8">
          {activeView === 'scanner' && (
            <div className="animate-app-view space-y-5">
              {/* Mobile Document Type Selector */}
              <div className="no-print flex flex-col gap-3 lg:hidden">
                <div>
                  <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 [text-wrap:balance]">
                    {t.heroTitle}
                  </h1>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {t.heroSubtitle}
                  </p>
                </div>
                <div
                  role="group"
                  aria-label={t.docTypeLabel}
                  className="grid grid-cols-3 gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-800"
                >
                  {(
                    [
                      ['auto', t.docAuto],
                      ['nid', t.docNid],
                      ['birth_certificate', t.docBirth],
                    ] as const
                  ).map(([typeId, label]) => (
                    <button
                      key={typeId}
                      type="button"
                      onClick={() => setDocumentType(typeId)}
                      className={`min-h-9 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors truncate ${
                        documentType === typeId
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Draft Recovery Prompt */}
              {pendingDraft && !result && (
                <div
                  role="region"
                  aria-label={t.draftBannerTitle}
                  className="no-print flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50/80 px-5 py-4 dark:border-amber-900/60 dark:bg-amber-950/25"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-amber-950 dark:text-amber-200">
                      <span>{t.draftBannerTitle}</span>
                      {(pendingDraft.result.summaryNameEn || pendingDraft.result.summaryNameBn) && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium">
                            {lang === 'bn'
                              ? pendingDraft.result.summaryNameBn || pendingDraft.result.summaryNameEn
                              : pendingDraft.result.summaryNameEn || pendingDraft.result.summaryNameBn}
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-xs text-amber-800 dark:text-amber-300">
                      {t.draftBannerDesc}{' '}
                      <span className="tabular-nums opacity-80">
                        ({new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-US', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        }).format(new Date(pendingDraft.savedAt))})
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={clearSavedDraft}
                      className="inline-flex min-h-9 items-center rounded-lg border border-amber-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100/60 whitespace-nowrap shrink-0 dark:border-amber-800 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-amber-950/60"
                    >
                      {t.dismissDraft}
                    </button>
                    <button
                      type="button"
                      onClick={handleRecoverDraft}
                      className="inline-flex min-h-9 items-center rounded-lg bg-emerald-700 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                    >
                      {t.recoverDraft}
                    </button>
                  </div>
                </div>
              )}

              {/* Dynamic Desktop Workflow Step Guide */}
              <div className="no-print hidden items-center justify-between gap-4 border-b border-slate-200/80 pb-3 text-xs lg:flex dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <span
                    className={`transition-colors ${
                      !frontImage && !backImage
                        ? 'font-bold text-emerald-800 dark:text-emerald-400'
                        : 'font-medium text-emerald-700 dark:text-emerald-500'
                    }`}
                  >
                    {lang === 'bn' ? '১. কার্ডের ছবি দিন' : '01. Upload Card'}
                  </span>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">→</span>
                  <span
                    className={`transition-colors ${
                      (frontImage || backImage) && !result
                        ? 'font-bold text-emerald-800 dark:text-emerald-400'
                        : result
                          ? 'font-medium text-emerald-700 dark:text-emerald-500'
                          : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {lang === 'bn' ? '২. স্ক্যান করুন (Ctrl+Enter)' : '02. Scan & Extract (Ctrl+Enter)'}
                  </span>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">→</span>
                  <span
                    className={`transition-colors ${
                      result
                        ? 'font-bold text-emerald-800 dark:text-emerald-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {lang === 'bn' ? '৩. বাংলা ও ইংরেজি আলাদা কপি করুন' : '03. Copy Bangla & English Fields'}
                  </span>
                </div>
                <span className="text-slate-400 dark:text-slate-500">
                  {lang === 'bn' ? 'NID · Smart Card · জন্ম নিবন্ধন' : 'NID · Smart Card · Birth Certificate'}
                </span>
              </div>

              {/* 2-Column App Workspace */}
              <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                {/* Left Column: Sticky Upload & Scan Controls */}
                <div className="no-print space-y-5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs md:p-6 lg:sticky lg:top-6 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
                  <UploadZone
                    side="front"
                    title={
                      settings.enableBackSideUpload
                        ? t.frontSideTitle
                        : lang === 'bn'
                          ? 'কার্ডের ছবি আপলোড করুন'
                          : 'Document Image'
                    }
                    hint={t.frontSideHint}
                    imageDataUrl={frontImage}
                    lang={lang}
                    autoCropOnUpload={settings.autoCropOnUpload}
                    autoEnhanceOnUpload={settings.autoEnhanceOnUpload}
                    onImageChange={setFrontImage}
                    onOpenCamera={(s) => setCameraSide(s)}
                    onInspectImage={(dataUrl, title) =>
                      setInspectTarget({ dataUrl, title })
                    }
                    onError={(msg) => setErrorMessage(msg)}
                  />

                  {settings.enableBackSideUpload && (
                    <div className="border-t border-slate-100 pt-5 dark:border-slate-800">
                      <UploadZone
                        side="back"
                        title={t.backSideTitle}
                        hint={t.backSideHint}
                        imageDataUrl={backImage}
                        lang={lang}
                        autoCropOnUpload={settings.autoCropOnUpload}
                        autoEnhanceOnUpload={settings.autoEnhanceOnUpload}
                        onImageChange={setBackImage}
                        onOpenCamera={(s) => setCameraSide(s)}
                        onInspectImage={(dataUrl, title) =>
                          setInspectTarget({ dataUrl, title })
                        }
                        onError={(msg) => setErrorMessage(msg)}
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{t.pasteHint}</span>
                    <button
                      type="button"
                      onClick={() => setIsSettingsOpen(true)}
                      className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline whitespace-nowrap shrink-0 dark:text-emerald-400"
                    >
                      <Settings className="h-3.5 w-3.5" />
                      <span>{lang === 'bn' ? 'সেটিংস' : 'Settings'}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                    <button
                      type="button"
                      disabled={isScanning || (!frontImage && !(settings.enableBackSideUpload && backImage))}
                      onClick={() => void handleScan()}
                      className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#064E3B] to-[#047857] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:from-[#022C22] hover:to-[#065F46] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                    >
                      <ScanLine className="h-4 w-4" />
                      {isScanning ? t.scanningBtn : t.scanNow}
                    </button>

                    {(frontImage || backImage || result) && (
                      <button
                        type="button"
                        disabled={isScanning}
                        onClick={handleReset}
                        className="inline-flex min-h-12 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        <RotateCcw className="h-4 w-4" />
                        {t.clearAll}
                      </button>
                    )}
                  </div>
                </div>

                {/* Right Column: Extracted Fields with Individual Copy Buttons */}
                <div className="lg:col-span-7">
                  <ResultsPanel
                    key={scanSessionId}
                    lang={lang}
                    isScanning={isScanning}
                    errorMessage={errorMessage}
                    result={result}
                    originalResult={originalResult}
                    defaultAutoFormat={settings.autoFormatFields}
                    onFieldChange={handleFieldChange}
                    onResetField={handleResetField}
                    onOpenTools={() => setActiveView('tools')}
                    onRetryEnhanced={() => void handleScan(true)}
                  />
                </div>
              </div>
            </div>
          )}

          <Suspense
            fallback={
              <div className="space-y-4 py-4">
                <div className="h-8 w-56 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
                <div className="h-64 w-full animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/60" />
              </div>
            }
          >
            {activeView === 'tools' && (
              <div className="animate-app-view">
                <ToolsView lang={lang} activeResult={result} />
              </div>
            )}

            {activeView === 'history' && (
              <div className="animate-app-view">
                <HistoryView
                  lang={lang}
                  items={history}
                  onLoadItem={handleLoadHistoryItem}
                  onDeleteItem={(id) =>
                    persistHistory(history.filter((item) => item.id !== id))
                  }
                  onClearAll={() => persistHistory([])}
                />
              </div>
            )}

            {activeView === 'guide' && (
              <div className="animate-app-view">
                <GuideView lang={lang} onStartScan={() => setActiveView('scanner')} />
              </div>
            )}

            {activeView === 'developer' && (
              <div className="animate-app-view">
                <DeveloperSection lang={lang} />
              </div>
            )}
          </Suspense>

          {/* Footer Attribution (always accessible on mobile & desktop) */}
          <footer className="no-print mt-8 border-t border-slate-200 pt-5 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <span>{t.developedBy} </span>
            <a
              href={SRIJON_SOFT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-emerald-700 underline-offset-2 hover:underline dark:text-emerald-400"
            >
              {t.developerName}
            </a>
          </footer>
        </main>
      </div>

      {/* Floating WhatsApp Button (shown on all pages except Developer page) */}
      {activeView !== 'developer' && (
        <a
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={
            lang === 'bn'
              ? 'সাহায্য বা নতুন ওয়েব/অ্যাপ তৈরির জন্য WhatsApp-এ যোগাযোগ করুন'
              : 'Chat on WhatsApp for support or custom web & app development'
          }
          title={
            lang === 'bn'
              ? 'WhatsApp: 01331352904 — সাহায্য বা ওয়েব/অ্যাপ প্রজেক্ট'
              : 'WhatsApp: 01331352904 — Help & Custom Web/App Projects'
          }
          className="no-print group fixed right-3.5 bottom-20 z-40 inline-flex h-11 items-center gap-2 rounded-full bg-gradient-to-r from-[#064E3B] to-[#15803D] px-3.5 text-xs font-semibold text-white shadow-[0_8px_24px_rgba(2,44,34,0.34)] ring-1 ring-white/20 transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(2,44,34,0.45)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 sm:px-4 lg:right-6 lg:bottom-6"
        >
          <WhatsAppIcon className="h-4.5 w-4.5 shrink-0 text-emerald-100" />
          <span className="hidden whitespace-nowrap sm:inline">WhatsApp</span>
        </a>
      )}

      {/* Mobile Native App Bottom Tab Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="no-print fixed right-0 bottom-0 left-0 z-40 grid h-16 grid-cols-5 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden dark:border-slate-800 dark:bg-slate-900/95"
      >
        {navItems.map(({ id, label, Icon }) => {
          const active = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveView(id)}
              className={`relative flex min-h-[44px] flex-col items-center justify-center gap-1 transition-all active:scale-95 ${
                active
                  ? 'text-emerald-800 dark:text-emerald-400'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-0.5 w-7 rounded-full bg-emerald-700 dark:bg-emerald-400"
                />
              )}
              <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.9} />
              <span className="max-w-[72px] truncate text-[10px] font-semibold tracking-tight">
                {label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* App Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="no-print animate-app-view fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-emerald-700/30 bg-[#022C22] px-4 py-2 text-xs font-semibold text-white shadow-lg lg:bottom-6"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span className="whitespace-nowrap">{toastMessage}</span>
        </div>
      )}

      <Suspense fallback={null}>
        <CameraModal
          isOpen={cameraSide !== null}
          side={cameraSide || 'front'}
          lang={lang}
          onCapture={(dataUrl) => {
            if (cameraSide === 'front') setFrontImage(dataUrl);
            if (cameraSide === 'back') setBackImage(dataUrl);
          }}
          onClose={() => setCameraSide(null)}
        />

        <ImagePreviewModal
          imageDataUrl={inspectTarget?.dataUrl ?? null}
          title={inspectTarget?.title ?? ''}
          lang={lang}
          onClose={() => setInspectTarget(null)}
        />

        <SettingsModal
          isOpen={isSettingsOpen}
          lang={lang}
          isDark={isDark}
          settings={settings}
          historyCount={history.length}
          onLangChange={setLang}
          onDarkChange={setIsDark}
          onUpdateSettings={updateSettings}
          onClearHistory={() => {
            persistHistory([]);
            showToast(lang === 'bn' ? 'ইতিহাস মুছে ফেলা হয়েছে' : 'History cleared');
          }}
          onResetDefaults={() => {
            setSettings(DEFAULT_SETTINGS);
            try {
              localStorage.setItem(
                SETTINGS_STORAGE_KEY,
                JSON.stringify(DEFAULT_SETTINGS)
              );
            } catch {
              // Ignore storage errors
            }
            setBackImage(null);
            showToast(
              lang === 'bn'
                ? 'সেটিংস ডিফল্টে রিসেট হয়েছে'
                : 'Settings reset to defaults'
            );
          }}
          onClose={() => setIsSettingsOpen(false)}
        />
      </Suspense>
    </div>
  );
}

export default App;
