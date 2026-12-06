import { useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Code2,
  Copy,
  Globe,
  Layers,
  Smartphone,
} from 'lucide-react';
import type { UiLang } from '../types/scanner';
import { copyToClipboard } from '../utils/imageUtils';
import { FacebookIcon, WhatsAppIcon } from './SocialIcons';

interface DeveloperSectionProps {
  lang: UiLang;
}

const DEVELOPER_PHOTO = '/assets/aistudio/download.bin__3__1debebc5.jpg';
const FACEBOOK_URL = 'https://www.facebook.com/shahenurislam.babu';
const WHATSAPP_URL = 'https://wa.me/8801331352904';
const WHATSAPP_DISPLAY = '01331352904';
const SRIJON_SOFT_URL = 'https://srijonsoft.tech/?i=1';

export function DeveloperSection({ lang }: DeveloperSectionProps) {
  const [copiedPhone, setCopiedPhone] = useState(false);

  const handleCopyPhone = async () => {
    const ok = await copyToClipboard(WHATSAPP_DISPLAY);
    if (ok) {
      setCopiedPhone(true);
      window.setTimeout(() => setCopiedPhone(false), 1800);
    }
  };

  const services =
    lang === 'bn'
      ? [
          {
            num: '০১',
            Icon: Globe,
            title: 'কাস্টম ওয়েবসাইট ও পোর্টফোলিও',
            desc: 'ব্যবসা, প্রতিষ্ঠান বা ব্যক্তিগত ব্র্যান্ডের জন্য দ্রুতগতির ও আধুনিক রেসপন্সিভ ওয়েবসাইট।',
          },
          {
            num: '০২',
            Icon: Layers,
            title: 'ওয়েব অ্যাপ, SaaS ও অটোমেশন',
            desc: 'ওসিআর টুল, ইনভেন্টরি, অ্যাডমিন ড্যাশবোর্ড, ই-কমার্স ও কাস্টম সফটওয়্যার সল্যুশন।',
          },
          {
            num: '০৩',
            Icon: Smartphone,
            title: 'মোবাইল অ্যাপ ও প্রোডাক্ট UI/UX',
            desc: 'অ্যান্ড্রয়েড ও প্রোগ্রেসিভ ওয়েব অ্যাপ (PWA) ডেভেলপমেন্টসহ প্রিমিয়াম ইন্টারফেস ডিজাইন।',
          },
        ]
      : [
          {
            num: '01',
            Icon: Globe,
            title: 'Custom Websites & Business Portals',
            desc: 'Fast, responsive, modern websites crafted for businesses, agencies, and personal brands.',
          },
          {
            num: '02',
            Icon: Layers,
            title: 'Full-Stack Web Apps & Dashboards',
            desc: 'OCR utilities, admin dashboards, SaaS tools, e-commerce systems, and workflow automation.',
          },
          {
            num: '03',
            Icon: Smartphone,
            title: 'Mobile Apps & Modern UI/UX',
            desc: 'App-grade mobile experiences, progressive web apps (PWA), and clean product design.',
          },
        ];

  const workflowSteps =
    lang === 'bn'
      ? [
          { step: '০১', label: 'আইডিয়া শেয়ার', detail: 'WhatsApp-এ প্রয়োজন জানান' },
          { step: '০২', label: 'ডিজাইন ও প্ল্যান', detail: 'আধুনিক UI/UX রোডম্যাপ' },
          { step: '০৩', label: 'ডেভেলপমেন্ট', detail: 'দ্রুত কোডিং ও টেস্টিং' },
          { step: '০৪', label: 'লঞ্চ ও সাপোর্ট', detail: 'লাইভ ও পরবর্তী সহায়তা' },
        ]
      : [
          { step: '01', label: 'Share Idea', detail: 'Message needs on WhatsApp' },
          { step: '02', label: 'UI/UX & Plan', detail: 'Clear layout & architecture' },
          { step: '03', label: 'Clean Build', detail: 'Fast engineering & testing' },
          { step: '04', label: 'Launch & Care', detail: 'Live deploy & ongoing help' },
        ];

  const capabilities =
    lang === 'bn'
      ? [
          { title: 'ওয়েব ও SaaS', sub: 'ফুল-স্ট্যাক অ্যাপ' },
          { title: 'মোবাইল ও PWA', sub: 'অ্যাপ-গ্রেড ডিজাইন' },
          { title: 'AI ও OCR টুলস', sub: 'স্মার্ট অটোমেশন' },
        ]
      : [
          { title: 'Web & SaaS', sub: 'Full-Stack Apps' },
          { title: 'Mobile & PWA', sub: 'App-Grade UX' },
          { title: 'AI & OCR Tools', sub: 'Smart Automation' },
        ];

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl dark:text-white">
          {lang === 'bn' ? 'ডেভেলপার পরিচিতি ও যোগাযোগ' : 'Developer & Custom Solutions'}
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-400">
          {lang === 'bn'
            ? 'যেকোনো কারিগরি সহায়তা অথবা আপনার নিজের ওয়েবসাইট ও অ্যাপ তৈরির জন্য সরাসরি যোগাযোগ করুন।'
            : 'Get direct support or partner with the developer to build your own custom website or app.'}
        </p>
      </div>

      {/* Main Executive Developer Profile Card */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {/* Architectural Deep Emerald Banner */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#011913] via-[#022C22] to-[#065F46] px-5 py-4 text-white sm:px-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(52,211,153,0.07)_1px,transparent_1px),linear-gradient(to_bottom,rgba(52,211,153,0.07)_1px,transparent_1px)] bg-[size:26px_26px]"
          />
          <div className="relative flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[11px] font-semibold tracking-wider text-emerald-200 uppercase">
              <Code2 className="h-3.5 w-3.5 text-emerald-300" />
              <span>Srijon Soft · Software Studio</span>
            </div>
            <a
              href={SRIJON_SOFT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-100 transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              <span>srijonsoft.tech</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* Profile Split Grid */}
        <div className="grid grid-cols-1 gap-6 p-5 sm:p-7 lg:grid-cols-12 lg:gap-8">
          {/* Portrait Column */}
          <div className="flex flex-col items-center lg:col-span-4 lg:items-start">
            <div className="w-44 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm ring-1 ring-slate-950/5 sm:w-52 lg:w-full lg:max-w-[250px] dark:border-slate-700 dark:bg-slate-800 dark:ring-white/10">
              <img
                src={DEVELOPER_PHOTO}
                alt="Shahinur Islam Babu"
                decoding="async"
                className="aspect-[4/5] w-full object-cover object-top"
              />
            </div>
          </div>

          {/* Bio, Compact Contact Dock & Steps Column */}
          <div className="flex min-w-0 flex-col justify-between space-y-5 lg:col-span-8">
            <div className="space-y-4">
              <div className="text-center lg:text-left">
                <div className="text-[11px] font-semibold tracking-wider text-emerald-800 uppercase dark:text-emerald-400">
                  {lang === 'bn' ? 'প্রতিষ্ঠাতা ও লিড ডেভেলপার' : 'Founder & Lead Developer'}
                </div>
                <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
                  Shahinur Islam Babu
                </h2>
                <p className="mt-0.5 text-xs font-medium text-slate-500 sm:text-sm dark:text-slate-400">
                  Srijon Soft · {lang === 'bn' ? 'ওয়েব, অ্যাপ ও AI সফটওয়্যার' : 'Web, App & AI Engineering'}
                </p>
              </div>

              <p className="text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
                {lang === 'bn'
                  ? 'Info Scan ব্যবহারে যেকোনো সহায়তা, টেকনিক্যাল সমস্যা সমাধান অথবা আপনার ব্যবসা ও ব্যক্তিগত ব্র্যান্ডের জন্য আধুনিক ওয়েবসাইট, ওয়েব অ্যাপ বা মোবাইল অ্যাপ তৈরি করতে সরাসরি যোগাযোগ করুন।'
                  : 'Need assistance with Info Scan, custom enhancements, or want to build a modern website, web application, or mobile app for your business or brand? Reach out directly below.'}
              </p>

              {/* Compact 3-Column Capability Strip */}
              <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/70 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-950/50">
                {capabilities.map((cap) => (
                  <div key={cap.title} className="px-2.5 py-2.5 text-center sm:px-4 sm:py-3 sm:text-left">
                    <div className="truncate text-[11px] font-bold text-slate-900 sm:text-xs dark:text-slate-100">
                      {cap.title}
                    </div>
                    <div className="mt-0.5 truncate text-[10px] text-slate-500 sm:text-[11px] dark:text-slate-400">
                      {cap.sub}
                    </div>
                  </div>
                ))}
              </div>

              {/* Compact & Premium Contact Dock */}
              <div className="space-y-2.5 pt-1">
                {/* Compact Primary WhatsApp Bar (Zero Overflow) */}
                <div className="flex items-stretch overflow-hidden rounded-xl border border-[#15803D]/25 bg-gradient-to-r from-[#022C22] via-[#064E3B] to-[#15803D] shadow-xs">
                  <a
                    href={WHATSAPP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex min-w-0 flex-1 items-center justify-between gap-3 px-3.5 py-2.5 text-white transition-colors hover:bg-white/5 sm:px-4"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15 text-emerald-100 ring-1 ring-white/15">
                        <WhatsAppIcon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold sm:text-sm">
                          {lang === 'bn' ? 'WhatsApp-এ সরাসরি কথা বলুন' : 'Chat Directly on WhatsApp'}
                        </div>
                        <div className="font-mono-tabular truncate text-[11px] text-emerald-200">
                          {WHATSAPP_DISPLAY} · {lang === 'bn' ? 'সাহায্য ও প্রজেক্ট' : 'Support & Projects'}
                        </div>
                      </div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-emerald-200 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </a>

                  <button
                    type="button"
                    onClick={() => void handleCopyPhone()}
                    aria-label="Copy WhatsApp number"
                    title={lang === 'bn' ? 'নম্বর কপি করুন' : 'Copy number'}
                    className="inline-flex shrink-0 items-center gap-1.5 border-l border-white/15 bg-black/15 px-3.5 text-xs font-semibold text-emerald-50 transition-colors hover:bg-black/25 active:scale-95"
                  >
                    {copiedPhone ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-300" />
                        <span className="hidden sm:inline">
                          {lang === 'bn' ? 'কপি' : 'Copied'}
                        </span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">
                          {lang === 'bn' ? 'কপি' : 'Copy'}
                        </span>
                      </>
                    )}
                  </button>
                </div>

                {/* Compact 2-Column Secondary Channels */}
                <div className="grid grid-cols-2 gap-2.5">
                  <a
                    href={FACEBOOK_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#1877F2] px-3 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#166FE5] active:scale-[0.98] sm:text-sm"
                  >
                    <FacebookIcon className="h-4 w-4 shrink-0" />
                    <span className="truncate">Facebook</span>
                  </a>

                  <a
                    href={SRIJON_SOFT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-emerald-600/30 hover:bg-emerald-50/40 active:scale-[0.98] sm:text-sm dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:bg-slate-800"
                  >
                    <Globe className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                    <span className="truncate">Srijon Soft</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Compact 2x2 / 4-Step Collaboration Strip */}
            <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="mb-2.5 text-[11px] font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                {lang === 'bn' ? 'কাজের ধাপসমূহ' : 'How We Build Together'}
              </div>
              <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
                {workflowSteps.map((w) => (
                  <div
                    key={w.step}
                    className="rounded-xl border border-slate-100 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-950/50"
                  >
                    <div className="font-mono-tabular text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                      {w.step}
                    </div>
                    <div className="mt-0.5 text-xs font-bold text-slate-900 dark:text-slate-100">
                      {w.label}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                      {w.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* What I Can Build For You */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
        {services.map(({ num, Icon, title, desc }) => (
          <article
            key={num}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-colors hover:border-emerald-600/30 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-700"
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-400">
                <Icon className="h-4.5 w-4.5" />
              </div>
              <span className="font-mono-tabular text-xs font-semibold text-slate-400 dark:text-slate-500">
                {num}
              </span>
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {title}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {desc}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
