import type { Language } from '../types/menu';
import type { ImageSlot } from '../lib/imageUpload';
import type { MenuCardRadius, MenuLayoutMode, MenuTemplateId } from '../types/saas';

export interface AdminTranslations {
  common: {
    all: string;
    edit: string;
    delete: string;
    close: string;
    remove: string;
    cancel: string;
    saving: string;
    save: string;
    no: string;
    yes: string;
    deleting: string;
    loading: string;
    copy: string;
    copied: string;
    change: string;
    uploadFromDevice: string;
    active: string;
    inactive: string;
    dark: string;
    light: string;
    auto: string;
  };
  errorBoundary: {
    title: string;
    description: string;
    reloadBtn: string;
  };
  app: {
    loading: string;
    sessionExpiredNotice: string;
    sessionInvalidNotice: string;
  };
  explorer: {
    errFolderNameRequired: string;
    errFolderSave: string;
    errDeleteFolder: string;
    errCreateFolderFirst: string;
    errItemNameRequired: string;
    errSizeAtLeastOne: string;
    errSizeNameRequired: (index: number) => string;
    errSizePriceInvalid: (index: number) => string;
    errPriceInvalid: string;
    errItemSave: string;
    errToggleAvailability: string;
    errDeleteItem: string;
    newFolderBtn: string;
    newItemBtn: string;
    itemsCount: (n: number) => string;
    subfoldersCount: (n: number) => string;
    searchPlaceholder: string;
    filterAll: string;
    filterAvailable: string;
    createFirstFolder: string;
    colFolder: string;
    colPrice: string;
    colStatus: string;
    colActions: string;
    sizesCount: (n: number) => string;
    statusActive: string;
    folderModalNewTitle: string;
    folderModalEditTitle: string;
    parentFolderLabel: string;
    parentRootOption: string;
    orderLabel: string;
    folderNameAzLabel: string;
    folderNameAzPlaceholder: string;
    nameRuLabel: string;
    nameRuPlaceholder: string;
    nameEnLabel: string;
    nameEnPlaceholder: string;
    folderCoverLabel: string;
    folderCoverAlt: string;
    changeImage: string;
    uploadFromDevice: string;
    itemModalNewTitle: string;
    itemModalEditTitle: string;
    folderLabel: string;
    hasSizesQuestion: string;
    hasSizesHint: string;
    hasSizesGroupAria: string;
    priceLabel: string;
    portionLabel: string;
    portionPlaceholder: string;
    inStockLabel: string;
    sizeIndexLabel: (i: number) => string;
    deleteSizeAria: (i: number) => string;
    sizeNameAzLabel: string;
    sizeNameRuLabel: string;
    sizeNameEnLabel: string;
    addSizeBtn: string;
    sizesOnlyCount: (n: number) => string;
    lowestPriceSummary: (price: string, count: number) => string;
    itemNameAzLabel: string;
    itemNameAzPlaceholder: string;
    itemDescAzLabel: string;
    itemDescAzPlaceholder: string;
    itemNameRuLabel: string;
    itemNameRuPlaceholder: string;
    itemDescRuLabel: string;
    itemNameEnLabel: string;
    itemNameEnPlaceholder: string;
    itemDescEnLabel: string;
    itemImageLabel: string;
    itemImageAlt: string;
    deleteModalTitle: string;
    deleteModalDesc: (
      name: string,
      isSubfolder: boolean,
      subCount: number,
      itemCount: number,
    ) => string;
  };
  dashboard: {
    navOverview: string;
    navExplorer: string;
    navImport: string;
    navDesign: string;
    navSettings: string;
    navQr: string;
    navSuperadmin: string;
    navLeads: string;
    cabinetFallback: string;
    superAdminLabel: string;
    loginPrefix: string;
    signOut: string;
    signOutLong: string;
    openMenuAria: string;
    viewLiveMenu: string;
    loadingData: string;
    noRestaurantTitle: string;
    noRestaurantDesc: string;
    setupTitle: string;
    setupSubtitle: string;
    seedSampleBtn: string;
    seedSampleSuccess: string;
    seedSampleError: string;
    setupNameLabel: string;
    setupSlugLabel: string;
    setupThemeLabel: string;
    setupSubmitBtn: string;
    setupAccentLabel: string;
    setupErrName: string;
    setupErrSlug: string;
    setupErrSlugTaken: (slug: string) => string;
    setupErrSave: string;
    kpiFoldersTitle: string;
    kpiSubfoldersIncl: (n: number) => string;
    kpiTotalItems: string;
    kpiAvailableItems: string;
    quickActionsTitle: string;
    quickAddFolderItem: string;
    quickImport: string;
    quickDesign: string;
    quickDownloadQr: string;
    publicLinkTitle: string;
    copyLinkAria: string;
    previewLinkWarning: string;
    metaThemeLabel: string;
    metaStatusLabel: string;
    metaSessionEnds: (date: string) => string;
    qrTabTitle: string;
    qrTabDesc: string;
    qrTabBtn: string;
  };
  imagePicker: {
    slotLabels: Record<ImageSlot, string>;
    titleSuffix: string;
    subtitle: string;
    optimizing: string;
    optimizingHint: string;
    replaceHint: string;
    selectHint: string;
    formatsHint: string;
    transparencyPreserved: string;
    currentSavedImage: string;
    removeImage: string;
    confirmImage: string;
    errProcess: string;
  };
  settings: {
    title: string;
    subtitle: string;
    nameLabel: string;
    slugLabel: string;
    logoLabel: string;
    logoAlt: string;
    coverLabel: string;
    coverAlt: string;
    paletteTitle: string;
    paletteAutoDark: string;
    paletteAutoLight: string;
    analyzingLogo: string;
    tokenBg: string;
    tokenSurface: string;
    tokenText: string;
    tokenAccent: string;
    applyPaletteCheckbox: string;
    contactTitle: string;
    addressLabel: string;
    addressPlaceholder: string;
    hoursLabel: string;
    hoursPlaceholder: string;
    phoneLabel: string;
    instagramLabel: string;
    instagramPlaceholder: string;
    saveChangesBtn: string;
    savedWithPalette: string;
    savedSuccess: string;
    errNameRequired: string;
    errSlugShort: string;
    errSlugReserved: string;
    errSlugTaken: (slug: string) => string;
    errSave: string;
  };
  designStudio: {
    title: string;
    subtitle: string;
    resetBtn: string;
    saveBtn: string;
    savedBanner: string;
    errInvalidHex: string;
    errSave: string;
    templatesTitle: string;
    templateNames: Record<MenuTemplateId, { name: string; subtitle: string }>;
    colorsTitle: string;
    logoPaletteTitle: string;
    logoPaletteRecommended: (isDark: boolean) => string;
    applyFromLogoBtn: string;
    logoDarkBtn: string;
    logoLightBtn: string;
    logoSwatchesLabel: string;
    quickAccentsLabel: string;
    fontsTitle: string;
    headingFontLabel: string;
    bodyFontLabel: string;
    layoutTitle: string;
    layoutLabels: Record<MenuLayoutMode, string>;
    radiusTitle: string;
    radiusLabels: Record<MenuCardRadius, string>;
    visibilityTitle: string;
    toggleShowCover: string;
    toggleShowIngredients: string;
    toggleShowFolderImages: string;
    previewTitle: string;
    previewUnsaved: string;
    previewLive: string;
    deviceMobile: string;
    deviceTablet: string;
    deviceDesktop: string;
    previewEmptyFolder: string;
    previewSizesCount: (n: number) => string;
    sampleFolders: [string, string, string];
    sampleItems: Array<{ name: string; desc: string }>;
  };
  superAdmin: {
    title: string;
    subtitle: string;
    createBtn: string;
    credsTitleReset: string;
    credsTitleReady: string;
    colRestaurant: string;
    colSlug: string;
    colLogin: string;
    colPassword: string;
    colSession: (days: number) => string;
    colPaid: string;
    colStatus: string;
    colActions: string;
    sessionPeriodLine: (days: number, start: string, end: string) => string;
    passwordOnceWarning: string;
    copyCredsBtn: string;
    copyFullMsgBtn: string;
    searchPlaceholder: string;
    emptyList: string;
    dateUnset: string;
    expiredClosed: string;
    daysLeft: (n: number) => string;
    setDateBtn: string;
    paidYesTitle: string;
    paidNoExpiredTitle: string;
    paidNoActiveTitle: string;
    resetCredsBtn: string;
    openMenuBtn: string;
    createModalTitle: string;
    nameLabel: string;
    namePlaceholder: string;
    slugLabel: string;
    loginLabel: string;
    passwordLabel: string;
    hidePasswordAria: string;
    showPasswordAria: string;
    regenerateBtn: string;
    credentialsHint: string;
    startDateLabel: (days: number) => string;
    expiresHintPrefix: string;
    expiresHintSuffix: (days: number) => string;
    initialTemplateLabel: string;
    creatingBtn: string;
    createSubmitBtn: string;
    resetModalTitle: (name: string) => string;
    newPasswordLabel: string;
    resetWarning: string;
    updatingBtn: string;
    resetSubmitBtn: string;
    renewModalTitle: (name: string) => string;
    renewModalDesc: (days: number) => string;
    renewStartDateLabel: string;
    renewNewExpires: string;
    renewDaysSuffix: (days: number) => string;
    renewConfirmBtn: (days: number) => string;
    endModalTitle: (name: string) => string;
    endModalDescBefore: string;
    endModalDescMiddle: string;
    endModalDescAfter: (days: number) => string;
    stoppingBtn: string;
    endConfirmBtn: string;
    shareGreeting: (name: string) => string;
    shareAdminLogin: string;
    shareLiveMenu: string;
    errLoadList: string;
    errNameRequired: string;
    errSlugInvalid: string;
    errLoginShort: string;
    errPasswordShort: string;
    errStartDateRequired: string;
    errSlugTaken: (slug: string) => string;
    errCreate: string;
    errReset: string;
    errRenew: string;
    errEndSession: string;
    errToggleStatus: string;
    saCredsBtn: string;
    saCredsBannerTitle: string;
    saCredsBannerDesc: string;
    saCredsBannerBtn: string;
    saCredsModalTitle: string;
    saCredsModalDesc: string;
    saCredsLoginLabel: string;
    saCredsPasswordLabel: string;
    saCredsPasswordHint: string;
    saCredsActiveBadge: (login: string) => string;
    saCredsSaving: string;
    saCredsSaveBtn: string;
    saCredsSavedNotice: (login: string) => string;
    saCredsErrSave: string;
  };
}

