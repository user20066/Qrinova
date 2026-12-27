import { useMemo, useRef, useState, type DragEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Folder,
  FolderOpen,
  FolderTree,
  Languages,
  Loader2,
  Lock,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Table2,
  Trash2,
  Upload,
  UtensilsCrossed,
  Wine,
} from 'lucide-react';
import { useLanguage } from '../../lib/LanguageContext';
import {
  commitMenuImport,
  type CommitMenuImportProgress,
} from '../../lib/firestoreService';
import { parseTabularRowsLocally } from '../../lib/universalMenuParser';
import { formatShortDate, timestampToDate } from '../../lib/sessionDuration';
import type { CategoryDoc, RestaurantDoc } from '../../types/saas';
import type { Language, MenuItemSize } from '../../types/menu';
import type {
  CommitMenuImportResult,
  ImportDraftCategory,
  ImportDraftItem,
  ParsedMenuResponse,
  SpreadsheetColumnMapping,
  SpreadsheetColumnRole,
  SpreadsheetPreviewData,
} from '../../types/import';

interface MenuImportPanelProps {
  restaurant: RestaurantDoc;
  sessionKey?: string;
  existingCategories: CategoryDoc[];
  onImported: () => Promise<void>;
  onOpenExplorer: () => void;
  onOpenPublicMenu: () => void;
  onSessionExpired: () => void;
}

const MAX_CLIENT_BYTES = 12 * 1024 * 1024;
const ALLOWED_EXT_RE = /\.(xlsx|xls|csv|pdf)$/i;

const COLUMN_ROLE_LABELS: Record<Language, Record<SpreadsheetColumnRole, string>> = {
  az: {
    ignore: 'İstifadə etmə',
    nameAz: 'Məhsul adı (AZ)',
    nameEn: 'Məhsul adı (EN)',
    nameRu: 'Məhsul adı (RU)',
    price: 'Qiymət (AZN)',
    category: 'Papka / Kateqoriya',
    subCategory: 'Alt-papka',
    portion: 'Porsiya / Çəki',
    descAz: 'Təsvir / Tərkib (AZ)',
    descEn: 'Təsvir / Tərkib (EN)',
    descRu: 'Təsvir / Tərkib (RU)',
    group: 'Bölmə (Mətbəx / Bar)',
  },
  ru: {
    ignore: 'Не использовать',
    nameAz: 'Название (AZ)',
    nameEn: 'Название (EN)',
    nameRu: 'Название (RU)',
    price: 'Цена (AZN)',
    category: 'Папка / Категория',
    subCategory: 'Подпапка',
    portion: 'Порция / Вес',
    descAz: 'Описание / Состав (AZ)',
    descEn: 'Описание / Состав (EN)',
    descRu: 'Описание / Состав (RU)',
    group: 'Раздел (Кухня / Бар)',
  },
  en: {
    ignore: 'Ignore',
    nameAz: 'Item name (AZ)',
    nameEn: 'Item name (EN)',
    nameRu: 'Item name (RU)',
    price: 'Price (AZN)',
    category: 'Folder / Category',
    subCategory: 'Subfolder',
    portion: 'Portion / Weight',
    descAz: 'Description (AZ)',
    descEn: 'Description (EN)',
    descRu: 'Description (RU)',
    group: 'Section (Kitchen / Bar)',
  },
};

const COLUMN_ROLE_ORDER: SpreadsheetColumnRole[] = [
  'ignore',
  'nameAz',
  'nameEn',
  'nameRu',
  'price',
  'category',
  'subCategory',
  'portion',
  'descAz',
  'descEn',
  'descRu',
  'group',
];

interface ImportCopy {
  errUnsupportedFile: string;
  errEmptyFile: string;
  errFileTooLarge: string;
  errSessionRequired: string;
  errParseFailed: string;
  errInvalidStructure: string;
  errServerUnreachable: string;
  errCommitGeneric: string;
  errPermissionDenied: string;
  progressDefault: string;
  progressChecking: string;
  progressCategories: (done: number, total: number) => string;
  progressItems: (done: number, total: number) => string;
  progressFinalizing: string;
  completedTitle: string;
  lockedTitle: string;
  completedDesc: string;
  lockedDesc: string;
  importDateLabel: string;
  statNewFolders: string;
  statMergedFolders: string;
  statAddedItems: string;
  openExplorerBtn: string;
  viewLiveMenuBtn: string;
  uploadTitle: string;
  uploadSubtitle: string;
  sampleTemplateBtn: string;
  oneTimeStrong: string;
  oneTimeText: string;
  autoTranslateTitle: string;
  autoTranslateDesc: string;
  parsingTitle: string;
  parsingHintBase: string;
  parsingHintTranslate: string;
  parsingHintTail: string;
  dropzoneTitle: string;
  dropzoneFormats: string;
  chooseFileBtn: string;
  previewPrefix: string;
  selectedPrefix: string;
  folderWord: string;
  subfolderCount: (count: number) => string;
  itemWord: string;
  zeroPriceNotice: (count: number) => string;
  adjustColumnsBtn: string;
  chooseAnotherFileBtn: string;
  confirmAndImportBtn: string;
  mapperTitle: string;
  useSheetAsFolder: string;
  resetAutoBtn: string;
  sheetLabel: string;
  rowsCount: (count: number) => string;
  headerRowLabel: string;
  noHeaderRowOption: string;
  rowOptionLabel: (rowNum: number, preview: string) => string;
  columnPrefix: string;
  columnRoleAria: (letter: string) => string;
  emptyColumnLabel: string;
  noSelectedItemsPrefix: string;
  noSelectedItemsSpreadsheet: string;
  noSelectedItemsGeneric: string;
  warningsTitle: string;
  deleteFolderTitle: string;
  deleteFolderAria: (name: string) => string;
  includeFolderAria: (name: string) => string;
  toggleFolderAria: string;
  folderNamePlaceholder: (lng: string) => string;
  subfolderOf: (parentName: string) => string;
  promoteToRootTitle: string;
  detachBtn: string;
  kitchenLabel: string;
  barLabel: string;
  addItemBtn: string;
  deleteSubfolderTitle: string;
  deleteSubfolderAria: (name: string) => string;
  emptyFolderHint: string;
  includeItemAria: (name: string) => string;
  itemNamePlaceholder: (lng: string) => string;
  itemDescPlaceholder: (lng: string) => string;
  priceAria: string;
  portionPlaceholder: string;
  addSizeTitle: string;
  addSizeShort: string;
  sizePlaceholder: (lng: string) => string;
  deleteSizeAria: string;
  addNewSizeBtn: string;
  deleteItemTitle: string;
  addNewFolderBtn: string;
  confirmImportWithCount: (count: number) => string;
  confirmModalTitle: string;
  confirmModalDesc: (folders: number, items: number) => { before: string; mid: string; after: string };
  backBtn: string;
  yesImportBtn: string;
  deleteModalTitle: string;
  deleteModalDesc: (isSubfolder: boolean, subCount: number, itemCount: number) => string;
  noBtn: string;
  yesBtn: string;
}

