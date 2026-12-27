import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { signOut, type User } from 'firebase/auth';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Palette,
  QrCode,
  Settings,
  Sparkles,
  Star,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import { auth, SUPER_ADMIN_EMAIL } from '../../lib/firebase';
import type { RestaurantSession } from '../../lib/restaurantSession';
import {
  verifySuperAdminBearerSession,
  type SuperAdminSession,
} from '../../lib/superAdminSession';
import {
  checkIsAdminDoc,
  getRestaurantById,
  isReservedSlug,
  isSlugAvailable,
  listAnalyticsMetrics,
  listCategories,
  listCustomerReviews,
  listItems,
  listStories,
  seedStarterMenu,
  updateRestaurantProfile,
  verifyRestaurantSession,
} from '../../lib/firestoreService';
import { ACCENT_PRESETS } from '../../lib/gallery';
import {
  extractLogoPalette,
  isFactoryDefaultDesign,
  type GeneratedLogoPalette,
} from '../../lib/logoPalette';
import {
  buildRestaurantBackdropItems,
  type BackdropMenuCard,
} from '../../lib/menuImageMatcher';
import {
  buildPublicMenuUrl,
  isPrivatePreviewUrl,
  normalizeOriginInput,
  saveCustomOrigin,
  subscribePublicOriginChange,
} from '../../lib/publicLinks';
import {
  formatShortDate,
  isRestaurantSessionExpired,
  timestampToDate,
} from '../../lib/sessionDuration';
import { useLanguage } from '../../lib/LanguageContext';
import { ADMIN_TRANSLATIONS } from '../../data/adminTranslations';
import { TRANSLATIONS } from '../../data/translations';
import type { Language } from '../../types/menu';
import {
  slugify,
  type AnalyticsMetricDoc,
  type CategoryDoc,
  type CustomerReviewDoc,
  type ItemDoc,
  type RestaurantDoc,
  type RestaurantTheme,
  type StoryDoc,
} from '../../types/saas';
import { MenuExplorer } from './MenuExplorer';
import { MenuImportPanel } from './MenuImportPanel';
import { MenuDesignStudio } from './MenuDesignStudio';
import { RestaurantSettings } from './RestaurantSettings';
import { CampaignsAndStoriesPanel } from './CampaignsAndStoriesPanel';
import { ReviewsPanel } from './ReviewsPanel';
import { AnalyticsPanel } from './AnalyticsPanel';
import { SuperAdminPanel } from './SuperAdminPanel';
import { QrModal } from '../QrModal';
import { QrinovaLogo } from '../QrinovaLogo';

type AdminTab =
  | 'overview'
  | 'explorer'
  | 'campaigns'
  | 'reviews'
  | 'analytics'
  | 'import'
  | 'design'
  | 'settings'
  | 'qr'
  | 'superadmin';

interface AdminDashboardProps {
  user: User | null;
  session: RestaurantSession | null;
  superAdminSession: SuperAdminSession | null;
  onRestaurantLogout: () => void;
  onSuperAdminLogout: () => void;
  onSuperAdminSessionUpdate?: (next: SuperAdminSession) => void;
  onSessionExpired: (reason?: 'expired' | 'invalid') => void;
  onNavigate: (path: string) => void;
  onBackdropSync?: (accentColor: string, items?: BackdropMenuCard[]) => void;
}

