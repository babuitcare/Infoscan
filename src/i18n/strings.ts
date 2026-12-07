import type { UiLang } from '../types/scanner';

export const UI_STRINGS: Record<
  UiLang,
  {
    brand: string;
    brandTagline: string;
    navScanner: string;
    navTools: string;
    navHistory: string;
    navGuide: string;
    navDeveloper: string;
    newScan: string;
    developedBy: string;
    developerName: string;
    heroTitle: string;
    heroSubtitle: string;
    docTypeLabel: string;
    docAuto: string;
    docNid: string;
    docBirth: string;
    frontSideTitle: string;
    frontSideHint: string;
    backSideTitle: string;
    backSideHint: string;
    uploadBtn: string;
    cameraBtn: string;
    dropHint: string;
    pasteHint: string;
    rotateRight: string;
    zoomImage: string;
    cropImage: string;
    autoCrop: string;
    enhanceImage: string;
    enhancedLabel: string;
    cropModalTitle: string;
    cropModalHint: string;
    cropAspectFree: string;
    cropAspectNid: string;
    cropAspectDoc: string;
    cropApply: string;
    cropReset: string;
    replaceImage: string;
    removeImage: string;
    scanNow: string;
    scanningBtn: string;
    clearAll: string;
    resultsTitle: string;
    scanningTitle: string;
    scanningDesc: string;
    emptyTitle: string;
    emptyDesc: string;
    emptyChecklist: string[];
    filterAll: string;
    filterIdentity: string;
    filterFamily: string;
    filterAddress: string;
    filterDocument: string;
    scriptBoth: string;
    scriptBn: string;
    scriptEn: string;
    copy: string;
    copied: string;
    copyAllText: string;
    copyJson: string;
    downloadCsv: string;
    downloadVcard: string;
    printSummary: string;
    sendToTools: string;
    shareText: string;
    shared: string;
    shareFallbackCopied: string;
    autoFormatLabel: string;
    allCopiedToast: string;
    banglaLabel: string;
    englishLabel: string;
    sourcePrinted: string;
    sourceTransliterated: string;
    resetField: string;
    editedLabel: string;
    confidenceHigh: string;
    confidenceMedium: string;
    confidenceLow: string;
    fieldsCount: string;
    copiedCount: string;
    searchFieldsPlaceholder: string;
    historyTitle: string;
    historyEmpty: string;
    historyEmptyDesc: string;
    historySearchPlaceholder: string;
    historyClearSearch: string;
    historyNoMatches: string;
    historyNoMatchesDesc: string;
    historyFilterAll: string;
    historyFilterNid: string;
    historyFilterBirth: string;
    loadScan: string;
    deleteScan: string;
    clearHistory: string;
    guideTitle: string;
    guideSubtitle: string;
    toolsTitle: string;
    toolsSubtitle: string;
    cameraTitle: string;
    cameraCapture: string;
    cameraSwitch: string;
    cameraClose: string;
    cameraError: string;
    errorMissingFront: string;
    errorGeneric: string;
    unknownDocTitle: string;
    unknownDocDesc: string;
    lightMode: string;
    darkMode: string;
    close: string;
    draftBannerTitle: string;
    draftBannerDesc: string;
    recoverDraft: string;
    dismissDraft: string;
    draftSavedNote: string;
  }