const IMPORT_UI: Record<Language, ImportCopy> = {
  az: {
    errUnsupportedFile: 'Yalnız Excel (.xlsx, .xls, .csv) və PDF (.pdf) faylları dəstəklənir.',
    errEmptyFile: 'Seçilən fayl boşdur.',
    errFileTooLarge: 'Fayl həcmi 12 MB limitini aşır. Daha kiçik fayl yükləyin.',
    errSessionRequired: 'İmport üçün restoran hesabı ilə daxil olmalısınız.',
    errParseFailed: 'Fayl analiz edilərkən xəta baş verdi.',
    errInvalidStructure: 'Fayldan menyu strukturu oxuna bilmədi.',
    errServerUnreachable: 'Serverlə əlaqə yaradıla bilmədi. Zəhmət olmasa yenidən cəhd edin.',
    errCommitGeneric: 'İmport zamanı xəta baş verdi.',
    errPermissionDenied:
      'İmport hüququ təsdiqlənmədi. Sessiyanız bitmiş və ya 1 dəfəlik limit artıq istifadə olunmuş ola bilər.',
    progressDefault: 'İmport edilir...',
    progressChecking: 'Yoxlanılır...',
    progressCategories: (done, total) => `Papkalar yazılır (${done}/${total})...`,
    progressItems: (done, total) => `Məhsullar yazılır (${done}/${total})...`,
    progressFinalizing: 'Tamamlanır...',
    completedTitle: 'Menyu uğurla import edildi',
    lockedTitle: '1 dəfəlik menyu importu tamamlanıb',
    completedDesc:
      'Fayldakı bütün seçilmiş papka və məhsullar menyunuza əlavə olundu. Bütün papkaları tamamilə silsəniz, import bölməsi avtomatik yenidən açılacaq.',
    lockedDesc:
      'Bu restoran üçün Excel/PDF menyu importu artıq icra olunub. Bütün papkaları Papkalar & Məhsullar bölməsində redaktə edə bilərsiniz — bütün papkaları tamamilə silsəniz, import bölməsi avtomatik yenidən açılacaq.',
    importDateLabel: 'İmport tarixi:',
    statNewFolders: 'Yeni papka',
    statMergedFolders: 'Birləşdirilən papka',
    statAddedItems: 'Əlavə olunan məhsul',
    openExplorerBtn: 'Papkalar & Məhsullar bölməsinə keç',
    viewLiveMenuBtn: 'Canlı menyuya bax',
    uploadTitle: 'Excel və PDF Menyu İmportu',
    uploadSubtitle:
      'Mövcud menyunuzu Excel cədvəli və ya PDF sənədi kimi yükləyin. Sistem papkaları, alt-papkaları, qiymət və təsvirləri avtomatik oxuyub önizləmə ekranında redaktə üçün hazırlayacaq.',
    sampleTemplateBtn: 'Nümunə Excel şablonu',
    oneTimeStrong: '1 dəfəlik import:',
    oneTimeText:
      'Hər restoran bu funksiyadan yalnız 1 dəfə istifadə edə bilər. Önizləmə mərhələsində faylı dəyişdirə və bütün məlumatları düzəldə bilərsiniz — limit yalnız yekun təsdiqdən sonra kilidlənir.',
    autoTranslateTitle: 'Avtomatik tərcümə (AZ / RU / EN)',
    autoTranslateDesc:
      'Fayl yalnız bir dildə yazılıbsa, papka və məhsul adlarını digər dillərə avtomatik tərcümə et.',
    parsingTitle: 'Menyu faylı oxunur və strukturlaşdırılır...',
    parsingHintBase: 'Papkalar, alt-papkalar, qiymətlər',
    parsingHintTranslate: ' və AZ/RU/EN tərcümələri',
    parsingHintTail: ' çıxarılır. Böyük PDF menyular üçün 15–30 saniyə çəkə bilər.',
    dropzoneTitle: 'Excel və ya PDF menyu faylını bura sürükləyin',
    dropzoneFormats: 'Dəstəklənən formatlar: .xlsx, .xls, .csv, .pdf (maks. 12 MB)',
    chooseFileBtn: 'Fayl seçin',
    previewPrefix: 'Önizləmə:',
    selectedPrefix: 'Seçilib:',
    folderWord: 'papka',
    subfolderCount: (count) => ` (${count} alt-papka)`,
    itemWord: 'məhsul',
    zeroPriceNotice: (count) => `(${count} məhsulun qiyməti 0 AZN)`,
    adjustColumnsBtn: 'Sütunları tənzimlə',
    chooseAnotherFileBtn: 'Başqa fayl seç',
    confirmAndImportBtn: 'Təsdiqlə və İmport et',
    mapperTitle: 'Excel / CSV sütun uyğunlaşdırması',
    useSheetAsFolder: 'Hər vərəqi ayrı papka kimi yarat',
    resetAutoBtn: 'Avtomatik bərpa et',
    sheetLabel: 'Vərəq:',
    rowsCount: (count) => `(${count} sətir)`,
    headerRowLabel: 'Başlıq sətri:',
    noHeaderRowOption: 'Başlıq yoxdur (1-ci sətirdən oxu)',
    rowOptionLabel: (rowNum, preview) => `${rowNum}-ci sətir${preview ? ` (${preview})` : ''}`,
    columnPrefix: 'Sütun',
    columnRoleAria: (letter) => `Sütun ${letter} rolu`,
    emptyColumnLabel: 'Boş sütun',
    noSelectedItemsPrefix: 'Hazırda seçilmiş məhsul yoxdur.',
    noSelectedItemsSpreadsheet:
      'Yuxarıdakı "Sütunları tənzimlə" bölməsindən Məhsul adı və Qiymət sütunlarını seçin — cədvəl dərhal yenilənəcək.',
    noSelectedItemsGeneric: 'Aşağıdakı papkalara məhsul əlavə edin və ya başqa fayl seçin.',
    warningsTitle: 'Diqqət edilməli qeydlər:',
    deleteFolderTitle: 'Papkanı və alt-papkaları sil',
    deleteFolderAria: (name) => `${name} papkasını və alt-papkalarını sil`,
    includeFolderAria: (name) => `${name} papkasını daxil et`,
    toggleFolderAria: 'Papkanı aç/bağla',
    folderNamePlaceholder: (lng) => `Papka adı (${lng})`,
    subfolderOf: (parentName) => `Alt-papka: ${parentName}`,
    promoteToRootTitle: 'Əsas papkaya çevir',
    detachBtn: 'Ayır',
    kitchenLabel: 'Mətbəx',
    barLabel: 'Bar',
    addItemBtn: 'Məhsul',
    deleteSubfolderTitle: 'Alt-papkanı sil',
    deleteSubfolderAria: (name) => `${name} alt-papkasını sil`,
    emptyFolderHint:
      'Bu papkada birbaşa məhsul yoxdur (alt-papkalar ola bilər və ya yuxarıdan əlavə edə bilərsiniz).',
    includeItemAria: (name) => `${name} məhsulunu daxil et`,
    itemNamePlaceholder: (lng) => `Məhsul adı (${lng})`,
    itemDescPlaceholder: (lng) => `Təsvir / tərkib (${lng}, istəyə bağlı)`,
    priceAria: 'Qiymət (AZN)',
    portionPlaceholder: 'Porsiya (250 q)',
    addSizeTitle: 'Ölçü variantları əlavə et',
    addSizeShort: '+ Ölçü',
    sizePlaceholder: (lng) => `Ölçü (${lng})`,
    deleteSizeAria: 'Ölçünü sil',
    addNewSizeBtn: '+ Yeni ölçü əlavə et',
    deleteItemTitle: 'Məhsulu sil',
    addNewFolderBtn: 'Yeni papka əlavə et',
    confirmImportWithCount: (count) => `Təsdiqlə və İmport et (${count} məhsul)`,
    confirmModalTitle: '1 dəfəlik importu təsdiqləyirsiniz?',
    confirmModalDesc: () => ({
      before: ' papka və ',
      mid: ' məhsul restoran menyunuza əlavə olunacaq. Bütün papkaları tamamilə silsəniz, import bölməsi avtomatik yenidən açılacaq.',
      after: '',
    }),
    backBtn: 'Geri qayıt',
    yesImportBtn: 'Bəli, import et',
    deleteModalTitle: 'Silinmədən əminsiniz?',
    deleteModalDesc: (isSubfolder, subCount, itemCount) =>
      `${isSubfolder ? 'alt-papkası' : 'papkası'}${subCount > 0 ? `, içindəki ${subCount} alt-papka` : ''}${itemCount > 0 ? ` və ${itemCount} məhsul` : ''} önizləmə siyahısından silinəcək.`,
    noBtn: 'Yox',
    yesBtn: 'Hə',
  },
  ru: {
    errUnsupportedFile: 'Поддерживаются только файлы Excel (.xlsx, .xls, .csv) и PDF (.pdf).',
    errEmptyFile: 'Выбранный файл пуст.',
    errFileTooLarge: 'Размер файла превышает лимит 12 МБ. Загрузите файл меньшего размера.',
    errSessionRequired: 'Для импорта необходимо войти в аккаунт ресторана.',
    errParseFailed: 'Ошибка при анализе файла.',
    errInvalidStructure: 'Не удалось прочитать структуру меню из файла.',
    errServerUnreachable: 'Не удалось связаться с сервером. Пожалуйста, попробуйте снова.',
    errCommitGeneric: 'Произошла ошибка при импорте.',
    errPermissionDenied:
      'Права на импорт не подтверждены. Возможно, сессия истекла или одноразовый лимит уже использован.',
    progressDefault: 'Импортируется...',
    progressChecking: 'Проверка...',
    progressCategories: (done, total) => `Сохранение папок (${done}/${total})...`,
    progressItems: (done, total) => `Сохранение блюд (${done}/${total})...`,
    progressFinalizing: 'Завершение...',
    completedTitle: 'Меню успешно импортировано',
    lockedTitle: 'Одноразовый импорт меню завершён',
    completedDesc:
      'Все выбранные папки и блюда из файла добавлены в ваше меню. Если вы полностью удалите все папки, раздел импорта откроется снова автоматически.',
    lockedDesc:
      'Импорт меню из Excel/PDF уже выполнен для этого ресторана. Вы можете редактировать меню в разделе «Папки и блюда» — если удалить все папки полностью, импорт автоматически откроется снова.',
    importDateLabel: 'Дата импорта:',
    statNewFolders: 'Новых папок',
    statMergedFolders: 'Объединённых папок',
    statAddedItems: 'Добавленных блюд',
    openExplorerBtn: 'Перейти в «Папки и блюда»',
    viewLiveMenuBtn: 'Открыть живое меню',
    uploadTitle: 'Импорт меню из Excel и PDF',
    uploadSubtitle:
      'Загрузите текущее меню в формате Excel или PDF. Система автоматически распознает папки, подпапки, цены и описания и подготовит предпросмотр для редактирования.',
    sampleTemplateBtn: 'Образец Excel-шаблона',
    oneTimeStrong: 'Одноразовый импорт:',
    oneTimeText:
      'Каждый ресторан может использовать эту функцию 1 раз. На этапе предпросмотра вы можете заменить файл и отредактировать данные — лимит фиксируется только после финального подтверждения.',
    autoTranslateTitle: 'Автоперевод (AZ / RU / EN)',
    autoTranslateDesc:
      'Если файл составлен на одном языке, автоматически перевести названия папок и блюд на остальные языки.',
    parsingTitle: 'Чтение и структурирование файла меню...',
    parsingHintBase: 'Извлекаются папки, подпапки, цены',
    parsingHintTranslate: ' и переводы AZ/RU/EN',
    parsingHintTail: '. Для больших PDF-файлов это может занять 15–30 секунд.',
    dropzoneTitle: 'Перетащите сюда файл меню Excel или PDF',
    dropzoneFormats: 'Поддерживаемые форматы: .xlsx, .xls, .csv, .pdf (макс. 12 МБ)',
    chooseFileBtn: 'Выбрать файл',
    previewPrefix: 'Предпросмотр:',
    selectedPrefix: 'Выбрано:',
    folderWord: 'папок',
    subfolderCount: (count) => ` (${count} подпапок)`,
    itemWord: 'блюд',
    zeroPriceNotice: (count) => `(у ${count} блюд цена 0 AZN)`,
    adjustColumnsBtn: 'Настроить колонки',
    chooseAnotherFileBtn: 'Выбрать другой файл',
    confirmAndImportBtn: 'Подтвердить и импортировать',
    mapperTitle: 'Сопоставление колонок Excel / CSV',
    useSheetAsFolder: 'Создать отдельную папку для каждого листа',
    resetAutoBtn: 'Сбросить на авто',
    sheetLabel: 'Лист:',
    rowsCount: (count) => `(${count} строк)`,
    headerRowLabel: 'Строка заголовков:',
    noHeaderRowOption: 'Без заголовка (читать с 1-й строки)',
    rowOptionLabel: (rowNum, preview) => `Строка ${rowNum}${preview ? ` (${preview})` : ''}`,
    columnPrefix: 'Колонка',
    columnRoleAria: (letter) => `Роль колонки ${letter}`,
    emptyColumnLabel: 'Пустая колонка',
    noSelectedItemsPrefix: 'Сейчас нет выбранных блюд.',
    noSelectedItemsSpreadsheet:
      'Выберите колонки «Название» и «Цена» в разделе «Настроить колонки» выше — таблица обновится сразу.',
    noSelectedItemsGeneric: 'Добавьте блюда в папки ниже или выберите другой файл.',
    warningsTitle: 'Замечания:',
    deleteFolderTitle: 'Удалить папку и подпапки',
    deleteFolderAria: (name) => `Удалить папку ${name} и её подпапки`,
    includeFolderAria: (name) => `Включить папку ${name}`,
    toggleFolderAria: 'Свернуть/развернуть папку',
    folderNamePlaceholder: (lng) => `Название папки (${lng})`,
    subfolderOf: (parentName) => `Подпапка: ${parentName}`,
    promoteToRootTitle: 'Сделать основной папкой',
    detachBtn: 'Отделить',
    kitchenLabel: 'Кухня',
    barLabel: 'Бар',
    addItemBtn: 'Блюдо',
    deleteSubfolderTitle: 'Удалить подпапку',
    deleteSubfolderAria: (name) => `Удалить подпапку ${name}`,
    emptyFolderHint:
      'В этой папке нет прямых блюд (могут быть подпапки или вы можете добавить блюдо сверху).',
    includeItemAria: (name) => `Включить блюдо ${name}`,
    itemNamePlaceholder: (lng) => `Название блюда (${lng})`,
    itemDescPlaceholder: (lng) => `Описание / состав (${lng}, необязательно)`,
    priceAria: 'Цена (AZN)',
    portionPlaceholder: 'Порция (250 г)',
    addSizeTitle: 'Добавить варианты размеров',
    addSizeShort: '+ Размер',
    sizePlaceholder: (lng) => `Размер (${lng})`,
    deleteSizeAria: 'Удалить размер',
    addNewSizeBtn: '+ Добавить размер',
    deleteItemTitle: 'Удалить блюдо',
    addNewFolderBtn: 'Добавить новую папку',
    confirmImportWithCount: (count) => `Подтвердить и импортировать (${count} блюд)`,
    confirmModalTitle: 'Подтвердить одноразовый импорт?',
    confirmModalDesc: () => ({
      before: ' папок и ',
      mid: ' блюд будут добавлены в меню ресторана. Если полностью удалить все папки, импорт снова откроется автоматически.',
      after: '',
    }),
    backBtn: 'Назад',
    yesImportBtn: 'Да, импортировать',
    deleteModalTitle: 'Уверены, что хотите удалить?',
    deleteModalDesc: (isSubfolder, subCount, itemCount) =>
      `${isSubfolder ? 'подпапка' : 'папка'}${subCount > 0 ? `, вложенных подпапок: ${subCount}` : ''}${itemCount > 0 ? ` и блюд: ${itemCount}` : ''} будут удалены из списка предпросмотра.`,
    noBtn: 'Нет',
    yesBtn: 'Да',
  },
  en: {
    errUnsupportedFile: 'Only Excel (.xlsx, .xls, .csv) and PDF (.pdf) files are supported.',
    errEmptyFile: 'The selected file is empty.',
    errFileTooLarge: 'File size exceeds the 12 MB limit. Please upload a smaller file.',
    errSessionRequired: 'You must be signed into a restaurant account to import.',
    errParseFailed: 'An error occurred while analyzing the file.',
    errInvalidStructure: 'Could not read menu structure from this file.',
    errServerUnreachable: 'Could not reach the server. Please try again.',
    errCommitGeneric: 'An error occurred during import.',
    errPermissionDenied:
      'Import permission was not verified. Your session may have expired or the one-time limit has already been used.',
    progressDefault: 'Importing...',
    progressChecking: 'Verifying...',
    progressCategories: (done, total) => `Saving folders (${done}/${total})...`,
    progressItems: (done, total) => `Saving items (${done}/${total})...`,
    progressFinalizing: 'Finalizing...',
    completedTitle: 'Menu imported successfully',
    lockedTitle: 'One-time menu import completed',
    completedDesc:
      'All selected folders and items from your file have been added to your menu. If you delete all folders completely, import will automatically unlock again.',
    lockedDesc:
      'Excel/PDF menu import has already been used for this restaurant. You can edit everything in Folders & Items — if all folders are deleted, import will automatically reopen.',
    importDateLabel: 'Import date:',
    statNewFolders: 'New folders',
    statMergedFolders: 'Merged folders',
    statAddedItems: 'Items added',
    openExplorerBtn: 'Go to Folders & Items',
    viewLiveMenuBtn: 'View live menu',
    uploadTitle: 'Excel & PDF Menu Import',
    uploadSubtitle:
      'Upload your existing menu as an Excel spreadsheet or PDF document. The system automatically extracts folders, subfolders, prices, and descriptions for review.',
    sampleTemplateBtn: 'Sample Excel template',
    oneTimeStrong: 'One-time import:',
    oneTimeText:
      'Each restaurant can use this feature once. During preview you can swap files and edit all entries — the limit locks only after final confirmation.',
    autoTranslateTitle: 'Auto-translate (AZ / RU / EN)',
    autoTranslateDesc:
      'If the file is in a single language, automatically translate folder and item names into the other languages.',
    parsingTitle: 'Reading and structuring menu file...',
    parsingHintBase: 'Extracting folders, subfolders, prices',
    parsingHintTranslate: ' and AZ/RU/EN translations',
    parsingHintTail: '. Large PDF menus may take 15–30 seconds.',
    dropzoneTitle: 'Drag and drop an Excel or PDF menu file here',
    dropzoneFormats: 'Supported formats: .xlsx, .xls, .csv, .pdf (max 12 MB)',
    chooseFileBtn: 'Choose file',
    previewPrefix: 'Preview:',
    selectedPrefix: 'Selected:',
    folderWord: 'folders',
    subfolderCount: (count) => ` (${count} subfolders)`,
    itemWord: 'items',
    zeroPriceNotice: (count) => `(${count} items priced at 0 AZN)`,
    adjustColumnsBtn: 'Adjust columns',
    chooseAnotherFileBtn: 'Choose another file',
    confirmAndImportBtn: 'Confirm & Import',
    mapperTitle: 'Excel / CSV Column Mapping',
    useSheetAsFolder: 'Create a separate folder per sheet',
    resetAutoBtn: 'Reset to auto',
    sheetLabel: 'Sheet:',
    rowsCount: (count) => `(${count} rows)`,
    headerRowLabel: 'Header row:',
    noHeaderRowOption: 'No header (read from row 1)',
    rowOptionLabel: (rowNum, preview) => `Row ${rowNum}${preview ? ` (${preview})` : ''}`,
    columnPrefix: 'Column',
    columnRoleAria: (letter) => `Column ${letter} role`,
    emptyColumnLabel: 'Empty column',
    noSelectedItemsPrefix: 'No items are currently selected.',
    noSelectedItemsSpreadsheet:
      'Select Item name and Price columns in "Adjust columns" above — the preview updates immediately.',
    noSelectedItemsGeneric: 'Add items to the folders below or choose another file.',
    warningsTitle: 'Notes to review:',
    deleteFolderTitle: 'Delete folder and subfolders',
    deleteFolderAria: (name) => `Delete folder ${name} and subfolders`,
    includeFolderAria: (name) => `Include folder ${name}`,
    toggleFolderAria: 'Expand/collapse folder',
    folderNamePlaceholder: (lng) => `Folder name (${lng})`,
    subfolderOf: (parentName) => `Subfolder: ${parentName}`,
    promoteToRootTitle: 'Convert to top-level folder',
    detachBtn: 'Detach',
    kitchenLabel: 'Kitchen',
    barLabel: 'Bar',
    addItemBtn: 'Item',
    deleteSubfolderTitle: 'Delete subfolder',
    deleteSubfolderAria: (name) => `Delete subfolder ${name}`,
    emptyFolderHint:
      'No direct items in this folder yet (there may be subfolders, or add an item above).',
    includeItemAria: (name) => `Include item ${name}`,
    itemNamePlaceholder: (lng) => `Item name (${lng})`,
    itemDescPlaceholder: (lng) => `Description / ingredients (${lng}, optional)`,
    priceAria: 'Price (AZN)',
    portionPlaceholder: 'Portion (250 g)',
    addSizeTitle: 'Add size variants',
    addSizeShort: '+ Size',
    sizePlaceholder: (lng) => `Size (${lng})`,
    deleteSizeAria: 'Delete size',
    addNewSizeBtn: '+ Add new size',
    deleteItemTitle: 'Delete item',
    addNewFolderBtn: 'Add new folder',
    confirmImportWithCount: (count) => `Confirm & Import (${count} items)`,
    confirmModalTitle: 'Confirm one-time import?',
    confirmModalDesc: () => ({
      before: ' folders and ',
      mid: ' items will be added to your restaurant menu. If you delete all folders completely, import will automatically unlock again.',
      after: '',
    }),
    backBtn: 'Go back',
    yesImportBtn: 'Yes, import',
    deleteModalTitle: 'Are you sure you want to delete?',
    deleteModalDesc: (isSubfolder, subCount, itemCount) =>
      `${isSubfolder ? 'subfolder' : 'folder'}${subCount > 0 ? `, ${subCount} nested subfolder(s)` : ''}${itemCount > 0 ? ` and ${itemCount} item(s)` : ''} will be removed from the preview list.`,
    noBtn: 'No',
    yesBtn: 'Yes',
  },
};