export function AdminDashboard({
  user,
  session,
  superAdminSession,
  onRestaurantLogout,
  onSuperAdminLogout,
  onSuperAdminSessionUpdate,
  onSessionExpired,
  onNavigate,
  onBackdropSync,
}: AdminDashboardProps) {
  const { lang, setLang } = useLanguage();
  const t = ADMIN_TRANSLATIONS[lang].dashboard;
  const commonT = ADMIN_TRANSLATIONS[lang].common;

  const [isGoogleAdmin, setIsGoogleAdmin] = useState(
    Boolean(user?.emailVerified && user?.email === SUPER_ADMIN_EMAIL),
  );
  const [isSuperAdmin, setIsSuperAdmin] = useState(
    Boolean(superAdminSession || (user?.emailVerified && user?.email === SUPER_ADMIN_EMAIL)),
  );
  const [loading, setLoading] = useState(true);
  const [restaurant, setRestaurant] = useState<RestaurantDoc | null>(null);
  const [categories, setCategories] = useState<CategoryDoc[]>([]);
  const [items, setItems] = useState<ItemDoc[]>([]);
  const [stories, setStories] = useState<StoryDoc[]>([]);
  const [reviews, setReviews] = useState<CustomerReviewDoc[]>([]);
  const [analyticsMetrics, setAnalyticsMetrics] = useState<AnalyticsMetricDoc[]>([]);
  const [tab, setTab] = useState<AdminTab>(session ? 'overview' : 'superadmin');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [seedStatus, setSeedStatus] = useState<'success' | 'error' | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);
  const [adminLogoPalette, setAdminLogoPalette] = useState<GeneratedLogoPalette | null>(null);
  const [originTick, setOriginTick] = useState(0);
  const [inlineQrUrl, setInlineQrUrl] = useState('');
  const [quickDomainInput, setQuickDomainInput] = useState('');

  useEffect(() => subscribePublicOriginChange(() => setOriginTick((n) => n + 1)), []);

  const buildLocalMenuPath = useCallback(
    (targetSlug: string) => {
      const clean = encodeURIComponent(targetSlug.trim().toLowerCase());
      return lang === 'az' ? `/menu/${clean}` : `/menu/${clean}?lang=${lang}`;
    },
    [lang],
  );

  const currentPublicLink = useMemo(() => {
    void originTick;
    if (!restaurant) return '';
    return buildPublicMenuUrl(restaurant.slug);
  }, [restaurant, originTick]);

  const currentPublicLinkIsPreview = useMemo(
    () => (currentPublicLink ? isPrivatePreviewUrl(currentPublicLink) : false),
    [currentPublicLink],
  );

  useEffect(() => {
    if (tab !== 'qr' || !currentPublicLink) return;
    let cancelled = false;
    QRCode.toDataURL(currentPublicLink, {
      errorCorrectionLevel: 'M',
      margin: 4,
      width: 560,
      color: { dark: '#000000', light: '#FFFFFF' },
    })
      .then((url) => {
        if (!cancelled) setInlineQrUrl(url);
      })
      .catch(() => {
        if (!cancelled) setInlineQrUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [tab, currentPublicLink]);

  // First-login quick setup state
  const [setupName, setSetupName] = useState('');
  const [setupSlug, setSetupSlug] = useState('');
  const [setupTheme, setSetupTheme] = useState<RestaurantTheme>('dark');
  const [setupAccent, setSetupAccent] = useState('#C9A46B');
  const [setupSaving, setSetupSaving] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);

  const loadWorkspace = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const adminByDoc =
        user && user.emailVerified ? await checkIsAdminDoc(user.uid) : false;
      const googleAdminFlag = Boolean(
        user?.emailVerified && (user.email === SUPER_ADMIN_EMAIL || adminByDoc),
      );
      setIsGoogleAdmin(googleAdminFlag);

      let passwordAdminValid = false;
      if (superAdminSession) {
        passwordAdminValid = await verifySuperAdminBearerSession(superAdminSession.bearerToken);
        if (!passwordAdminValid) {
          onSuperAdminLogout();
          return;
        }
      }

      const superFlag = googleAdminFlag || passwordAdminValid;
      setIsSuperAdmin(superFlag);

      if (session) {
        let rest: RestaurantDoc | null = null;
        let sessionValid = true;
        try {
          const [loadedRest, verified] = await Promise.all([
            getRestaurantById(session.restaurantId),
            superFlag
              ? Promise.resolve(true)
              : verifyRestaurantSession(session.restaurantId, session.sessionKey),
          ]);
          rest = loadedRest;
          sessionValid = verified;
        } catch {
          rest = null;
        }
        if (!rest || !rest.active) {
          onRestaurantLogout();
          return;
        }
        if (!superFlag && isRestaurantSessionExpired(rest)) {
          onSessionExpired('expired');
          return;
        }
        if (!superFlag && !sessionValid) {
          onSessionExpired('invalid');
          return;
        }
        setRestaurant(rest);
        setSetupName(rest.name);
        setSetupSlug(rest.slug);
        setSetupTheme(rest.theme);
        setSetupAccent(rest.accentColor || '#C9A46B');

        const [cats, its, sts, revs, metrics] = await Promise.all([
          listCategories(rest.id),
          listItems(rest.id),
          listStories(rest.id).catch(() => [] as StoryDoc[]),
          listCustomerReviews(rest.id).catch(() => [] as CustomerReviewDoc[]),
          listAnalyticsMetrics(rest.id).catch(() => [] as AnalyticsMetricDoc[]),
        ]);
        setCategories(cats);
        setItems(its);
        setStories(sts);
        setReviews(revs);
        setAnalyticsMetrics(metrics);
      } else {
        setRestaurant(null);
        setCategories([]);
        setItems([]);
        setStories([]);
        setReviews([]);
        setAnalyticsMetrics([]);
        if (superFlag) {
          setTab('superadmin');
        }
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [user, session, superAdminSession, onRestaurantLogout, onSuperAdminLogout, onSessionExpired]);

  useEffect(() => {
    void loadWorkspace(false);
  }, [loadWorkspace]);

  const restaurantBackdropItems = useMemo(() => {
    if (!restaurant || tab === 'superadmin') return undefined;
    const cards = buildRestaurantBackdropItems({
      categories,
      items,
      coverUrl: restaurant.coverUrl,
    });
    return cards.length > 0 ? cards : undefined;
  }, [restaurant, tab, categories, items]);

  useEffect(() => {
    const logoSrc = restaurant?.logoUrl?.trim();
    if (!restaurant || !logoSrc || !isFactoryDefaultDesign(restaurant.designConfig)) {
      setAdminLogoPalette(null);
      return;
    }
    let cancelled = false;
    extractLogoPalette(logoSrc).then((res) => {
      if (!cancelled) setAdminLogoPalette(res ? res.recommended : null);
    });
    return () => {
      cancelled = true;
    };
  }, [restaurant]);

  useEffect(() => {
    if (!onBackdropSync) return;
    if (!restaurant || tab === 'superadmin') {
      onBackdropSync('#C9A46B', undefined);
      return;
    }
    const accent =
      adminLogoPalette?.accentColor ||
      restaurant.designConfig?.accentColor ||
      restaurant.accentColor ||
      '#C9A46B';
    onBackdropSync(accent, restaurantBackdropItems);
  }, [restaurant, tab, restaurantBackdropItems, adminLogoPalette, onBackdropSync]);

  const subfolderCount = useMemo(
    () => categories.filter((c) => Boolean(c.parentId)).length,
    [categories],
  );

  const availableCount = useMemo(
    () => items.filter((i) => i.available).length,
    [items],
  );

  const handleCompleteSetup = async (e: FormEvent) => {
    e.preventDefault();
    if (!restaurant) return;
    setSetupError(null);
    const cleanSlug = slugify(setupSlug || setupName);
    if (!setupName.trim()) {
      setSetupError(t.setupErrName);
      return;
    }
    if (cleanSlug.length < 2 || isReservedSlug(cleanSlug)) {
      setSetupError(t.setupErrSlug);
      return;
    }
    setSetupSaving(true);
    try {
      if (cleanSlug !== restaurant.slug) {
        const ok = await isSlugAvailable(cleanSlug, restaurant.id);
        if (!ok) {
          setSetupError(t.setupErrSlugTaken(cleanSlug));
          setSetupSaving(false);
          return;
        }
      }
      await updateRestaurantProfile({
        restaurant,
        name: setupName,
        slug: cleanSlug,
        theme: setupTheme,
        accentColor: setupAccent,
        logoUrl: restaurant.logoUrl ?? '',
        coverUrl: restaurant.coverUrl ?? '',
        address: restaurant.address ?? '',
        hours: restaurant.hours ?? '',
        phone: restaurant.phone ?? '',
        instagram: restaurant.instagram ?? '',
        setupCompleted: true,
        sessionKey: session?.sessionKey,
      });
      await loadWorkspace();
    } catch {
      setSetupError(t.setupErrSave);
    } finally {
      setSetupSaving(false);
    }
  };

  const handleSeedSample = async () => {
    if (!restaurant) return;
    setSeeding(true);
    setSeedStatus(null);
    try {
      await seedStarterMenu(restaurant.id, session?.sessionKey);
      await loadWorkspace();
      setSeedStatus('success');
    } catch {
      setSeedStatus('error');
    } finally {
      setSeeding(false);
    }
  };

  const seedMessage =
    seedStatus === 'success'
      ? t.seedSampleSuccess
      : seedStatus === 'error'
        ? t.seedSampleError
        : null;

  const handleSignOut = async () => {
    if (session) {
      onRestaurantLogout();
      return;
    }
    if (superAdminSession) {
      onSuperAdminLogout();
      return;
    }
    if (user) {
      await signOut(auth);
    }
    onNavigate('/login');
  };

  const extraNavLabels = {
    campaigns:
      lang === 'ru' ? 'Истории и акции' : lang === 'en' ? 'Stories & Pop-up' : 'Story və Pop-up',
    reviews:
      lang === 'ru' ? 'Отзывы гостей' : lang === 'en' ? 'Guest Reviews' : 'Rəylər',
    analytics:
      lang === 'ru' ? 'Статистика' : lang === 'en' ? 'Analytics' : 'Statistika',
  };

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard; show: boolean }[] = [
    { id: 'overview', label: t.navOverview, icon: LayoutDashboard, show: Boolean(restaurant) },
    { id: 'explorer', label: t.navExplorer, icon: FolderTree, show: Boolean(restaurant) },
    { id: 'campaigns', label: extraNavLabels.campaigns, icon: Sparkles, show: Boolean(restaurant) },
    { id: 'reviews', label: extraNavLabels.reviews, icon: Star, show: Boolean(restaurant) },
    { id: 'analytics', label: extraNavLabels.analytics, icon: BarChart3, show: Boolean(restaurant) },
    { id: 'import', label: t.navImport, icon: Upload, show: Boolean(restaurant) },
    { id: 'design', label: t.navDesign, icon: Palette, show: Boolean(restaurant) },
    { id: 'settings', label: t.navSettings, icon: Settings, show: Boolean(restaurant) },
    { id: 'qr', label: t.navQr, icon: QrCode, show: Boolean(restaurant) },
    { id: 'superadmin', label: t.navSuperadmin, icon: Building2, show: isSuperAdmin },
  ];

  const activeNav = navItems.filter((n) => n.show);
  const currentTabTitle = activeNav.find((n) => n.id === tab)?.label ?? t.cabinetFallback;

  const sidebarContent = (
    <div className="flex h-full flex-col border-r border-[#2B251F]/90 bg-[#100E0C]/88 text-[#D6CFC5] backdrop-blur-xl">
      <div className="flex h-16 items-center justify-between border-b border-[#2B251F]/90 px-4">
        <div className="flex items-center">
          <QrinovaLogo variant="sidebar" />
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label={commonT.close}
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#A8A095] transition-colors hover:bg-white/6 hover:text-[#F3EFE8] lg:hidden"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {activeNav.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setSidebarOpen(false);
              }}
              className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'border-[#C9A46B]/35 bg-[#C9A46B]/16 text-[#F8F5EF]'
                  : 'border-transparent text-[#A8A095] hover:bg-white/[0.04] hover:text-[#F3EFE8]'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${active ? 'text-[#C9A46B]' : 'text-[#8C8378]'}`}
                aria-hidden="true"
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-[#2B251F]/90 p-4">
        <p className="truncate text-xs font-semibold text-[#F3EFE8]">
          {restaurant?.name ?? t.superAdminLabel}
        </p>
        <p className="truncate text-[11px] text-[#8F867B]">
          {session?.loginName
            ? `${t.loginPrefix} ${session.loginName}`
            : superAdminSession?.loginName
              ? `${t.loginPrefix} ${superAdminSession.loginName}`
              : restaurant?.loginName
                ? `${t.loginPrefix} ${restaurant.loginName}`
                : user?.email ?? ''}
        </p>
        <button
          type="button"
          onClick={handleSignOut}
          className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#332D26] bg-[#1B1815]/90 px-3 py-2 text-xs font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B] hover:text-[#F8F5EF]"
        >
          <LogOut className="h-3.5 w-3.5 text-[#C9A46B]" aria-hidden="true" />
          <span>{t.signOut}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="relative flex min-h-screen bg-transparent text-[#F3EFE8]">
      {/* Desktop Sidebar */}
      <aside className="relative z-20 hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          onClick={() => setSidebarOpen(false)}
        >
          <div className="modal-backdrop-in fixed inset-0 bg-[#060505]/75 backdrop-blur-xs" />
          <div
            className="drawer-slide-in relative z-10 w-64 max-w-[80vw]"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[#2B251F]/90 bg-[#141210]/80 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label={t.openMenuAria}
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#332D26] bg-[#1B1815]/90 text-[#D6CFC5] transition-colors hover:border-[#C9A46B]/55 hover:text-[#F8F5EF] lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <h1 className="truncate text-base font-semibold text-[#F8F5EF]">
              {currentTabTitle}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <div
              className="inline-flex items-center gap-0.5 rounded-lg border border-[#2F2923] bg-[#0F0D0B]/90 p-0.5"
              role="group"
              aria-label="Language"
            >
              {(['az', 'ru', 'en'] as Language[]).map((code) => {
                const active = lang === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLang(code)}
                    className={`cursor-pointer rounded-md px-2 py-1 text-[11px] font-semibold uppercase tracking-wide transition-colors whitespace-nowrap shrink-0 sm:px-2.5 ${
                      active
                        ? 'bg-[#C9A46B] text-[#0E0D0C]'
                        : 'text-[#A8A095] hover:text-[#F3EFE8]'
                    }`}
                  >
                    {code}
                  </button>
                );
              })}
            </div>

            {restaurant && (
              <button
                type="button"
                onClick={() => onNavigate(buildLocalMenuPath(restaurant.slug))}
                className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#332D26] bg-[#1B1815]/90 px-3 text-xs font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B] whitespace-nowrap"
              >
                <span className="hidden sm:inline">{t.viewLiveMenu}</span>
                <ExternalLink className="h-3.5 w-3.5 text-[#C9A46B]" aria-hidden="true" />
              </button>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {loading ? (
            <div className="view-fade-slide flex justify-center py-20">
              <div className="rounded-xl border border-[#C9A46B]/22 bg-[#141210]/82 px-6 py-4 text-sm text-[#D6CFC5] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl">
                {t.loadingData}
              </div>
            </div>
          ) : !restaurant && !isSuperAdmin ? (
            <div className="view-fade-slide mx-auto max-w-md rounded-xl border border-[#C9A46B]/24 bg-[#141210]/84 p-8 text-center shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl">
              <Building2 className="mx-auto h-8 w-8 text-[#C9A46B]" aria-hidden="true" />
              <h2 className="mt-3 text-lg font-semibold text-[#F8F5EF]">{t.noRestaurantTitle}</h2>
              <p className="mt-1.5 text-sm text-[#A8A095]">{t.noRestaurantDesc}</p>
              <button
                type="button"
                onClick={handleSignOut}
                className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#C9A46B] px-4 py-2 text-sm font-semibold text-[#0E0D0C] transition-colors hover:bg-[#D6B581]"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>{t.signOutLong}</span>
              </button>
            </div>
          ) : tab === 'superadmin' && isSuperAdmin && (user || superAdminSession) ? (
            <div key="tab-superadmin" className="view-fade-slide">
              <SuperAdminPanel
                adminUid={user?.uid ?? `superadmin-${superAdminSession?.loginName ?? 'primary'}`}
                isGoogleAdmin={isGoogleAdmin}
                superAdminSession={superAdminSession}
                onSuperAdminSessionUpdate={onSuperAdminSessionUpdate}
                onOpenMenu={(slug) => onNavigate(buildLocalMenuPath(slug))}
              />
            </div>
          ) : restaurant ? (
            <div key={`tab-${tab}`} className="view-fade-slide">
              {/* First-login Onboarding Card */}
              {!restaurant.setupCompleted && (
                <div className="mb-6 rounded-xl border border-[#C9A46B]/26 bg-[#141210]/84 p-5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:p-6">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="text-base font-semibold text-[#F8F5EF]">{t.setupTitle}</h2>
                      <p className="text-xs text-[#A8A095]">{t.setupSubtitle}</p>
                    </div>
                    {categories.length === 0 && (
                      <button
                        type="button"
                        disabled={seeding}
                        onClick={handleSeedSample}
                        className="mt-2 inline-flex min-h-[36px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#332D26] bg-[#1B1815]/90 px-3 text-xs font-semibold text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B] disabled:opacity-60 sm:mt-0 whitespace-nowrap"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-[#C9A46B]" aria-hidden="true" />
                        <span>{seeding ? commonT.loading : t.seedSampleBtn}</span>
                      </button>
                    )}
                  </div>

                  <form
                    onSubmit={handleCompleteSetup}
                    className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
                  >
                    <div>
                      <label className="block text-xs font-medium text-[#D6CFC5]">
                        {t.setupNameLabel}
                      </label>
                      <input
                        type="text"
                        required
                        value={setupName}
                        onChange={(e) => setSetupName(e.target.value)}
                        className="mt-1 min-h-[38px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 text-sm text-[#F5F1EA] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#D6CFC5]">
                        {t.setupSlugLabel}
                      </label>
                      <input
                        type="text"
                        required
                        value={setupSlug}
                        onChange={(e) => setSetupSlug(slugify(e.target.value))}
                        className="mt-1 min-h-[38px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 font-mono text-sm text-[#F5F1EA] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#D6CFC5]">
                        {t.setupThemeLabel}
                      </label>
                      <div className="mt-1 grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSetupTheme('dark')}
                          className={`flex min-h-[38px] cursor-pointer items-center justify-center gap-1 rounded-lg border text-xs font-semibold transition-colors ${
                            setupTheme === 'dark'
                              ? 'border-[#C9A46B] bg-[#C9A46B] text-[#0E0D0C]'
                              : 'border-[#332D26] bg-[#1B1815]/90 text-[#D6CFC5] hover:border-[#C9A46B]/45'
                          }`}
                        >
                          <Moon className="h-3.5 w-3.5" />
                          <span>{commonT.dark}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSetupTheme('light')}
                          className={`flex min-h-[38px] cursor-pointer items-center justify-center gap-1 rounded-lg border text-xs font-semibold transition-colors ${
                            setupTheme === 'light'
                              ? 'border-[#C9A46B] bg-[#C9A46B] text-[#0E0D0C]'
                              : 'border-[#332D26] bg-[#1B1815]/90 text-[#D6CFC5] hover:border-[#C9A46B]/45'
                          }`}
                        >
                          <Sun className="h-3.5 w-3.5" />
                          <span>{commonT.light}</span>
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-col justify-end">
                      <button
                        type="submit"
                        disabled={setupSaving}
                        className="min-h-[38px] cursor-pointer rounded-lg bg-[#C9A46B] px-4 text-xs font-semibold text-[#0E0D0C] transition-colors hover:bg-[#D6B581] disabled:opacity-60"
                      >
                        {setupSaving ? commonT.saving : t.setupSubmitBtn}
                      </button>
                    </div>
                  </form>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-[#A8A095]">{t.setupAccentLabel}</span>
                    {ACCENT_PRESETS.map((p) => (
                      <button
                        key={p.hex}
                        type="button"
                        onClick={() => setSetupAccent(p.hex)}
                        title={p.label}
                        className={`h-6 w-6 cursor-pointer rounded-full border-2 ${
                          setupAccent.toLowerCase() === p.hex.toLowerCase()
                            ? 'border-[#F8F5EF]'
                            : 'border-transparent'
                        }`}
                        style={{ backgroundColor: p.hex }}
                      />
                    ))}
                  </div>

                  {setupError && <p className="mt-2 text-xs text-rose-300">{setupError}</p>}
                  {seedMessage && (
                    <p
                      className={`mt-2 text-xs ${
                        seedStatus === 'error' ? 'text-rose-300' : 'text-emerald-300'
                      }`}
                    >
                      {seedMessage}
                    </p>
                  )}
                </div>
              )}

              {tab === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-[#C9A46B]/22 bg-[#141210]/82 p-5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl">
                      <p className="text-xs font-medium text-[#A8A095]">{t.kpiFoldersTitle}</p>
                      <p className="mt-2 text-3xl font-bold tabular-nums text-[#F8F5EF]">
                        {categories.length}
                      </p>
                      {subfolderCount > 0 && (
                        <p className="mt-1 text-xs text-[#8F867B] tabular-nums">
                          {t.kpiSubfoldersIncl(subfolderCount)}
                        </p>
                      )}
                    </div>
                    <div className="rounded-xl border border-[#C9A46B]/22 bg-[#141210]/82 p-5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl">
                      <p className="text-xs font-medium text-[#A8A095]">{t.kpiTotalItems}</p>
                      <p className="mt-2 text-3xl font-bold tabular-nums text-[#F8F5EF]">
                        {items.length}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#C9A46B]/22 bg-[#141210]/82 p-5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl">
                      <p className="text-xs font-medium text-[#A8A095]">{t.kpiAvailableItems}</p>
                      <p className="mt-2 text-3xl font-bold tabular-nums text-[#C9A46B]">
                        {availableCount}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="rounded-xl border border-[#C9A46B]/22 bg-[#141210]/82 p-5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl">
                      <h3 className="text-sm font-semibold text-[#F8F5EF]">
                        {t.quickActionsTitle}
                      </h3>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setTab('explorer')}
                          className="cursor-pointer rounded-lg border border-[#332D26] bg-[#1B1815]/90 px-3.5 py-2 text-xs font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B] whitespace-nowrap"
                        >
                          {t.quickAddFolderItem}
                        </button>
                        {(!restaurant.menuImportUsed || categories.length === 0) && (
                          <button
                            type="button"
                            onClick={() => setTab('import')}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#C9A46B]/40 bg-[#C9A46B]/14 px-3.5 py-2 text-xs font-semibold text-[#F8F5EF] transition-colors hover:border-[#C9A46B] hover:bg-[#C9A46B]/22 whitespace-nowrap"
                          >
                            <Upload className="h-3.5 w-3.5 text-[#C9A46B]" aria-hidden="true" />
                            <span>{t.quickImport}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setTab('design')}
                          className="cursor-pointer rounded-lg border border-[#332D26] bg-[#1B1815]/90 px-3.5 py-2 text-xs font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B] whitespace-nowrap"
                        >
                          {t.quickDesign}
                        </button>
                        <button
                          type="button"
                          onClick={() => setQrModalOpen(true)}
                          className="cursor-pointer rounded-lg bg-[#C9A46B] px-3.5 py-2 text-xs font-semibold text-[#0E0D0C] transition-colors hover:bg-[#D6B581] whitespace-nowrap"
                        >
                          {t.quickDownloadQr}
                        </button>
                        {categories.length === 0 && (
                          <button
                            type="button"
                            disabled={seeding}
                            onClick={handleSeedSample}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#332D26] bg-[#1B1815]/90 px-3.5 py-2 text-xs font-semibold text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B] disabled:opacity-60 whitespace-nowrap"
                          >
                            <Sparkles className="h-3.5 w-3.5 text-[#C9A46B]" aria-hidden="true" />
                            <span>{seeding ? commonT.loading : t.seedSampleBtn}</span>
                          </button>
                        )}
                      </div>
                      {seedMessage && (
                        <p
                          className={`mt-3 text-xs ${
                            seedStatus === 'error' ? 'text-rose-300' : 'text-emerald-300'
                          }`}
                        >
                          {seedMessage}
                        </p>
                      )}
                    </div>

                    <div className="rounded-xl border border-[#C9A46B]/22 bg-[#141210]/82 p-5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-[#F8F5EF]">
                          {t.publicLinkTitle}
                        </h3>
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                            currentPublicLinkIsPreview
                              ? 'border-amber-400/35 bg-amber-500/12 text-amber-200'
                              : 'border-emerald-400/35 bg-emerald-500/12 text-emerald-200'
                          }`}
                        >
                          {currentPublicLinkIsPreview ? (
                            <AlertTriangle className="h-3 w-3 shrink-0 text-amber-300" aria-hidden="true" />
                          ) : (
                            <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-300" aria-hidden="true" />
                          )}
                          <span>
                            {currentPublicLinkIsPreview
                              ? TRANSLATIONS[lang].qr.publicStatusPreview
                              : TRANSLATIONS[lang].qr.publicStatusReady}
                          </span>
                        </span>
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <p className="min-w-0 flex-1 truncate rounded-md border border-[#2E2923] bg-[#0C0B0A]/90 px-3 py-2 font-mono text-xs text-[#E8E2D8]">
                          {currentPublicLink}
                        </p>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(currentPublicLink);
                              setLinkCopied(true);
                              window.setTimeout(() => setLinkCopied(false), 2000);
                            } catch {
                              // ignore clipboard errors
                            }
                          }}
                          aria-label={t.copyLinkAria}
                          className="inline-flex h-[34px] shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-[#332D26] bg-[#1B1815]/90 px-2.5 text-xs font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B] whitespace-nowrap"
                        >
                          {linkCopied ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                              <span>{commonT.copied}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5 text-[#C9A46B]" aria-hidden="true" />
                              <span>{commonT.copy}</span>
                            </>
                          )}
                        </button>
                      </div>
                      {currentPublicLinkIsPreview && (
                        <div className="mt-2.5 flex items-start gap-2 rounded-md border border-amber-400/35 bg-amber-500/12 px-3 py-2 text-[11px] leading-relaxed text-amber-200">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
                          <span>{t.previewLinkWarning}</span>
                        </div>
                      )}
                      <p className="mt-2 text-xs text-[#A8A095] tabular-nums">
                        {t.metaThemeLabel} {restaurant.theme === 'dark' ? commonT.dark : commonT.light} ·{' '}
                        {t.metaStatusLabel} {restaurant.active ? commonT.active : commonT.inactive}
                        {restaurant.sessionExpiresAt
                          ? t.metaSessionEnds(
                              formatShortDate(timestampToDate(restaurant.sessionExpiresAt)),
                            )
                          : ''}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {tab === 'explorer' && (
                <MenuExplorer
                  restaurantId={restaurant.id}
                  sessionKey={session?.sessionKey}
                  categories={categories}
                  items={items}
                  onRefresh={loadWorkspace}
                  onSessionExpired={() =>
                    onSessionExpired(isRestaurantSessionExpired(restaurant) ? 'expired' : 'invalid')
                  }
                />
              )}

              {tab === 'campaigns' && (
                <CampaignsAndStoriesPanel
                  restaurant={restaurant}
                  categories={categories}
                  stories={stories}
                  sessionKey={session?.sessionKey}
                  onChanged={() => loadWorkspace(true)}
                />
              )}

              {tab === 'reviews' && (
                <ReviewsPanel
                  restaurantId={restaurant.id}
                  reviews={reviews}
                  sessionKey={session?.sessionKey}
                  onChanged={() => loadWorkspace(true)}
                />
              )}

              {tab === 'analytics' && (
                <AnalyticsPanel
                  metrics={analyticsMetrics}
                  categories={categories}
                  items={items}
                  reviews={reviews}
                  onOpenReviews={() => setTab('reviews')}
                />
              )}

              {tab === 'import' && (
                <MenuImportPanel
                  restaurant={restaurant}
                  sessionKey={session?.sessionKey}
                  existingCategories={categories}
                  onImported={() => loadWorkspace(true)}
                  onOpenExplorer={() => setTab('explorer')}
                  onOpenPublicMenu={() => onNavigate(buildLocalMenuPath(restaurant.slug))}
                  onSessionExpired={() =>
                    onSessionExpired(isRestaurantSessionExpired(restaurant) ? 'expired' : 'invalid')
                  }
                />
              )}

              {tab === 'design' && (
                <MenuDesignStudio
                  restaurant={restaurant}
                  sessionKey={session?.sessionKey}
                  categories={categories}
                  items={items}
                  onSaved={loadWorkspace}
                />
              )}

              {tab === 'settings' && (
                <RestaurantSettings
                  restaurant={restaurant}
                  sessionKey={session?.sessionKey}
                  onSaved={loadWorkspace}
                />
              )}

              {tab === 'qr' && (
                <div className="grid max-w-3xl grid-cols-1 gap-6 rounded-xl border border-[#C9A46B]/22 bg-[#141210]/82 p-6 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl md:grid-cols-12 md:items-center">
                  <div className="flex flex-col items-center md:col-span-5">
                    <div
                      className={`relative overflow-hidden rounded-xl border-2 bg-white p-3 shadow-lg ${
                        currentPublicLinkIsPreview ? 'border-amber-400/75' : 'border-[#C9A46B]/70'
                      }`}
                    >
                      {inlineQrUrl ? (
                        <img
                          src={inlineQrUrl}
                          alt={`${restaurant.name} QR`}
                          style={{ imageRendering: 'pixelated' }}
                          className={`h-48 w-48 ${
                            currentPublicLinkIsPreview
                              ? 'pointer-events-none select-none opacity-25 blur-[6px]'
                              : ''
                          }`}
                        />
                      ) : (
                        <div className="flex h-48 w-48 items-center justify-center text-xs text-[#655D53]">
                          QR...
                        </div>
                      )}
                      {currentPublicLinkIsPreview && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0E0D0C]/88 p-4 text-center">
                          <AlertTriangle className="h-6 w-6 text-amber-400" aria-hidden="true" />
                          <p className="mt-2 text-xs font-semibold leading-snug text-[#F8F5EF]">
                            {TRANSLATIONS[lang].qr.previewQrBlockedTitle}
                          </p>
                          <p className="mt-1 text-[11px] leading-relaxed text-[#D6CFC5]">
                            {TRANSLATIONS[lang].qr.previewQrBlockedHint}
                          </p>
                        </div>
                      )}
                    </div>
                    <span
                      className={`mt-3 inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold ${
                        currentPublicLinkIsPreview
                          ? 'border-amber-400/35 bg-amber-500/12 text-amber-200'
                          : 'border-emerald-400/35 bg-emerald-500/12 text-emerald-200'
                      }`}
                    >
                      {currentPublicLinkIsPreview ? (
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
                      )}
                      <span>
                        {currentPublicLinkIsPreview
                          ? TRANSLATIONS[lang].qr.publicStatusPreview
                          : TRANSLATIONS[lang].qr.publicStatusReady}
                      </span>
                    </span>
                  </div>

                  <div className="space-y-4 md:col-span-7">
                    <div>
                      <h2 className="text-lg font-semibold text-[#F8F5EF]">{t.qrTabTitle}</h2>
                      <p className="mt-1 text-sm text-[#A8A095]">{t.qrTabDesc}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <p className="min-w-0 flex-1 truncate rounded-md border border-[#2E2923] bg-[#0C0B0A]/90 px-3 py-2 font-mono text-xs text-[#C9A46B]">
                        {currentPublicLink}
                      </p>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(currentPublicLink);
                            setLinkCopied(true);
                            window.setTimeout(() => setLinkCopied(false), 2000);
                          } catch {
                            // ignore
                          }
                        }}
                        className="inline-flex h-[34px] shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-[#332D26] bg-[#1B1815]/90 px-2.5 text-xs font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B] whitespace-nowrap"
                      >
                        {linkCopied ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-[#C9A46B]" aria-hidden="true" />
                        )}
                        <span>{linkCopied ? commonT.copied : commonT.copy}</span>
                      </button>
                    </div>

                    {currentPublicLinkIsPreview && (
                      <div className="space-y-2.5 rounded-lg border border-amber-400/35 bg-amber-500/10 p-3.5">
                        <div className="flex items-start gap-2 text-xs leading-relaxed text-amber-200">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
                          <span>{t.previewLinkWarning}</span>
                        </div>
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const norm = normalizeOriginInput(quickDomainInput);
                            if (norm && !isPrivatePreviewUrl(norm)) {
                              saveCustomOrigin(norm);
                              setQuickDomainInput('');
                            }
                          }}
                          className="flex flex-col gap-2 sm:flex-row"
                        >
                          <input
                            type="url"
                            value={quickDomainInput}
                            onChange={(e) => setQuickDomainInput(e.target.value)}
                            placeholder={TRANSLATIONS[lang].qr.domainPlaceholder}
                            className="min-h-[38px] flex-1 rounded-md border border-amber-400/40 bg-[#0C0B0A] px-3 text-xs text-[#F5F1EA] placeholder:text-[#7C7469] focus:border-[#C9A46B] focus:outline-none"
                          />
                          <button
                            type="submit"
                            disabled={
                              !normalizeOriginInput(quickDomainInput) ||
                              isPrivatePreviewUrl(quickDomainInput)
                            }
                            className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#C9A46B] px-3.5 text-xs font-semibold text-[#0E0D0C] transition-colors hover:bg-[#D6B581] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{TRANSLATIONS[lang].qr.saveDomain}</span>
                          </button>
                        </form>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setQrModalOpen(true)}
                        className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg bg-[#C9A46B] px-5 text-sm font-semibold text-[#0E0D0C] transition-colors hover:bg-[#D6B581]"
                      >
                        <QrCode className="h-4 w-4" aria-hidden="true" />
                        <span>{t.qrTabBtn}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate(buildLocalMenuPath(restaurant.slug))}
                        className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg border border-[#332D26] bg-[#1B1815]/90 px-4 text-sm font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B]"
                      >
                        <ExternalLink className="h-4 w-4 text-[#C9A46B]" aria-hidden="true" />
                        <span>{TRANSLATIONS[lang].qr.testMenu}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </main>
      </div>

      {restaurant && (
        <QrModal
          open={qrModalOpen}
          lang={lang}
          t={TRANSLATIONS[lang]}
          initialTable=""
          restaurant={{
            name: restaurant.name,
            slug: restaurant.slug,
            tagline: restaurant.address || undefined,
            instagramHandle: restaurant.instagram || undefined,
            phone: restaurant.phone || undefined,
            hours: restaurant.hours || undefined,
            accentColor:
              adminLogoPalette?.accentColor ||
              restaurant.designConfig?.accentColor ||
              restaurant.accentColor ||
              '#C9A46B',
            backgroundColor:
              adminLogoPalette?.backgroundColor ||
              restaurant.designConfig?.backgroundColor,
            surfaceColor:
              adminLogoPalette?.surfaceColor ||
              restaurant.designConfig?.surfaceColor,
            textColor:
              adminLogoPalette?.textColor ||
              restaurant.designConfig?.textColor,
            logoUrl: restaurant.logoUrl || undefined,
            defaultTheme: adminLogoPalette?.theme || restaurant.theme,
          }}
          onTestMenu={() => {
            setQrModalOpen(false);
            onNavigate(buildLocalMenuPath(restaurant.slug));
          }}
          onClose={() => setQrModalOpen(false)}
        />
      )}
    </div>
  );
}
