import { useCallback, useEffect, useMemo, useRef, useState, type TouchEvent } from 'react';
import {
  Check,
  Clock,
  Instagram,
  MapPin,
  Phone,
  Plus,
  QrCode,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Utensils,
  Wifi,
  X,
} from 'lucide-react';
import { formatItemPrice, formatPrice } from '../data/menuData';
import { TRANSLATIONS } from '../data/translations';
import {
  RADIUS_MAP,
  getContrastText,
  isDarkColor,
  mixHex,
  resolveDesignConfig,
} from '../lib/designTemplates';
import {
  isPermissionDeniedError,
  listCategories,
  listItems,
  listStories,
  lookupPublicRestaurantBySlug,
  trackAnalyticsMetric,
} from '../lib/firestoreService';
import {
  applyLogoPaletteToDesign,
  extractLogoPalette,
  hexToRgba,
  isFactoryDefaultDesign,
} from '../lib/logoPalette';
import {
  buildRestaurantBackdropItems,
  resolveCategoryImage,
  resolveItemImage,
  type BackdropMenuCard,
} from '../lib/menuImageMatcher';
import { buildGoogleMapsUrl } from '../lib/publicLinks';
import { syncPageSeo } from '../lib/seoMeta';
import { SITE_TITLES, useLanguage } from '../lib/LanguageContext';
import {
  pickLocalized,
  type Language,
  type MenuCategory,
  type MenuItem,
  type MenuLanguage,
} from '../types/menu';
import type {
  CampaignPopupConfig,
  MenuDesignConfig,
  RestaurantTheme,
  SeasonalThemeId,
  StoryDoc,
  WeeklyHoursSchedule,
} from '../types/saas';
import { detectCalendarSeasonalTheme } from '../lib/seasonalThemes';
import { evaluateOpenStatus, sanitizeWeeklyHours } from '../lib/workingHours';
import type { BackdropPalette } from './AnimatedMenuBackdrop';
import { MenuCampaignPopup } from './MenuCampaignPopup';
import { WifiInfoSheet, WorkingHoursSheet, type GuestSheetTheme } from './MenuGuestInfoSheets';
import { MenuStoriesStrip } from './MenuStoriesStrip';
import { QrModal, type QrRestaurantMeta } from './QrModal';
import { QrinovaAssistantDrawer, type WaiterOrderEntry } from './QrinovaAssistantDrawer';
import { QrinovaLogo } from './QrinovaLogo';
import { SeasonalOverlay } from './SeasonalOverlay';
import { SeasonalCardFrame } from './SeasonalCardFrame';
import { SmartRatingModal } from './SmartRatingModal';

interface PublicMenuViewProps {
  slug: string;
  initialLang: MenuLanguage;
  tableNumber: string;
  onNavigate: (path: string) => void;
  onBackdropSync?: (
    lang: Language,
    accentColor: string,
    items?: BackdropMenuCard[],
    palette?: BackdropPalette,
  ) => void;
}

interface NormalizedCategory extends MenuCategory {
  parentId?: string;
}

interface NormalizedRestaurant {
  id: string;
  name: string;
  slug: string;
  theme: RestaurantTheme;
  accentColor: string;
  designConfig?: MenuDesignConfig;
  logoUrl?: string;
  coverUrl?: string;
  address?: string;
  hours?: string;
  weeklyHours?: WeeklyHoursSchedule;
  wifiName?: string;
  wifiPassword?: string;
  aiAssistantEnabled?: boolean;
  seasonalTheme?: SeasonalThemeId;
  phone?: string;
  instagram?: string;
  serviceChargePercent?: number;
  googleMapsUrl?: string;
  campaignPopup?: CampaignPopupConfig;
}

interface FolderTab {
  id: string;
  label: string;
  image?: string;
  isChild: boolean;
}

type SlideDirection = 'left' | 'right' | 'neutral';

const SIZE_UI_COPY: Record<
  MenuLanguage,
  { sizeCount: (n: number) => string; chooseSize: string }
> = {
  az: { sizeCount: (n) => `${n} ölçü`, chooseSize: 'Ölçü seçin' },
  ru: { sizeCount: (n) => `${n} разм.`, chooseSize: 'Выберите размер' },
  en: { sizeCount: (n) => `${n} sizes`, chooseSize: 'Choose size' },
  ar: { sizeCount: (n) => `${n} أحجام`, chooseSize: 'اختر الحجم' },
};

const LANG_OPTIONS: { code: MenuLanguage; label: string }[] = [
  { code: 'az', label: 'AZ' },
  { code: 'ru', label: 'RU' },
  { code: 'en', label: 'EN' },
  { code: 'ar', label: 'AR' },
];

function collectSubtreeIds(
  rootId: string,
  childrenMap: Map<string, NormalizedCategory[]>,
): Set<string> {
  const result = new Set<string>([rootId]);
  const stack = [...(childrenMap.get(rootId) ?? [])];
  while (stack.length > 0) {
    const node = stack.pop()!;
    if (!result.has(node.id)) {
      result.add(node.id);
      const next = childrenMap.get(node.id);
      if (next) stack.push(...next);
    }
  }
  return result;
}

function flattenCategoriesInTreeOrder(
  childrenMap: Map<string, NormalizedCategory[]>,
): Array<{ category: NormalizedCategory; depth: number }> {
  const result: Array<{ category: NormalizedCategory; depth: number }> = [];
  const visited = new Set<string>();

  const walk = (parentKey: string, depth: number) => {
    const nodes = childrenMap.get(parentKey) ?? [];
    for (const node of nodes) {
      if (visited.has(node.id)) continue;
      visited.add(node.id);
      result.push({ category: node, depth });
      walk(node.id, depth + 1);
    }
  };

  walk('', 0);
  return result;
}