function colIndexToLetter(index: number): string {
  let n = index;
  let result = '';
  while (n >= 0) {
    result = String.fromCharCode((n % 26) + 65) + result;
    n = Math.floor(n / 26) - 1;
  }
  return result;
}

function downloadSampleExcelTemplate(): void {
  const link = document.createElement('a');
  link.href = '/api/import/sample-template';
  link.download = 'qrinova-menyu-sabloni.xlsx';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function MenuImportPanel({
  restaurant,
  sessionKey,
  existingCategories,
  onImported,
  onOpenExplorer,
  onOpenPublicMenu,
  onSessionExpired,
}: MenuImportPanelProps) {
  const { lang } = useLanguage();
  const copy = IMPORT_UI[lang];
  const roleLabels = COLUMN_ROLE_LABELS[lang];
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [autoTranslate, setAutoTranslate] = useState(true);
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);

  // Editable draft state
  const [draftMeta, setDraftMeta] = useState<{
    fileName: string;
    fileType: 'excel' | 'pdf';
    detectedLanguage: 'az' | 'en' | 'ru' | 'mixed';
    warnings: string[];
  } | null>(null);
  const [draftCategories, setDraftCategories] = useState<ImportDraftCategory[]>([]);
  const [draftItems, setDraftItems] = useState<ImportDraftItem[]>([]);
  const [editLang, setEditLang] = useState<Language>(lang);
  const [collapsedCats, setCollapsedCats] = useState<Record<string, boolean>>({});

  // Interactive spreadsheet column mapping state
  const [spreadsheetPreview, setSpreadsheetPreview] = useState<SpreadsheetPreviewData | null>(null);
  const [sheetMappings, setSheetMappings] = useState<SpreadsheetColumnMapping[]>([]);
  const [useSheetNameAsFolder, setUseSheetNameAsFolder] = useState(false);
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [showMapper, setShowMapper] = useState(false);

  // Final commit state
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [commitProgress, setCommitProgress] = useState<CommitMenuImportProgress | null>(null);
  const [commitError, setCommitError] = useState<string | null>(null);
  const [commitResult, setCommitResult] = useState<CommitMenuImportResult | null>(null);

  // Automatically unlock import when all folders have been deleted
  const isLocked = Boolean(restaurant.menuImportUsed) && existingCategories.length > 0;

  const orderedCategories = useMemo(() => {
    const byId = new Map(draftCategories.map((c) => [c.tempId, c]));
    const childrenMap = new Map<string, ImportDraftCategory[]>();
    const roots: ImportDraftCategory[] = [];

    for (const cat of draftCategories) {
      if (cat.parentTempId && byId.has(cat.parentTempId)) {
        const list = childrenMap.get(cat.parentTempId) ?? [];
        list.push(cat);
        childrenMap.set(cat.parentTempId, list);
      } else {
        roots.push(cat);
      }
    }

    const result: Array<{ category: ImportDraftCategory; depth: number }> = [];
    const visited = new Set<string>();
    const walk = (list: ImportDraftCategory[], depth: number) => {
      for (const c of list) {
        if (visited.has(c.tempId)) continue;
        visited.add(c.tempId);
        result.push({ category: c, depth });
        const kids = childrenMap.get(c.tempId);
        if (kids && kids.length > 0) {
          walk(kids, Math.min(depth + 1, 4));
        }
      }
    };
    walk(roots, 0);
    // Append any unvisited safety entries
    for (const c of draftCategories) {
      if (!visited.has(c.tempId)) {
        result.push({ category: c, depth: 0 });
      }
    }
    return result;
  }, [draftCategories]);

  const itemsByCategory = useMemo(() => {
    const map = new Map<string, ImportDraftItem[]>();
    for (const item of draftItems) {
      const arr = map.get(item.categoryTempId) ?? [];
      arr.push(item);
      map.set(item.categoryTempId, arr);
    }
    return map;
  }, [draftItems]);

  const stats = useMemo(() => {
    const includedCats = draftCategories.filter((c) => c.included);
    const includedCatIds = new Set(includedCats.map((c) => c.tempId));
    const includedSubfolders = includedCats.filter(
      (c) => Boolean(c.parentTempId && includedCatIds.has(c.parentTempId)),
    ).length;
    const includedItems = draftItems.filter(
      (i) => i.included && includedCatIds.has(i.categoryTempId),
    );
    const zeroPriceCount = includedItems.filter((i) => !i.hasSizes && i.price <= 0).length;
    return {
      totalCats: includedCats.length,
      subfolders: includedSubfolders,
      totalItems: includedItems.length,
      zeroPriceCount,
    };
  }, [draftCategories, draftItems]);

  const reparseSpreadsheetWithMappings = (
    preview: SpreadsheetPreviewData,
    nextMappings: SpreadsheetColumnMapping[],
    nextUseSheetAsFolder: boolean,
  ) => {
    if (!draftMeta) return;
    const reparsed = parseTabularRowsLocally({
      sheets: preview.sheets.map((s) => ({ sheetName: s.sheetName, rows: s.rows })),
      fileName: draftMeta.fileName,
      fileType: draftMeta.fileType,
      autoTranslate,
      customMappings: nextMappings,
      useSheetNameAsFolder: nextUseSheetAsFolder,
    });
    setDraftCategories(reparsed.categories);
    setDraftItems(reparsed.items);
    setDraftMeta((prev) =>
      prev
        ? {
            ...prev,
            detectedLanguage: reparsed.detectedLanguage,
            warnings: reparsed.warnings,
          }
        : prev,
    );
    setCollapsedCats({});
  };

  const handleUpdateColumnRole = (sheetIdx: number, colIdx: number, role: SpreadsheetColumnRole) => {
    if (!spreadsheetPreview) return;
    const nextMappings = sheetMappings.map((m, idx) => {
      if (idx !== sheetIdx) return m;
      const nextCols = [...m.columns];
      // Ensure unique single-slot roles (e.g. only one price or category column at a time)
      if (role !== 'ignore') {
        for (let c = 0; c < nextCols.length; c += 1) {
          if (c !== colIdx && nextCols[c] === role) {
            nextCols[c] = 'ignore';
          }
        }
      }
      nextCols[colIdx] = role;
      return { ...m, columns: nextCols };
    });
    setSheetMappings(nextMappings);
    reparseSpreadsheetWithMappings(spreadsheetPreview, nextMappings, useSheetNameAsFolder);
  };

  const handleUpdateHeaderRow = (sheetIdx: number, headerRowIndex: number) => {
    if (!spreadsheetPreview) return;
    const nextMappings = sheetMappings.map((m, idx) =>
      idx === sheetIdx ? { ...m, headerRowIndex } : m,
    );
    setSheetMappings(nextMappings);
    reparseSpreadsheetWithMappings(spreadsheetPreview, nextMappings, useSheetNameAsFolder);
  };

  const handleToggleSheetAsFolder = (nextVal: boolean) => {
    if (!spreadsheetPreview) return;
    setUseSheetNameAsFolder(nextVal);
    reparseSpreadsheetWithMappings(spreadsheetPreview, sheetMappings, nextVal);
  };

  const handleResetMappingsToAuto = () => {
    if (!spreadsheetPreview) return;
    const autoMappings = spreadsheetPreview.sheets.map((s) => ({
      headerRowIndex: s.autoMapping.headerRowIndex,
      columns: [...s.autoMapping.columns],
    }));
    setSheetMappings(autoMappings);
    setUseSheetNameAsFolder(spreadsheetPreview.useSheetNameAsFolder);
    reparseSpreadsheetWithMappings(
      spreadsheetPreview,
      autoMappings,
      spreadsheetPreview.useSheetNameAsFolder,
    );
  };

  const handleFileSelected = async (file: File | null) => {
    if (!file || isLocked) return;
    setParseError(null);
    setCommitError(null);

    const isAllowedByMime =
      file.type === 'application/pdf' ||
      file.type === 'application/vnd.ms-excel' ||
      file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
      file.type === 'text/csv' ||
      file.type === 'text/tab-separated-values';
    if (!ALLOWED_EXT_RE.test(file.name) && !isAllowedByMime) {
      setParseError(copy.errUnsupportedFile);
      return;
    }
    if (file.size === 0) {
      setParseError(copy.errEmptyFile);
      return;
    }
    if (file.size > MAX_CLIENT_BYTES) {
      setParseError(copy.errFileTooLarge);
      return;
    }
    if (!sessionKey) {
      setParseError(copy.errSessionRequired);
      return;
    }

    setSelectedFileName(file.name);
    setParsing(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('restaurantId', restaurant.id);
      formData.append('sessionKey', sessionKey);
      formData.append('autoTranslate', autoTranslate ? 'true' : 'false');

      const res = await fetch('/api/import/parse-menu', {
        method: 'POST',
        body: formData,
      });

      const payload = (await res.json().catch(() => ({}))) as Partial<ParsedMenuResponse> & {
        error?: string;
      };

      if (!res.ok) {
        if (res.status === 401) {
          onSessionExpired();
          return;
        }
        setParseError(payload.error || copy.errParseFailed);
        return;
      }

      if (!Array.isArray(payload.categories) || !Array.isArray(payload.items)) {
        setParseError(copy.errInvalidStructure);
        return;
      }

      setDraftCategories(payload.categories);
      setDraftItems(payload.items);
      setDraftMeta({
        fileName: payload.fileName || file.name,
        fileType: payload.fileType === 'pdf' ? 'pdf' : 'excel',
        detectedLanguage: payload.detectedLanguage || 'az',
        warnings: Array.isArray(payload.warnings) ? payload.warnings : [],
      });
      if (payload.spreadsheetPreview && payload.spreadsheetPreview.sheets.length > 0) {
        setSpreadsheetPreview(payload.spreadsheetPreview);
        setSheetMappings(
          payload.spreadsheetPreview.sheets.map((s) => ({
            headerRowIndex: s.autoMapping.headerRowIndex,
            columns: [...s.autoMapping.columns],
          })),
        );
        setUseSheetNameAsFolder(payload.spreadsheetPreview.useSheetNameAsFolder);
        setActiveSheetIdx(0);
        setShowMapper(payload.items.length === 0);
      } else {
        setSpreadsheetPreview(null);
        setSheetMappings([]);
        setUseSheetNameAsFolder(false);
        setActiveSheetIdx(0);
        setShowMapper(false);
      }
      setCollapsedCats({});
      setEditLang(lang);
    } catch {
      setParseError(copy.errServerUnreachable);
    } finally {
      setParsing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    if (parsing || isLocked) return;
    const file = e.dataTransfer.files?.[0] ?? null;
    void handleFileSelected(file);
  };

  const handleResetDraft = () => {
    setDraftMeta(null);
    setDraftCategories([]);
    setDraftItems([]);
    setSpreadsheetPreview(null);
    setSheetMappings([]);
    setUseSheetNameAsFolder(false);
    setActiveSheetIdx(0);
    setShowMapper(false);
    setSelectedFileName(null);
    setParseError(null);
    setCommitError(null);
    setConfirmOpen(false);
  };

  const [pendingDeleteDraftCat, setPendingDeleteDraftCat] = useState<{
    cat: ImportDraftCategory;
    descendantIds: string[];
    itemCount: number;
    isSubfolder: boolean;
  } | null>(null);

  // Draft category mutation helpers
  const updateCategory = (
    tempId: string,
    updater: (cat: ImportDraftCategory) => ImportDraftCategory,
  ) => {
    setDraftCategories((prev) => prev.map((c) => (c.tempId === tempId ? updater(c) : c)));
  };

  const requestRemoveDraftCategory = (cat: ImportDraftCategory) => {
    const descendants = new Set<string>();
    const stack = [cat.tempId];
    while (stack.length > 0) {
      const currId = stack.pop()!;
      for (const c of draftCategories) {
        if (c.parentTempId === currId && !descendants.has(c.tempId) && c.tempId !== cat.tempId) {
          descendants.add(c.tempId);
          stack.push(c.tempId);
        }
      }
    }
    const targetIds = new Set<string>([cat.tempId, ...descendants]);
    const itemCount = draftItems.filter((item) => targetIds.has(item.categoryTempId)).length;
    const isSubfolder = Boolean(
      cat.parentTempId && draftCategories.some((c) => c.tempId === cat.parentTempId),
    );
    setPendingDeleteDraftCat({
      cat,
      descendantIds: Array.from(descendants),
      itemCount,
      isSubfolder,
    });
  };

  const confirmRemoveDraftCategory = () => {
    if (!pendingDeleteDraftCat) return;
    const removedSet = new Set<string>([
      pendingDeleteDraftCat.cat.tempId,
      ...pendingDeleteDraftCat.descendantIds,
    ]);
    setDraftCategories((prev) => prev.filter((c) => !removedSet.has(c.tempId)));
    setDraftItems((prev) => prev.filter((item) => !removedSet.has(item.categoryTempId)));
    setPendingDeleteDraftCat(null);
  };

  const addDraftCategory = () => {
    const newId = `cat_custom_${Date.now().toString(36)}`;
    setDraftCategories((prev) => [
      ...prev,
      {
        tempId: newId,
        parentTempId: '',
        group: 'kitchen',
        name: { az: 'Yeni papka', en: 'New Folder', ru: 'Новая папка' },
        included: true,
      },
    ]);
  };

  // Draft item mutation helpers
  const updateItem = (tempId: string, updater: (item: ImportDraftItem) => ImportDraftItem) => {
    setDraftItems((prev) => prev.map((i) => (i.tempId === tempId ? updater(i) : i)));
  };

  const removeItem = (tempId: string) => {
    setDraftItems((prev) => prev.filter((i) => i.tempId !== tempId));
  };

  const addDraftItem = (categoryTempId: string) => {
    const newId = `item_custom_${Date.now().toString(36)}`;
    setDraftItems((prev) => [
      ...prev,
      {
        tempId: newId,
        categoryTempId,
        name: { az: 'Yeni məhsul', en: 'New Item', ru: 'Новое блюдо' },
        description: { az: '', en: '', ru: '' },
        price: 0,
        portion: '',
        hasSizes: false,
        sizes: [],
        available: true,
        included: true,
      },
    ]);
    setCollapsedCats((prev) => ({ ...prev, [categoryTempId]: false }));
  };

  const updateItemSize = (
    itemTempId: string,
    sizeIdx: number,
    updater: (size: MenuItemSize) => MenuItemSize,
  ) => {
    updateItem(itemTempId, (item) => {
      const nextSizes = item.sizes.map((s, idx) => (idx === sizeIdx ? updater(s) : s));
      const minPrice = nextSizes.length > 0 ? Math.min(...nextSizes.map((s) => s.price)) : item.price;
      return { ...item, sizes: nextSizes, price: minPrice };
    });
  };

  const removeItemSize = (itemTempId: string, sizeIdx: number) => {
    updateItem(itemTempId, (item) => {
      const nextSizes = item.sizes.filter((_, idx) => idx !== sizeIdx);
      if (nextSizes.length === 0) {
        return { ...item, hasSizes: false, sizes: [] };
      }
      return {
        ...item,
        sizes: nextSizes,
        price: Math.min(...nextSizes.map((s) => s.price)),
      };
    });
  };

  const addItemSize = (itemTempId: string) => {
    updateItem(itemTempId, (item) => {
      if (item.sizes.length >= 12) return item;
      const nextSizes: MenuItemSize[] = [
        ...item.sizes,
        {
          id: `sz-${item.sizes.length + 1}`,
          name: { az: 'Ölçü', en: 'Size', ru: 'Размер' },
          price: item.price || 0,
        },
      ];
      return {
        ...item,
        hasSizes: true,
        portion: '',
        sizes: nextSizes,
        price: Math.min(...nextSizes.map((s) => s.price)),
      };
    });
  };

  const handleConfirmCommit = async () => {
    if (committing) return;
    setCommitError(null);
    setCommitProgress({ phase: 'checking', done: 0, total: 1 });
    setCommitting(true);
    try {
      const result = await commitMenuImport({
        restaurantId: restaurant.id,
        existingCategories,
        draftCategories,
        draftItems,
        sessionKey,
        onProgress: (progress) => setCommitProgress(progress),
      });
      setCommitResult(result);
      setConfirmOpen(false);
      setDraftMeta(null);
      setDraftCategories([]);
      setDraftItems([]);
      setSpreadsheetPreview(null);
      setSheetMappings([]);
      try {
        await onImported();
      } catch {
        // Non-fatal: data is already saved in Firestore; user can open Explorer directly
      }
    } catch (error) {
      let rawMsg = error instanceof Error ? error.message : copy.errCommitGeneric;
      try {
        const parsed = JSON.parse(rawMsg) as { error?: string };
        if (parsed && typeof parsed.error === 'string' && parsed.error.trim()) {
          rawMsg = parsed.error;
        }
      } catch {
        // plain string error
      }
      if (rawMsg.includes('PERMISSION_DENIED') || rawMsg.includes('Missing or insufficient permissions')) {
        setCommitError(copy.errPermissionDenied);
      } else {
        setCommitError(rawMsg);
      }
    } finally {
      setCommitting(false);
      setCommitProgress(null);
    }
  };

  const commitProgressLabel = useMemo(() => {
    if (!commitProgress) return copy.progressDefault;
    if (commitProgress.phase === 'checking') return copy.progressChecking;
    if (commitProgress.phase === 'categories') {
      return copy.progressCategories(commitProgress.done, commitProgress.total);
    }
    if (commitProgress.phase === 'items') {
      return copy.progressItems(commitProgress.done, commitProgress.total);
    }
    return copy.progressFinalizing;
  }, [commitProgress, copy]);

  // ─── Locked / Completed View ──────────────────────────────────────────
  if (isLocked || commitResult) {
    const completedDate = restaurant.menuImportCompletedAt
      ? formatShortDate(timestampToDate(restaurant.menuImportCompletedAt))
      : null;

    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-[#C9A46B]/26 bg-[#141210]/84 p-6 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:p-8">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#C9A46B]/35 bg-[#C9A46B]/14 text-[#C9A46B]">
            {commitResult ? (
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Lock className="h-5 w-5" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold text-[#F8F5EF]">
              {commitResult ? copy.completedTitle : copy.lockedTitle}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#A8A095]">
              {commitResult ? copy.completedDesc : copy.lockedDesc}
            </p>
            {completedDate && (
              <p className="mt-2 text-xs text-[#8F867B] tabular-nums">
                {copy.importDateLabel} {completedDate}
              </p>
            )}
          </div>
        </div>

        {commitResult && (
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-[#2B251F] bg-[#0C0B0A]/80 p-3.5">
              <p className="text-[11px] text-[#8F867B]">{copy.statNewFolders}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-[#F8F5EF]">
                {commitResult.createdCategories}
              </p>
            </div>
            <div className="rounded-lg border border-[#2B251F] bg-[#0C0B0A]/80 p-3.5">
              <p className="text-[11px] text-[#8F867B]">{copy.statMergedFolders}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-[#D6CFC5]">
                {commitResult.mergedCategories}
              </p>
            </div>
            <div className="rounded-lg border border-[#2B251F] bg-[#0C0B0A]/80 p-3.5">
              <p className="text-[11px] text-[#8F867B]">{copy.statAddedItems}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-[#C9A46B]">
                {commitResult.createdItems}
              </p>
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onOpenExplorer}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg bg-[#C9A46B] px-4 text-xs font-semibold text-[#0E0D0C] transition-colors hover:bg-[#D6B581]"
          >
            <FolderTree className="h-4 w-4" aria-hidden="true" />
            <span>{copy.openExplorerBtn}</span>
          </button>
          <button
            type="button"
            onClick={onOpenPublicMenu}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-[#332D26] bg-[#1B1815]/90 px-4 text-xs font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B]"
          >
            <span>{copy.viewLiveMenuBtn}</span>
            <ExternalLink className="h-3.5 w-3.5 text-[#C9A46B]" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  // ─── Upload & Settings View (No Draft Loaded Yet) ─────────────────────
  if (!draftMeta) {
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="rounded-xl border border-[#C9A46B]/24 bg-[#141210]/84 p-5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[#F8F5EF]">
                {copy.uploadTitle}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#A8A095]">
                {copy.uploadSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={downloadSampleExcelTemplate}
              className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#332D26] bg-[#1B1815]/90 px-3 text-xs font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B] whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 text-[#C9A46B]" aria-hidden="true" />
              <span>{copy.sampleTemplateBtn}</span>
            </button>
          </div>

          {/* 1-time limit notice */}
          <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-amber-100/95">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
            <span>
              <strong>{copy.oneTimeStrong}</strong> {copy.oneTimeText}
            </span>
          </div>

          {/* Auto-translate toggle */}
          <div className="mt-4 flex items-center justify-between gap-4 rounded-lg border border-[#2B251F] bg-[#0C0B0A]/80 px-4 py-3">
            <div className="flex items-start gap-3">
              <Languages className="mt-0.5 h-4 w-4 shrink-0 text-[#C9A46B]" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold text-[#F8F5EF]">
                  {copy.autoTranslateTitle}
                </p>
                <p className="mt-0.5 text-[11px] text-[#A8A095]">
                  {copy.autoTranslateDesc}
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={autoTranslate}
              disabled={parsing}
              onClick={() => setAutoTranslate((prev) => !prev)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                autoTranslate
                  ? 'border-[#C9A46B] bg-[#C9A46B]'
                  : 'border-[#3B342C] bg-[#1F1C18]'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
                  autoTranslate
                    ? 'translate-x-5.5 bg-[#0E0D0C]'
                    : 'translate-x-1 bg-[#9D9589]'
                }`}
              />
            </button>
          </div>

          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (!parsing) setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            className={`mt-5 flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
              dragActive
                ? 'border-[#C9A46B] bg-[#C9A46B]/10'
                : 'border-[#332D26] bg-[#0C0B0A]/75 hover:border-[#C9A46B]/50'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv,.pdf"
              disabled={parsing}
              onChange={(e) => void handleFileSelected(e.target.files?.[0] ?? null)}
              className="hidden"
            />

            {parsing ? (
              <div className="flex flex-col items-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#C9A46B]/35 bg-[#C9A46B]/12 text-[#C9A46B]">
                  <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
                </div>
                <p className="mt-4 text-sm font-semibold text-[#F8F5EF]">
                  {copy.parsingTitle}
                </p>
                {selectedFileName && (
                  <p className="mt-1 text-xs text-[#C9A46B]">{selectedFileName}</p>
                )}
                <p className="mt-1.5 max-w-md text-xs text-[#8F867B]">
                  {copy.parsingHintBase}
                  {autoTranslate ? copy.parsingHintTranslate : ''}
                  {copy.parsingHintTail}
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#2E2923] bg-[#181512] text-[#C9A46B]">
                    <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#2E2923] bg-[#181512] text-[#C9A46B]">
                    <FileText className="h-5 w-5" aria-hidden="true" />
                  </div>
                </div>
                <p className="mt-4 text-sm font-semibold text-[#F8F5EF]">
                  {copy.dropzoneTitle}
                </p>
                <p className="mt-1 text-xs text-[#8F867B]">
                  {copy.dropzoneFormats}
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-5 inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg bg-[#C9A46B] px-5 text-xs font-semibold text-[#0E0D0C] transition-colors hover:bg-[#D6B581]"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>{copy.chooseFileBtn}</span>
                </button>
              </>
            )}
          </div>

          {parseError && (
            <div className="mt-4 rounded-lg border border-rose-500/35 bg-rose-500/12 px-3.5 py-2.5 text-xs text-rose-200">
              {parseError}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ─── Editable Preview View ────────────────────────────────────────────
  return (
    <div className="space-y-5">
      {/* Sticky Preview Summary & Controls */}
      <div className="rounded-xl border border-[#C9A46B]/26 bg-[#141210]/88 p-4 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#C9A46B]/35 bg-[#C9A46B]/14 px-2 py-0.5 text-[11px] font-semibold uppercase text-[#C9A46B]">
                {draftMeta.fileType === 'pdf' ? (
                  <FileText className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <FileSpreadsheet className="h-3 w-3" aria-hidden="true" />
                )}
                <span>{draftMeta.fileType.toUpperCase()}</span>
              </span>
              <h2 className="truncate text-base font-semibold text-[#F8F5EF]">
                {copy.previewPrefix} {draftMeta.fileName}
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#A8A095] tabular-nums">
              {copy.selectedPrefix} <strong className="text-[#F8F5EF]">{stats.totalCats}</strong> {copy.folderWord}
              {stats.subfolders > 0 ? copy.subfolderCount(stats.subfolders) : ''} ·{' '}
              <strong className="text-[#C9A46B]">{stats.totalItems}</strong> {copy.itemWord}
              {stats.zeroPriceCount > 0 ? (
                <span className="ml-2 text-amber-300">
                  {copy.zeroPriceNotice(stats.zeroPriceCount)}
                </span>
              ) : null}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Language Editor Switcher */}
            <div className="inline-flex rounded-lg border border-[#332D26] bg-[#0C0B0A]/90 p-0.5">
              {(['az', 'ru', 'en'] as const).map((lng) => (
                <button
                  key={lng}
                  type="button"
                  onClick={() => setEditLang(lng)}
                  className={`cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-semibold uppercase transition-colors ${
                    editLang === lng
                      ? 'bg-[#C9A46B] text-[#0E0D0C]'
                      : 'text-[#A8A095] hover:text-[#F8F5EF]'
                  }`}
                >
                  {lng}
                </button>
              ))}
            </div>

            {spreadsheetPreview && spreadsheetPreview.sheets.length > 0 && (
              <button
                type="button"
                onClick={() => setShowMapper((prev) => !prev)}
                className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
                  showMapper
                    ? 'border-[#C9A46B] bg-[#C9A46B]/18 text-[#F8F5EF]'
                    : 'border-[#332D26] bg-[#1B1815]/90 text-[#E8E2D8] hover:border-[#C9A46B]/55 hover:bg-[#24201B]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#C9A46B]" aria-hidden="true" />
                <span>{copy.adjustColumnsBtn}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleResetDraft}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#332D26] bg-[#1B1815]/90 px-3 text-xs font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B]"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#C9A46B]" aria-hidden="true" />
              <span>{copy.chooseAnotherFileBtn}</span>
            </button>

            <button
              type="button"
              disabled={stats.totalCats === 0 || stats.totalItems === 0 || committing}
              onClick={() => {
                setCommitError(null);
                setConfirmOpen(true);
              }}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#C9A46B] px-4 text-xs font-semibold text-[#0E0D0C] transition-colors hover:bg-[#D6B581] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.confirmAndImportBtn}</span>
            </button>
          </div>
        </div>

        {/* Interactive Column Mapping Drawer for Excel / CSV */}
        {showMapper && spreadsheetPreview && spreadsheetPreview.sheets.length > 0 && (() => {
          const safeSheetIdx = Math.min(activeSheetIdx, spreadsheetPreview.sheets.length - 1);
          const activeSheet = spreadsheetPreview.sheets[safeSheetIdx];
          const activeMapping = sheetMappings[safeSheetIdx] ?? activeSheet.autoMapping;
          const colCount = Math.max(
            activeMapping.columns.length,
            activeSheet.rows.reduce((m, r) => Math.max(m, r.length), 0),
          );
          const headerCandidateLimit = Math.min(15, activeSheet.rows.length);
          const sampleStartRow = activeMapping.headerRowIndex >= 0 ? activeMapping.headerRowIndex + 1 : 0;

          return (
            <div className="mt-4 rounded-lg border border-[#332D26] bg-[#0C0B0A]/90 p-3.5 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#24201B] pb-3">
                <div className="flex items-center gap-2">
                  <Table2 className="h-4 w-4 text-[#C9A46B]" aria-hidden="true" />
                  <p className="text-xs font-semibold text-[#F8F5EF]">
                    {copy.mapperTitle}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] text-[#D6CFC5]">
                    <input
                      type="checkbox"
                      checked={useSheetNameAsFolder}
                      onChange={(e) => handleToggleSheetAsFolder(e.target.checked)}
                      className="h-3.5 w-3.5 cursor-pointer accent-[#C9A46B]"
                    />
                    <span>{copy.useSheetAsFolder}</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleResetMappingsToAuto}
                    className="cursor-pointer text-[11px] font-medium text-[#C9A46B] hover:underline"
                  >
                    {copy.resetAutoBtn}
                  </button>
                </div>
              </div>

              {/* Sheet Tabs + Header Row Selector */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                {spreadsheetPreview.sheets.length > 1 ? (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {spreadsheetPreview.sheets.map((s, sIdx) => (
                      <button
                        key={`${s.sheetName}-${sIdx}`}
                        type="button"
                        onClick={() => setActiveSheetIdx(sIdx)}
                        className={`cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                          safeSheetIdx === sIdx
                            ? 'border-[#C9A46B] bg-[#C9A46B]/18 text-[#F8F5EF]'
                            : 'border-[#2B251F] bg-[#141210] text-[#A8A095] hover:text-[#F8F5EF]'
                        }`}
                      >
                        {s.sheetName}
                      </button>
                    ))}
                  </div>
                ) : (
                  <span className="text-[11px] text-[#8F867B]">
                    {copy.sheetLabel} <strong className="text-[#D6CFC5]">{activeSheet.sheetName}</strong>{' '}
                    {copy.rowsCount(activeSheet.rows.length)}
                  </span>
                )}

                <div className="flex items-center gap-2">
                  <label
                    htmlFor="import-header-row-select"
                    className="text-[11px] font-medium text-[#A8A095]"
                  >
                    {copy.headerRowLabel}
                  </label>
                  <select
                    id="import-header-row-select"
                    value={activeMapping.headerRowIndex}
                    onChange={(e) => handleUpdateHeaderRow(safeSheetIdx, Number(e.target.value))}
                    className="min-h-[30px] cursor-pointer rounded-md border border-[#2E2923] bg-[#141210] px-2 text-[11px] text-[#F8F5EF] focus:border-[#C9A46B] focus:outline-none"
                  >
                    <option value={-1}>{copy.noHeaderRowOption}</option>
                    {Array.from({ length: headerCandidateLimit }, (_, rIdx) => {
                      const previewRow = (activeSheet.rows[rIdx] ?? [])
                        .filter(Boolean)
                        .slice(0, 3)
                        .join(' · ')
                        .slice(0, 42);
                      return (
                        <option key={rIdx} value={rIdx}>
                          {copy.rowOptionLabel(rIdx + 1, previewRow)}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              {/* Horizontal Column Mapping Grid */}
              <div className="mt-3 overflow-x-auto pb-1">
                <div className="flex min-w-max gap-2.5">
                  {Array.from({ length: colCount }, (_, colIdx) => {
                    const role = activeMapping.columns[colIdx] ?? 'ignore';
                    const headerCell =
                      activeMapping.headerRowIndex >= 0
                        ? (activeSheet.rows[activeMapping.headerRowIndex]?.[colIdx] ?? '').trim()
                        : '';
                    const sampleValues: string[] = [];
                    for (
                      let r = sampleStartRow;
                      r < activeSheet.rows.length && sampleValues.length < 3;
                      r += 1
                    ) {
                      const cellVal = (activeSheet.rows[r]?.[colIdx] ?? '').trim();
                      if (cellVal) sampleValues.push(cellVal);
                    }
                    const isAssigned = role !== 'ignore';
                    const colLetter = colIndexToLetter(colIdx);
                    return (
                      <div
                        key={colIdx}
                        className={`w-44 shrink-0 rounded-md border p-2.5 transition-colors ${
                          isAssigned
                            ? 'border-[#C9A46B]/45 bg-[#161310]'
                            : 'border-[#26211C] bg-[#110F0D]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono text-[10px] font-semibold uppercase tracking-wide text-[#C9A46B]">
                            {copy.columnPrefix} {colLetter}
                          </span>
                          {headerCell && (
                            <span
                              className="max-w-[96px] truncate text-[10px] text-[#A8A095]"
                              title={headerCell}
                            >
                              {headerCell}
                            </span>
                          )}
                        </div>
                        <select
                          aria-label={copy.columnRoleAria(colLetter)}
                          value={role}
                          onChange={(e) =>
                            handleUpdateColumnRole(
                              safeSheetIdx,
                              colIdx,
                              e.target.value as SpreadsheetColumnRole,
                            )
                          }
                          className="mt-1.5 min-h-[30px] w-full cursor-pointer rounded border border-[#2E2923] bg-[#0C0B0A] px-2 text-[11px] font-medium text-[#F8F5EF] focus:border-[#C9A46B] focus:outline-none"
                        >
                          {COLUMN_ROLE_ORDER.map((roleVal) => (
                            <option key={roleVal} value={roleVal}>
                              {roleLabels[roleVal]}
                            </option>
                          ))}
                        </select>
                        <div className="mt-2 space-y-1 border-t border-[#24201B] pt-1.5">
                          {sampleValues.length > 0 ? (
                            sampleValues.map((val, vIdx) => (
                              <p
                                key={vIdx}
                                className="truncate text-[10px] text-[#9D9589]"
                                title={val}
                              >
                                {val}
                              </p>
                            ))
                          ) : (
                            <p className="text-[10px] italic text-[#5C554C]">{copy.emptyColumnLabel}</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })()}

        {stats.totalItems === 0 && (
          <div className="mt-3.5 flex items-start gap-2.5 rounded-lg border border-amber-400/40 bg-amber-500/12 px-3.5 py-2.5 text-xs leading-relaxed text-amber-100">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
            <span>
              {copy.noSelectedItemsPrefix}{' '}
              {spreadsheetPreview ? copy.noSelectedItemsSpreadsheet : copy.noSelectedItemsGeneric}
            </span>
          </div>
        )}

        {draftMeta.warnings.length > 0 && (
          <div className="mt-3.5 space-y-1 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-100">
            <p className="font-semibold text-amber-300">{copy.warningsTitle}</p>
            {draftMeta.warnings.map((w, idx) => (
              <p key={idx}>• {w}</p>
            ))}
          </div>
        )}

        {commitError && (
          <div className="mt-3.5 rounded-lg border border-rose-500/35 bg-rose-500/12 px-3.5 py-2.5 text-xs text-rose-200">
            {commitError}
          </div>
        )}
      </div>

      {/* Editable Folders & Items List */}
      <div className="space-y-3">
        {orderedCategories.map(({ category, depth }) => {
          const catItems = itemsByCategory.get(category.tempId) ?? [];
          const collapsed = Boolean(collapsedCats[category.tempId]);
          const parentCat = category.parentTempId
            ? draftCategories.find((c) => c.tempId === category.parentTempId)
            : null;
          const effectivelyActive =
            category.included && (!parentCat || parentCat.included);

          return (
            <div
              key={category.tempId}
              className={`rounded-xl border transition-opacity ${
                effectivelyActive
                  ? 'border-[#C9A46B]/22 bg-[#141210]/84'
                  : 'border-[#2B251F]/70 bg-[#110F0D]/60 opacity-60'
              } shadow-[0_18px_48px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl`}
              style={depth > 0 ? { marginLeft: `${Math.min(depth, 3) * 18}px` } : undefined}
            >
              {/* Folder Header Row */}
              <div className="flex flex-wrap items-center gap-2.5 border-b border-[#2B251F]/80 px-4 py-3">
                {depth === 0 && (
                  <button
                    type="button"
                    onClick={() => requestRemoveDraftCategory(category)}
                    title={copy.deleteFolderTitle}
                    aria-label={copy.deleteFolderAria(category.name[lang] || category.name.az)}
                    className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-rose-500/25 bg-rose-500/10 text-rose-300 transition-colors hover:border-rose-400/50 hover:bg-rose-500/20 hover:text-rose-200"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}

                <input
                  type="checkbox"
                  checked={category.included}
                  onChange={(e) =>
                    updateCategory(category.tempId, (c) => ({
                      ...c,
                      included: e.target.checked,
                    }))
                  }
                  aria-label={copy.includeFolderAria(category.name[lang] || category.name.az)}
                  className="h-4 w-4 cursor-pointer accent-[#C9A46B]"
                />

                <button
                  type="button"
                  onClick={() =>
                    setCollapsedCats((prev) => ({
                      ...prev,
                      [category.tempId]: !prev[category.tempId],
                    }))
                  }
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#A8A095] transition-colors hover:bg-white/6 hover:text-[#F8F5EF]"
                  aria-label={copy.toggleFolderAria}
                >
                  {collapsed ? (
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>

                {collapsed ? (
                  <Folder className="h-4 w-4 shrink-0 text-[#C9A46B]" aria-hidden="true" />
                ) : (
                  <FolderOpen className="h-4 w-4 shrink-0 text-[#C9A46B]" aria-hidden="true" />
                )}

                <input
                  type="text"
                  value={category.name[editLang]}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateCategory(category.tempId, (c) => ({
                      ...c,
                      name: { ...c.name, [editLang]: val },
                    }));
                  }}
                  placeholder={copy.folderNamePlaceholder(editLang.toUpperCase())}
                  className="min-h-[34px] min-w-[160px] flex-1 rounded-md border border-[#2E2923] bg-[#0C0B0A]/90 px-2.5 text-sm font-semibold text-[#F8F5EF] focus:border-[#C9A46B] focus:outline-none"
                />

                {parentCat && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#2E2923] bg-[#0C0B0A]/80 px-2 py-1 text-[11px] text-[#A8A095]">
                    <span>{copy.subfolderOf(parentCat.name[editLang] || parentCat.name.az)}</span>
                    <button
                      type="button"
                      title={copy.promoteToRootTitle}
                      onClick={() =>
                        updateCategory(category.tempId, (c) => ({ ...c, parentTempId: '' }))
                      }
                      className="ml-1 cursor-pointer text-[#C9A46B] hover:underline"
                    >
                      {copy.detachBtn}
                    </button>
                  </span>
                )}

                {/* Kitchen / Bar Group Toggle */}
                <div className="inline-flex rounded-md border border-[#2E2923] bg-[#0C0B0A]/90 p-0.5">
                  <button
                    type="button"
                    onClick={() =>
                      updateCategory(category.tempId, (c) => ({ ...c, group: 'kitchen' }))
                    }
                    className={`inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                      category.group === 'kitchen'
                        ? 'bg-[#C9A46B] text-[#0E0D0C]'
                        : 'text-[#A8A095] hover:text-[#F8F5EF]'
                    }`}
                  >
                    <UtensilsCrossed className="h-3 w-3" aria-hidden="true" />
                    <span>{copy.kitchenLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateCategory(category.tempId, (c) => ({ ...c, group: 'bar' }))
                    }
                    className={`inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                      category.group === 'bar'
                        ? 'bg-[#C9A46B] text-[#0E0D0C]'
                        : 'text-[#A8A095] hover:text-[#F8F5EF]'
                    }`}
                  >
                    <Wine className="h-3 w-3" aria-hidden="true" />
                    <span>{copy.barLabel}</span>
                  </button>
                </div>

                <span className="text-xs text-[#8F867B] tabular-nums">
                  {catItems.filter((i) => i.included).length} {copy.itemWord}
                </span>

                <button
                  type="button"
                  onClick={() => addDraftItem(category.tempId)}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-[#332D26] bg-[#1B1815]/90 px-2.5 text-[11px] font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55"
                >
                  <Plus className="h-3 w-3 text-[#C9A46B]" aria-hidden="true" />
                  <span>{copy.addItemBtn}</span>
                </button>

                {depth > 0 && (
                  <button
                    type="button"
                    onClick={() => requestRemoveDraftCategory(category)}
                    title={copy.deleteSubfolderTitle}
                    aria-label={copy.deleteSubfolderAria(category.name[lang] || category.name.az)}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-rose-500/25 bg-rose-500/10 text-rose-300 transition-colors hover:border-rose-400/50 hover:bg-rose-500/20 hover:text-rose-200"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Items inside folder */}
              {!collapsed && (
                <div className="divide-y divide-[#2B251F]/60 px-4 py-2">
                  {catItems.length === 0 ? (
                    <p className="py-3 text-xs text-[#8F867B]">
                      {copy.emptyFolderHint}
                    </p>
                  ) : (
                    catItems.map((item) => (
                      <div
                        key={item.tempId}
                        className={`py-3 transition-opacity ${
                          item.included && effectivelyActive ? '' : 'opacity-45'
                        }`}
                      >
                        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12 md:items-start">
                          {/* Checkbox + Name + Description */}
                          <div className="flex items-start gap-2.5 md:col-span-6">
                            <input
                              type="checkbox"
                              checked={item.included}
                              onChange={(e) =>
                                updateItem(item.tempId, (curr) => ({
                                  ...curr,
                                  included: e.target.checked,
                                }))
                              }
                              aria-label={copy.includeItemAria(item.name[lang] || item.name.az)}
                              className="mt-2 h-4 w-4 shrink-0 cursor-pointer accent-[#C9A46B]"
                            />
                            <div className="min-w-0 flex-1 space-y-1.5">
                              <input
                                type="text"
                                value={item.name[editLang]}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  updateItem(item.tempId, (curr) => ({
                                    ...curr,
                                    name: { ...curr.name, [editLang]: val },
                                  }));
                                }}
                                placeholder={copy.itemNamePlaceholder(editLang.toUpperCase())}
                                className="min-h-[34px] w-full rounded-md border border-[#2E2923] bg-[#0C0B0A]/90 px-2.5 text-xs font-medium text-[#F8F5EF] focus:border-[#C9A46B] focus:outline-none"
                              />
                              <input
                                type="text"
                                value={item.description[editLang]}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  updateItem(item.tempId, (curr) => ({
                                    ...curr,
                                    description: { ...curr.description, [editLang]: val },
                                  }));
                                }}
                                placeholder={copy.itemDescPlaceholder(editLang.toUpperCase())}
                                className="min-h-[30px] w-full rounded-md border border-[#26211C] bg-[#0C0B0A]/75 px-2.5 text-[11px] text-[#C8C0B4] placeholder:text-[#6E665C] focus:border-[#C9A46B] focus:outline-none"
                              />
                            </div>
                          </div>

                          {/* Price & Portion (or Sizes toggle) */}
                          <div className="flex flex-wrap items-center gap-2 pl-6 md:col-span-5 md:pl-0">
                            {!item.hasSizes ? (
                              <>
                                <div className="relative w-28">
                                  <input
                                    type="number"
                                    min={0}
                                    max={100000}
                                    step="0.1"
                                    value={item.price}
                                    onChange={(e) => {
                                      const parsed = Number(e.target.value);
                                      updateItem(item.tempId, (curr) => ({
                                        ...curr,
                                        price: Number.isFinite(parsed) ? Math.max(0, parsed) : 0,
                                      }));
                                    }}
                                    aria-label={copy.priceAria}
                                    className="min-h-[34px] w-full rounded-md border border-[#2E2923] bg-[#0C0B0A]/90 pl-2.5 pr-10 text-xs font-semibold tabular-nums text-[#F8F5EF] focus:border-[#C9A46B] focus:outline-none"
                                  />
                                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-[#8F867B]">
                                    AZN
                                  </span>
                                </div>
                                <input
                                  type="text"
                                  value={item.portion}
                                  onChange={(e) =>
                                    updateItem(item.tempId, (curr) => ({
                                      ...curr,
                                      portion: e.target.value.slice(0, 40),
                                    }))
                                  }
                                  placeholder={copy.portionPlaceholder}
                                  className="min-h-[34px] w-28 flex-1 rounded-md border border-[#2E2923] bg-[#0C0B0A]/90 px-2.5 text-xs text-[#D6CFC5] placeholder:text-[#6E665C] focus:border-[#C9A46B] focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => addItemSize(item.tempId)}
                                  className="min-h-[34px] cursor-pointer rounded-md border border-[#2E2923] bg-[#181512] px-2 text-[11px] text-[#A8A095] transition-colors hover:border-[#C9A46B]/45 hover:text-[#F8F5EF]"
                                  title={copy.addSizeTitle}
                                >
                                  {copy.addSizeShort}
                                </button>
                              </>
                            ) : (
                              <div className="w-full space-y-1.5">
                                {item.sizes.map((sz, sIdx) => (
                                  <div key={sz.id + sIdx} className="flex items-center gap-1.5">
                                    <input
                                      type="text"
                                      value={sz.name[editLang]}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        updateItemSize(item.tempId, sIdx, (curr) => ({
                                          ...curr,
                                          name: { ...curr.name, [editLang]: val },
                                        }));
                                      }}
                                      placeholder={copy.sizePlaceholder(editLang.toUpperCase())}
                                      className="min-h-[30px] flex-1 rounded-md border border-[#2E2923] bg-[#0C0B0A]/90 px-2 text-[11px] text-[#F8F5EF] focus:border-[#C9A46B] focus:outline-none"
                                    />
                                    <div className="relative w-24">
                                      <input
                                        type="number"
                                        min={0}
                                        max={100000}
                                        step="0.1"
                                        value={sz.price}
                                        onChange={(e) => {
                                          const parsed = Number(e.target.value);
                                          updateItemSize(item.tempId, sIdx, (curr) => ({
                                            ...curr,
                                            price: Number.isFinite(parsed) ? Math.max(0, parsed) : 0,
                                          }));
                                        }}
                                        className="min-h-[30px] w-full rounded-md border border-[#2E2923] bg-[#0C0B0A]/90 pl-2 pr-8 text-[11px] font-semibold tabular-nums text-[#F8F5EF] focus:border-[#C9A46B] focus:outline-none"
                                      />
                                      <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-[#8F867B]">
                                        AZN
                                      </span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => removeItemSize(item.tempId, sIdx)}
                                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded text-[#8F867B] hover:text-rose-300"
                                      aria-label={copy.deleteSizeAria}
                                    >
                                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                                    </button>
                                  </div>
                                ))}
                                {item.sizes.length < 12 && (
                                  <button
                                    type="button"
                                    onClick={() => addItemSize(item.tempId)}
                                    className="cursor-pointer text-[11px] font-medium text-[#C9A46B] hover:underline"
                                  >
                                    {copy.addNewSizeBtn}
                                  </button>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Delete Item */}
                          <div className="flex justify-end md:col-span-1">
                            <button
                              type="button"
                              onClick={() => removeItem(item.tempId)}
                              title={copy.deleteItemTitle}
                              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#8F867B] transition-colors hover:bg-rose-500/12 hover:text-rose-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          );
        })}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={addDraftCategory}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#332D26] bg-[#1B1815]/90 px-3.5 text-xs font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B]"
          >
            <Plus className="h-3.5 w-3.5 text-[#C9A46B]" aria-hidden="true" />
            <span>{copy.addNewFolderBtn}</span>
          </button>

          <button
            type="button"
            disabled={stats.totalCats === 0 || stats.totalItems === 0 || committing}
            onClick={() => {
              setCommitError(null);
              setConfirmOpen(true);
            }}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg bg-[#C9A46B] px-5 text-xs font-semibold text-[#0E0D0C] transition-colors hover:bg-[#D6B581] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>{copy.confirmImportWithCount(stats.totalItems)}</span>
          </button>
        </div>
      </div>

      {/* One-Time Import Confirmation Modal (Portaled to body so scroll/transform never shifts it off-screen) */}
      {confirmOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[90] flex items-center justify-center p-4"
            onClick={() => !committing && setConfirmOpen(false)}
          >
            <div className="modal-backdrop-in fixed inset-0 bg-[#060505]/80 backdrop-blur-xs" />
            <div
              className="modal-sheet-in relative z-10 w-full max-w-md rounded-xl border border-[#C9A46B]/30 bg-[#141210]/96 p-6 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.95)] backdrop-blur-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-amber-400/35 bg-amber-500/12 text-amber-300">
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#F8F5EF]">
                    {copy.confirmModalTitle}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#A8A095]">
                    <strong className="text-[#F8F5EF]">{stats.totalCats}</strong>
                    {copy.confirmModalDesc(stats.totalCats, stats.totalItems).before}
                    <strong className="text-[#C9A46B]">{stats.totalItems}</strong>
                    {copy.confirmModalDesc(stats.totalCats, stats.totalItems).mid}
                  </p>
                </div>
              </div>

              {commitError && (
                <div className="mt-4 rounded-lg border border-rose-500/35 bg-rose-500/12 px-3 py-2 text-xs text-rose-200">
                  {commitError}
                </div>
              )}

              <div className="mt-6 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={committing}
                  onClick={() => setConfirmOpen(false)}
                  className="min-h-[38px] cursor-pointer rounded-lg border border-[#332D26] bg-[#1B1815] px-4 text-xs font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/45 disabled:opacity-50"
                >
                  {copy.backBtn}
                </button>
                <button
                  type="button"
                  disabled={committing}
                  onClick={() => void handleConfirmCommit()}
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg bg-[#C9A46B] px-4 text-xs font-semibold text-[#0E0D0C] transition-colors hover:bg-[#D6B581] disabled:opacity-60"
                >
                  {committing ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      <span className="tabular-nums">{commitProgressLabel}</span>
                    </>
                  ) : (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{copy.yesImportBtn}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* Draft Folder / Subfolder Delete Confirmation Modal */}
      {pendingDeleteDraftCat &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[90] flex items-center justify-center p-4"
            onClick={() => setPendingDeleteDraftCat(null)}
          >
            <div className="modal-backdrop-in fixed inset-0 bg-[#060505]/80 backdrop-blur-xs" />
            <div
              className="modal-sheet-in relative z-10 w-full max-w-md rounded-xl border border-[#C9A46B]/30 bg-[#141210]/96 p-6 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.95)] backdrop-blur-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-rose-500/35 bg-rose-500/14 text-rose-300">
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#F8F5EF]">
                    {copy.deleteModalTitle}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#A8A095]">
                    <strong className="text-[#F8F5EF]">
                      "{pendingDeleteDraftCat.cat.name[editLang] || pendingDeleteDraftCat.cat.name.az}"
                    </strong>{' '}
                    {copy.deleteModalDesc(
                      pendingDeleteDraftCat.isSubfolder,
                      pendingDeleteDraftCat.descendantIds.length,
                      pendingDeleteDraftCat.itemCount,
                    )}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setPendingDeleteDraftCat(null)}
                  className="min-h-[38px] min-w-[78px] cursor-pointer rounded-lg border border-[#332D26] bg-[#1B1815] px-4 text-xs font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/45"
                >
                  {copy.noBtn}
                </button>
                <button
                  type="button"
                  onClick={confirmRemoveDraftCategory}
                  className="min-h-[38px] min-w-[78px] cursor-pointer rounded-lg bg-rose-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-rose-500"
                >
                  {copy.yesBtn}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
