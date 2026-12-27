import type { FeaturedBadge, MenuLanguage } from '../types/menu';
import type { ReviewTag } from '../types/saas';

export interface UITranslations {
  qrCode: string;
  tableLabel: string;
  metaLine: string;
  serviceChargeLabel: (percent: number) => string;
  featuredSectionTitle: string;
  featuredBadges: Record<Exclude<FeaturedBadge, ''>, string>;
  stories: {
    sectionLabel: string;
    viewCategory: string;
    close: string;
    tapHint: string;
  };
  rating: {
    triggerBtn: string;
    sheetTitle: string;
    sheetSubtitle: string;
    tapStarHint: string;
    highTitle: string;
    highSubtitle: string;
    openGoogleMapsBtn: string;
    highDoneBtn: string;
    lowTitle: string;
    lowSubtitle: string;
    tagsLabel: string;
    tags: Record<ReviewTag, string>;
    tableLabel: string;
    tablePlaceholder: string;
    commentLabel: string;
    commentPlaceholder: string;
    submitBtn: string;
    submittingBtn: string;
    thanksLowTitle: string;
    thanksLowSubtitle: string;
    copiedGoogleSubtitle: string;
    redirectingGoogleSubtitle: string;
    closeBtn: string;
  };
  publicStatus: {
    loadingMenu: string;
    connectionErrorTitle: string;
    connectionErrorDesc: string;
    retry: string;
    menuInactiveTitle: string;
    menuInactiveDesc: string;
    restaurantNotFoundTitle: string;
    restaurantNotFoundDesc: string;
    goToLogin: string;
    menuSectionsAria: string;
  };
  controls: {
    all: string;
    kitchen: string;
    bar: string;
    allCategories: string;
    searchPlaceholder: string;
    clearSearch: string;
    itemsCount: (count: number) => string;
    emptyTitle: string;
    resetFilters: string;
  };
  detail: {
    close: string;
    portion: string;
    price: string;
  };
  qr: {
    title: string;
    subtitle: string;
    scanPrompt: string;
    scanHint: string;
    tableNumberLabel: string;
    tableNumberPlaceholder: string;
    customUrlLabel: string;
    customUrlPlaceholder: string;
    themeLabel: string;
    themeBrand: string;
    themeDark: string;
    themeLight: string;
    copyLink: string;
    copied: string;
    downloadPng: string;
    downloadSvg: string;
    pngDownloaded: string;
    svgDownloaded: string;
    printCard: string;
    menuUrlLabel: string;
    tableBadgePrefix: string;
    close: string;
    brandTagline: string;
    saveDomain: string;
    domainSaved: string;
    resetPublicUrl: string;
    privateUrlWarning: string;
    publicStatusReady: string;
    publicStatusPreview: string;
    testMenu: string;
    domainInputLabel: string;
    domainPlaceholder: string;
    previewQrBlockedTitle: string;
    previewQrBlockedHint: string;
  };
  footer: {
    addressValue: string;
    hoursValue: string;
    openInMaps: string;
    poweredByPrefix: string;
    poweredBySuffix: string;
  };
}