export function PublicMenuView({
  slug,
  initialLang,
  tableNumber,
  onNavigate,
  onBackdropSync,
}: PublicMenuViewProps) {
  const { setLang } = useLanguage();
  const [menuLang, setMenuLang] = useState<MenuLanguage>(initialLang);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [inactive, setInactive] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const [restaurant, setRestaurant] = useState<NormalizedRestaurant | null>(null);
  const [categories, setCategories] = useState<NormalizedCategory[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [stories, setStories] = useState<StoryDoc[]>([]);

  const [activeFolderId, setActiveFolderId] = useState<string>('all');
  const [slideDir, setSlideDir] = useState<SlideDirection>('neutral');
  const [transitionSeq, setTransitionSeq] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [selectedSizeId, setSelectedSizeId] = useState<string>('');
  const [qrOpen, setQrOpen] = useState(false);
  const [ratingOpen, setRatingOpen] = useState(false);
  const [wifiOpen, setWifiOpen] = useState(false);
  const [hoursOpen, setHoursOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantTab, setAssistantTab] = useState<'chat' | 'order'>('chat');
  const [orderEntries, setOrderEntries] = useState<WaiterOrderEntry[]>([]);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [autoLogoDesign, setAutoLogoDesign] = useState<MenuDesignConfig | null>(null);

  // Restore session-scoped Waiter Order List per restaurant slug
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(`qrinova_waiter_list:${slug}`);
      if (!raw) {
        setOrderEntries([]);
        return;
      }
      const parsed = JSON.parse(raw) as WaiterOrderEntry[];
      if (Array.isArray(parsed)) {
        setOrderEntries(parsed.slice(0, 40));
      }
    } catch {
      setOrderEntries([]);
    }
  }, [slug]);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(`qrinova_waiter_list:${slug}`, JSON.stringify(orderEntries));
    } catch {
      // ignore storage errors
    }
  }, [slug, orderEntries]);

  const handleAddOrderItem = useCallback(
    (item: MenuItem, sizeId?: string) => {
      const activeSize =
        sizeId && item.hasSizes && item.sizes
          ? item.sizes.find((s) => s.id === sizeId) ?? item.sizes[0]
          : item.hasSizes && item.sizes && item.sizes.length > 0
            ? item.sizes[0]
            : undefined;
      const unitPrice = activeSize ? activeSize.price : item.price;
      const sizeLabel = activeSize ? pickLocalized(activeSize.name, menuLang) : undefined;
      const effectiveSizeId = activeSize?.id;

      setOrderEntries((prev) => {
        const idx = prev.findIndex(
          (e) => e.itemId === item.id && (e.sizeId || '') === (effectiveSizeId || ''),
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], quantity: Math.min(20, next[idx].quantity + 1) };
          return next;
        }
        return [
          ...prev,
          {
            itemId: item.id,
            sizeId: effectiveSizeId,
            sizeLabel,
            unitPrice,
            quantity: 1,
          },
        ];
      });
    },
    [menuLang],
  );

  const handleUpdateOrderQty = useCallback(
    (itemId: string, sizeId: string | undefined, delta: number) => {
      setOrderEntries((prev) =>
        prev
          .map((e) => {
            if (e.itemId !== itemId || (e.sizeId || '') !== (sizeId || '')) return e;
            return { ...e, quantity: Math.min(20, e.quantity + delta) };
          })
          .filter((e) => e.quantity > 0),
      );
    },
    [],
  );

  const handleClearOrder = useCallback(() => {
    setOrderEntries([]);
  }, []);

  // Session-deduped analytics refs
  const viewedCategoriesRef = useRef<Set<string>>(new Set());
  const viewedItemsRef = useRef<Set<string>>(new Set());

  // Sync URL language updates into local 4-language menu state
  useEffect(() => {
    setMenuLang(initialLang);
  }, [initialLang]);

  // Tab bar refs & sliding active indicator state
  const tabListRef = useRef<HTMLDivElement | null>(null);
  const tabButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const menuAnchorRef = useRef<HTMLDivElement | null>(null);
  const [indicator, setIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  // Mobile touch swipe tracking
  const swipeRef = useRef<{
    startX: number;
    startY: number;
    lastX: number;
    axis: 'idle' | 'horizontal' | 'vertical';
  }>({
    startX: 0,
    startY: 0,
    lastX: 0,
    axis: 'idle',
  });
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    setInactive(false);
    setLoadError(false);
    viewedCategoriesRef.current.clear();
    viewedItemsRef.current.clear();

    (async () => {
      try {
        const lookup = await lookupPublicRestaurantBySlug(slug);
        if (cancelled) return;
        if (lookup.status === 'not_found') {
          setNotFound(true);
          setLoading(false);
          return;
        }
        if (lookup.status === 'inactive') {
          setInactive(true);
          setLoading(false);
          return;
        }
        const doc = lookup.restaurant;

        const [cats, its, loadedStories] = await Promise.all([
          listCategories(doc.id),
          listItems(doc.id),
          listStories(doc.id).catch(() => [] as StoryDoc[]),
        ]);
        if (cancelled) return;

        setRestaurant({
          id: doc.id,
          name: doc.name,
          slug: doc.slug,
          theme: doc.theme,
          accentColor: doc.accentColor || '#C9A46B',
          designConfig: doc.designConfig,
          logoUrl: doc.logoUrl,
          coverUrl: doc.coverUrl || '',
          address: doc.address,
          hours: doc.hours,
          weeklyHours: sanitizeWeeklyHours(doc.weeklyHours),
          wifiName: doc.wifiName,
          wifiPassword: doc.wifiPassword,
          aiAssistantEnabled: doc.aiAssistantEnabled !== false,
          seasonalTheme: doc.seasonalTheme,
          phone: doc.phone,
          instagram: doc.instagram,
          serviceChargePercent: doc.serviceChargePercent,
          googleMapsUrl: doc.googleMapsUrl,
          campaignPopup: doc.campaignPopup,
        });

        setStories(loadedStories.filter((s) => s.active !== false));

        setCategories(
          cats.map((c) => ({
            id: c.id,
            parentId: c.parentId || '',
            group: c.group,
            order: c.order,
            name: c.name,
            image: c.imageUrl || '',
          })),
        );

        setItems(
          its
            .filter((i) => i.available)
            .map((i) => ({
              id: i.id,
              categoryId: i.categoryId,
              price: i.price,
              hasSizes: Boolean(i.hasSizes && i.sizes && i.sizes.length > 0),
              sizes: Array.isArray(i.sizes) ? i.sizes : undefined,
              name: i.name,
              description: i.description,
              portion: i.portion,
              image: i.imageUrl,
              featured: Boolean(i.featured),
              featuredBadge: i.featuredBadge || '',
            })),
        );

        // Quota-safe once-per-session menu visit counter
        try {
          const visitKey = `qrinova_visited_${doc.id}`;
          if (typeof window !== 'undefined' && window.sessionStorage.getItem(visitKey) !== '1') {
            window.sessionStorage.setItem(visitKey, '1');
            const todayIso = new Date().toISOString().slice(0, 10);
            void trackAnalyticsMetric(doc.id, 'overview', 'overview');
            void trackAnalyticsMetric(doc.id, `day-${todayIso}`, 'day', undefined, todayIso);
          }
        } catch {
          // ignore storage restrictions
        }
      } catch (err) {
        if (!cancelled) {
          if (isPermissionDeniedError(err)) {
            setInactive(true);
          } else {
            setLoadError(true);
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [slug, reloadTick]);

  // Automatically derive and apply full-brand logo colors when the restaurant has a logo
  // and has not saved custom non-factory canvas colors in Design Studio.
  useEffect(() => {
    const logoSrc = restaurant?.logoUrl?.trim();
    if (!restaurant || !logoSrc || !isFactoryDefaultDesign(restaurant.designConfig)) {
      setAutoLogoDesign(null);
      return;
    }
    let cancelled = false;
    extractLogoPalette(logoSrc).then((res) => {
      if (cancelled || !res) return;
      setAutoLogoDesign(
        applyLogoPaletteToDesign(resolveDesignConfig(restaurant), res.recommended),
      );
    });
    return () => {
      cancelled = true;
    };
  }, [restaurant]);

  const effectiveDesign = useMemo<MenuDesignConfig | null>(() => {
    if (!restaurant) return null;
    if (autoLogoDesign && isFactoryDefaultDesign(restaurant.designConfig)) {
      return autoLogoDesign;
    }
    return resolveDesignConfig(restaurant);
  }, [restaurant, autoLogoDesign]);

  // Sync restaurant full brand palette, active language & dynamic product cards to persistent root backdrop
  const resolvedAccent = useMemo(() => {
    return effectiveDesign?.accentColor || '#C9A46B';
  }, [effectiveDesign]);

  const resolvedBackdropPalette = useMemo<BackdropPalette | undefined>(() => {
    if (!effectiveDesign) return undefined;
    return {
      backgroundColor: effectiveDesign.backgroundColor || '#0E0D0C',
      surfaceColor: effectiveDesign.surfaceColor || '#161412',
      textColor: effectiveDesign.textColor || '#F3EFE8',
      accentColor: effectiveDesign.accentColor || '#C9A46B',
    };
  }, [effectiveDesign]);

  const restaurantBackdropItems = useMemo(() => {
    if (!restaurant) return undefined;
    const built = buildRestaurantBackdropItems({
      categories,
      items,
      coverUrl: restaurant.coverUrl,
    });
    return built.length > 0 ? built : undefined;
  }, [restaurant, categories, items]);

  const backdropSafeLang: Language = menuLang === 'ar' ? 'en' : menuLang;

  useEffect(() => {
    onBackdropSync?.(
      backdropSafeLang,
      resolvedAccent,
      restaurantBackdropItems,
      resolvedBackdropPalette,
    );
  }, [backdropSafeLang, resolvedAccent, restaurantBackdropItems, resolvedBackdropPalette, onBackdropSync]);

  useEffect(() => {
    if (restaurant) {
      const desc = restaurant.address
        ? `${restaurant.name} — ${restaurant.address}. Rəqəmsal QR menyu — qrinova.az.`
        : `${restaurant.name} rəqəmsal QR menyusu — qrinova.az.`;
      syncPageSeo({
        title: `${restaurant.name} — Qrinova`,
        description: desc,
        canonicalPath: `/menu/${encodeURIComponent(restaurant.slug)}`,
        imageUrl: restaurant.coverUrl || restaurant.logoUrl || undefined,
      });
    } else {
      syncPageSeo({
        title: SITE_TITLES[backdropSafeLang],
        canonicalPath: `/menu/${encodeURIComponent(slug)}`,
      });
    }
  }, [restaurant, slug, backdropSafeLang]);

  // Close dish modal with Escape key
  useEffect(() => {
    if (!selectedItem) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedItem(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [selectedItem]);

  const isRtl = menuLang === 'ar';
  const t = TRANSLATIONS[menuLang];
  const sizeCopy = SIZE_UI_COPY[menuLang];

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories],
  );

  const childrenMap = useMemo(() => {
    const map = new Map<string, NormalizedCategory[]>();
    for (const c of categories) {
      const pKey = c.parentId && categoryMap.has(c.parentId) ? c.parentId : '';
      const arr = map.get(pKey) ?? [];
      arr.push(c);
      map.set(pKey, arr);
    }
    for (const arr of map.values()) {
      arr.sort((a, b) => a.order - b.order);
    }
    return map;
  }, [categories, categoryMap]);

  // Flatten all folders + subfolders in natural tree order alongside "All"
  const orderedTabs: FolderTab[] = useMemo(() => {
    const flattened = flattenCategoriesInTreeOrder(childrenMap);
    return [
      { id: 'all', label: t.controls.allCategories, isChild: false },
      ...flattened.map(({ category, depth }) => {
        const parentCat = category.parentId ? categoryMap.get(category.parentId) : undefined;
        return {
          id: category.id,
          label: pickLocalized(category.name, menuLang),
          image: resolveCategoryImage(category, parentCat?.name) || undefined,
          isChild: depth > 0,
        };
      }),
    ];
  }, [childrenMap, categoryMap, menuLang, t.controls.allCategories]);

  const activeTabIndex = useMemo(() => {
    const idx = orderedTabs.findIndex((tab) => tab.id === activeFolderId);
    return idx >= 0 ? idx : 0;
  }, [orderedTabs, activeFolderId]);

  const updateIndicator = useCallback(() => {
    const activeBtn = tabButtonRefs.current[activeFolderId];
    if (!activeBtn) return;
    setIndicator({
      left: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
      ready: true,
    });
  }, [activeFolderId]);

  // Keep sliding underline & active tab smoothly centered in horizontal strip
  useEffect(() => {
    const activeBtn = tabButtonRefs.current[activeFolderId];
    if (activeBtn) {
      updateIndicator();
      try {
        activeBtn.scrollIntoView({
          behavior: 'smooth',
          inline: 'center',
          block: 'nearest',
        });
      } catch {
        // ignore smooth scroll fallback issues on older WebViews
      }
    }
  }, [activeFolderId, menuLang, orderedTabs.length, loading, updateIndicator]);

  useEffect(() => {
    const onResize = () => updateIndicator();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [updateIndicator]);

  const selectTab = useCallback(
    (nextId: string) => {
      if (nextId === activeFolderId) return;
      const prevIdx = orderedTabs.findIndex((tab) => tab.id === activeFolderId);
      const nextIdx = orderedTabs.findIndex((tab) => tab.id === nextId);
      const dir: SlideDirection =
        prevIdx >= 0 && nextIdx >= 0
          ? nextIdx > prevIdx
            ? 'left'
            : 'right'
          : 'neutral';

      setSlideDir(dir);
      setActiveFolderId(nextId);
      setTransitionSeq((n) => n + 1);

      if (nextId !== 'all' && restaurant && !viewedCategoriesRef.current.has(nextId)) {
        viewedCategoriesRef.current.add(nextId);
        const cat = categoryMap.get(nextId);
        void trackAnalyticsMetric(
          restaurant.id,
          `cat-${nextId}`,
          'category',
          nextId,
          cat?.name.az || nextId,
        );
      }

      // If user scrolled deep into the previous category, bring menu top gently back into view
      if (menuAnchorRef.current) {
        const rect = menuAnchorRef.current.getBoundingClientRect();
        if (rect.top < 96) {
          const targetY = window.scrollY + rect.top - 116;
          window.scrollTo({ top: Math.max(0, targetY), behavior: 'smooth' });
        }
      }
    },
    [activeFolderId, orderedTabs, restaurant, categoryMap],
  );

  // Mobile touch swipe handlers on menu content area
  const handleTouchStart = (e: TouchEvent<HTMLElement>) => {
    if (e.touches.length !== 1 || orderedTabs.length <= 1) return;
    const touch = e.touches[0];
    swipeRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      lastX: touch.clientX,
      axis: 'idle',
    };
    setIsDragging(false);
    setDragOffset(0);
  };

  const handleTouchMove = (e: TouchEvent<HTMLElement>) => {
    if (e.touches.length !== 1 || orderedTabs.length <= 1) return;
    const touch = e.touches[0];
    const dx = touch.clientX - swipeRef.current.startX;
    const dy = touch.clientY - swipeRef.current.startY;
    swipeRef.current.lastX = touch.clientX;

    if (swipeRef.current.axis === 'idle') {
      if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
        swipeRef.current.axis =
          Math.abs(dx) > Math.abs(dy) * 1.25 ? 'horizontal' : 'vertical';
      }
    }

    if (swipeRef.current.axis === 'horizontal') {
      setIsDragging(true);
      const atStart = activeTabIndex === 0 && dx > 0;
      const atEnd = activeTabIndex === orderedTabs.length - 1 && dx < 0;
      const damping = atStart || atEnd ? 0.14 : 0.36;
      const clamped = Math.max(-78, Math.min(78, dx * damping));
      setDragOffset(clamped);
    }
  };

  const handleTouchEnd = () => {
    if (swipeRef.current.axis === 'horizontal') {
      const dx = swipeRef.current.lastX - swipeRef.current.startX;
      const SWIPE_THRESHOLD = 52;
      if (dx <= -SWIPE_THRESHOLD && activeTabIndex < orderedTabs.length - 1) {
        selectTab(orderedTabs[activeTabIndex + 1].id);
      } else if (dx >= SWIPE_THRESHOLD && activeTabIndex > 0) {
        selectTab(orderedTabs[activeTabIndex - 1].id);
      }
    }
    swipeRef.current.axis = 'idle';
    setIsDragging(false);
    setDragOffset(0);
  };

  const openItemDetail = (item: MenuItem) => {
    setSelectedItem(item);
    if (item.hasSizes && item.sizes && item.sizes.length > 0) {
      const sorted = [...item.sizes].sort((a, b) => a.price - b.price);
      setSelectedSizeId(sorted[0].id);
    } else {
      setSelectedSizeId('');
    }
    if (restaurant && !viewedItemsRef.current.has(item.id)) {
      viewedItemsRef.current.add(item.id);
      void trackAnalyticsMetric(
        restaurant.id,
        `item-${item.id}`,
        'item',
        item.id,
        item.name.az || item.id,
      );
    }
  };

  const handleLangChange = (next: MenuLanguage) => {
    if (next === menuLang) return;
    setMenuLang(next);
    if (next !== 'ar') {
      setLang(next);
    }
    setSlideDir('neutral');
    setTransitionSeq((n) => n + 1);
    if (typeof window !== 'undefined') {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('lang', next);
        window.history.replaceState({}, '', url.toString());
      } catch {
        // ignore restricted WebView history errors
      }
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const featuredItems = useMemo(
    () => items.filter((item) => item.featured),
    [items],
  );

  const groupedSections = useMemo(() => {
    const allowedIds =
      activeFolderId === 'all'
        ? null
        : collectSubtreeIds(activeFolderId, childrenMap);

    const filtered = items.filter((item) => {
      const cat = categoryMap.get(item.categoryId);
      if (!cat) return false;
      if (allowedIds && !allowedIds.has(cat.id)) return false;
      if (normalizedQuery) {
        const hay = `${item.name.az} ${item.name.en} ${item.name.ru} ${item.name.ar ?? ''} ${item.description?.az ?? ''} ${item.description?.en ?? ''} ${item.description?.ru ?? ''} ${item.description?.ar ?? ''} ${cat.name.az} ${cat.name.en} ${cat.name.ru} ${cat.name.ar ?? ''}`.toLowerCase();
        if (!hay.includes(normalizedQuery)) return false;
      }
      return true;
    });

    const buckets = new Map<string, MenuItem[]>();
    for (const item of filtered) {
      const arr = buckets.get(item.categoryId) ?? [];
      arr.push(item);
      buckets.set(item.categoryId, arr);
    }

    const orderedCats = flattenCategoriesInTreeOrder(childrenMap).map((x) => x.category);
    return orderedCats
      .filter((c) => buckets.has(c.id))
      .map((c) => ({ category: c, items: buckets.get(c.id) ?? [] }));
  }, [items, activeFolderId, childrenMap, categoryMap, normalizedQuery]);

  const totalVisible = useMemo(
    () => groupedSections.reduce((acc, s) => acc + s.items.length, 0),
    [groupedSections],
  );

  const activeSeasonalTheme = useMemo(() => detectCalendarSeasonalTheme(), []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-transparent p-6 text-[#D6CFC5]">
        <div className="modal-sheet-in rounded-2xl border border-[#C9A46B]/28 bg-[#141210]/86 px-7 py-5 shadow-[0_24px_70px_-20px_rgba(0,0,0,0.88)] backdrop-blur-xl">
          <p className="text-sm font-medium">{t.publicStatus.loadingMenu}</p>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-transparent p-6 text-[#F8F5EF]">
        <div className="modal-sheet-in w-full max-w-md rounded-2xl border border-[#C9A46B]/28 bg-[#141210]/88 p-8 text-center shadow-[0_32px_90px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl">
          <Utensils className="mx-auto h-8 w-8 text-[#C9A46B]" aria-hidden="true" />
          <h1 className="mt-4 font-display text-3xl font-semibold">
            {t.publicStatus.connectionErrorTitle}
          </h1>
          <p className="mt-2 text-sm text-[#A8A095]">{t.publicStatus.connectionErrorDesc}</p>
          <button
            type="button"
            onClick={() => setReloadTick((n) => n + 1)}
            className="mt-6 inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#C9A46B] px-5 text-sm font-semibold text-[#0E0D0C] transition-colors hover:bg-[#D6B581]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{t.publicStatus.retry}</span>
          </button>
        </div>
      </div>
    );
  }

  if (notFound || inactive || !restaurant) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-transparent p-6 text-[#F8F5EF]">
        <div className="modal-sheet-in w-full max-w-md rounded-2xl border border-[#C9A46B]/28 bg-[#141210]/88 p-8 text-center shadow-[0_32px_90px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl">
          <Utensils className="mx-auto h-8 w-8 text-[#C9A46B]" aria-hidden="true" />
          <h1 className="mt-4 font-display text-3xl font-semibold">
            {inactive
              ? t.publicStatus.menuInactiveTitle
              : t.publicStatus.restaurantNotFoundTitle}
          </h1>
          <p className="mt-2 text-sm text-[#A8A095]">
            {inactive
              ? t.publicStatus.menuInactiveDesc
              : t.publicStatus.restaurantNotFoundDesc}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/login')}
            className="mt-6 inline-flex min-h-[42px] cursor-pointer items-center justify-center rounded-lg bg-[#C9A46B] px-5 text-sm font-semibold text-[#0E0D0C] transition-colors hover:bg-[#D6B581]"
          >
            {t.publicStatus.goToLogin}
          </button>
        </div>
      </div>
    );
  }

  const design = effectiveDesign ?? resolveDesignConfig(restaurant);
  const bg = design.backgroundColor || '#0E0D0C';
  const surface = design.surfaceColor || '#161412';
  const text = design.textColor || '#F3EFE8';
  const accent = design.accentColor || '#C9A46B';
  const isLightMenu = !isDarkColor(bg);
  const btnTextOnAccent = getContrastText(accent);
  const cardRadius = RADIUS_MAP[design.cardRadius];

  const mutedText = mixHex(text, bg, 0.32);
  const subtleText = mixHex(text, bg, 0.46);
  const borderCol = mixHex(text, bg, isLightMenu ? 0.80 : 0.78);
  const pageBgGlass = hexToRgba(bg, isLightMenu ? 0.86 : 0.78);
  const headerBgGlass = hexToRgba(bg, isLightMenu ? 0.94 : 0.90);
  const cardBgGlass = hexToRgba(surface, isLightMenu ? 0.96 : 0.90);
  const controlBgGlass = hexToRgba(surface, isLightMenu ? 0.94 : 0.90);
  const imgFallbackBg = mixHex(surface, text, 0.08);
  const modalBgGlass = hexToRgba(surface, isLightMenu ? 0.98 : 0.96);
  const cardShadow = isLightMenu
    ? '0 16px 38px -22px rgba(15, 23, 42, 0.16)'
    : '0 20px 50px -24px rgba(0, 0, 0, 0.85)';

  const resolveImage = (item: MenuItem): string => {
    const cat = categoryMap.get(item.categoryId);
    return resolveItemImage(item, cat);
  };

  const qrMeta: QrRestaurantMeta = {
    name: restaurant.name,
    slug: restaurant.slug,
    tagline: restaurant.address || undefined,
    instagramHandle: restaurant.instagram || undefined,
    phone: restaurant.phone || undefined,
    hours: restaurant.hours || undefined,
    accentColor: accent,
    backgroundColor: bg,
    surfaceColor: surface,
    textColor: text,
    logoUrl: restaurant.logoUrl || undefined,
    defaultTheme: isLightMenu ? 'light' : 'dark',
  };

  const serviceChargePercent =
    typeof restaurant.serviceChargePercent === 'number' && restaurant.serviceChargePercent > 0
      ? restaurant.serviceChargePercent
      : 0;
  const serviceChargeText =
    serviceChargePercent > 0 ? t.serviceChargeLabel(serviceChargePercent) : '';

  const effectiveGoogleMapsUrl =
    restaurant.googleMapsUrl?.trim() ||
    (restaurant.address ? buildGoogleMapsUrl(restaurant.address) : undefined);

  const hasWifi = Boolean(restaurant.wifiName?.trim() || restaurant.wifiPassword?.trim());
  const hasHours = Boolean(restaurant.weeklyHours || restaurant.hours?.trim());
  const liveHoursStatus = restaurant.weeklyHours
    ? evaluateOpenStatus(restaurant.weeklyHours)
    : null;
  const openStatusLabel = liveHoursStatus
    ? liveHoursStatus.isOpen
      ? menuLang === 'ru'
        ? 'Открыто'
        : menuLang === 'en'
          ? 'Open'
          : menuLang === 'ar'
            ? 'مفتوح'
            : 'Açıqdır'
      : menuLang === 'ru'
        ? 'Закрыто'
        : menuLang === 'en'
          ? 'Closed'
          : menuLang === 'ar'
            ? 'مغلق'
            : 'Bağlıdır'
    : menuLang === 'ru'
      ? 'Часы'
      : menuLang === 'en'
        ? 'Hours'
        : menuLang === 'ar'
          ? 'الساعات'
          : 'Saatlar';
  const openStatusDetail =
    liveHoursStatus?.isOpen && liveHoursStatus.activeCloseTime
      ? liveHoursStatus.activeCloseTime === '24/7'
        ? '24/7'
        : menuLang === 'ru'
          ? `до ${liveHoursStatus.activeCloseTime}`
          : menuLang === 'en'
            ? `until ${liveHoursStatus.activeCloseTime}`
            : menuLang === 'ar'
              ? `حتى ${liveHoursStatus.activeCloseTime}`
              : `${liveHoursStatus.activeCloseTime}-dək`
      : '';

  const metaLine = [restaurant.address, restaurant.hours, serviceChargeText]
    .filter(Boolean)
    .join(' · ');

  const selectedCategoryName = selectedItem
    ? pickLocalized(categoryMap.get(selectedItem.categoryId)?.name, menuLang)
    : '';

  const bodyFontStack = isRtl
    ? `"Noto Sans Arabic", "${design.bodyFont}", sans-serif`
    : `"${design.bodyFont}", sans-serif`;
  const headingFontStack = isRtl
    ? `"Noto Sans Arabic", "${design.headingFont}", sans-serif`
    : `"${design.headingFont}", sans-serif`;

  const guestSheetTheme: GuestSheetTheme = {
    isLight: isLightMenu,
    bg,
    surface,
    text,
    mutedText,
    borderCol,
    accent,
    btnTextOnAccent,
    headingFontStack,
    cardRadius,
  };

  const getFeaturedBadgeLabel = (item: MenuItem): string => {
    if (!item.featured) return '';
    if (item.featuredBadge && t.featuredBadges[item.featuredBadge]) {
      return t.featuredBadges[item.featuredBadge];
    }
    return t.featuredBadges.chef;
  };

  const stageMotionClass =
    slideDir === 'left'
      ? 'menu-slide-left'
      : slideDir === 'right'
        ? 'menu-slide-right'
        : 'menu-fade-reveal';

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="relative flex min-h-screen flex-col transition-colors duration-300"
      style={{
        fontFamily: bodyFontStack,
        backgroundColor: pageBgGlass,
        color: text,
      }}
    >
      {/* Seasonal & Holiday Ambient Atmosphere (pointer-events: none) */}
      <SeasonalOverlay themeId={activeSeasonalTheme} isLight={isLightMenu} />
      {/* Compact Sticky Top Header (56px) */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          backgroundColor: headerBgGlass,
          borderColor: borderCol,
        }}
      >
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex min-w-0 cursor-pointer items-center gap-2 text-start transition-opacity hover:opacity-90 sm:gap-2.5"
          >
            {restaurant.logoUrl && (
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-md border p-0.5"
                style={{
                  borderColor: borderCol,
                  backgroundColor: controlBgGlass,
                }}
              >
                <img
                  src={restaurant.logoUrl}
                  alt={restaurant.name}
                  referrerPolicy="no-referrer"
                  className="max-h-full max-w-full object-contain"
                />
              </span>
            )}
            <span
              className="truncate text-lg font-semibold tracking-tight sm:text-2xl"
              style={{ fontFamily: headingFontStack, color: text }}
            >
              {restaurant.name}
            </span>
          </button>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {tableNumber && (
              <span
                className="hidden text-xs font-medium tabular-nums md:inline whitespace-nowrap"
                style={{ color: accent }}
              >
                {t.tableLabel} {tableNumber}
              </span>
            )}

            <div
              className="inline-flex border p-0.5 backdrop-blur-md"
              style={{
                borderRadius: cardRadius,
                borderColor: borderCol,
                backgroundColor: controlBgGlass,
              }}
            >
              {LANG_OPTIONS.map((option) => {
                const active = menuLang === option.code;
                return (
                  <button
                    key={option.code}
                    type="button"
                    onClick={() => handleLangChange(option.code)}
                    className="cursor-pointer px-1.5 py-1 text-[11px] font-semibold tracking-wider transition-all duration-150 whitespace-nowrap sm:px-2.5"
                    style={{
                      borderRadius: cardRadius,
                      backgroundColor: active ? accent : 'transparent',
                      color: active ? btnTextOnAccent : mutedText,
                    }}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            {hasWifi && (
              <button
                type="button"
                onClick={() => setWifiOpen(true)}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 border px-2 text-xs font-medium transition-all duration-150 hover:opacity-85 whitespace-nowrap sm:px-3"
                style={{
                  borderRadius: cardRadius,
                  borderColor: borderCol,
                  backgroundColor: controlBgGlass,
                  color: text,
                }}
                aria-label="Wi-Fi"
              >
                <Wifi className="h-3.5 w-3.5 shrink-0" style={{ color: accent }} aria-hidden="true" />
                <span className="hidden sm:inline">Wi-Fi</span>
              </button>
            )}

            {hasHours && (
              <button
                type="button"
                onClick={() => setHoursOpen(true)}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 border px-2 text-xs font-medium transition-all duration-150 hover:opacity-85 whitespace-nowrap sm:px-3"
                style={{
                  borderRadius: cardRadius,
                  borderColor: borderCol,
                  backgroundColor: controlBgGlass,
                  color: text,
                }}
                aria-label={openStatusLabel}
              >
                <Clock
                  className={`h-3.5 w-3.5 shrink-0 ${
                    liveHoursStatus
                      ? liveHoursStatus.isOpen
                        ? isLightMenu
                          ? 'text-emerald-700'
                          : 'text-emerald-400'
                        : isLightMenu
                          ? 'text-rose-700'
                          : 'text-rose-400'
                      : ''
                  }`}
                  style={!liveHoursStatus ? { color: accent } : undefined}
                  aria-hidden="true"
                />
                <span className="hidden lg:inline">{openStatusLabel}</span>
                {openStatusDetail && (
                  <span className="hidden text-[11px] tabular-nums xl:inline" style={{ color: mutedText }}>
                    · {openStatusDetail}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setRatingOpen(true)}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 border px-2 text-xs font-medium transition-all duration-150 hover:opacity-85 whitespace-nowrap sm:px-3"
              style={{
                borderRadius: cardRadius,
                borderColor: hexToRgba(accent, 0.45),
                backgroundColor: hexToRgba(accent, isLightMenu ? 0.12 : 0.14),
                color: text,
              }}
              aria-label={t.rating.triggerBtn}
            >
              <Star
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: accent, fill: accent }}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">{t.rating.triggerBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => setQrOpen(true)}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 border px-2 text-xs font-medium transition-all duration-150 hover:opacity-85 whitespace-nowrap sm:px-3"
              style={{
                borderRadius: cardRadius,
                borderColor: borderCol,
                backgroundColor: controlBgGlass,
                color: text,
              }}
              aria-label={t.qrCode}
            >
              <QrCode className="h-4 w-4 shrink-0" style={{ color: accent }} aria-hidden="true" />
              <span className="hidden md:inline">{t.qrCode}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Optional Hero Banner */}
      {design.showCover && (
        <section
          className="relative overflow-hidden border-b"
          style={{ borderColor: borderCol }}
        >
          <div
            className="relative h-40 w-full backdrop-blur-xs sm:h-52"
            style={{
              background: restaurant.coverUrl
                ? bg
                : `linear-gradient(135deg, ${hexToRgba(surface, 0.92)} 0%, ${hexToRgba(accent, isLightMenu ? 0.14 : 0.2)} 100%)`,
            }}
          >
            {restaurant.coverUrl && (
              <img
                src={restaurant.coverUrl}
                alt={restaurant.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover opacity-90"
              />
            )}
            {restaurant.coverUrl && (
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(to top, rgba(11,10,9,0.90) 0%, rgba(11,10,9,0.48) 55%, rgba(11,10,9,0.16) 100%)',
                }}
              />
            )}
            <div className="absolute inset-0 flex items-end">
              <div className="mx-auto w-full max-w-6xl px-4 pb-4 sm:px-6 lg:px-8">
                <h1
                  className="text-3xl font-semibold tracking-tight sm:text-5xl"
                  style={{
                    fontFamily: headingFontStack,
                    color: restaurant.coverUrl ? '#F8F5EF' : text,
                  }}
                >
                  {restaurant.name}
                </h1>
                {metaLine && (
                  <p
                    className="mt-1 text-xs sm:text-sm"
                    style={{
                      color: restaurant.coverUrl ? '#D6CFC5' : mutedText,
                    }}
                  >
                    {metaLine}
                  </p>
                )}
                {(hasWifi || hasHours) && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    {hasHours && (
                      <button
                        type="button"
                        onClick={() => setHoursOpen(true)}
                        className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium backdrop-blur-md transition-opacity hover:opacity-90 whitespace-nowrap"
                        style={{
                          borderColor: restaurant.coverUrl ? 'rgba(255,255,255,0.24)' : borderCol,
                          backgroundColor: restaurant.coverUrl ? 'rgba(11,10,9,0.62)' : controlBgGlass,
                          color: restaurant.coverUrl ? '#F8F5EF' : text,
                        }}
                      >
                        <Clock className="h-3.5 w-3.5 shrink-0" style={{ color: accent }} aria-hidden="true" />
                        <span>{openStatusLabel}</span>
                        {openStatusDetail && (
                          <span className="opacity-80 tabular-nums">· {openStatusDetail}</span>
                        )}
                      </button>
                    )}
                    {hasWifi && (
                      <button
                        type="button"
                        onClick={() => setWifiOpen(true)}
                        className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium backdrop-blur-md transition-opacity hover:opacity-90 whitespace-nowrap"
                        style={{
                          borderColor: restaurant.coverUrl ? 'rgba(255,255,255,0.24)' : borderCol,
                          backgroundColor: restaurant.coverUrl ? 'rgba(11,10,9,0.62)' : controlBgGlass,
                          color: restaurant.coverUrl ? '#F8F5EF' : text,
                        }}
                      >
                        <Wifi className="h-3.5 w-3.5 shrink-0" style={{ color: accent }} aria-hidden="true" />
                        <span>Wi-Fi</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Sticky Side-by-Side Horizontal Folder Tab Bar (All + All Folders & Subfolders) */}
      <nav
        aria-label={t.publicStatus.menuSectionsAria}
        className="sticky top-14 z-20 border-b backdrop-blur-md"
        style={{
          backgroundColor: headerBgGlass,
          borderColor: borderCol,
        }}
      >
        <div className="mx-auto max-w-6xl px-3 sm:px-6 lg:px-8">
          <div
            ref={tabListRef}
            role="tablist"
            className="no-scrollbar relative flex items-center gap-1.5 overflow-x-auto py-2 scroll-smooth"
          >
            {orderedTabs.map((tabItem) => {
              const active = activeFolderId === tabItem.id;
              return (
                <button
                  key={tabItem.id}
                  ref={(el) => {
                    tabButtonRefs.current[tabItem.id] = el;
                  }}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => selectTab(tabItem.id)}
                  className="relative inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-2 border px-3.5 py-2 text-xs font-medium transition-all duration-200 active:scale-[0.97] whitespace-nowrap sm:text-[13px]"
                  style={{
                    borderRadius: cardRadius,
                    borderColor: active ? hexToRgba(accent, 0.55) : borderCol,
                    backgroundColor: active ? hexToRgba(accent, isLightMenu ? 0.14 : 0.18) : controlBgGlass,
                    color: active ? text : mutedText,
                    fontWeight: active ? 600 : 500,
                  }}
                >
                  {design.showFolderImages && tabItem.image && (
                    <img
                      src={tabItem.image}
                      alt={tabItem.label}
                      referrerPolicy="no-referrer"
                      className="h-5 w-5 shrink-0 rounded-full object-cover"
                    />
                  )}
                  <span>{tabItem.label}</span>
                </button>
              );
            })}

            {/* Smooth Sliding Active Accent Underline */}
            {indicator.ready && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-0 h-[2px] rounded-full"
                style={{
                  backgroundColor: accent,
                  width: `${Math.max(0, indicator.width - 12)}px`,
                  transform: `translate3d(${indicator.left + 6}px, 0, 0)`,
                  transition:
                    'transform 280ms cubic-bezier(0.22, 1, 0.36, 1), width 280ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
            )}
          </div>
        </div>
      </nav>

      {/* Stories Strip, Search & Service Charge Notice */}
      <div ref={menuAnchorRef} className="mx-auto w-full max-w-6xl px-4 pt-5 sm:px-6 lg:px-8">
        {stories.length > 0 && (
          <MenuStoriesStrip
            stories={stories}
            lang={menuLang}
            accentColor={accent}
            textColor={text}
            surfaceColor={surface}
            onJumpToCategory={(catId) => selectTab(catId)}
          />
        )}

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search
              className={`pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 ${
                isRtl ? 'right-3' : 'left-3'
              }`}
              style={{ color: subtleText }}
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.controls.searchPlaceholder}
              className="min-h-[42px] w-full border pr-9 pl-9 text-sm sm:backdrop-blur-md transition-colors duration-150 focus:outline-none"
              style={{
                borderRadius: cardRadius,
                borderColor: searchQuery ? hexToRgba(accent, 0.6) : borderCol,
                backgroundColor: cardBgGlass,
                color: text,
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={t.controls.clearSearch}
                className={`absolute top-1/2 -translate-y-1/2 cursor-pointer p-1 transition-opacity hover:opacity-80 ${
                  isRtl ? 'left-2' : 'right-2'
                }`}
                style={{ color: mutedText }}
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {serviceChargeText && (
              <span
                className="text-xs font-medium tabular-nums whitespace-nowrap"
                style={{ color: accent }}
              >
                {serviceChargeText}
              </span>
            )}
            <span
              className="text-xs tabular-nums whitespace-nowrap"
              style={{ color: subtleText }}
            >
              {t.controls.itemsCount(totalVisible)}
            </span>
          </div>
        </div>
      </div>

      {/* Smooth Slide & Touch-Swipe Menu Content Stage */}
      <main
        className="mx-auto w-full max-w-6xl flex-1 overflow-x-clip px-4 py-6 sm:px-6 lg:px-8"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
      >
        <div
          style={{
            transform: dragOffset !== 0 ? `translate3d(${dragOffset}px, 0, 0)` : undefined,
            transition: isDragging
              ? 'none'
              : 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)',
            willChange: isDragging ? 'transform' : undefined,
          }}
        >
          <div
            key={`stage-${activeFolderId}-${menuLang}-${transitionSeq}`}
            className={stageMotionClass}
          >
            {/* Curated Featured Dishes Rail (only on "All" view without active search) */}
            {featuredItems.length > 0 && activeFolderId === 'all' && !normalizedQuery && (
              <section className="mb-10">
                <div
                  className="mb-3.5 flex items-center justify-between border-b pb-2"
                  style={{ borderColor: borderCol }}
                >
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4" style={{ color: accent }} aria-hidden="true" />
                    <h2
                      className="text-2xl font-semibold"
                      style={{ fontFamily: headingFontStack, color: text }}
                    >
                      {t.featuredSectionTitle}
                    </h2>
                  </div>
                  <span className="text-xs tabular-nums" style={{ color: subtleText }}>
                    {featuredItems.length}
                  </span>
                </div>
                <div className="no-scrollbar flex gap-3.5 overflow-x-auto pb-2">
                  {featuredItems.map((item) => {
                    const imgSrc = resolveImage(item);
                    const broken = failedImages[item.id];
                    const badgeLabel = getFeaturedBadgeLabel(item);
                    const itemTitle = pickLocalized(item.name, menuLang);
                    return (
                      <button
                        key={`feat-${item.id}`}
                        type="button"
                        onClick={() => openItemDetail(item)}
                        className="group relative flex w-[228px] shrink-0 cursor-pointer flex-col overflow-hidden border text-start sm:backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.99]"
                        style={{
                          borderRadius: cardRadius,
                          borderColor: hexToRgba(accent, 0.38),
                          backgroundColor: cardBgGlass,
                          boxShadow: cardShadow,
                        }}
                      >
                        <SeasonalCardFrame themeId={activeSeasonalTheme} isLight={isLightMenu} compact />
                        <div
                          className="relative aspect-[16/10] w-full overflow-hidden"
                          style={{ backgroundColor: imgFallbackBg }}
                        >
                          {!broken && imgSrc ? (
                            <img
                              src={imgSrc}
                              alt={itemTitle}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                              }
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                            />
                          ) : (
                            <div
                              className="flex h-full w-full items-center justify-center"
                              style={{ color: subtleText }}
                            >
                              <Utensils className="h-6 w-6" aria-hidden="true" />
                            </div>
                          )}
                          {badgeLabel && (
                            <span
                              className={`absolute top-2 px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase shadow ${
                                isRtl ? 'right-2' : 'left-2'
                              }`}
                              style={{
                                borderRadius: cardRadius,
                                backgroundColor: accent,
                                color: btnTextOnAccent,
                              }}
                            >
                              {badgeLabel}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-1 flex-col justify-between p-3">
                          <h3
                            className="line-clamp-1 text-sm font-semibold"
                            style={{ fontFamily: headingFontStack, color: text }}
                          >
                            {itemTitle}
                          </h3>
                          <span
                            className="mt-2 font-mono text-sm font-semibold tabular-nums"
                            style={{ color: accent }}
                          >
                            {formatItemPrice(item.price, item.hasSizes, item.sizes)}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {groupedSections.length === 0 ? (
              <div
                className="border py-16 text-center backdrop-blur-xl"
                style={{
                  borderRadius: cardRadius,
                  borderColor: borderCol,
                  backgroundColor: cardBgGlass,
                  boxShadow: cardShadow,
                }}
              >
                <p className="text-base font-medium" style={{ color: text }}>
                  {t.controls.emptyTitle}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    selectTab('all');
                    setSearchQuery('');
                  }}
                  className="mt-4 cursor-pointer px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: accent,
                    color: btnTextOnAccent,
                    borderRadius: cardRadius,
                  }}
                >
                  {t.controls.resetFilters}
                </button>
              </div>
            ) : (
              <div className="space-y-12">
                {groupedSections.map(({ category, items: sectionItems }) => (
                  <section key={category.id} className="menu-section-cv">
                    <div
                      className="mb-4 flex items-baseline justify-between border-b pb-2.5"
                      style={{ borderColor: borderCol }}
                    >
                      <h2
                        className="text-3xl font-semibold"
                        style={{
                          fontFamily: headingFontStack,
                          color: text,
                        }}
                      >
                        {pickLocalized(category.name, menuLang)}
                      </h2>
                      <span
                        className="text-xs tabular-nums"
                        style={{ color: subtleText }}
                      >
                        {sectionItems.length}
                      </span>
                    </div>

                    {design.layoutMode === 'grid' ? (
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {sectionItems.map((item, idx) => {
                          const imgSrc = resolveImage(item);
                          const broken = failedImages[item.id];
                          const hasItemSizes = Boolean(
                            item.hasSizes && item.sizes && item.sizes.length > 0,
                          );
                          const itemTitle = pickLocalized(item.name, menuLang);
                          const itemDesc = pickLocalized(item.description, menuLang);
                          const badgeLabel = getFeaturedBadgeLabel(item);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => openItemDetail(item)}
                              className="menu-stagger-item group relative flex cursor-pointer flex-col overflow-hidden border text-start sm:backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.99]"
                              style={{
                                borderRadius: cardRadius,
                                borderColor: item.featured ? hexToRgba(accent, 0.45) : borderCol,
                                backgroundColor: cardBgGlass,
                                boxShadow: cardShadow,
                                animationDelay: `${Math.min(idx, 6) * 26}ms`,
                              }}
                            >
                              <SeasonalCardFrame themeId={activeSeasonalTheme} isLight={isLightMenu} />
                              <div
                                className="relative aspect-[4/3] w-full overflow-hidden"
                                style={{ backgroundColor: imgFallbackBg }}
                              >
                                {!broken && imgSrc ? (
                                  <img
                                    src={imgSrc}
                                    alt={itemTitle}
                                    loading="lazy"
                                    decoding="async"
                                    referrerPolicy="no-referrer"
                                    onError={() =>
                                      setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                                    }
                                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                                  />
                                ) : (
                                  <div
                                    className="flex h-full w-full items-center justify-center"
                                    style={{ color: subtleText }}
                                  >
                                    <Utensils className="h-7 w-7" aria-hidden="true" />
                                  </div>
                                )}
                                {badgeLabel && (
                                  <span
                                    className={`absolute top-2.5 px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase shadow ${
                                      isRtl ? 'right-2.5' : 'left-2.5'
                                    }`}
                                    style={{
                                      borderRadius: cardRadius,
                                      backgroundColor: accent,
                                      color: btnTextOnAccent,
                                    }}
                                  >
                                    {badgeLabel}
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-1 flex-col justify-between p-4">
                                <div>
                                  <h3
                                    className="text-base font-semibold leading-snug"
                                    style={{
                                      fontFamily: headingFontStack,
                                      color: text,
                                    }}
                                  >
                                    {itemTitle}
                                  </h3>
                                  {design.showIngredients && itemDesc && (
                                    <p
                                      className="mt-1 line-clamp-2 text-xs leading-relaxed"
                                      style={{ color: mutedText }}
                                    >
                                      {itemDesc}
                                    </p>
                                  )}
                                </div>

                                <div className="mt-3 flex items-baseline justify-between gap-2 pt-2">
                                  <span
                                    className="text-xs tabular-nums"
                                    style={{ color: subtleText }}
                                  >
                                    {hasItemSizes
                                      ? sizeCopy.sizeCount(item.sizes!.length)
                                      : item.portion ?? ''}
                                  </span>
                                  <span
                                    className="font-mono text-base font-semibold tabular-nums"
                                    style={{ color: accent }}
                                  >
                                    {formatItemPrice(item.price, item.hasSizes, item.sizes)}
                                  </span>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ) : design.layoutMode === 'editorial' ? (
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        {sectionItems.map((item, idx) => {
                          const imgSrc = resolveImage(item);
                          const broken = failedImages[item.id];
                          const hasItemSizes = Boolean(
                            item.hasSizes && item.sizes && item.sizes.length > 0,
                          );
                          const itemTitle = pickLocalized(item.name, menuLang);
                          const itemDesc = pickLocalized(item.description, menuLang);
                          const badgeLabel = getFeaturedBadgeLabel(item);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => openItemDetail(item)}
                              className="menu-stagger-item group relative flex cursor-pointer items-center gap-4 overflow-hidden border p-4 text-start sm:backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.99]"
                              style={{
                                borderRadius: cardRadius,
                                borderColor: item.featured ? hexToRgba(accent, 0.45) : borderCol,
                                backgroundColor: cardBgGlass,
                                boxShadow: cardShadow,
                                animationDelay: `${Math.min(idx, 6) * 26}ms`,
                              }}
                            >
                              <SeasonalCardFrame themeId={activeSeasonalTheme} isLight={isLightMenu} />
                              <div className="min-w-0 flex-1">
                                {badgeLabel && (
                                  <span
                                    className="mb-1 inline-block text-[10px] font-bold tracking-wider uppercase"
                                    style={{ color: accent }}
                                  >
                                    ★ {badgeLabel}
                                  </span>
                                )}
                                <h3
                                  className="text-lg font-semibold leading-snug"
                                  style={{
                                    fontFamily: headingFontStack,
                                    color: text,
                                  }}
                                >
                                  {itemTitle}
                                </h3>
                                {design.showIngredients && itemDesc && (
                                  <p
                                    className="mt-1 line-clamp-2 text-xs leading-relaxed"
                                    style={{ color: mutedText }}
                                  >
                                    {itemDesc}
                                  </p>
                                )}
                                <p
                                  className="mt-2 font-mono text-sm font-semibold tabular-nums"
                                  style={{ color: accent }}
                                >
                                  {formatItemPrice(item.price, item.hasSizes, item.sizes)}
                                  {hasItemSizes ? (
                                    <span
                                      className="ms-2 font-sans text-xs font-normal tabular-nums"
                                      style={{ color: subtleText }}
                                    >
                                      · {sizeCopy.sizeCount(item.sizes!.length)}
                                    </span>
                                  ) : item.portion ? (
                                    <span
                                      className="ms-2 font-sans text-xs font-normal"
                                      style={{ color: subtleText }}
                                    >
                                      · {item.portion}
                                    </span>
                                  ) : null}
                                </p>
                              </div>

                              <div
                                className="h-20 w-24 shrink-0 overflow-hidden"
                                style={{
                                  borderRadius: cardRadius,
                                  backgroundColor: imgFallbackBg,
                                }}
                              >
                                {!broken && imgSrc ? (
                                  <img
                                    src={imgSrc}
                                    alt={itemTitle}
                                    loading="lazy"
                                    decoding="async"
                                    referrerPolicy="no-referrer"
                                    onError={() =>
                                      setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                                    }
                                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.05]"
                                  />
                                ) : (
                                  <div
                                    className="flex h-full w-full items-center justify-center"
                                    style={{ color: subtleText }}
                                  >
                                    <Utensils className="h-6 w-6" aria-hidden="true" />
                                  </div>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div
                        className="relative overflow-hidden border px-4 sm:backdrop-blur-md sm:px-5"
                        style={{
                          borderRadius: cardRadius,
                          borderColor: borderCol,
                          backgroundColor: cardBgGlass,
                          boxShadow: cardShadow,
                        }}
                      >
                        <SeasonalCardFrame themeId={activeSeasonalTheme} isLight={isLightMenu} />
                        {sectionItems.map((item, idx) => {
                          const hasItemSizes = Boolean(
                            item.hasSizes && item.sizes && item.sizes.length > 0,
                          );
                          const itemTitle = pickLocalized(item.name, menuLang);
                          const itemDesc = pickLocalized(item.description, menuLang);
                          const badgeLabel = getFeaturedBadgeLabel(item);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => openItemDetail(item)}
                              className="menu-stagger-item flex w-full cursor-pointer items-baseline justify-between gap-4 border-b py-3.5 text-start transition-opacity duration-150 last:border-b-0 hover:opacity-85"
                              style={{
                                borderColor: borderCol,
                                animationDelay: `${Math.min(idx, 8) * 20}ms`,
                              }}
                            >
                              <div className="min-w-0 flex-1">
                                <h3
                                  className="text-base font-semibold"
                                  style={{
                                    fontFamily: headingFontStack,
                                    color: text,
                                  }}
                                >
                                  {itemTitle}
                                  {badgeLabel && (
                                    <span
                                      className="ms-2 font-sans text-[10px] font-bold tracking-wider uppercase"
                                      style={{ color: accent }}
                                    >
                                      ★ {badgeLabel}
                                    </span>
                                  )}
                                  {hasItemSizes ? (
                                    <span
                                      className="ms-2 font-sans text-xs font-normal tabular-nums"
                                      style={{ color: subtleText }}
                                    >
                                      · {sizeCopy.sizeCount(item.sizes!.length)}
                                    </span>
                                  ) : item.portion ? (
                                    <span
                                      className="ms-2 font-sans text-xs font-normal"
                                      style={{ color: subtleText }}
                                    >
                                      · {item.portion}
                                    </span>
                                  ) : null}
                                </h3>
                                {design.showIngredients && itemDesc && (
                                  <p
                                    className="mt-0.5 line-clamp-1 text-xs"
                                    style={{ color: mutedText }}
                                  >
                                    {itemDesc}
                                  </p>
                                )}
                              </div>
                              <span
                                className="shrink-0 font-mono text-base font-semibold tabular-nums"
                                style={{ color: accent }}
                              >
                                {formatItemPrice(item.price, item.hasSizes, item.sizes)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </section>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Palette-Matched Frosted Footer */}
      <footer
        className="mt-12 border-t sm:backdrop-blur-md"
        style={{
          backgroundColor: headerBgGlass,
          borderColor: borderCol,
        }}
      >
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div
            className="flex flex-wrap items-center gap-x-5 gap-y-2"
            style={{ color: mutedText }}
          >
            {restaurant.address && (
              <a
                href={buildGoogleMapsUrl(restaurant.address)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${restaurant.address} — ${t.footer.openInMaps}`}
                title={t.footer.openInMaps}
                className="inline-flex items-center gap-1.5 transition-opacity hover:opacity-80 hover:underline"
              >
                <MapPin className="h-3.5 w-3.5 shrink-0" style={{ color: accent }} aria-hidden="true" />
                <span>{restaurant.address}</span>
              </a>
            )}
            {restaurant.hours && (
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Clock className="h-3.5 w-3.5" style={{ color: accent }} aria-hidden="true" />
                {restaurant.hours}
              </span>
            )}
            {restaurant.phone && (
              <a
                href={`tel:${restaurant.phone.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-1.5 tabular-nums transition-opacity hover:opacity-80 hover:underline"
              >
                <Phone className="h-3.5 w-3.5" style={{ color: accent }} aria-hidden="true" />
                {restaurant.phone}
              </a>
            )}
            {restaurant.instagram && (
              <span className="inline-flex items-center gap-1.5">
                <Instagram className="h-3.5 w-3.5" style={{ color: accent }} aria-hidden="true" />
                {restaurant.instagram}
              </span>
            )}
            {serviceChargeText && (
              <span className="inline-flex items-center gap-1.5 font-medium tabular-nums" style={{ color: accent }}>
                {serviceChargeText}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setRatingOpen(true)}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 border px-3 text-xs font-semibold transition-opacity hover:opacity-85 whitespace-nowrap"
              style={{
                borderRadius: cardRadius,
                borderColor: hexToRgba(accent, 0.45),
                backgroundColor: hexToRgba(accent, isLightMenu ? 0.12 : 0.14),
                color: text,
              }}
            >
              <Star className="h-3.5 w-3.5" style={{ color: accent, fill: accent }} aria-hidden="true" />
              <span>{t.rating.triggerBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                window.location.assign('/');
              }}
              className="inline-flex w-fit cursor-pointer items-center gap-1.5 text-[11px] transition-opacity hover:opacity-85 whitespace-nowrap"
              style={{ color: subtleText }}
            >
              {t.footer.poweredByPrefix && <span>{t.footer.poweredByPrefix}</span>}
              <QrinovaLogo
                variant="footer"
                wordmarkClassName={isLightMenu ? 'text-[#181512]' : 'text-[#F8F5EF]'}
              />
              {t.footer.poweredBySuffix && <span>{t.footer.poweredBySuffix}</span>}
            </button>
          </div>
        </div>
      </footer>

      {/* Palette-Matched Animated Dish Modal */}
      {selectedItem && (
        <div
          role="dialog"
          aria-modal="true"
          dir={isRtl ? 'rtl' : 'ltr'}
          className="modal-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-md sm:p-6"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="modal-sheet-in relative w-full max-w-md overflow-hidden border shadow-[0_32px_90px_-20px_rgba(0,0,0,0.65)] backdrop-blur-2xl"
            style={{
              borderRadius: cardRadius,
              borderColor: borderCol,
              backgroundColor: modalBgGlass,
              color: text,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedItem(null)}
              aria-label={t.detail.close}
              className={`absolute top-3 z-10 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border backdrop-blur-md transition-opacity hover:opacity-85 ${
                isRtl ? 'left-3' : 'right-3'
              }`}
              style={{
                borderColor: borderCol,
                backgroundColor: hexToRgba(surface, 0.9),
                color: text,
              }}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <div
              className="relative aspect-[4/3] w-full overflow-hidden"
              style={{ backgroundColor: imgFallbackBg }}
            >
              {resolveImage(selectedItem) && !failedImages[selectedItem.id] ? (
                <img
                  src={resolveImage(selectedItem)}
                  alt={pickLocalized(selectedItem.name, menuLang)}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedImages((prev) => ({ ...prev, [selectedItem.id]: true }))
                  }
                  className="h-full w-full object-cover"
                />
              ) : (
                <div
                  className="flex h-full w-full items-center justify-center"
                  style={{ color: subtleText }}
                >
                  <Utensils className="h-10 w-10" aria-hidden="true" />
                </div>
              )}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background: `linear-gradient(to top, ${modalBgGlass}, transparent 52%)`,
                }}
              />
            </div>

            <div className="p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs tracking-wide" style={{ color: subtleText }}>
                  {selectedCategoryName}
                </p>
                {getFeaturedBadgeLabel(selectedItem) && (
                  <span
                    className="px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase"
                    style={{
                      borderRadius: cardRadius,
                      backgroundColor: accent,
                      color: btnTextOnAccent,
                    }}
                  >
                    {getFeaturedBadgeLabel(selectedItem)}
                  </span>
                )}
              </div>
              <h3
                className="mt-1 text-3xl font-semibold leading-tight"
                style={{
                  fontFamily: headingFontStack,
                  color: text,
                }}
              >
                {pickLocalized(selectedItem.name, menuLang)}
              </h3>
              {pickLocalized(selectedItem.description, menuLang) && (
                <p
                  className="mt-2.5 text-sm leading-relaxed"
                  style={{ color: mutedText }}
                >
                  {pickLocalized(selectedItem.description, menuLang)}
                </p>
              )}
              {selectedItem.hasSizes && selectedItem.sizes && selectedItem.sizes.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-medium" style={{ color: subtleText }}>
                    {sizeCopy.chooseSize}
                  </p>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {selectedItem.sizes.map((size) => {
                      const active = (selectedSizeId || selectedItem.sizes![0].id) === size.id;
                      return (
                        <button
                          key={size.id}
                          type="button"
                          onClick={() => setSelectedSizeId(size.id)}
                          className="flex min-h-[42px] cursor-pointer items-center justify-between gap-2 border px-3 py-2 text-start text-xs font-medium transition-all duration-150"
                          style={{
                            borderRadius: cardRadius,
                            borderColor: active ? accent : borderCol,
                            backgroundColor: active
                              ? hexToRgba(accent, isLightMenu ? 0.14 : 0.16)
                              : hexToRgba(bg, isLightMenu ? 0.5 : 0.6),
                            color: text,
                          }}
                        >
                          <span className="truncate">{pickLocalized(size.name, menuLang)}</span>
                          <span
                            className="shrink-0 font-mono font-semibold tabular-nums"
                            style={{ color: active ? accent : mutedText }}
                          >
                            {formatPrice(size.price)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div
                className="mt-5 flex items-baseline justify-between border-t pt-4"
                style={{ borderColor: borderCol }}
              >
                {(() => {
                  const hasItemSizes = Boolean(
                    selectedItem.hasSizes && selectedItem.sizes && selectedItem.sizes.length > 0,
                  );
                  const activeSize = hasItemSizes
                    ? selectedItem.sizes!.find((s) => s.id === selectedSizeId) ??
                      selectedItem.sizes![0]
                    : null;
                  return (
                    <>
                      <div className="flex flex-col">
                        <span className="text-xs" style={{ color: subtleText }}>
                          {activeSize
                            ? `${t.detail.portion}: ${pickLocalized(activeSize.name, menuLang)}`
                            : selectedItem.portion
                              ? `${t.detail.portion}: ${selectedItem.portion}`
                              : t.detail.price}
                        </span>
                        {serviceChargeText && (
                          <span className="mt-0.5 text-[11px] tabular-nums" style={{ color: mutedText }}>
                            {serviceChargeText}
                          </span>
                        )}
                      </div>
                      <span
                        key={activeSize?.id ?? 'base-price'}
                        className="menu-fade-reveal font-mono text-2xl font-semibold tabular-nums"
                        style={{ color: accent }}
                      >
                        {formatPrice(activeSize ? activeSize.price : selectedItem.price)}
                      </span>
                    </>
                  );
                })()}
              </div>

              {restaurant.aiAssistantEnabled !== false && (
                <button
                  type="button"
                  onClick={() => {
                    handleAddOrderItem(
                      selectedItem,
                      selectedItem.hasSizes ? selectedSizeId || selectedItem.sizes?.[0]?.id : undefined,
                    );
                  }}
                  className="mt-4 flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-transform active:scale-[0.98]"
                  style={{
                    backgroundColor: accent,
                    color: btnTextOnAccent,
                  }}
                >
                  {orderEntries.some((e) => e.itemId === selectedItem.id) ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {menuLang === 'ru'
                          ? `Добавить ещё в список (${orderEntries.filter((e) => e.itemId === selectedItem.id).reduce((s, e) => s + e.quantity, 0)})`
                          : menuLang === 'en'
                            ? `Add another to Waiter List (${orderEntries.filter((e) => e.itemId === selectedItem.id).reduce((s, e) => s + e.quantity, 0)})`
                            : menuLang === 'ar'
                              ? `أضف المزيد للقائمة (${orderEntries.filter((e) => e.itemId === selectedItem.id).reduce((s, e) => s + e.quantity, 0)})`
                              : `Sifariş siyahısına daha 1 əlavə et (${orderEntries.filter((e) => e.itemId === selectedItem.id).reduce((s, e) => s + e.quantity, 0)})`}
                      </span>
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {menuLang === 'ru'
                          ? 'Добавить в список для официанта'
                          : menuLang === 'en'
                            ? 'Add to Waiter List'
                            : menuLang === 'ar'
                              ? 'أضف إلى قائمة النادل'
                              : 'Sifariş siyahısına əlavə et'}
                      </span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Guest Wi-Fi 1-Tap Copy Sheet */}
      <WifiInfoSheet
        open={wifiOpen}
        onClose={() => setWifiOpen(false)}
        restaurantName={restaurant.name}
        wifiName={restaurant.wifiName}
        wifiPassword={restaurant.wifiPassword}
        lang={menuLang}
        theme={guestSheetTheme}
      />

      {/* Live 7-Day Working Hours Sheet */}
      <WorkingHoursSheet
        open={hoursOpen}
        onClose={() => setHoursOpen(false)}
        restaurantName={restaurant.name}
        weeklyHours={restaurant.weeklyHours}
        legacyHours={restaurant.hours}
        lang={menuLang}
        theme={guestSheetTheme}
      />

      {/* Qrinova AI Ordering Assistant + Waiter List */}
      {restaurant.aiAssistantEnabled !== false && (
        <QrinovaAssistantDrawer
          restaurantId={restaurant.id}
          restaurantName={restaurant.name}
          items={items}
          serviceChargePercent={serviceChargePercent}
          tableNumber={tableNumber}
          lang={menuLang}
          seasonalTheme={activeSeasonalTheme}
          theme={guestSheetTheme}
          open={assistantOpen}
          initialTab={assistantTab}
          orderEntries={orderEntries}
          onOpenChange={(nextOpen, tab) => {
            if (tab) setAssistantTab(tab);
            setAssistantOpen(nextOpen);
          }}
          onAddOrderItem={handleAddOrderItem}
          onUpdateOrderQty={handleUpdateOrderQty}
          onClearOrder={handleClearOrder}
        />
      )}

      {/* Optional Campaign Pop-up */}
      <MenuCampaignPopup
        restaurantId={restaurant.id}
        popup={restaurant.campaignPopup}
        lang={menuLang}
        accentColor={accent}
        onJumpToCategory={(catId) => selectTab(catId)}
      />

      {/* Smart 1-5★ Rating & Review Modal */}
      <SmartRatingModal
        open={ratingOpen}
        restaurantId={restaurant.id}
        restaurantName={restaurant.name}
        googleMapsUrl={effectiveGoogleMapsUrl}
        initialTable={tableNumber}
        lang={menuLang}
        accentColor={accent}
        onClose={() => setRatingOpen(false)}
      />

      {/* QR Modal */}
      <QrModal
        open={qrOpen}
        lang={menuLang}
        t={t}
        initialTable={tableNumber}
        restaurant={qrMeta}
        onClose={() => setQrOpen(false)}
      />
    </div>
  );
}
