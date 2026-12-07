export type DocumentType = 'auto' | 'nid' | 'birth_certificate';

export type DetectedDocumentType =
  | 'nid_smart'
  | 'nid_old'
  | 'birth_certificate'
  | 'unknown';

export type FieldCategory = 'identity' | 'family' | 'address' | 'document';

export type FieldSource = 'printed' | 'transliterated' | 'none';

export type FieldConfidence = 'high' | 'medium' | 'low';

export type UiLang = 'bn' | 'en';

export interface ExtractedField {
  key: string;
  labelBn: string;
  labelEn: string;
  category: FieldCategory;
  valueBn: string;
  valueEn: string;
  sourceBn: FieldSource;
  sourceEn: FieldSource;
  confidence?: FieldConfidence;
  isMonospace?: boolean;
}

export interface ScannedDocumentResult {
  detectedDocumentType: DetectedDocumentType;
  documentTitleBn: string;
  documentTitleEn: string;
  summaryNameBn: string;
  summaryNameEn: string;
  primaryIdNumber: string;
  warnings: string[];
  fields: ExtractedField[];
}

export interface ScanImageInput {
  dataUrl: string;
  side: 'front' | 'back' | 'enhanced';
}

export interface ScanHistoryItem {
  id: string;
  scannedAt: number;
  documentType: DetectedDocumentType;
  summaryNameBn: string;
  summaryNameEn: string;
  primaryIdNumber: string;
  thumbnailDataUrl?: string;
  result: ScannedDocumentResult;
}

export interface DraftScanState {
  savedAt: number;
  result: ScannedDocumentResult;
  originalResult: ScannedDocumentResult;
}

export interface AppSettings {
  enableBackSideUpload: boolean;
  autoCropOnUpload: boolean;
  autoEnhanceOnUpload: boolean;
  autoFormatFields: boolean;
  autoSaveHistory: boolean;
  autoCopyPrimaryId: boolean;
  soundFeedback: boolean;
}