export const TRANSLATIONS: Record<MenuLanguage, UITranslations> = {
  az: {
    qrCode: 'QR Kod',
    tableLabel: 'Masa',
    metaLine: 'Ağ Şəhər · 08:00 – 23:00',
    serviceChargeLabel: (percent) => `+${percent}% servis haqqı`,
    featuredSectionTitle: 'Seçilmişlər',
    featuredBadges: {
      chef: 'Şefin tövsiyəsi',
      popular: 'Populyar',
      new: 'Yeni',
    },
    stories: {
      sectionLabel: 'Hekayələr və kampaniyalar',
      viewCategory: 'Bölməyə keç',
      close: 'Bağla',
      tapHint: 'Keçid üçün toxunun',
    },
    rating: {
      triggerBtn: 'Dəyərləndir',
      sheetTitle: 'Təcrübənizi dəyərləndirin',
      sheetSubtitle: 'Fikriniz bizim üçün çox önəmlidir.',
      tapStarHint: 'Ulduz sayını seçin',
      highTitle: 'Çox sağ olun!',
      highSubtitle:
        'Bəyəndiyinizə sevindik. Zəhmət olmasa Google Maps-də qısa rəyinizi bölüşün.',
      openGoogleMapsBtn: 'Google Maps-də rəy yaz',
      highDoneBtn: 'Təşəkkürlər, tamamlandı',
      lowTitle: 'Nəyi daha yaxşı edə bilərik?',
      lowSubtitle:
        'Rəyiniz birbaşa restoran rəhbərliyinə çatdırılacaq və tezliklə nəzərə alınacaq.',
      tagsLabel: 'Mövzu seçin (istəyə bağlı)',
      tags: {
        food: 'Mətbəx',
        service: 'Xidmət',
        speed: 'Sürət',
        ambience: 'Atmosfer',
        value: 'Qiymət',
      },
      tableLabel: 'Masa nömrəsi (istəyə bağlı)',
      tablePlaceholder: 'Məs: 04',
      commentLabel: 'Rəyiniz',
      commentPlaceholder: 'Təəssüratınızı paylaşın...',
      submitBtn: 'Göndər',
      submittingBtn: 'Göndərilir...',
      thanksLowTitle: 'Təşəkkür edirik!',
      thanksLowSubtitle:
        'Dəyərləndirməniz və rəyiniz uğurla qeydə alındı.',
      copiedGoogleSubtitle:
        'Rəyiniz buferə kopyalandı — Google Maps açılır, rəy xanasına yapışdırıb paylaşa bilərsiniz.',
      redirectingGoogleSubtitle:
        'Google Maps rəy səhifəsinə yönləndirilirsiniz...',
      closeBtn: 'Bağla',
    },
    publicStatus: {
      loadingMenu: 'Menyu yüklənir...',
      connectionErrorTitle: 'Əlaqə xətası',
      connectionErrorDesc:
        'Menyu məlumatlarını yükləmək alınmadı. İnternet bağlantınızı yoxlayıb yenidən cəhd edin.',
      retry: 'Yenidən cəhd et',
      menuInactiveTitle: 'Menyu hazırda deaktivdir',
      menuInactiveDesc:
        'Bu restoranın QR menyusu müvəqqəti olaraq dayandırılıb. Zəhmət olmasa restoranla əlaqə saxlayın.',
      restaurantNotFoundTitle: 'Restoran tapılmadı',
      restaurantNotFoundDesc:
        'Bu linkə uyğun aktiv QR menyu mövcud deyil. Linki yoxlayın və ya əsas səhifəyə qayıdın.',
      goToLogin: 'Giriş səhifəsinə qayıt',
      menuSectionsAria: 'Menyu bölmələri',
    },
    controls: {
      all: 'Hamısı',
      kitchen: 'Mətbəx',
      bar: 'Bar',
      allCategories: 'Hamısı',
      searchPlaceholder: 'Axtar...',
      clearSearch: 'Təmizlə',
      itemsCount: (count) => `${count} məhsul`,
      emptyTitle: 'Məhsul tapılmadı',
      resetFilters: 'Sıfırla',
    },
    detail: {
      close: 'Bağla',
      portion: 'Ölçü',
      price: 'Qiymət',
    },
    qr: {
      title: 'QR Menyu',
      subtitle: 'Kamerayla tarayın və menyunu açın.',
      scanPrompt: 'Menyu üçün tarayın',
      scanHint: 'AZ · EN · RU · AR',
      tableNumberLabel: 'Masa nömrəsi',
      tableNumberPlaceholder: 'Məs: 04',
      customUrlLabel: 'Menyu ünvanı (URL)',
      customUrlPlaceholder: 'https://...',
      themeLabel: 'Kart teması',
      themeBrand: 'Loqo rəngi',
      themeDark: 'Tünd',
      themeLight: 'İşıqlı',
      copyLink: 'Linki kopyala',
      copied: 'Kopyalandı',
      downloadPng: 'PNG yüklə',
      downloadSvg: 'SVG yüklə',
      pngDownloaded: 'PNG yükləndi',
      svgDownloaded: 'SVG yükləndi',
      printCard: 'Çap et',
      menuUrlLabel: 'Link',
      tableBadgePrefix: 'Masa',
      close: 'Bağla',
      brandTagline: 'Ağ Şəhər · Mərkəzi Bulvar küç. 51',
      saveDomain: 'Doməni yadda saxla',
      domainSaved: 'Domen yadda saxlandı',
      resetPublicUrl: 'Açıq linki bərpa et',
      privateUrlWarning:
        'Hazırda AI Studio sınaq (preview) linkindəsiniz — kənar telefonlar bu linki aça bilmir. QR kodun bütün telefonlarda açılması üçün tətbiqi Publish edin və ya canlı ictimai linki yuxarıya yazıb yadda saxlayın.',
      publicStatusReady: 'Bütün telefonlarda açılır',
      publicStatusPreview: 'Yalnız sınaq linki — Publish lazımdır',
      testMenu: 'Menyunu yoxla',
      domainInputLabel: 'İctimai sayt ünvanı (domen)',
      domainPlaceholder: 'https://qrinova.az',
      previewQrBlockedTitle: 'Sınaq QR kodu telefonlarda ağ səhifə açır',
      previewQrBlockedHint:
        'Publish etdiyiniz canlı saytı açın və ya canlı URL-i (https://...run.app) domen xanasına yapışdırıb yadda saxlayın.',
    },
    footer: {
      addressValue: 'Mərkəzi Bulvar küç. 51, Ağ Şəhər',
      hoursValue: '08:00 – 23:00',
      openInMaps: 'Google Maps-də aç',
      poweredByPrefix: '',
      poweredBySuffix: 'ilə hazırlanıb',
    },
  },
  en: {
    qrCode: 'QR Code',
    tableLabel: 'Table',
    metaLine: 'White City · 08:00 – 23:00',
    serviceChargeLabel: (percent) => `+${percent}% service charge`,
    featuredSectionTitle: 'Featured',
    featuredBadges: {
      chef: "Chef's Pick",
      popular: 'Popular',
      new: 'New',
    },
    stories: {
      sectionLabel: 'Stories & specials',
      viewCategory: 'Explore category',
      close: 'Close',
      tapHint: 'Tap to continue',
    },
    rating: {
      triggerBtn: 'Rate us',
      sheetTitle: 'Rate your experience',
      sheetSubtitle: 'Your feedback helps us serve you better.',
      tapStarHint: 'Select a star rating',
      highTitle: 'Thank you!',
      highSubtitle:
        'We are thrilled you enjoyed it. Would you share a quick review on Google Maps?',
      openGoogleMapsBtn: 'Leave a Google Maps review',
      highDoneBtn: 'Done, thank you',
      lowTitle: 'How can we improve?',
      lowSubtitle:
        'Your note goes directly to our restaurant manager so we can make it right.',
      tagsLabel: 'Select topic (optional)',
      tags: {
        food: 'Food',
        service: 'Service',
        speed: 'Speed',
        ambience: 'Ambience',
        value: 'Value',
      },
      tableLabel: 'Table number (optional)',
      tablePlaceholder: 'e.g. 04',
      commentLabel: 'Your review',
      commentPlaceholder: 'Share your experience...',
      submitBtn: 'Submit',
      submittingBtn: 'Sending...',
      thanksLowTitle: 'Thank you!',
      thanksLowSubtitle:
        'Your rating and review have been received.',
      copiedGoogleSubtitle:
        'Your review was copied to clipboard — opening Google Maps so you can paste and post it.',
      redirectingGoogleSubtitle:
        'Redirecting you to our Google Maps review page...',
      closeBtn: 'Close',
    },
    publicStatus: {
      loadingMenu: 'Loading menu...',
      connectionErrorTitle: 'Connection error',
      connectionErrorDesc:
        'Could not load menu data. Check your internet connection and try again.',
      retry: 'Try again',
      menuInactiveTitle: 'Menu is currently inactive',
      menuInactiveDesc:
        'This restaurant’s QR menu is temporarily paused. Please contact the venue.',
      restaurantNotFoundTitle: 'Restaurant not found',
      restaurantNotFoundDesc:
        'No active QR menu exists for this link. Please check the URL or return to the sign-in page.',
      goToLogin: 'Back to sign in',
      menuSectionsAria: 'Menu sections',
    },
    controls: {
      all: 'All',
      kitchen: 'Kitchen',
      bar: 'Bar',
      allCategories: 'All',
      searchPlaceholder: 'Search...',
      clearSearch: 'Clear',
      itemsCount: (count) => `${count} ${count === 1 ? 'item' : 'items'}`,
      emptyTitle: 'No items found',
      resetFilters: 'Reset',
    },
    detail: {
      close: 'Close',
      portion: 'Size',
      price: 'Price',
    },
    qr: {
      title: 'QR Menu',
      subtitle: 'Scan with your camera to open the menu.',
      scanPrompt: 'Scan for menu',
      scanHint: 'AZ · EN · RU · AR',
      tableNumberLabel: 'Table number',
      tableNumberPlaceholder: 'e.g. 04',
      customUrlLabel: 'Menu URL',
      customUrlPlaceholder: 'https://...',
      themeLabel: 'Card theme',
      themeBrand: 'Brand colors',
      themeDark: 'Dark',
      themeLight: 'Light',
      copyLink: 'Copy link',
      copied: 'Copied',
      downloadPng: 'Download PNG',
      downloadSvg: 'Download SVG',
      pngDownloaded: 'PNG downloaded',
      svgDownloaded: 'SVG downloaded',
      printCard: 'Print',
      menuUrlLabel: 'Link',
      tableBadgePrefix: 'Table',
      close: 'Close',
      brandTagline: 'White City · 51 Central Boulevard St',
      saveDomain: 'Save domain',
      domainSaved: 'Domain saved',
      resetPublicUrl: 'Restore public link',
      privateUrlWarning:
        'You are currently on an AI Studio preview link — external phones cannot open it. Publish the app or enter your live public URL / custom domain above and save it so any phone can open the menu.',
      publicStatusReady: 'Opens on all phones',
      publicStatusPreview: 'Preview link only — Publish required',
      testMenu: 'Test menu',
      domainInputLabel: 'Public website domain',
      domainPlaceholder: 'https://qrinova.az',
      previewQrBlockedTitle: 'Preview QR opens a blank page on phones',
      previewQrBlockedHint:
        'Open your published live URL directly, or paste your published URL (https://...run.app) in the domain box and save it.',
    },
    footer: {
      addressValue: '51 Central Boulevard St, White City',
      hoursValue: '08:00 – 23:00',
      openInMaps: 'Open in Google Maps',
      poweredByPrefix: 'Powered by',
      poweredBySuffix: '',
    },
  },
  ru: {
    qrCode: 'QR-код',
    tableLabel: 'Столик',
    metaLine: 'Белый город · 08:00 – 23:00',
    serviceChargeLabel: (percent) => `+${percent}% обслуживание`,
    featuredSectionTitle: 'Рекомендуем',
    featuredBadges: {
      chef: 'Выбор шефа',
      popular: 'Хит',
      new: 'Новинка',
    },
    stories: {
      sectionLabel: 'Истории и акции',
      viewCategory: 'Открыть раздел',
      close: 'Закрыть',
      tapHint: 'Нажмите для перехода',
    },
    rating: {
      triggerBtn: 'Оценить',
      sheetTitle: 'Оцените ваш визит',
      sheetSubtitle: 'Ваше мнение помогает нам становиться лучше.',
      tapStarHint: 'Выберите оценку',
      highTitle: 'Спасибо!',
      highSubtitle:
        'Мы рады, что вам понравилось! Поделитесь коротким отзывом на Google Maps.',
      openGoogleMapsBtn: 'Оставить отзыв в Google Maps',
      highDoneBtn: 'Готово, спасибо',
      lowTitle: 'Что мы можем улучшить?',
      lowSubtitle:
        'Ваш отзыв поступит напрямую управляющему рестораном — мы обязательно разберёмся.',
      tagsLabel: 'Выберите тему (необязательно)',
      tags: {
        food: 'Кухня',
        service: 'Сервис',
        speed: 'Скорость',
        ambience: 'Атмосфера',
        value: 'Цена',
      },
      tableLabel: 'Номер столика (необязательно)',
      tablePlaceholder: 'Напр.: 04',
      commentLabel: 'Ваш отзыв',
      commentPlaceholder: 'Поделитесь впечатлениями...',
      submitBtn: 'Отправить',
      submittingBtn: 'Отправка...',
      thanksLowTitle: 'Спасибо!',
      thanksLowSubtitle:
        'Ваша оценка и отзыв успешно получены.',
      copiedGoogleSubtitle:
        'Текст отзыва скопирован — открываем Google Maps, просто вставьте и опубликуйте его.',
      redirectingGoogleSubtitle:
        'Перенаправляем вас на страницу отзывов Google Maps...',
      closeBtn: 'Закрыть',
    },
    publicStatus: {
      loadingMenu: 'Загрузка меню...',
      connectionErrorTitle: 'Ошибка соединения',
      connectionErrorDesc:
        'Не удалось загрузить данные меню. Проверьте подключение к интернету и попробуйте снова.',
      retry: 'Повторить',
      menuInactiveTitle: 'Меню временно отключено',
      menuInactiveDesc:
        'QR-меню этого ресторана временно приостановлено. Пожалуйста, свяжитесь с заведением.',
      restaurantNotFoundTitle: 'Ресторан не найден',
      restaurantNotFoundDesc:
        'Активное QR-меню по этой ссылке не найдено. Проверьте адрес или вернитесь на страницу входа.',
      goToLogin: 'На страницу входа',
      menuSectionsAria: 'Разделы меню',
    },
    controls: {
      all: 'Всё',
      kitchen: 'Кухня',
      bar: 'Бар',
      allCategories: 'Все',
      searchPlaceholder: 'Поиск...',
      clearSearch: 'Очистить',
      itemsCount: (count) => `${count} поз.`,
      emptyTitle: 'Ничего не найдено',
      resetFilters: 'Сбросить',
    },
    detail: {
      close: 'Закрыть',
      portion: 'Порция',
      price: 'Цена',
    },
    qr: {
      title: 'QR-меню',
      subtitle: 'Наведите камеру, чтобы открыть меню.',
      scanPrompt: 'Сканируйте меню',
      scanHint: 'AZ · EN · RU · AR',
      tableNumberLabel: 'Номер столика',
      tableNumberPlaceholder: 'Напр.: 04',
      customUrlLabel: 'Адрес (URL)',
      customUrlPlaceholder: 'https://...',
      themeLabel: 'Тема карточки',
      themeBrand: 'Цвет лого',
      themeDark: 'Тёмная',
      themeLight: 'Светлая',
      copyLink: 'Копировать',
      copied: 'Скопировано',
      downloadPng: 'Скачать PNG',
      downloadSvg: 'Скачать SVG',
      pngDownloaded: 'PNG скачан',
      svgDownloaded: 'SVG скачан',
      printCard: 'Печать',
      menuUrlLabel: 'Ссылка',
      tableBadgePrefix: 'Столик',
      close: 'Закрыть',
      brandTagline: 'Белый город · ул. Центральный Бульвар, 51',
      saveDomain: 'Сохранить домен',
      domainSaved: 'Домен сохранён',
      resetPublicUrl: 'Вернуть публичную ссылку',
      privateUrlWarning:
        'Сейчас используется тестовая ссылка предпросмотра AI Studio — другие телефоны не смогут её открыть. Опубликуйте приложение (Publish) или введите публичный адрес / свой домен выше и сохраните.',
      publicStatusReady: 'Открывается на всех телефонах',
      publicStatusPreview: 'Тестовая ссылка — нужен Publish',
      testMenu: 'Проверить меню',
      domainInputLabel: 'Публичный домен сайта',
      domainPlaceholder: 'https://qrinova.az',
      previewQrBlockedTitle: 'Тестовый QR открывает пустую страницу',
      previewQrBlockedHint:
        'Откройте опубликованный сайт напрямую или вставьте живой URL (https://...run.app) в поле домена и сохраните.',
    },
    footer: {
      addressValue: 'ул. Центральный Бульвар, 51, Белый город',
      hoursValue: '08:00 – 23:00',
      openInMaps: 'Открыть в Google Maps',
      poweredByPrefix: 'Создано на',
      poweredBySuffix: '',
    },
  },
  ar: {
    qrCode: 'رمز QR',
    tableLabel: 'طاولة',
    metaLine: 'المدينة البيضاء · 08:00 – 23:00',
    serviceChargeLabel: (percent) => `+${percent}% رسوم الخدمة`,
    featuredSectionTitle: 'مختارات الشيف',
    featuredBadges: {
      chef: 'اختيار الشيف',
      popular: 'الأكثر طلباً',
      new: 'جديد',
    },
    stories: {
      sectionLabel: 'القصص والعروض',
      viewCategory: 'عرض القسم',
      close: 'إغلاق',
      tapHint: 'اضغط للمتابعة',
    },
    rating: {
      triggerBtn: 'قيّمنا',
      sheetTitle: 'قيّم تجربتك معنا',
      sheetSubtitle: 'رأيك يهمنا ويساعدنا على تقديم الأفضل دائماً.',
      tapStarHint: 'اختر عدد النجوم',
      highTitle: 'شكراً جزيلاً لك!',
      highSubtitle:
        'يسعدنا أنك استمتعت بتجربتك. نرجو مشاركة تقييمك السريع على خرائط Google.',
      openGoogleMapsBtn: 'اكتب تقييماً على Google Maps',
      highDoneBtn: 'تم، شكراً لك',
      lowTitle: 'كيف يمكننا التحسين؟',
      lowSubtitle:
        'ستصل ملاحظتك مباشرة إلى إدارة المطعم وسنهتم بها على الفور.',
      tagsLabel: 'اختر الموضوع (اختياري)',
      tags: {
        food: 'الطعام',
        service: 'الخدمة',
        speed: 'السرعة',
        ambience: 'الأجواء',
        value: 'السعر',
      },
      tableLabel: 'رقم الطاولة (اختياري)',
      tablePlaceholder: 'مثال: 04',
      commentLabel: 'تقييمك',
      commentPlaceholder: 'شاركنا تجربتك...',
      submitBtn: 'إرسال',
      submittingBtn: 'جاري الإرسال...',
      thanksLowTitle: 'شكراً لك!',
      thanksLowSubtitle:
        'تم استلام تقييمك وملاحظتك بنجاح.',
      copiedGoogleSubtitle:
        'تم نسخ نص تقييمك — جاري فتح خرائط Google للصقه ومشاركته بسهولة.',
      redirectingGoogleSubtitle:
        'جاري تحويلك إلى صفحة التقييم على خرائط Google...',
      closeBtn: 'إغلاق',
    },
    publicStatus: {
      loadingMenu: 'جاري تحميل القائمة...',
      connectionErrorTitle: 'خطأ في الاتصال',
      connectionErrorDesc:
        'تعذّر تحميل بيانات القائمة. يرجى التحقق من اتصال الإنترنت والمحاولة مرة أخرى.',
      retry: 'إعادة المحاولة',
      menuInactiveTitle: 'القائمة غير نشطة حالياً',
      menuInactiveDesc:
        'قائمة QR لهذا المطعم متوقفة مؤقتاً. يرجى التواصل مع إدارة المطعم.',
      restaurantNotFoundTitle: 'المطعم غير موجود',
      restaurantNotFoundDesc:
        'لا توجد قائمة QR نشطة لهذا الرابط. يرجى التحقق من الرابط أو العودة.',
      goToLogin: 'العودة لتسجيل الدخول',
      menuSectionsAria: 'أقسام القائمة',
    },
    controls: {
      all: 'الكل',
      kitchen: 'المطبخ',
      bar: 'المشروبات',
      allCategories: 'الكل',
      searchPlaceholder: 'ابحث في القائمة...',
      clearSearch: 'مسح',
      itemsCount: (count) => `${count} صنف`,
      emptyTitle: 'لم يتم العثور على نتائج',
      resetFilters: 'إعادة تعيين',
    },
    detail: {
      close: 'إغلاق',
      portion: 'الحجم',
      price: 'السعر',
    },
    qr: {
      title: 'قائمة QR',
      subtitle: 'امسح الرمز بالكاميرا لفتح القائمة.',
      scanPrompt: 'امسح لعرض القائمة',
      scanHint: 'AZ · EN · RU · AR',
      tableNumberLabel: 'رقم الطاولة',
      tableNumberPlaceholder: 'مثال: 04',
      customUrlLabel: 'رابط القائمة',
      customUrlPlaceholder: 'https://...',
      themeLabel: 'سمة البطاقة',
      themeBrand: 'ألوان العلامة',
      themeDark: 'داكن',
      themeLight: 'فاتح',
      copyLink: 'نسخ الرابط',
      copied: 'تم النسخ',
      downloadPng: 'تنزيل PNG',
      downloadSvg: 'تنزيل SVG',
      pngDownloaded: 'تم تنزيل PNG',
      svgDownloaded: 'تم تنزيل SVG',
      printCard: 'طباعة',
      menuUrlLabel: 'الرابط',
      tableBadgePrefix: 'طاولة',
      close: 'إغلاق',
      brandTagline: 'المدينة البيضاء · شارع البوليفارد المركزي 51',
      saveDomain: 'حفظ النطاق',
      domainSaved: 'تم حفظ النطاق',
      resetPublicUrl: 'استعادة الرابط العام',
      privateUrlWarning:
        'أنت حالياً على رابط معاينة مؤقت. انشر التطبيق أو أدخل نطاقك العام.',
      publicStatusReady: 'يفتح على جميع الهواتف',
      publicStatusPreview: 'رابط معاينة فقط',
      testMenu: 'تجربة القائمة',
      domainInputLabel: 'النطاق العام للموقع',
      domainPlaceholder: 'https://qrinova.az',
      previewQrBlockedTitle: 'رمز المعاينة لا يفتح على الهواتف الخارجية',
      previewQrBlockedHint: 'افتح الرابط المنشور مباشرة أو احفظ النطاق العام.',
    },
    footer: {
      addressValue: 'شارع البوليفارد المركزي 51، المدينة البيضاء',
      hoursValue: '08:00 – 23:00',
      openInMaps: 'افتح في خرائط Google',
      poweredByPrefix: 'مدعوم من',
      poweredBySuffix: '',
    },
  },
};
