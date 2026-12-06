import { UI_STRINGS } from '../i18n/strings';
import type { UiLang } from '../types/scanner';

interface GuideViewProps {
  lang: UiLang;
  onStartScan: () => void;
}

export function GuideView({ lang, onStartScan }: GuideViewProps) {
  const t = UI_STRINGS[lang];

  const sections =
    lang === 'bn'
      ? [
          {
            index: '০১',
            title: 'স্মার্ট ও পুরাতন এনআইডি (NID Card)',
            body: 'স্মার্ট কার্ডের (১০ ডিজিট) বা পুরাতন লেমিনেটেড এনআইডি কার্ডের (১৩ বা ১৭ ডিজিট) সামনের ও পেছনের দুটি ছবি আপলোড করুন। পেছনের ছবি দিলে সম্পূর্ণ ঠিকানা, রক্তের গ্রুপ এবং এমআরজেড কোড থেকে ইংরেজি নাম ও জন্মতারিখ আরও নিখুঁতভাবে বের হয়।',
          },
          {
            index: '০২',
            title: 'জন্ম নিবন্ধন সনদ (Birth Registration / BDRIS)',
            body: 'বাংলা, ইংরেজি অথবা দ্বিভাষিক ডিজিটাল জন্ম নিবন্ধন সনদের পরিষ্কার ছবি বা স্ক্যান আপলোড করুন। ১৭ ডিজিটের নিবন্ধন নম্বর, জন্ম তারিখ, পিতা-মাতার নাম, জন্মস্থান এবং স্থায়ী ঠিকানা আলাদাভাবে বাংলা ও ইংরেজিতে বের হবে।',
          },
          {
            index: '০৩',
            title: 'এক ক্লিকে কপি ও দ্রুত সম্পাদনা',
            body: 'প্রতিটি তথ্যের পাশে বাংলা এবং ইংরেজি আলাদা কপি বাটন রয়েছে। কোনো অক্ষরে সামান্য ভুল থাকলে কপি করার আগেই সরাসরি টেক্সট বক্সে ঠিক করে নিতে পারবেন। এছাড়া ফর্ম পূরণের সুবিধার্থে কোন তথ্যগুলো ইতোমধ্যে কপি করেছেন তা সবুজ টিক চিহ্নে দেখা যাবে।',
          },
          {
            index: '০৪',
            title: 'ভালো ছবির জন্য পরামর্শ',
            body: 'পর্যাপ্ত আলোতে সোজাভাবে ছবি তুলুন যাতে কার্ডের লেখাগুলোর ওপর ফ্ল্যাশ বা চকচকে আলোর প্রতিফলন না পড়ে। ছবি বাঁকা হয়ে গেলে প্রিভিউয়ের নিচের "৯০° ঘোরান" বাটনে ক্লিক করে সোজা করে নিন।',
          },
        ]
      : [
          {
            index: '01',
            title: 'Smart & Old National ID (NID) Cards',
            body: 'Upload both the front and back sides of a Smart NID (10-digit) or Old Laminated NID (13/17-digit). Adding the back side extracts your full address, blood group, issue date, and cross-checks the MRZ strip.',
          },
          {
            index: '02',
            title: 'Birth Registration Certificates (BDRIS)',
            body: 'Upload Bangla, English, or bilingual BDRIS Birth Registration certificates. Extracts the 17-digit registration number, date of birth, parent names & nationalities, place of birth, permanent address, and issuing office.',
          },
          {
            index: '03',
            title: 'One-Click Copy & Inline Editing',
            body: 'Every extracted field displays both Bangla and English values side by side with dedicated Copy buttons. You can edit any value inline before copying, and copied fields stay marked so you never lose track while filling long forms.',
          },
          {
            index: '04',
            title: 'Tips for Crisp Recognition',
            body: 'Place the card on a flat, well-lit surface without glare over the text or hologram. If a photo is sideways, click the Rotate 90° button in the preview before scanning.',
          },
        ];

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {t.guideTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {t.guideSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={onStartScan}
          className="inline-flex min-h-10 items-center rounded-lg bg-emerald-700 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0"
        >
          {t.newScan}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {sections.map((sec) => (
          <article
            key={sec.index}
            className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="mb-2 text-xs font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
              {sec.index}.
            </div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {sec.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {sec.body}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