export const ADMIN_TRANSLATIONS: Record<Language, AdminTranslations> = {
  az: {
    common: {
      all: 'Hamısı',
      edit: 'Redaktə et',
      delete: 'Sil',
      close: 'Bağla',
      remove: 'Sil',
      cancel: 'Ləğv et',
      saving: 'Saxlanır...',
      save: 'Yadda saxla',
      no: 'Xeyr',
      yes: 'Bəli',
      deleting: 'Silinir...',
      loading: 'Yüklənir...',
      copy: 'Kopyala',
      copied: 'Kopyalandı',
      change: 'Dəyiş',
      uploadFromDevice: 'Cihazdan yüklə',
      active: 'Aktiv',
      inactive: 'Deaktiv',
      dark: 'Tünd',
      light: 'İşıqlı',
      auto: 'Avto',
    },
    errorBoundary: {
      title: 'Gözlənilməz xəta baş verdi',
      description: 'Səhifəni yeniləyərək davam edə bilərsiniz.',
      reloadBtn: 'Səhifəni yenilə',
    },
    app: {
      loading: 'Yüklənir...',
      sessionExpiredNotice:
        '30 günlük sessiya müddətiniz bitdiyi üçün hesabınız dayandırılıb. Davam etmək üçün ödənişinizi təsdiqlədin.',
      sessionInvalidNotice:
        'Sessiyanız yeniləndiyi və ya sonlandırıldığı üçün yenidən daxil olmalısınız.',
    },
    explorer: {
      errFolderNameRequired: 'Papka adı (AZ) vacibdir.',
      errFolderSave: 'Papka yadda saxlanmadı.',
      errDeleteFolder: 'Papka silinmədi.',
      errCreateFolderFirst: 'Əvvəlcə ən azı bir papka yaradın.',
      errItemNameRequired: 'Məhsul adı (AZ) vacibdir.',
      errSizeAtLeastOne: 'Ən azı 1 ölçü və qiymət əlavə edin.',
      errSizeNameRequired: (i) => `${i}-ci ölçünün adını (AZ) daxil edin.`,
      errSizePriceInvalid: (i) => `${i}-ci ölçünün qiyməti düzgün deyil.`,
      errPriceInvalid: 'Qiymət düzgün deyil.',
      errItemSave: 'Məhsul yadda saxlanmadı.',
      errToggleAvailability: 'Status yenilənmədi.',
      errDeleteItem: 'Məhsul silinmədi.',
      newFolderBtn: 'Yeni papka',
      newItemBtn: 'Yeni məhsul',
      itemsCount: (n) => `${n} məhsul`,
      subfoldersCount: (n) => `${n} alt-papka`,
      searchPlaceholder: 'Məhsul və ya tərkib axtar...',
      filterAll: 'Hamısı',
      filterAvailable: 'Satışda',
      createFirstFolder: 'İlk papkanı yarat',
      colFolder: 'Papka',
      colPrice: 'Qiymət',
      colStatus: 'Status',
      colActions: 'Əməliyyat',
      sizesCount: (n) => `${n} ölçü`,
      statusActive: 'Satışda',
      folderModalNewTitle: 'Yeni papka',
      folderModalEditTitle: 'Papkanı redaktə et',
      parentFolderLabel: 'Üst papka',
      parentRootOption: 'Kök papka (üst papka yoxdur)',
      orderLabel: 'Sıra',
      folderNameAzLabel: 'Papka adı (AZ) *',
      folderNameAzPlaceholder: 'Məs: İsti yeməklər',
      nameRuLabel: 'Ad (RU)',
      nameRuPlaceholder: 'Горячие блюда',
      nameEnLabel: 'Ad (EN)',
      nameEnPlaceholder: 'Hot dishes',
      folderCoverLabel: 'Papka örtük şəkli (opsional)',
      folderCoverAlt: 'Papka şəkli',
      changeImage: 'Şəkli dəyiş',
      uploadFromDevice: 'Cihazdan yüklə',
      itemModalNewTitle: 'Yeni məhsul',
      itemModalEditTitle: 'Məhsulu redaktə et',
      folderLabel: 'Papka *',
      hasSizesQuestion: 'Bu məhsulun fərqli ölçüləri var?',
      hasSizesHint: 'Məsələn: 300 ml / 500 ml və ya Kiçik / Orta / Böyük',
      hasSizesGroupAria: 'Ölçü seçimləri',
      priceLabel: 'Qiymət (AZN) *',
      portionLabel: 'Ölçü / Porsiya',
      portionPlaceholder: 'Məs: 300 q, 250 ml',
      inStockLabel: 'Satışda var',
      sizeIndexLabel: (i) => `Ölçü #${i}`,
      deleteSizeAria: (i) => `${i}-ci ölçünü sil`,
      sizeNameAzLabel: 'Ölçü (AZ) *',
      sizeNameRuLabel: 'Ölçü (RU)',
      sizeNameEnLabel: 'Ölçü (EN)',
      addSizeBtn: 'Ölçü əlavə et',
      sizesOnlyCount: (n) => `${n} ölçü`,
      lowestPriceSummary: (price, count) => `Ən aşağı: ${price} · ${count} ölçü`,
      itemNameAzLabel: 'Məhsul adı (AZ) *',
      itemNameAzPlaceholder: 'Məs: Toyuq şnitzel',
      itemDescAzLabel: 'Tərkibi / Təsviri (AZ)',
      itemDescAzPlaceholder: 'İnqrediyentlər və qısa təsvir...',
      itemNameRuLabel: 'Məhsul adı (RU)',
      itemNameRuPlaceholder: 'Куриный шницель',
      itemDescRuLabel: 'Tərkibi / Təsviri (RU)',
      itemNameEnLabel: 'Məhsul adı (EN)',
      itemNameEnPlaceholder: 'Chicken schnitzel',
      itemDescEnLabel: 'Tərkibi / Təsviri (EN)',
      itemImageLabel: 'Məhsul şəkli',
      itemImageAlt: 'Məhsul şəkli',
      deleteModalTitle: 'Papkanı silmək istəyirsiniz?',
      deleteModalDesc: (name, isSubfolder, subCount, itemCount) => {
        const kind = isSubfolder ? 'alt-papkanı' : 'papkanı';
        const extras: string[] = [];
        if (subCount > 0) extras.push(`${subCount} alt-papka`);
        if (itemCount > 0) extras.push(`${itemCount} məhsul`);
        const suffix =
          extras.length > 0
            ? ` Onunla birlikdə ${extras.join(' və ')} də silinəcək.`
            : '';
        return `"${name}" ${kind} silmək istədiyinizə əminsiniz?${suffix}`;
      },
    },
    dashboard: {
      navOverview: 'Ümumi baxış',
      navExplorer: 'Papkalar & Məhsullar',
      navImport: 'Menyu İmportu',
      navDesign: 'Menyu Dizaynı',
      navSettings: 'Restoran Məlumatları',
      navQr: 'QR Kod',
      navSuperadmin: 'Müştəri Restoranlar',
      navLeads: 'Müraciətlər',
      cabinetFallback: 'Kabinet',
      superAdminLabel: 'Super Admin',
      loginPrefix: 'Login:',
      signOut: 'Çıxış',
      signOutLong: 'Çıxış et',
      openMenuAria: 'Menyunu aç',
      viewLiveMenu: 'Canlı menyuya bax',
      loadingData: 'Məlumatlar yüklənir...',
      noRestaurantTitle: 'Restoran təyin edilməyib',
      noRestaurantDesc:
        'Hesabınıza hələ heç bir restoran bağlanmayıb. Zəhmət olmasa administratorla əlaqə saxlayın.',
      setupTitle: 'İlkin quraşdırma',
      setupSubtitle:
        'Restoran adı, menyu linki və başlanğıc temanı təsdiqləyib başlayın.',
      seedSampleBtn: 'Nümunə menyu yüklə',
      seedSampleSuccess: '3 kök papka, 1 alt-papka və 6 nümunə məhsul əlavə edildi.',
      seedSampleError: 'Nümunə menyu yüklənərkən xəta baş verdi.',
      setupNameLabel: 'Restoran adı',
      setupSlugLabel: 'Link (slug)',
      setupThemeLabel: 'Tema',
      setupSubmitBtn: 'Quraşdırmanı tamamla',
      setupAccentLabel: 'Vurğu rəngi:',
      setupErrName: 'Restoran adını daxil edin.',
      setupErrSlug: 'Düzgün və qorunmayan link (slug) seçin.',
      setupErrSlugTaken: (s) => `"${s}" linki artıq istifadə olunur.`,
      setupErrSave: 'Quraşdırma yadda saxlanmadı.',
      kpiFoldersTitle: 'Papkalar və alt-papkalar',
      kpiSubfoldersIncl: (n) => `${n} alt-papka daxil`,
      kpiTotalItems: 'Ümumi məhsul',
      kpiAvailableItems: 'Satışda olan məhsul',
      quickActionsTitle: 'Tez əməliyyatlar',
      quickAddFolderItem: 'Papka və məhsul əlavə et',
      quickImport: 'Excel / PDF İmport',
      quickDesign: 'Menyu dizaynını tənzimlə',
      quickDownloadQr: 'QR kodu yüklə',
      publicLinkTitle: 'İctimai QR menyu linki',
      copyLinkAria: 'Linki kopyala',
      previewLinkWarning:
        'Sınaq (preview) linkindəsiniz — başqa telefonlarda açılması üçün tətbiqi Publish edin və ya QR bölməsində öz ictimai domeninizi yadda saxlayın.',
      metaThemeLabel: 'Tema:',
      metaStatusLabel: 'Status:',
      metaSessionEnds: (d) => ` · Sessiya bitir: ${d}`,
      qrTabTitle: 'QR Kod Generatoru',
      qrTabDesc:
        'Restoranınız üçün masa nömrəli QR kartını yaradın, PNG/SVG olaraq yükləyin və ya A6 formatında çap edin.',
      qrTabBtn: 'QR Generatoru aç',
    },
    imagePicker: {
      slotLabels: {
        logo: 'Loqo',
        cover: 'Örtük banneri',
        folder: 'Papka şəkli',
        item: 'Məhsul şəkli',
      },
      titleSuffix: 'yüklə',
      subtitle:
        'Şəkli cihazınızdan seçin. Bütün əsas formatlar qəbul olunur və avtomatik optimallaşdırılır.',
      optimizing: 'Şəkil optimallaşdırılır...',
      optimizingHint: 'Ölçü və şəffaflıq avtomatik tənzimlənir',
      replaceHint: 'Başqa şəkil seçin və ya buraya buraxın',
      selectHint: 'Cihazdan şəkil seçin və ya buraya buraxın',
      formatsHint: 'JPG, PNG, WebP, GIF, SVG, AVIF, BMP, ICO, TIFF, HEIC · max 25 MB',
      transparencyPreserved: ' · Şəffaf fon qorundu',
      currentSavedImage: 'Cari saxlanılmış şəkil',
      removeImage: 'Şəkli sil',
      confirmImage: 'Şəkli təsdiqlə',
      errProcess: 'Şəkil emal edilərkən xəta baş verdi.',
    },
    settings: {
      title: 'Restoran Məlumatları',
      subtitle:
        'Restoran adı, menyu linki, loqo, örtük banneri və əlaqə məlumatları. Yeni loqo yükləndikdə menyunun rəng palitrası avtomatik uyğunlaşdırılır və istənilən vaxt "Menyu Dizaynı" bölməsindən düzəldilə bilər.',
      nameLabel: 'Restoran adı *',
      slugLabel: 'Menyu linki (slug) *',
      logoLabel: 'Loqo şəkli (opsional)',
      logoAlt: 'Loqo',
      coverLabel: 'Örtük banneri',
      coverAlt: 'Örtük',
      paletteTitle: 'Loqodan çıxarılan menyu palitrası',
      paletteAutoDark: 'Avtomatik: Tünd tema',
      paletteAutoLight: 'Avtomatik: İşıqlı tema',
      analyzingLogo: 'Loqo rəngləri analiz edilir...',
      tokenBg: 'Arxa fon',
      tokenSurface: 'Kart fonu',
      tokenText: 'Əsas mətn',
      tokenAccent: 'Vurğu / qiymət',
      applyPaletteCheckbox:
        'Yadda saxlayanda menyunun rəng palitrasını bu loqoya uyğun yenilə (sonra Dizayn bölməsində əl ilə dəyişə bilərsiniz)',
      contactTitle: 'Əlaqə məlumatları',
      addressLabel: 'Ünvan',
      addressPlaceholder: 'Bakı, Nizami küç. 12',
      hoursLabel: 'İş saatları',
      hoursPlaceholder: '09:00 – 23:00',
      phoneLabel: 'Telefon',
      instagramLabel: 'Instagram',
      instagramPlaceholder: '@restoran.az',
      saveChangesBtn: 'Dəyişiklikləri yadda saxla',
      savedWithPalette: 'Məlumatlar və loqoya uyğun menyu rəng palitrası yadda saxlandı',
      savedSuccess: 'Yadda saxlandı',
      errNameRequired: 'Restoran adı vacibdir.',
      errSlugShort: 'Link (slug) ən azı 2 hərf/rəqəm olmalıdır.',
      errSlugReserved: 'Bu link adı qorunur. Başqa ad seçin.',
      errSlugTaken: (s) => `"${s}" linki artıq başqa restoran tərəfindən istifadə olunur.`,
      errSave: 'Dəyişikliklər yadda saxlanmadı.',
    },
    designStudio: {
      title: 'Menyu Dizayn Studiyası',
      subtitle:
        'Müştərilərin QR kodu skan edəndə görəcəyi default menyunun şablonunu, rənglərini, şriftini və düzülüşünü fərdiləşdirin.',
      resetBtn: 'Sıfırla',
      saveBtn: 'Dizaynı yadda saxla',
      savedBanner: 'Yeni menyu dizaynı yadda saxlandı və canlı QR menyuya tətbiq olundu.',
      errInvalidHex: 'Bütün rənglər düzgün HEX formatında olmalıdır (məs: #C9A46B).',
      errSave: 'Dizayn ayarları yadda saxlanmadı. Yenidən cəhd edin.',
      templatesTitle: 'Hazır şablonlar',
      templateNames: {
        'editorial-dark': {
          name: 'Editorial Tünd',
          subtitle: 'Qızılı vurğularla tünd premium qastronomiya görünüşü',
        },
        'bistro-light': {
          name: 'Bistro İşıqlı',
          subtitle: 'İsti krem fon və zərif serif başlıqlar',
        },
        'modern-minimal': {
          name: 'Minimalist Açıq',
          subtitle: 'Səliqəli ağ fon və müasir oxunaqlı düzülüş',
        },
        'vibrant-cafe': {
          name: 'Kafe Qəhvə',
          subtitle: 'İsti espresso və karamel tonlarında rahat menyu',
        },
      },
      colorsTitle: 'Rəng palitrası',
      logoPaletteTitle: 'Loqoya uyğun palitra',
      logoPaletteRecommended: (isDark) =>
        `Tövsiyə: ${isDark ? 'Tünd tema' : 'İşıqlı tema'}`,
      applyFromLogoBtn: 'Loqodan tətbiq et',
      logoDarkBtn: 'Loqo · Tünd',
      logoLightBtn: 'Loqo · İşıqlı',
      logoSwatchesLabel: 'Loqo rəngləri:',
      quickAccentsLabel: 'Tez vurğu rəngləri:',
      fontsTitle: 'Şrift seçimi',
      headingFontLabel: 'Başlıq şrifti',
      bodyFontLabel: 'Mətn şrifti',
      layoutTitle: 'Məhsul düzülüşü',
      layoutLabels: {
        grid: 'Kartlar',
        list: 'Siyahı',
        editorial: 'Jurnal',
      },
      radiusTitle: 'Kart küncləri',
      radiusLabels: {
        sharp: 'Kəskin',
        rounded: 'Yumru',
        soft: 'Yumşaq',
      },
      visibilityTitle: 'Görünüş seçimləri',
      toggleShowCover: 'Üst örtük şəklini (banner) göstər',
      toggleShowIngredients: 'Məhsul tərkibini kartda göstər',
      toggleShowFolderImages: 'Papka şəkillərini göstər',
      previewTitle: 'Canlı önizləmə',
      previewUnsaved: 'Yadda saxlanmamış dəyişikliklər var',
      previewLive: 'Cari canlı menyu görünüşü',
      deviceMobile: 'Telefon',
      deviceTablet: 'Planşet',
      deviceDesktop: 'Masaüstü',
      previewEmptyFolder: 'Bu papkada məhsul yoxdur.',
      previewSizesCount: (n) => `${n} ölçü`,
      sampleFolders: ['Əsas yeməklər', 'Salatlar', 'İçkilər'],
      sampleItems: [
        {
          name: 'Rib Eye steyk',
          desc: 'Kömürdə bişmiş mal əti, ədviyyatlı yağ və qrildə tərəvəz.',
        },
        {
          name: 'Chef burger',
          desc: 'Çeddar pendiri, xüsusi sous və xırtıldayan kartof fri.',
        },
        {
          name: 'Avokado və straçatella',
          desc: 'Təzə avokado, çerri pomidor, straçatella və pesto.',
        },
        {
          name: 'Cappuccino',
          desc: 'İkiqat espresso və ipək kimi süd köpüyü.',
        },
      ],
    },
    superAdmin: {
      title: 'Müştəri Restoranlar',
      subtitle:
        'Hər restoran üçün ayrıca admin panel və giriş məlumatları (Restoran linki, Login, Parol) yaradın.',
      createBtn: 'Yeni restoran yarat',
      credsTitleReset: 'yeni giriş məlumatları təyin edildi (köhnə sessiyalar bağlandı)',
      credsTitleReady: 'giriş məlumatları hazırdır',
      colRestaurant: 'Restoran',
      colSlug: 'Restoran linki',
      colLogin: 'Login',
      colPassword: 'Parol',
      colSession: (d) => `Sessiya (${d} gün)`,
      colPaid: 'Ödəniş olunub?',
      colStatus: 'Status',
      colActions: 'Əməliyyatlar',
      sessionPeriodLine: (d, s, e) => `Sessiya müddəti (${d} gün): ${s} – ${e}`,
      passwordOnceWarning:
        'Parol təhlükəsizlik üçün yalnız bu anda göstərilir. İndi kopyalayıb restoran sahibinə göndərin.',
      copyCredsBtn: 'Məlumatları kopyala',
      copyFullMsgBtn: 'Tam mesajı kopyala',
      searchPlaceholder: 'Restoran və ya login axtar...',
      emptyList: 'Hələ müştəri restoran əlavə edilməyib.',
      dateUnset: 'Tarix təyin edilməyib',
      expiredClosed: 'Müddət bitib · Sessiya bağlıdır',
      daysLeft: (n) => `${n} gün qalıb`,
      setDateBtn: 'Tarix təyin et',
      paidYesTitle: 'Ödənişi təsdiqlə və yeni 30 günlük müddət başlat',
      paidNoExpiredTitle: 'Sessiya artıq sonlandırılıb',
      paidNoActiveTitle: 'Ödəniş olunmayıb — sessiyanı dərhal sonlandır',
      resetCredsBtn: 'Giriş yenilə',
      openMenuBtn: 'Menyunu aç',
      createModalTitle: 'Yeni restoran və giriş məlumatları',
      nameLabel: 'Restoran adı *',
      namePlaceholder: 'Məs: Sahil Lounge',
      slugLabel: 'Restoran linki (slug) *',
      loginLabel: 'Login *',
      passwordLabel: 'Parol *',
      hidePasswordAria: 'Parolu gizlət',
      showPasswordAria: 'Parolu göstər',
      regenerateBtn: 'Yenilə',
      credentialsHint: 'Restoran giriş səhifəsində bu link, login və parolu yazacaq.',
      startDateLabel: (d) => `Başlanğıc tarixi (${d} günlük sessiya) *`,
      expiresHintPrefix: 'Bitmə tarixi:',
      expiresHintSuffix: (d) => `(${d} gün sonra ödəniş təsdiqi tələb olunur)`,
      initialTemplateLabel: 'İlkin menyu şablonu',
      creatingBtn: 'Yaradılır...',
      createSubmitBtn: 'Yarat və məlumatları al',
      resetModalTitle: (n) => `Giriş yenilə — ${n}`,
      newPasswordLabel: 'Yeni parol *',
      resetWarning:
        'Parolu yenilədikdə restoranın əvvəlki aktiv sessiyaları dərhal ləğv olunur.',
      updatingBtn: 'Yenilənir...',
      resetSubmitBtn: 'Təsdiqlə və yenilə',
      renewModalTitle: (n) => `Ödəniş təsdiqi — ${n}`,
      renewModalDesc: (d) =>
        `Ödənişi təsdiqlədikdə bu restoranın admin panel sessiyası və ictimai QR menyusu seçilən başlanğıc tarixindən etibarən yeni ${d} gün aktiv qalacaq.`,
      renewStartDateLabel: 'Yeni başlanğıc tarixi *',
      renewNewExpires: 'Yeni bitmə tarixi:',
      renewDaysSuffix: (d) => `(${d} gün)`,
      renewConfirmBtn: (d) => `Bəli, ödənişi təsdiqlə (+${d} gün)`,
      endModalTitle: (n) => `Sessiyanı sonlandır — ${n}`,
      endModalDescBefore: 'Ödəniş olunmadığı üçün',
      endModalDescMiddle:
        'restoranının admin panel girişi və ictimai QR menyusu dərhal dayandırılacaq. İstənilən vaxt',
      endModalDescAfter: (d) => `düyməsi ilə yenidən ${d} gün aktiv edə bilərsiniz.`,
      stoppingBtn: 'Dayandırılır...',
      endConfirmBtn: 'Xeyr, sessiyanı sonlandır',
      shareGreeting: (n) =>
        `Salam! "${n}" üçün Qrinova QR menyu admin panelinizin giriş məlumatları:`,
      shareAdminLogin: 'Admin giriş:',
      shareLiveMenu: 'Canlı menyu:',
      errLoadList: 'Restoran siyahısı yüklənmədi.',
      errNameRequired: 'Restoran adını daxil edin.',
      errSlugInvalid: 'Düzgün və qorunmayan link (slug) seçin.',
      errLoginShort: 'Login ən azı 2 simvol olmalıdır.',
      errPasswordShort: 'Parol ən azı 6 simvol olmalıdır.',
      errStartDateRequired: 'Sessiya başlanğıc tarixini seçin.',
      errSlugTaken: (s) => `"${s}" linki artıq istifadə olunur.`,
      errCreate: 'Yeni restoran və giriş məlumatları yaradıla bilmədi.',
      errReset: 'Giriş məlumatları yenilənmədi.',
      errRenew: 'Ödəniş təsdiqi və 30 günlük sessiya yenilənmədi.',
      errEndSession: 'Sessiya sonlandırılmadı.',
      errToggleStatus: 'Status yenilənmədi.',
      saCredsBtn: 'Super Admin girişi',
      saCredsBannerTitle: 'Super Admin login və parol girişini aktivləşdirin',
      saCredsBannerDesc:
        'Google olmadan bütün cihazlardan və canlı domenlərdən Super Admin panelinə daxil olmaq üçün login və parol təyin edin.',
      saCredsBannerBtn: 'Login / parol təyin et',
      saCredsModalTitle: 'Super Admin login və parol',
      saCredsModalDesc:
        'Bu login və parol təhlükəsiz şəkildə şifrələnib saxlanılacaq və bütün mövcud restoranlarınız avtomatik sinxronlaşdırılacaq.',
      saCredsLoginLabel: 'Super Admin login *',
      saCredsPasswordLabel: 'Super Admin parol *',
      saCredsPasswordHint:
        'Minimum 6 simvol. Yenilədikdə əvvəlki parol sessiyaları avtomatik ləğv olunur.',
      saCredsActiveBadge: (login) => `Aktiv login: ${login}`,
      saCredsSaving: 'Saxlanılır...',
      saCredsSaveBtn: 'Aktivləşdir və yadda saxla',
      saCredsSavedNotice: (login) =>
        `Super Admin girişi ("${login}") aktivləşdirildi. Artıq giriş səhifəsində Super Admin bölməsindən login və parol ilə daxil ola bilərsiniz.`,
      saCredsErrSave: 'Super Admin login və parolu yadda saxlanılmadı.',
    },
  },
  ru: {
    common: {
      all: 'Все',
      edit: 'Редактировать',
      delete: 'Удалить',
      close: 'Закрыть',
      remove: 'Убрать',
      cancel: 'Отмена',
      saving: 'Сохранение...',
      save: 'Сохранить',
      no: 'Нет',
      yes: 'Да',
      deleting: 'Удаление...',
      loading: 'Загрузка...',
      copy: 'Копировать',
      copied: 'Скопировано',
      change: 'Изменить',
      uploadFromDevice: 'Загрузить с устройства',
      active: 'Активен',
      inactive: 'Отключён',
      dark: 'Тёмная',
      light: 'Светлая',
      auto: 'Авто',
    },
    errorBoundary: {
      title: 'Произошла непредвиденная ошибка',
      description: 'Обновите страницу, чтобы продолжить работу.',
      reloadBtn: 'Обновить страницу',
    },
    app: {
      loading: 'Загрузка...',
      sessionExpiredNotice:
        'Срок 30-дневной сессии истёк, доступ приостановлен. Подтвердите оплату, чтобы продолжить.',
      sessionInvalidNotice:
        'Ваша сессия была обновлена или завершена. Пожалуйста, войдите снова.',
    },
    explorer: {
      errFolderNameRequired: 'Название папки (AZ) обязательно.',
      errFolderSave: 'Не удалось сохранить папку.',
      errDeleteFolder: 'Не удалось удалить папку.',
      errCreateFolderFirst: 'Сначала создайте хотя бы одну папку.',
      errItemNameRequired: 'Название позиции (AZ) обязательно.',
      errSizeAtLeastOne: 'Добавьте хотя бы 1 размер и цену.',
      errSizeNameRequired: (i) => `Введите название размера #${i} (AZ).`,
      errSizePriceInvalid: (i) => `Некорректная цена для размера #${i}.`,
      errPriceInvalid: 'Некорректная цена.',
      errItemSave: 'Не удалось сохранить позицию.',
      errToggleAvailability: 'Не удалось обновить статус.',
      errDeleteItem: 'Не удалось удалить позицию.',
      newFolderBtn: 'Новая папка',
      newItemBtn: 'Новая позиция',
      itemsCount: (n) => `${n} поз.`,
      subfoldersCount: (n) => `${n} подпап.`,
      searchPlaceholder: 'Поиск позиции или состава...',
      filterAll: 'Все',
      filterAvailable: 'В наличии',
      createFirstFolder: 'Создать первую папку',
      colFolder: 'Папка',
      colPrice: 'Цена',
      colStatus: 'Статус',
      colActions: 'Действия',
      sizesCount: (n) => `${n} разм.`,
      statusActive: 'В наличии',
      folderModalNewTitle: 'Новая папка',
      folderModalEditTitle: 'Редактировать папку',
      parentFolderLabel: 'Родительская папка',
      parentRootOption: 'Корневая папка (без родителя)',
      orderLabel: 'Порядок',
      folderNameAzLabel: 'Название папки (AZ) *',
      folderNameAzPlaceholder: 'Напр.: İsti yeməklər',
      nameRuLabel: 'Название (RU)',
      nameRuPlaceholder: 'Горячие блюда',
      nameEnLabel: 'Название (EN)',
      nameEnPlaceholder: 'Hot dishes',
      folderCoverLabel: 'Обложка папки (необязательно)',
      folderCoverAlt: 'Обложка папки',
      changeImage: 'Изменить фото',
      uploadFromDevice: 'Загрузить с устройства',
      itemModalNewTitle: 'Новая позиция',
      itemModalEditTitle: 'Редактировать позицию',
      folderLabel: 'Папка *',
      hasSizesQuestion: 'У этой позиции есть разные размеры?',
      hasSizesHint: 'Например: 300 мл / 500 мл или Малый / Средний / Большой',
      hasSizesGroupAria: 'Выбор размеров',
      priceLabel: 'Цена (AZN) *',
      portionLabel: 'Порция / Вес',
      portionPlaceholder: 'Напр.: 300 г, 250 мл',
      inStockLabel: 'Есть в наличии',
      sizeIndexLabel: (i) => `Размер #${i}`,
      deleteSizeAria: (i) => `Удалить размер #${i}`,
      sizeNameAzLabel: 'Размер (AZ) *',
      sizeNameRuLabel: 'Размер (RU)',
      sizeNameEnLabel: 'Размер (EN)',
      addSizeBtn: 'Добавить размер',
      sizesOnlyCount: (n) => `${n} разм.`,
      lowestPriceSummary: (price, count) => `От ${price} · ${count} разм.`,
      itemNameAzLabel: 'Название позиции (AZ) *',
      itemNameAzPlaceholder: 'Напр.: Toyuq şnitzel',
      itemDescAzLabel: 'Состав / Описание (AZ)',
      itemDescAzPlaceholder: 'Ингредиенты и краткое описание...',
      itemNameRuLabel: 'Название позиции (RU)',
      itemNameRuPlaceholder: 'Куриный шницель',
      itemDescRuLabel: 'Состав / Описание (RU)',
      itemNameEnLabel: 'Название позиции (EN)',
      itemNameEnPlaceholder: 'Chicken schnitzel',
      itemDescEnLabel: 'Состав / Описание (EN)',
      itemImageLabel: 'Фото позиции',
      itemImageAlt: 'Фото позиции',
      deleteModalTitle: 'Удалить папку?',
      deleteModalDesc: (name, isSubfolder, subCount, itemCount) => {
        const kind = isSubfolder ? 'подпапку' : 'папку';
        const extras: string[] = [];
        if (subCount > 0) extras.push(`${subCount} подпап.`);
        if (itemCount > 0) extras.push(`${itemCount} поз.`);
        const suffix =
          extras.length > 0 ? ` Вместе с ней будут удалены: ${extras.join(' и ')}.` : '';
        return `Вы уверены, что хотите удалить ${kind} «${name}»?${suffix}`;
      },
    },
    dashboard: {
      navOverview: 'Обзор',
      navExplorer: 'Папки и позиции',
      navImport: 'Импорт меню',
      navDesign: 'Дизайн меню',
      navSettings: 'Настройки ресторана',
      navQr: 'QR-код',
      navSuperadmin: 'Рестораны-клиенты',
      navLeads: 'Заявки',
      cabinetFallback: 'Кабинет',
      superAdminLabel: 'Супер Админ',
      loginPrefix: 'Логин:',
      signOut: 'Выход',
      signOutLong: 'Выйти',
      openMenuAria: 'Открыть меню',
      viewLiveMenu: 'Открыть живое меню',
      loadingData: 'Загрузка данных...',
      noRestaurantTitle: 'Ресторан не назначен',
      noRestaurantDesc:
        'К вашему аккаунту ещё не привязан ресторан. Пожалуйста, свяжитесь с администратором.',
      setupTitle: 'Первичная настройка',
      setupSubtitle:
        'Подтвердите название ресторана, ссылку меню и стартовую тему, чтобы начать.',
      seedSampleBtn: 'Загрузить пример меню',
      seedSampleSuccess: 'Добавлены 3 папки, 1 подпапка и 6 тестовых позиций.',
      seedSampleError: 'Ошибка при загрузке примера меню.',
      setupNameLabel: 'Название ресторана',
      setupSlugLabel: 'Ссылка (slug)',
      setupThemeLabel: 'Тема',
      setupSubmitBtn: 'Завершить настройку',
      setupAccentLabel: 'Акцентный цвет:',
      setupErrName: 'Введите название ресторана.',
      setupErrSlug: 'Укажите корректную незанятую ссылку (slug).',
      setupErrSlugTaken: (s) => `Ссылка «${s}» уже используется.`,
      setupErrSave: 'Не удалось сохранить настройку.',
      kpiFoldersTitle: 'Папки и подпапки',
      kpiSubfoldersIncl: (n) => `включая ${n} подпап.`,
      kpiTotalItems: 'Всего позиций',
      kpiAvailableItems: 'В наличии сейчас',
      quickActionsTitle: 'Быстрые действия',
      quickAddFolderItem: 'Добавить папки и позиции',
      quickImport: 'Импорт Excel / PDF',
      quickDesign: 'Настроить дизайн меню',
      quickDownloadQr: 'Скачать QR-код',
      publicLinkTitle: 'Публичная ссылка QR-меню',
      copyLinkAria: 'Копировать ссылку',
      previewLinkWarning:
        'Вы на тестовой ссылке (preview) — чтобы меню открывалось на других телефонах, опубликуйте приложение (Publish) или укажите свой публичный домен в разделе QR.',
      metaThemeLabel: 'Тема:',
      metaStatusLabel: 'Статус:',
      metaSessionEnds: (d) => ` · Сессия до: ${d}`,
      qrTabTitle: 'Генератор QR-кодов',
      qrTabDesc:
        'Создайте QR-карточку с номером столика для вашего ресторана, скачайте в PNG/SVG или распечатайте в формате A6.',
      qrTabBtn: 'Открыть генератор QR',
    },
    imagePicker: {
      slotLabels: {
        logo: 'Логотип',
        cover: 'Обложка',
        folder: 'Фото папки',
        item: 'Фото позиции',
      },
      titleSuffix: '— загрузка',
      subtitle:
        'Выберите изображение с устройства. Поддерживаются все основные форматы с автоматической оптимизацией.',
      optimizing: 'Оптимизация изображения...',
      optimizingHint: 'Размер и прозрачность настраиваются автоматически',
      replaceHint: 'Выберите другое фото или перетащите сюда',
      selectHint: 'Выберите фото с устройства или перетащите сюда',
      formatsHint: 'JPG, PNG, WebP, GIF, SVG, AVIF, BMP, ICO, TIFF, HEIC · макс. 25 МБ',
      transparencyPreserved: ' · Прозрачный фон сохранён',
      currentSavedImage: 'Текущее сохранённое фото',
      removeImage: 'Удалить фото',
      confirmImage: 'Подтвердить фото',
      errProcess: 'Ошибка обработки изображения.',
    },
    settings: {
      title: 'Настройки ресторана',
      subtitle:
        'Название, ссылка меню, логотип, баннер и контакты. При загрузке логотипа палитра меню подбирается автоматически и её всегда можно изменить в разделе «Дизайн меню».',
      nameLabel: 'Название ресторана *',
      slugLabel: 'Ссылка меню (slug) *',
      logoLabel: 'Логотип (необязательно)',
      logoAlt: 'Логотип',
      coverLabel: 'Обложка-баннер',
      coverAlt: 'Обложка',
      paletteTitle: 'Палитра, извлечённая из логотипа',
      paletteAutoDark: 'Авто: Тёмная тема',
      paletteAutoLight: 'Авто: Светлая тема',
      analyzingLogo: 'Анализ цветов логотипа...',
      tokenBg: 'Фон',
      tokenSurface: 'Карточка',
      tokenText: 'Основной текст',
      tokenAccent: 'Акцент / цена',
      applyPaletteCheckbox:
        'При сохранении обновить цветовую палитру меню под этот логотип (позже можно изменить вручную в «Дизайне»)',
      contactTitle: 'Контактная информация',
      addressLabel: 'Адрес',
      addressPlaceholder: 'Баку, ул. Низами 12',
      hoursLabel: 'Часы работы',
      hoursPlaceholder: '09:00 – 23:00',
      phoneLabel: 'Телефон',
      instagramLabel: 'Instagram',
      instagramPlaceholder: '@restaurant.az',
      saveChangesBtn: 'Сохранить изменения',
      savedWithPalette: 'Данные и цветовая палитра по логотипу сохранены',
      savedSuccess: 'Сохранено',
      errNameRequired: 'Название ресторана обязательно.',
      errSlugShort: 'Ссылка (slug) должна содержать минимум 2 символа.',
      errSlugReserved: 'Эта ссылка зарезервирована. Выберите другую.',
      errSlugTaken: (s) => `Ссылка «${s}» уже занята другим рестораном.`,
      errSave: 'Не удалось сохранить изменения.',
    },
    designStudio: {
      title: 'Студия дизайна меню',
      subtitle:
        'Настройте шаблон, цвета, шрифты и раскладку QR-меню, которое увидят ваши гости.',
      resetBtn: 'Сбросить',
      saveBtn: 'Сохранить дизайн',
      savedBanner: 'Новый дизайн меню сохранён и применён к живому QR-меню.',
      errInvalidHex: 'Все цвета должны быть в корректном HEX-формате (напр.: #C9A46B).',
      errSave: 'Не удалось сохранить дизайн. Попробуйте снова.',
      templatesTitle: 'Готовые шаблоны',
      templateNames: {
        'editorial-dark': {
          name: 'Editorial Тёмный',
          subtitle: 'Премиальный тёмный гастрономический стиль с золотыми акцентами',
        },
        'bistro-light': {
          name: 'Бистро Светлый',
          subtitle: 'Тёплый кремовый фон и изящные заголовки с засечками',
        },
        'modern-minimal': {
          name: 'Минимализм',
          subtitle: 'Чистый светлый фон и современная читаемая сетка',
        },
        'vibrant-cafe': {
          name: 'Кофейня Тёплый',
          subtitle: 'Уютные оттенки эспрессо и карамели',
        },
      },
      colorsTitle: 'Цветовая палитра',
      logoPaletteTitle: 'Палитра по логотипу',
      logoPaletteRecommended: (isDark) =>
        `Рекомендация: ${isDark ? 'Тёмная тема' : 'Светлая тема'}`,
      applyFromLogoBtn: 'Применить из лого',
      logoDarkBtn: 'Лого · Тёмная',
      logoLightBtn: 'Лого · Светлая',
      logoSwatchesLabel: 'Цвета лого:',
      quickAccentsLabel: 'Быстрые акценты:',
      fontsTitle: 'Шрифты',
      headingFontLabel: 'Шрифт заголовков',
      bodyFontLabel: 'Основной шрифт',
      layoutTitle: 'Раскладка позиций',
      layoutLabels: {
        grid: 'Карточки',
        list: 'Список',
        editorial: 'Журнал',
      },
      radiusTitle: 'Скругление углов',
      radiusLabels: {
        sharp: 'Острые',
        rounded: 'Средние',
        soft: 'Мягкие',
      },
      visibilityTitle: 'Параметры отображения',
      toggleShowCover: 'Показывать верхний баннер (обложку)',
      toggleShowIngredients: 'Показывать состав блюда на карточке',
      toggleShowFolderImages: 'Показывать фото папок',
      previewTitle: 'Живой предпросмотр',
      previewUnsaved: 'Есть несохранённые изменения',
      previewLive: 'Текущий вид живого меню',
      deviceMobile: 'Телефон',
      deviceTablet: 'Планшет',
      deviceDesktop: 'Десктоп',
      previewEmptyFolder: 'В этой папке нет позиций.',
      previewSizesCount: (n) => `${n} разм.`,
      sampleFolders: ['Основные блюда', 'Салаты', 'Напитки'],
      sampleItems: [
        {
          name: 'Стейк Рибай',
          desc: 'Говядина на углях, пряное масло и овощи на гриле.',
        },
        {
          name: 'Шеф-бургер',
          desc: 'Сыр чеддер, фирменный соус и хрустящий картофель фри.',
        },
        {
          name: 'Авокадо и страчателла',
          desc: 'Свежий авокадо, томаты черри, страчателла и песто.',
        },
        {
          name: 'Капучино',
          desc: 'Двойной эспрессо и бархатная молочная пенка.',
        },
      ],
    },
    superAdmin: {
      title: 'Рестораны-клиенты',
      subtitle:
        'Создавайте отдельную админ-панель и учётные данные (ссылка, логин, пароль) для каждого ресторана.',
      createBtn: 'Создать ресторан',
      credsTitleReset: 'новые данные входа заданы (старые сессии завершены)',
      credsTitleReady: 'данные входа готовы',
      colRestaurant: 'Ресторан',
      colSlug: 'Ссылка ресторана',
      colLogin: 'Логин',
      colPassword: 'Пароль',
      colSession: (d) => `Сессия (${d} дн.)`,
      colPaid: 'Оплачено?',
      colStatus: 'Статус',
      colActions: 'Действия',
      sessionPeriodLine: (d, s, e) => `Период сессии (${d} дн.): ${s} – ${e}`,
      passwordOnceWarning:
        'В целях безопасности пароль показывается только сейчас. Скопируйте и передайте владельцу ресторана.',
      copyCredsBtn: 'Копировать данные',
      copyFullMsgBtn: 'Копировать сообщение',
      searchPlaceholder: 'Поиск ресторана или логина...',
      emptyList: 'Рестораны-клиенты ещё не добавлены.',
      dateUnset: 'Дата не задана',
      expiredClosed: 'Срок истёк · Сессия закрыта',
      daysLeft: (n) => `Осталось ${n} дн.`,
      setDateBtn: 'Задать дату',
      paidYesTitle: 'Подтвердить оплату и начать новый 30-дневный период',
      paidNoExpiredTitle: 'Сессия уже завершена',
      paidNoActiveTitle: 'Оплата не поступила — завершить сессию сейчас',
      resetCredsBtn: 'Сбросить вход',
      openMenuBtn: 'Открыть меню',
      createModalTitle: 'Новый ресторан и доступ',
      nameLabel: 'Название ресторана *',
      namePlaceholder: 'Напр.: Sahil Lounge',
      slugLabel: 'Ссылка ресторана (slug) *',
      loginLabel: 'Логин *',
      passwordLabel: 'Пароль *',
      hidePasswordAria: 'Скрыть пароль',
      showPasswordAria: 'Показать пароль',
      regenerateBtn: 'Обновить',
      credentialsHint: 'Ресторан введёт эту ссылку, логин и пароль на странице входа.',
      startDateLabel: (d) => `Дата начала (сессия на ${d} дн.) *`,
      expiresHintPrefix: 'Дата окончания:',
      expiresHintSuffix: (d) => `(через ${d} дн. потребуется подтверждение оплаты)`,
      initialTemplateLabel: 'Начальный шаблон меню',
      creatingBtn: 'Создание...',
      createSubmitBtn: 'Создать и получить доступ',
      resetModalTitle: (n) => `Обновить вход — ${n}`,
      newPasswordLabel: 'Новый пароль *',
      resetWarning:
        'После обновления пароля все прежние активные сессии ресторана сразу завершаются.',
      updatingBtn: 'Обновление...',
      resetSubmitBtn: 'Подтвердить и обновить',
      renewModalTitle: (n) => `Подтверждение оплаты — ${n}`,
      renewModalDesc: (d) =>
        `После подтверждения оплаты админ-панель и публичное QR-меню ресторана будут активны ещё ${d} дней с выбранной даты начала.`,
      renewStartDateLabel: 'Новая дата начала *',
      renewNewExpires: 'Новая дата окончания:',
      renewDaysSuffix: (d) => `(${d} дн.)`,
      renewConfirmBtn: (d) => `Да, подтвердить оплату (+${d} дн.)`,
      endModalTitle: (n) => `Завершить сессию — ${n}`,
      endModalDescBefore: 'Из-за отсутствия оплаты для ресторана',
      endModalDescMiddle:
        'вход в админ-панель и публичное QR-меню будут немедленно остановлены. В любой момент можно снова активировать на',
      endModalDescAfter: (d) => `дней (${d}) кнопкой «Да».`,
      stoppingBtn: 'Остановка...',
      endConfirmBtn: 'Нет, завершить сессию',
      shareGreeting: (n) =>
        `Здравствуйте! Данные входа в админ-панель QR-меню Qrinova для «${n}»:`,
      shareAdminLogin: 'Вход в панель:',
      shareLiveMenu: 'Живое меню:',
      errLoadList: 'Не удалось загрузить список ресторанов.',
      errNameRequired: 'Введите название ресторана.',
      errSlugInvalid: 'Укажите корректную незанятую ссылку (slug).',
      errLoginShort: 'Логин должен содержать минимум 2 символа.',
      errPasswordShort: 'Пароль должен содержать минимум 6 символов.',
      errStartDateRequired: 'Выберите дату начала сессии.',
      errSlugTaken: (s) => `Ссылка «${s}» уже используется.`,
      errCreate: 'Не удалось создать ресторан и учётные данные.',
      errReset: 'Не удалось обновить данные входа.',
      errRenew: 'Не удалось подтвердить оплату и продлить сессию.',
      errEndSession: 'Не удалось завершить сессию.',
      errToggleStatus: 'Не удалось изменить статус.',
      saCredsBtn: 'Вход Super Admin',
      saCredsBannerTitle: 'Активируйте вход Super Admin по логину и паролю',
      saCredsBannerDesc:
        'Задайте логин и пароль, чтобы входить в панель Super Admin с любого устройства и живого домена без Google.',
      saCredsBannerBtn: 'Задать логин / пароль',
      saCredsModalTitle: 'Логин и пароль Super Admin',
      saCredsModalDesc:
        'Логин и пароль сохраняются в зашифрованном виде, а все существующие рестораны автоматически синхронизируются.',
      saCredsLoginLabel: 'Логин Super Admin *',
      saCredsPasswordLabel: 'Пароль Super Admin *',
      saCredsPasswordHint:
        'Минимум 6 символов. При обновлении предыдущие парольные сессии сразу отключаются.',
      saCredsActiveBadge: (login) => `Активный логин: ${login}`,
      saCredsSaving: 'Сохранение...',
      saCredsSaveBtn: 'Активировать и сохранить',
      saCredsSavedNotice: (login) =>
        `Вход Super Admin («${login}») активирован. Теперь можно входить по логину и паролю во вкладке Super Admin.`,
      saCredsErrSave: 'Не удалось сохранить логин и пароль Super Admin.',
    },
  },
  en: {
    common: {
      all: 'All',
      edit: 'Edit',
      delete: 'Delete',
      close: 'Close',
      remove: 'Remove',
      cancel: 'Cancel',
      saving: 'Saving...',
      save: 'Save',
      no: 'No',
      yes: 'Yes',
      deleting: 'Deleting...',
      loading: 'Loading...',
      copy: 'Copy',
      copied: 'Copied',
      change: 'Change',
      uploadFromDevice: 'Upload from device',
      active: 'Active',
      inactive: 'Inactive',
      dark: 'Dark',
      light: 'Light',
      auto: 'Auto',
    },
    errorBoundary: {
      title: 'Something went wrong',
      description: 'Reload the page to continue.',
      reloadBtn: 'Reload page',
    },
    app: {
      loading: 'Loading...',
      sessionExpiredNotice:
        'Your 30-day session has expired and access is paused. Please confirm payment to continue.',
      sessionInvalidNotice:
        'Your session was refreshed or ended. Please sign in again.',
    },
    explorer: {
      errFolderNameRequired: 'Folder name (AZ) is required.',
      errFolderSave: 'Could not save folder.',
      errDeleteFolder: 'Could not delete folder.',
      errCreateFolderFirst: 'Create at least one folder first.',
      errItemNameRequired: 'Item name (AZ) is required.',
      errSizeAtLeastOne: 'Add at least 1 size and price.',
      errSizeNameRequired: (i) => `Enter a name (AZ) for size #${i}.`,
      errSizePriceInvalid: (i) => `Price for size #${i} is invalid.`,
      errPriceInvalid: 'Price is invalid.',
      errItemSave: 'Could not save item.',
      errToggleAvailability: 'Could not update status.',
      errDeleteItem: 'Could not delete item.',
      newFolderBtn: 'New folder',
      newItemBtn: 'New item',
      itemsCount: (n) => `${n} ${n === 1 ? 'item' : 'items'}`,
      subfoldersCount: (n) => `${n} ${n === 1 ? 'subfolder' : 'subfolders'}`,
      searchPlaceholder: 'Search items or ingredients...',
      filterAll: 'All',
      filterAvailable: 'Available',
      createFirstFolder: 'Create first folder',
      colFolder: 'Folder',
      colPrice: 'Price',
      colStatus: 'Status',
      colActions: 'Actions',
      sizesCount: (n) => `${n} ${n === 1 ? 'size' : 'sizes'}`,
      statusActive: 'Available',
      folderModalNewTitle: 'New folder',
      folderModalEditTitle: 'Edit folder',
      parentFolderLabel: 'Parent folder',
      parentRootOption: 'Root folder (no parent)',
      orderLabel: 'Order',
      folderNameAzLabel: 'Folder name (AZ) *',
      folderNameAzPlaceholder: 'e.g. Hot dishes',
      nameRuLabel: 'Name (RU)',
      nameRuPlaceholder: 'Горячие блюда',
      nameEnLabel: 'Name (EN)',
      nameEnPlaceholder: 'Hot dishes',
      folderCoverLabel: 'Folder cover image (optional)',
      folderCoverAlt: 'Folder image',
      changeImage: 'Change photo',
      uploadFromDevice: 'Upload from device',
      itemModalNewTitle: 'New item',
      itemModalEditTitle: 'Edit item',
      folderLabel: 'Folder *',
      hasSizesQuestion: 'Does this item have multiple sizes?',
      hasSizesHint: 'For example: 300 ml / 500 ml or Small / Medium / Large',
      hasSizesGroupAria: 'Size options',
      priceLabel: 'Price (AZN) *',
      portionLabel: 'Portion / Size',
      portionPlaceholder: 'e.g. 300 g, 250 ml',
      inStockLabel: 'In stock',
      sizeIndexLabel: (i) => `Size #${i}`,
      deleteSizeAria: (i) => `Remove size #${i}`,
      sizeNameAzLabel: 'Size (AZ) *',
      sizeNameRuLabel: 'Size (RU)',
      sizeNameEnLabel: 'Size (EN)',
      addSizeBtn: 'Add size',
      sizesOnlyCount: (n) => `${n} ${n === 1 ? 'size' : 'sizes'}`,
      lowestPriceSummary: (price, count) => `From ${price} · ${count} sizes`,
      itemNameAzLabel: 'Item name (AZ) *',
      itemNameAzPlaceholder: 'e.g. Chicken schnitzel',
      itemDescAzLabel: 'Ingredients / Description (AZ)',
      itemDescAzPlaceholder: 'Ingredients and short description...',
      itemNameRuLabel: 'Item name (RU)',
      itemNameRuPlaceholder: 'Куриный шницель',
      itemDescRuLabel: 'Ingredients / Description (RU)',
      itemNameEnLabel: 'Item name (EN)',
      itemNameEnPlaceholder: 'Chicken schnitzel',
      itemDescEnLabel: 'Ingredients / Description (EN)',
      itemImageLabel: 'Item photo',
      itemImageAlt: 'Item photo',
      deleteModalTitle: 'Delete this folder?',
      deleteModalDesc: (name, isSubfolder, subCount, itemCount) => {
        const kind = isSubfolder ? 'subfolder' : 'folder';
        const extras: string[] = [];
        if (subCount > 0) extras.push(`${subCount} subfolder${subCount === 1 ? '' : 's'}`);
        if (itemCount > 0) extras.push(`${itemCount} item${itemCount === 1 ? '' : 's'}`);
        const suffix =
          extras.length > 0 ? ` This will also delete ${extras.join(' and ')}.` : '';
        return `Are you sure you want to delete the ${kind} "${name}"?${suffix}`;
      },
    },
    dashboard: {
      navOverview: 'Overview',
      navExplorer: 'Folders & Items',
      navImport: 'Menu Import',
      navDesign: 'Menu Design',
      navSettings: 'Restaurant Info',
      navQr: 'QR Code',
      navSuperadmin: 'Client Restaurants',
      navLeads: 'Demo Leads',
      cabinetFallback: 'Workspace',
      superAdminLabel: 'Super Admin',
      loginPrefix: 'Login:',
      signOut: 'Sign out',
      signOutLong: 'Sign out',
      openMenuAria: 'Open menu',
      viewLiveMenu: 'View live menu',
      loadingData: 'Loading data...',
      noRestaurantTitle: 'No restaurant assigned',
      noRestaurantDesc:
        'Your account is not linked to a restaurant yet. Please contact the administrator.',
      setupTitle: 'Initial setup',
      setupSubtitle:
        'Confirm your restaurant name, menu link, and starting theme to get started.',
      seedSampleBtn: 'Load sample menu',
      seedSampleSuccess: 'Added 3 root folders, 1 subfolder, and 6 sample items.',
      seedSampleError: 'Could not load sample menu.',
      setupNameLabel: 'Restaurant name',
      setupSlugLabel: 'Link (slug)',
      setupThemeLabel: 'Theme',
      setupSubmitBtn: 'Complete setup',
      setupAccentLabel: 'Accent color:',
      setupErrName: 'Enter a restaurant name.',
      setupErrSlug: 'Choose a valid, unreserved link (slug).',
      setupErrSlugTaken: (s) => `The link "${s}" is already in use.`,
      setupErrSave: 'Could not save setup.',
      kpiFoldersTitle: 'Folders & subfolders',
      kpiSubfoldersIncl: (n) => `including ${n} subfolder${n === 1 ? '' : 's'}`,
      kpiTotalItems: 'Total items',
      kpiAvailableItems: 'Currently available',
      quickActionsTitle: 'Quick actions',
      quickAddFolderItem: 'Add folders & items',
      quickImport: 'Excel / PDF Import',
      quickDesign: 'Customize menu design',
      quickDownloadQr: 'Download QR code',
      publicLinkTitle: 'Public QR menu link',
      copyLinkAria: 'Copy link',
      previewLinkWarning:
        'You are on a preview link — to let external phones open the menu, publish the app or save your public custom domain in the QR section.',
      metaThemeLabel: 'Theme:',
      metaStatusLabel: 'Status:',
      metaSessionEnds: (d) => ` · Session ends: ${d}`,
      qrTabTitle: 'QR Code Generator',
      qrTabDesc:
        'Generate table-specific QR cards for your restaurant, download as PNG/SVG, or print in A6 format.',
      qrTabBtn: 'Open QR Generator',
    },
    imagePicker: {
      slotLabels: {
        logo: 'Logo',
        cover: 'Cover banner',
        folder: 'Folder image',
        item: 'Item image',
      },
      titleSuffix: 'upload',
      subtitle:
        'Select an image from your device. All major formats are supported and automatically optimized.',
      optimizing: 'Optimizing image...',
      optimizingHint: 'Dimensions and transparency are adjusted automatically',
      replaceHint: 'Choose another image or drop it here',
      selectHint: 'Choose an image from your device or drop it here',
      formatsHint: 'JPG, PNG, WebP, GIF, SVG, AVIF, BMP, ICO, TIFF, HEIC · max 25 MB',
      transparencyPreserved: ' · Transparency preserved',
      currentSavedImage: 'Currently saved image',
      removeImage: 'Remove image',
      confirmImage: 'Use this image',
      errProcess: 'Could not process image.',
    },
    settings: {
      title: 'Restaurant Info',
      subtitle:
        'Restaurant name, menu link, logo, cover banner, and contact details. Uploading a logo automatically tailors your menu palette, which you can fine-tune anytime in Menu Design.',
      nameLabel: 'Restaurant name *',
      slugLabel: 'Menu link (slug) *',
      logoLabel: 'Logo image (optional)',
      logoAlt: 'Logo',
      coverLabel: 'Cover banner',
      coverAlt: 'Cover',
      paletteTitle: 'Menu palette extracted from logo',
      paletteAutoDark: 'Auto: Dark theme',
      paletteAutoLight: 'Auto: Light theme',
      analyzingLogo: 'Analyzing logo colors...',
      tokenBg: 'Background',
      tokenSurface: 'Card surface',
      tokenText: 'Primary text',
      tokenAccent: 'Accent / price',
      applyPaletteCheckbox:
        'Apply this logo-matched palette to the menu on save (you can customize it manually later in Design)',
      contactTitle: 'Contact information',
      addressLabel: 'Address',
      addressPlaceholder: '12 Nizami St, Baku',
      hoursLabel: 'Opening hours',
      hoursPlaceholder: '09:00 – 23:00',
      phoneLabel: 'Phone',
      instagramLabel: 'Instagram',
      instagramPlaceholder: '@restaurant.az',
      saveChangesBtn: 'Save changes',
      savedWithPalette: 'Details and logo-matched color palette saved',
      savedSuccess: 'Saved',
      errNameRequired: 'Restaurant name is required.',
      errSlugShort: 'Link (slug) must be at least 2 characters.',
      errSlugReserved: 'This link name is reserved. Please choose another.',
      errSlugTaken: (s) => `The link "${s}" is already used by another restaurant.`,
      errSave: 'Could not save changes.',
    },
    designStudio: {
      title: 'Menu Design Studio',
      subtitle:
        'Customize the template, colors, typography, and layout guests see when scanning your QR code.',
      resetBtn: 'Reset',
      saveBtn: 'Save design',
      savedBanner: 'New menu design saved and applied to your live QR menu.',
      errInvalidHex: 'All colors must be valid HEX values (e.g. #C9A46B).',
      errSave: 'Could not save design settings. Please try again.',
      templatesTitle: 'Ready templates',
      templateNames: {
        'editorial-dark': {
          name: 'Editorial Dark',
          subtitle: 'Refined dark dining aesthetic with warm gold accents',
        },
        'bistro-light': {
          name: 'Bistro Light',
          subtitle: 'Warm cream canvas with classic serif headings',
        },
        'modern-minimal': {
          name: 'Minimal Clean',
          subtitle: 'Crisp white surface and modern scannable grid',
        },
        'vibrant-cafe': {
          name: 'Warm Café',
          subtitle: 'Inviting espresso and caramel tones',
        },
      },
      colorsTitle: 'Color palette',
      logoPaletteTitle: 'Logo-matched palette',
      logoPaletteRecommended: (isDark) =>
        `Recommended: ${isDark ? 'Dark theme' : 'Light theme'}`,
      applyFromLogoBtn: 'Apply from logo',
      logoDarkBtn: 'Logo · Dark',
      logoLightBtn: 'Logo · Light',
      logoSwatchesLabel: 'Logo colors:',
      quickAccentsLabel: 'Quick accents:',
      fontsTitle: 'Typography',
      headingFontLabel: 'Heading font',
      bodyFontLabel: 'Body font',
      layoutTitle: 'Item layout',
      layoutLabels: {
        grid: 'Cards',
        list: 'List',
        editorial: 'Editorial',
      },
      radiusTitle: 'Corner radius',
      radiusLabels: {
        sharp: 'Sharp',
        rounded: 'Rounded',
        soft: 'Soft',
      },
      visibilityTitle: 'Display options',
      toggleShowCover: 'Show top cover banner',
      toggleShowIngredients: 'Show item ingredients on cards',
      toggleShowFolderImages: 'Show folder images',
      previewTitle: 'Live preview',
      previewUnsaved: 'You have unsaved changes',
      previewLive: 'Current live menu appearance',
      deviceMobile: 'Phone',
      deviceTablet: 'Tablet',
      deviceDesktop: 'Desktop',
      previewEmptyFolder: 'No items in this folder.',
      previewSizesCount: (n) => `${n} ${n === 1 ? 'size' : 'sizes'}`,
      sampleFolders: ['Main courses', 'Salads', 'Drinks'],
      sampleItems: [
        {
          name: 'Rib Eye Steak',
          desc: 'Charcoal-grilled beef with herb butter and roasted vegetables.',
        },
        {
          name: 'Chef Burger',
          desc: 'Aged cheddar, house sauce, and crispy fries.',
        },
        {
          name: 'Avocado & Stracciatella',
          desc: 'Fresh avocado, cherry tomatoes, stracciatella, and pesto.',
        },
        {
          name: 'Cappuccino',
          desc: 'Double espresso topped with silky steamed milk.',
        },
      ],
    },
    superAdmin: {
      title: 'Client Restaurants',
      subtitle:
        'Create dedicated admin panels and login credentials (Restaurant link, Login, Password) for each client.',
      createBtn: 'Create restaurant',
      credsTitleReset: 'new credentials assigned (previous sessions revoked)',
      credsTitleReady: 'credentials are ready',
      colRestaurant: 'Restaurant',
      colSlug: 'Restaurant link',
      colLogin: 'Login',
      colPassword: 'Password',
      colSession: (d) => `Session (${d} days)`,
      colPaid: 'Paid?',
      colStatus: 'Status',
      colActions: 'Actions',
      sessionPeriodLine: (d, s, e) => `Session period (${d} days): ${s} – ${e}`,
      passwordOnceWarning:
        'For security, the password is shown only once right now. Copy and send it to the restaurant owner.',
      copyCredsBtn: 'Copy credentials',
      copyFullMsgBtn: 'Copy full message',
      searchPlaceholder: 'Search restaurant or login...',
      emptyList: 'No client restaurants added yet.',
      dateUnset: 'Date not set',
      expiredClosed: 'Expired · Session closed',
      daysLeft: (n) => `${n} ${n === 1 ? 'day' : 'days'} left`,
      setDateBtn: 'Set date',
      paidYesTitle: 'Confirm payment and start a new 30-day period',
      paidNoExpiredTitle: 'Session already ended',
      paidNoActiveTitle: 'Unpaid — end session immediately',
      resetCredsBtn: 'Reset login',
      openMenuBtn: 'Open menu',
      createModalTitle: 'New restaurant & credentials',
      nameLabel: 'Restaurant name *',
      namePlaceholder: 'e.g. Sahil Lounge',
      slugLabel: 'Restaurant link (slug) *',
      loginLabel: 'Login *',
      passwordLabel: 'Password *',
      hidePasswordAria: 'Hide password',
      showPasswordAria: 'Show password',
      regenerateBtn: 'Regenerate',
      credentialsHint: 'The restaurant will enter this link, login, and password on the sign-in page.',
      startDateLabel: (d) => `Start date (${d}-day session) *`,
      expiresHintPrefix: 'Expires on:',
      expiresHintSuffix: (d) => `(payment confirmation required after ${d} days)`,
      initialTemplateLabel: 'Initial menu template',
      creatingBtn: 'Creating...',
      createSubmitBtn: 'Create & get credentials',
      resetModalTitle: (n) => `Reset login — ${n}`,
      newPasswordLabel: 'New password *',
      resetWarning:
        'Resetting the password immediately signs out all previous active sessions for this restaurant.',
      updatingBtn: 'Updating...',
      resetSubmitBtn: 'Confirm & update',
      renewModalTitle: (n) => `Confirm payment — ${n}`,
      renewModalDesc: (d) =>
        `Confirming payment keeps this restaurant's admin panel and public QR menu active for ${d} days starting from the chosen date.`,
      renewStartDateLabel: 'New start date *',
      renewNewExpires: 'New expiry date:',
      renewDaysSuffix: (d) => `(${d} days)`,
      renewConfirmBtn: (d) => `Yes, confirm payment (+${d} days)`,
      endModalTitle: (n) => `End session — ${n}`,
      endModalDescBefore: 'Because payment was not received, admin access and the public QR menu for',
      endModalDescMiddle: 'will be paused immediately. You can reactivate it anytime for',
      endModalDescAfter: (d) => `${d} days using the Yes button.`,
      stoppingBtn: 'Stopping...',
      endConfirmBtn: 'No, end session',
      shareGreeting: (n) =>
        `Hello! Here are your Qrinova QR menu admin panel credentials for "${n}":`,
      shareAdminLogin: 'Admin login:',
      shareLiveMenu: 'Live menu:',
      errLoadList: 'Could not load restaurant list.',
      errNameRequired: 'Enter a restaurant name.',
      errSlugInvalid: 'Choose a valid, unreserved link (slug).',
      errLoginShort: 'Login must be at least 2 characters.',
      errPasswordShort: 'Password must be at least 6 characters.',
      errStartDateRequired: 'Select a session start date.',
      errSlugTaken: (s) => `The link "${s}" is already in use.`,
      errCreate: 'Could not create restaurant and credentials.',
      errReset: 'Could not update credentials.',
      errRenew: 'Could not confirm payment and renew the 30-day session.',
      errEndSession: 'Could not end session.',
      errToggleStatus: 'Could not update status.',
      saCredsBtn: 'Super Admin login',
      saCredsBannerTitle: 'Activate Super Admin login & password access',
      saCredsBannerDesc:
        'Set a login and password to access the Super Admin panel from any device or live domain without Google.',
      saCredsBannerBtn: 'Set login / password',
      saCredsModalTitle: 'Super Admin login & password',
      saCredsModalDesc:
        'Credentials are securely hashed before storage, and all existing restaurants are synced automatically.',
      saCredsLoginLabel: 'Super Admin login *',
      saCredsPasswordLabel: 'Super Admin password *',
      saCredsPasswordHint:
        'At least 6 characters. Updating immediately revokes any previous password sessions.',
      saCredsActiveBadge: (login) => `Active login: ${login}`,
      saCredsSaving: 'Saving...',
      saCredsSaveBtn: 'Activate & save',
      saCredsSavedNotice: (login) =>
        `Super Admin login ("${login}") is now active. You can sign in using the Super Admin tab on the login page.`,
      saCredsErrSave: 'Could not save Super Admin credentials.',
    },
  },
};