> = {
  bn: {
    brand: 'Info Scan',
    brandTagline: 'স্মার্ট এনআইডি ও জন্ম নিবন্ধন ওসিআর',
    navScanner: 'স্ক্যানার',
    navTools: 'প্রো টুলস',
    navHistory: 'ইতিহাস',
    navGuide: 'নির্দেশিকা',
    navDeveloper: 'ডেভেলপার',
    newScan: 'নতুন স্ক্যান',
    developedBy: 'ডেভেলপড বাই',
    developerName: 'Srijon Soft',
    heroTitle: 'এনআইডি ও জন্ম নিবন্ধন স্ক্যানার',
    heroSubtitle:
      'জাতীয় পরিচয়পত্র (স্মার্ট বা পুরাতন) অথবা জন্ম নিবন্ধন সনদের ছবি আপলোড করুন। প্রতিটি তথ্য আলাদাভাবে বাংলা ও ইংরেজিতে কপি বাটনসহ পেয়ে যান।',
    docTypeLabel: 'ডকুমেন্টের ধরন',
    docAuto: 'অটো শনাক্তকরণ',
    docNid: 'এনআইডি কার্ড',
    docBirth: 'জন্ম নিবন্ধন',
    frontSideTitle: 'সামনের অংশ (Front Side)',
    frontSideHint: 'এনআইডি সামনের দিক বা জন্ম নিবন্ধন সনদ',
    backSideTitle: 'পেছনের অংশ (Back Side · ঐচ্ছিক)',
    backSideHint: 'ঠিকানা, রক্তের গ্রুপ ও এমআরজেড কোডের জন্য এনআইডির পেছনের দিক দিন',
    uploadBtn: 'ছবি আপলোড',
    cameraBtn: 'ক্যামেরা',
    dropHint: 'এখানে ছবি টেনে আনুন বা ক্লিক করুন (JPG, PNG, WebP)',
    pasteHint: 'কিবোর্ডে Ctrl+V চেপে স্ক্রিনশট পেস্ট করতে পারেন',
    rotateRight: 'ঘোরান',
    zoomImage: 'বড় করে দেখুন',
    cropImage: 'ক্রপ',
    autoCrop: 'অটো ক্রপ',
    enhanceImage: 'ক্লিয়ার বুস্ট',
    enhancedLabel: 'বুস্ট চালু',
    cropModalTitle: 'ছবি ক্রপ ও পরিষ্কার করুন',
    cropModalHint: 'অটো ক্রপ ব্যবহার করুন অথবা কোনা টেনে ম্যানুয়ালি কার্ডের অংশটুকু সিলেক্ট করুন',
    cropAspectFree: 'ফ্রি',
    cropAspectNid: 'এনআইডি কার্ড',
    cropAspectDoc: 'সনদ / A4',
    cropApply: 'ক্রপ সেভ করুন',
    cropReset: 'রিসেট',
    replaceImage: 'পরিবর্তন',
    removeImage: 'মুছুন',
    scanNow: 'স্ক্যান ও তথ্য বের করুন',
    scanningBtn: 'তথ্য পড়া হচ্ছে...',
    clearAll: 'রিসেট',
    resultsTitle: 'শনাক্তকৃত তথ্যসমূহ',
    scanningTitle: 'ডকুমেন্ট বিশ্লেষণ করা হচ্ছে',
    scanningDesc: 'বাংলা ও ইংরেজি প্রতিটি তথ্য আলাদাভাবে সাজানো হচ্ছে...',
    emptyTitle: 'তথ্য এখানে প্রদর্শিত হবে',
    emptyDesc:
      'বাম পাশে এনআইডি বা জন্ম নিবন্ধন কার্ডের পরিষ্কার ছবি আপলোড করে "স্ক্যান ও তথ্য বের করুন" বাটনে ক্লিক করুন।',
    emptyChecklist: [
      'নাম, পিতার নাম, মাতার নাম (বাংলা ও ইংরেজি)',
      'এনআইডি বা ১৭ ডিজিটের জন্ম নিবন্ধন নম্বর',
      'জন্ম তারিখ, লিঙ্গ, রক্তের গ্রুপ ও জন্মস্থান',
      'সম্পূর্ণ ঠিকানা ও গ্রাম, ডাকঘর, উপজেলা, জেলা আলাদা কপি বাটনসহ',
    ],
    filterAll: 'সবগুলো',
    filterIdentity: 'পরিচয়',
    filterFamily: 'পরিবার',
    filterAddress: 'ঠিকানা',
    filterDocument: 'সনদ তথ্য',
    scriptBoth: 'বাংলা + English',
    scriptBn: 'শুধু বাংলা',
    scriptEn: 'Only English',
    copy: 'কপি',
    copied: 'কপি হয়েছে',
    copyAllText: 'সব কপি',
    copyJson: 'JSON',
    downloadCsv: 'CSV',
    downloadVcard: 'vCard (.vcf)',
    printSummary: 'প্রিন্ট / PDF',
    sendToTools: 'টুলসে পাঠান',
    shareText: 'শেয়ার',
    shared: 'শেয়ার হয়েছে',
    shareFallbackCopied: 'কপি হয়েছে',
    autoFormatLabel: 'সহজ ফরম্যাট (DD/MM/YYYY)',
    allCopiedToast: 'সব তথ্য ক্লিপবোর্ডে কপি হয়েছে',
    banglaLabel: 'বাংলা',
    englishLabel: 'English',
    sourcePrinted: 'কার্ডে মুদ্রিত',
    sourceTransliterated: 'রূপান্তরিত',
    resetField: 'আসল মান',
    editedLabel: 'সম্পাদিত',
    confidenceHigh: 'নিশ্চিত',
    confidenceMedium: 'মোটামুটি',
    confidenceLow: 'যাচাই করুন',
    fieldsCount: 'টি তথ্য',
    copiedCount: 'টি কপি হয়েছে',
    searchFieldsPlaceholder: 'তথ্য খুঁজুন (যেমন: নাম, ঠিকানা, জেলা)...',
    historyTitle: 'পূর্ববর্তী স্ক্যান ইতিহাস',
    historyEmpty: 'কোনো সংরক্ষিত স্ক্যান নেই',
    historyEmptyDesc: 'আপনি যে কার্ডগুলো স্ক্যান করবেন তা দ্রুত ব্যবহারের জন্য এই ব্রাউজারে সংরক্ষিত থাকবে।',
    historySearchPlaceholder: 'নাম বা এনআইডি / জন্ম নিবন্ধন নম্বর দিয়ে খুঁজুন...',
    historyClearSearch: 'সার্চ মুছুন',
    historyNoMatches: 'কোনো মিল পাওয়া যায়নি',
    historyNoMatchesDesc: 'অন্য নাম বা এনআইডি/জন্ম নিবন্ধন নম্বর দিয়ে খুঁজে দেখুন।',
    historyFilterAll: 'সবগুলো',
    historyFilterNid: 'এনআইডি',
    historyFilterBirth: 'জন্ম নিবন্ধন',
    loadScan: 'খুলুন',
    deleteScan: 'মুছুন',
    clearHistory: 'সব ইতিহাস মুছুন',
    guideTitle: 'সঠিক ফলাফলের জন্য নির্দেশিকা',
    guideSubtitle: 'সেরা ও নির্ভুল বাংলা-ইংরেজি ফলাফল পেতে নিচের বিষয়গুলো অনুসরণ করুন।',
    toolsTitle: 'প্রো ইউটিলিটি টুলস',
    toolsSubtitle: 'এনআইডি ১৩→১৭ ডিজিট কনভার্টার, বয়স ক্যালকুলেটর, সংখ্যা রূপান্তর এবং ঠিকানা বিল্ডার।',
    cameraTitle: 'ক্যামেরা দিয়ে ছবি তুলুন',
    cameraCapture: 'ছবি তুলুন',
    cameraSwitch: 'ক্যামেরা বদলান',
    cameraClose: 'বন্ধ করুন',
    cameraError: 'ক্যামেরা চালু করা যায়নি। অনুগ্রহ করে ব্রাউজার পারমিশন দিন অথবা ফাইল আপলোড ব্যবহার করুন।',
    errorMissingFront: 'অন্তত একটি কার্ডের ছবি (সামনের বা পেছনের অংশ) আপলোড করুন।',
    errorGeneric: 'ডকুমেন্ট পড়তে সমস্যা হয়েছে। পরিষ্কার ও আলোকিত ছবি দিয়ে আবার চেষ্টা করুন।',
    unknownDocTitle: 'এনআইডি বা জন্ম নিবন্ধন সনদ শনাক্ত করা যায়নি',
    unknownDocDesc: 'অনুগ্রহ করে বাংলাদেশের জাতীয় পরিচয়পত্র বা জন্ম নিবন্ধন সনদের পরিষ্কার ছবি আপলোড করুন।',
    lightMode: 'লাইট মোড',
    darkMode: 'ডার্ক মোড',
    close: 'বন্ধ করুন',
    draftBannerTitle: 'অসংরক্ষিত সম্পাদিত খসড়া পাওয়া গেছে',
    draftBannerDesc: 'পেজ রিলোড করার আগে আপনি একটি স্ক্যানের তথ্য সম্পাদনা করেছিলেন।',
    recoverDraft: 'পুনরুদ্ধার করুন',
    dismissDraft: 'মুছে ফেলুন',
    draftSavedNote: 'খসড়া সংরক্ষিত',
  },
  en: {
    brand: 'Info Scan',
    brandTagline: 'NID & Birth Certificate OCR',
    navScanner: 'Scanner',
    navTools: 'Pro Tools',
    navHistory: 'History',
    navGuide: 'Guide',
    navDeveloper: 'Developer',
    newScan: 'New Scan',
    developedBy: 'Developed by',
    developerName: 'Srijon Soft',
    heroTitle: 'NID & Birth Registration Scanner',
    heroSubtitle:
      'Upload a Bangladesh National ID (Smart or Old NID) or Birth Registration Certificate. Every field is extracted in both Bangla and English with individual copy buttons.',
    docTypeLabel: 'Document Type',
    docAuto: 'Auto Detect',
    docNid: 'NID Card',
    docBirth: 'Birth Registration',
    frontSideTitle: 'Front Side',
    frontSideHint: 'NID card front or Birth Registration certificate',
    backSideTitle: 'Back Side (Optional)',
    backSideHint: 'Add NID back side for full address, blood group, and MRZ verification',
    uploadBtn: 'Upload Image',
    cameraBtn: 'Camera',
    dropHint: 'Drag and drop image here, or click to browse (JPG, PNG, WebP)',
    pasteHint: 'Tip: Press Ctrl+V anywhere to paste a card screenshot',
    rotateRight: 'Rotate',
    zoomImage: 'Inspect',
    cropImage: 'Crop',
    autoCrop: 'Auto Crop',
    enhanceImage: 'Clarity Boost',
    enhancedLabel: 'Boosted',
    cropModalTitle: 'Crop & Enhance Card',
    cropModalHint: 'Use Auto Crop to detect the card or drag corners manually to trim background',
    cropAspectFree: 'Free',
    cropAspectNid: 'NID Card',
    cropAspectDoc: 'Certificate',
    cropApply: 'Apply Crop',
    cropReset: 'Reset',
    replaceImage: 'Replace',
    removeImage: 'Remove',
    scanNow: 'Scan & Extract Fields',
    scanningBtn: 'Extracting...',
    clearAll: 'Reset',
    resultsTitle: 'Extracted Fields',
    scanningTitle: 'Reading Document',
    scanningDesc: 'Extracting Bangla and English fields one by one...',
    emptyTitle: 'Extracted fields will appear here',
    emptyDesc:
      'Upload a clear photo of your NID card or Birth Registration certificate on the left, then click Scan & Extract Fields.',
    emptyChecklist: [
      'Full Name, Father’s Name, Mother’s Name in Bangla & English',
      '10/13/17-digit NID or 17-digit Birth Registration Number',
      'Date of Birth, Gender, Blood Group, and Place of Birth',
      'Full Address plus Village, Post Office, Upazila & District with separate copy buttons',
    ],
    filterAll: 'All',
    filterIdentity: 'Identity',
    filterFamily: 'Family',
    filterAddress: 'Address',
    filterDocument: 'Certificate',
    scriptBoth: 'Bangla + English',
    scriptBn: 'Bangla Only',
    scriptEn: 'English Only',
    copy: 'Copy',
    copied: 'Copied',
    copyAllText: 'Copy All',
    copyJson: 'JSON',
    downloadCsv: 'CSV',
    downloadVcard: 'vCard (.vcf)',
    printSummary: 'Print / PDF',
    sendToTools: 'Open in Tools',
    shareText: 'Share',
    shared: 'Shared',
    shareFallbackCopied: 'Copied',
    autoFormatLabel: 'Auto-Format (DD/MM/YYYY)',
    allCopiedToast: 'All fields copied to clipboard',
    banglaLabel: 'বাংলা',
    englishLabel: 'English',
    sourcePrinted: 'Printed on card',
    sourceTransliterated: 'Transliterated',
    resetField: 'Reset',
    editedLabel: 'Edited',
    confidenceHigh: 'High',
    confidenceMedium: 'Medium',
    confidenceLow: 'Low',
    fieldsCount: 'fields',
    copiedCount: 'copied',
    searchFieldsPlaceholder: 'Filter fields (e.g. name, address, district)...',
    historyTitle: 'Recent Scan History',
    historyEmpty: 'No saved scans yet',
    historyEmptyDesc: 'Documents you scan are saved locally in this browser for quick copying later.',
    historySearchPlaceholder: 'Search by name or NID / Birth Reg. number...',
    historyClearSearch: 'Clear search',
    historyNoMatches: 'No matching scans found',
    historyNoMatchesDesc: 'Try a different name, NID number, or Birth Registration number.',
    historyFilterAll: 'All',
    historyFilterNid: 'NID',
    historyFilterBirth: 'Birth Reg.',
    loadScan: 'Open',
    deleteScan: 'Delete',
    clearHistory: 'Clear All History',
    guideTitle: 'Tips for Accurate Extraction',
    guideSubtitle: 'Follow these guidelines for crisp Bangla and English field recognition.',
    toolsTitle: 'Pro Utility Tools',
    toolsSubtitle: 'NID 13→17 digit PIN converter, exact age calculator, digit converter, and address builder.',
    cameraTitle: 'Capture Document Photo',
    cameraCapture: 'Capture Photo',
    cameraSwitch: 'Switch Camera',
    cameraClose: 'Close',
    cameraError: 'Could not access camera. Please allow camera permission or upload an image file.',
    errorMissingFront: 'Please upload at least one document image (Front or Back side).',
    errorGeneric: 'Failed to read the document. Please try again with a sharper, well-lit image.',
    unknownDocTitle: 'Could not recognize NID or Birth Certificate',
    unknownDocDesc: 'Please upload a clear photo of a Bangladesh National ID Card or Birth Registration Certificate.',
    lightMode: 'Light Mode',
    darkMode: 'Dark Mode',
    close: 'Close',
    draftBannerTitle: 'Unsaved Edited Draft Found',
    draftBannerDesc: 'You have manually edited fields from a previous scan before refreshing.',
    recoverDraft: 'Recover Draft',
    dismissDraft: 'Discard',
    draftSavedNote: 'Draft saved',
  },
};
