import type { LocalizedText, MenuItemSize } from './menu';

export interface ImportDraftCategory {
  tempId: string;
  parentTempId: string;
  group: 'kitchen' | 'bar';
  name: LocalizedText;
  included: boolean;
}

export interface ImportDraftItem {
  tempId: string;
  categoryTempId: string;
  name: LocalizedText;
  description: LocalizedText;
  price: number;
  portion: string;
  hasSizes: boolean;
  sizes: MenuItemSize[];
  available: boolean;
  included: boolean;
}

export type SpreadsheetColumnRole =
  | 'ignore'
  | 'category'
  | 'subCategory'
  | 'group'
  | 'nameAz'
  | 'nameEn'
  | 'nameRu'
  | 'price'
  | 'portion'
  | 'descAz'
  | 'descEn'
  | 'descRu';

export interface SpreadsheetColumnMapping {
  /** -1 means the sheet has no header row (data starts at row 0). */
  headerRowIndex: number;
  columns: SpreadsheetColumnRole[];
}

export interface RawSpreadsheetSheet {
  sheetName: string;
  rows: string[][];
  autoMapping: SpreadsheetColumnMapping;
}

export interface SpreadsheetPreviewData {
  sheets: RawSpreadsheetSheet[];
  useSheetNameAsFolder: boolean;
}

export interface ParsedMenuResponse {
  categories: ImportDraftCategory[];
  items: ImportDraftItem[];
  warnings: string[];
  detectedLanguage: 'az' | 'en' | 'ru' | 'mixed';
  fileName: string;
  fileType: 'excel' | 'pdf';
  spreadsheetPreview?: SpreadsheetPreviewData;
}

export interface CommitMenuImportResult {
  createdCategories: number;
  mergedCategories: number;
  createdItems: number;
}
