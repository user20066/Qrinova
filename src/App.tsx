import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, testConnection } from './lib/firebase';
import {
  readStoredSession,
  saveStoredSession,
  type RestaurantSession,
} from './lib/restaurantSession';
import type { SuperAdminSession } from './lib/superAdminSession';
import { SITE_TITLES, useLanguage } from './lib/LanguageContext';
import { syncPageSeo } from './lib/seoMeta';
import { ADMIN_TRANSLATIONS } from './data/adminTranslations';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  AnimatedMenuBackdrop,
  type BackdropPalette,
  type BackdropVariant,
} from './components/AnimatedMenuBackdrop';
import { LoginPage } from './components/LoginPage';
import { PublicMenuView } from './components/PublicMenuView';
import { AdminDashboard } from './components/admin/AdminDashboard';
import type { BackdropMenuCard } from './lib/menuImageMatcher';
import type { Language, MenuLanguage } from './types/menu';

interface RouteState {
  pathname: string;
  menuSlug: string | null;
  urlLang: MenuLanguage | null;
  table: string;
}

function readRoute(): RouteState {
  if (typeof window === 'undefined') {
    return { pathname: '/', menuSlug: null, urlLang: null, table: '' };
  }
  const params = new URLSearchParams(window.location.search);
  const hashRaw = window.location.hash.replace(/^#/, '');
  const hashQuery = hashRaw.startsWith('?')
    ? hashRaw.slice(1)
    : hashRaw.includes('=')
      ? hashRaw.replace(/^\/+/, '')
      : '';
  const hashParams = new URLSearchParams(hashQuery);

  const pathMatch = /^\/menu\/([a-z0-9-]+)\/?$/i.exec(window.location.pathname);
  const hashPathMatch = /^\/?menu\/([a-z0-9-]+)\/?$/i.exec(hashRaw);

  const rawSlug =
    params.get('menu') ||
    pathMatch?.[1] ||
    hashParams.get('menu') ||
    hashPathMatch?.[1] ||
    '';
  const menuSlug = rawSlug.trim().toLowerCase().replace(/^\/+|\/+$/g, '') || null;

  const isLegacyTrailerUrl =
    !menuSlug &&
    (/^\/trailer\/?$/i.test(window.location.pathname) ||
      params.get('view')?.toLowerCase() === 'trailer' ||
      /^\/?trailer\/?$/i.test(hashRaw));

  if (isLegacyTrailerUrl) {
    try {
      window.history.replaceState({}, '', '/login');
    } catch {
      // ignore restricted WebView history errors
    }
  }

  const rawLang = (params.get('lang') || hashParams.get('lang'))?.toLowerCase();
  const urlLang: MenuLanguage | null =
    rawLang === 'en' || rawLang === 'ru' || rawLang === 'az' || rawLang === 'ar'
      ? rawLang
      : null;
  const table = (params.get('table') || hashParams.get('table') || '').trim();

  return {
    pathname: isLegacyTrailerUrl ? '/login' : window.location.pathname,
    menuSlug,
    urlLang,
    table,
  };
}

export function App() {
  const { lang, setLang } = useLanguage();
  const appT = ADMIN_TRANSLATIONS[lang].app;

  const [route, setRoute] = useState<RouteState>(() => readRoute());
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<RestaurantSession | null>(() => readStoredSession());
  const [superAdminSession, setSuperAdminSession] = useState<SuperAdminSession | null>(null);
  const [sessionNoticeReason, setSessionNoticeReason] = useState<'expired' | 'invalid' | null>(
    null,
  );
  const [authReady, setAuthReady] = useState(false);
  const [menuAccentColor, setMenuAccentColor] = useState<string>('#C9A46B');
  const [menuBackdropPalette, setMenuBackdropPalette] = useState<BackdropPalette | undefined>(
    undefined,
  );
  const [backdropItems, setBackdropItems] = useState<BackdropMenuCard[] | undefined>(undefined);

  useEffect(() => {
    if (route.urlLang && route.urlLang !== 'ar') {
      setLang(route.urlLang as Language);
    }
  }, [route.urlLang, setLang]);

  useEffect(() => {
    if (!route.menuSlug) {
      syncPageSeo({
        title: SITE_TITLES[lang],
        canonicalPath: '/login',
      });
    }
  }, [lang, route.menuSlug]);

  const navigate = useCallback(
    (path: string) => {
      try {
        window.history.pushState({}, '', path);
      } catch {
        // ignore restricted WebView history errors
      }
      const next = readRoute();
      setRoute(next);
      if (next.urlLang && next.urlLang !== 'ar') {
        setLang(next.urlLang as Language);
      }
      if (!next.menuSlug) {
        setMenuAccentColor('#C9A46B');
        setMenuBackdropPalette(undefined);
        if (next.pathname !== '/admin') {
          setBackdropItems(undefined);
        }
      } else {
        setBackdropItems(undefined);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [setLang],
  );

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const onRouteChange = () => {
      const next = readRoute();
      setRoute(next);
      if (next.urlLang && next.urlLang !== 'ar') {
        setLang(next.urlLang as Language);
      }
      if (!next.menuSlug) {
        setMenuAccentColor('#C9A46B');
        setMenuBackdropPalette(undefined);
      }
    };
    window.addEventListener('popstate', onRouteChange);
    window.addEventListener('hashchange', onRouteChange);
    return () => {
      window.removeEventListener('popstate', onRouteChange);
      window.removeEventListener('hashchange', onRouteChange);
    };
  }, [setLang]);

  const handleRestaurantLogin = useCallback(
    (nextSession: RestaurantSession, rememberMe: boolean) => {
      saveStoredSession(nextSession, rememberMe);
      setSession(nextSession);
      setSessionNoticeReason(null);
      navigate('/admin');
    },
    [navigate],
  );

  const handleRestaurantLogout = useCallback(() => {
    saveStoredSession(null, false);
    setSession(null);
    setSessionNoticeReason(null);
    setBackdropItems(undefined);
    setMenuAccentColor('#C9A46B');
    navigate('/login');
  }, [navigate]);

  const handleSessionExpired = useCallback(
    (reason: 'expired' | 'invalid' = 'invalid') => {
      saveStoredSession(null, false);
      setSession(null);
      setBackdropItems(undefined);
      setMenuAccentColor('#C9A46B');
      setSessionNoticeReason(reason);
      navigate('/login');
    },
    [navigate],
  );

  const handleGoogleSuccess = useCallback(() => {
    setSessionNoticeReason(null);
    setBackdropItems(undefined);
    navigate('/admin');
  }, [navigate]);

  const handleSuperAdminLogin = useCallback(
    (nextSession: SuperAdminSession) => {
      setSuperAdminSession(nextSession);
      setSessionNoticeReason(null);
      setBackdropItems(undefined);
      navigate('/admin');
    },
    [navigate],
  );

  const handleSuperAdminLogout = useCallback(() => {
    setSuperAdminSession(null);
    setSessionNoticeReason(null);
    setBackdropItems(undefined);
    setMenuAccentColor('#C9A46B');
    navigate('/login');
  }, [navigate]);

  const handleMenuBackdropSync = useCallback(
    (
      _menuLang: Language,
      accent: string,
      items?: BackdropMenuCard[],
      palette?: BackdropPalette,
    ) => {
      setMenuAccentColor(accent || '#C9A46B');
      setBackdropItems(items && items.length > 0 ? items : undefined);
      setMenuBackdropPalette(palette);
    },
    [],
  );

  const handleAdminBackdropSync = useCallback(
    (accent: string, items?: BackdropMenuCard[]) => {
      setMenuAccentColor(accent || '#C9A46B');
      setMenuBackdropPalette(undefined);
      setBackdropItems(items && items.length > 0 ? items : undefined);
    },
    [],
  );

  const sessionNotice =
    sessionNoticeReason === 'expired'
      ? appT.sessionExpiredNotice
      : sessionNoticeReason === 'invalid'
        ? appT.sessionInvalidNotice
        : null;

  const isPublicMenu = Boolean(route.menuSlug);
  const isAuthenticatedAdmin =
    !isPublicMenu &&
    Boolean(session || superAdminSession || (authReady && user));
  const isAuthLoading =
    !isPublicMenu &&
    !isAuthenticatedAdmin &&
    route.pathname === '/admin' &&
    !authReady;

  const backdropVariant: BackdropVariant = isPublicMenu
    ? 'menu'
    : isAuthenticatedAdmin || isAuthLoading
      ? 'dashboard'
      : 'login';

  const routeKey = isPublicMenu
    ? `menu-${route.menuSlug}`
    : isAuthenticatedAdmin
      ? `admin-${session?.restaurantId ?? superAdminSession?.loginName ?? user?.uid ?? 'super'}`
      : isAuthLoading
        ? 'admin-loading'
        : 'login';

  const renderContent = () => {
    if (route.menuSlug) {
      return (
        <PublicMenuView
          slug={route.menuSlug}
          initialLang={route.urlLang ?? lang}
          tableNumber={route.table}
          onNavigate={navigate}
          onBackdropSync={handleMenuBackdropSync}
        />
      );
    }

    if (session || superAdminSession || (authReady && user)) {
      return (
        <AdminDashboard
          user={user}
          session={session}
          superAdminSession={superAdminSession}
          onRestaurantLogout={handleRestaurantLogout}
          onSuperAdminLogout={handleSuperAdminLogout}
          onSuperAdminSessionUpdate={setSuperAdminSession}
          onSessionExpired={handleSessionExpired}
          onNavigate={navigate}
          onBackdropSync={handleAdminBackdropSync}
        />
      );
    }

    if (route.pathname === '/admin' && !authReady) {
      return (
        <div className="flex min-h-screen items-center justify-center p-6 text-sm text-[#D6CFC5]">
          <div className="rounded-xl border border-[#C9A46B]/28 bg-[#141210]/84 px-6 py-4 shadow-[0_24px_70px_-20px_rgba(0,0,0,0.85)] backdrop-blur-xl">
            {appT.loading}
          </div>
        </div>
      );
    }

    return (
      <LoginPage
        notice={sessionNotice}
        onRestaurantLogin={handleRestaurantLogin}
        onSuperAdminLogin={handleSuperAdminLogin}
        onGoogleSuccess={handleGoogleSuccess}
      />
    );
  };

  return (
    <ErrorBoundary>
      <div
        className="relative min-h-screen transition-colors duration-500"
        style={{
          backgroundColor:
            isPublicMenu && menuBackdropPalette
              ? menuBackdropPalette.backgroundColor
              : '#0B0A09',
          color:
            isPublicMenu && menuBackdropPalette
              ? menuBackdropPalette.textColor
              : '#F3EFE8',
        }}
      >
        <AnimatedMenuBackdrop
          lang={lang}
          variant={backdropVariant}
          accentColor={isPublicMenu || isAuthenticatedAdmin ? menuAccentColor : '#C9A46B'}
          palette={isPublicMenu ? menuBackdropPalette : undefined}
          items={isPublicMenu || isAuthenticatedAdmin ? backdropItems : undefined}
        />

        <div key={routeKey} className="page-transition-in relative z-10 min-h-screen">
          {renderContent()}
        </div>
      </div>
    </ErrorBoundary>
  );
}

export default App;
