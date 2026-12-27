import { useEffect, useState, type FormEvent } from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  setPersistence,
  signInWithPopup,
} from 'firebase/auth';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  Store,
  User,
} from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { normalizeLoginName, normalizeSlugInput } from '../lib/accessCode';
import { authenticateRestaurant } from '../lib/firestoreService';
import {
  fetchSuperAdminStatus,
  loginSuperAdminWithPassword,
  setupSuperAdminCredentials,
  type SuperAdminSession,
} from '../lib/superAdminSession';
import { useLanguage } from '../lib/LanguageContext';
import type { RestaurantSession } from '../lib/restaurantSession';
import type { Language } from '../types/menu';
import { QrinovaLogo } from './QrinovaLogo';

interface LoginPageProps {
  notice?: string | null;
  onRestaurantLogin: (session: RestaurantSession, rememberMe: boolean) => void;
  onSuperAdminLogin: (session: SuperAdminSession) => void;
  onGoogleSuccess: () => void;
  onBackToHome?: () => void;
}

type LoginTab = 'restaurant' | 'superadmin';

interface LoginCopy {
  tabRestaurant: string;
  tabSuperAdmin: string;
  formTitle: string;
  formSubtitle: string;
  saFormTitle: string;
  saFormSubtitle: string;
  saSetupTitle: string;
  saSetupSubtitle: string;
  saSetupSubmit: string;
  saSetupBadge: string;
  confirmPasswordLabel: string;
  restaurantLabel: string;
  restaurantPlaceholder: string;
  loginLabel: string;
  loginPlaceholder: string;
  saLoginPlaceholder: string;
  passwordLabel: string;
  rememberMe: string;
  submit: string;
  saSubmit: string;
  submitting: string;
  orDivider: string;
  superAdminGoogle: string;
  connecting: string;
  showPassword: string;
  hidePassword: string;
  errMissingFields: string;
  errSaMissingFields: string;
  errSaPasswordShort: string;
  errSaPasswordMismatch: string;
  errSaAlreadyConfigured: string;
  errWrongCredentials: string;
  errSaWrongCredentials: string;
  errSaNotConfigured: string;
  errTooMany: string;
  errDisabled: string;
  errExpired: string;
  errPopupClosed: string;
  errGeneric: string;
  footerNote: string;
  backToHome: string;
}

const LOGIN_COPY: Record<Language, LoginCopy> = {
  az: {
    tabRestaurant: 'Restoran',
    tabSuperAdmin: 'Super Admin',
    formTitle: 'Kabinetə giriş',
    formSubtitle: 'Restoranınızın rəqəmsal menyusunu və QR kodlarını idarə edin.',
    saFormTitle: 'Super Admin girişi',
    saFormSubtitle: 'Bütün müştəri restoranlarını və giriş məlumatlarını idarə edin.',
    saSetupTitle: 'Super Admin girişini aktivləşdir',
    saSetupSubtitle: 'Bir dəfə login və parol təyin edin — dərhal bütün cihazlarda aktiv olacaq.',
    saSetupSubmit: 'Aktivləşdir və daxil ol',
    saSetupBadge: 'İlk dəfəlik sürətli aktivləşdirmə (Google tələb olunmur)',
    confirmPasswordLabel: 'Parolu təsdiqlə',
    restaurantLabel: 'Restoran linki',
    restaurantPlaceholder: 'məs: sahil-lounge',
    loginLabel: 'Login',
    loginPlaceholder: 'admin',
    saLoginPlaceholder: 'superadmin',
    passwordLabel: 'Parol',
    rememberMe: 'Sistemdə qal',
    submit: 'Daxil ol',
    saSubmit: 'Super Admin daxil ol',
    submitting: 'Yoxlanılır...',
    orDivider: 'və ya ehtiyat giriş',
    superAdminGoogle: 'Google ilə daxil ol',
    connecting: 'Qoşulur...',
    showPassword: 'Parolu göstər',
    hidePassword: 'Parolu gizlət',
    errMissingFields: 'Restoran linki, login və parolu tam daxil edin.',
    errSaMissingFields: 'Super Admin login və parolunu tam daxil edin.',
    errSaPasswordShort: 'Parol ən azı 6 simvoldan ibarət olmalıdır.',
    errSaPasswordMismatch: 'Daxil edilən parollar uyğun gəlmir.',
    errSaAlreadyConfigured: 'Super Admin girişi artıq aktivdir. Login və parolunuzla daxil olun.',
    errWrongCredentials: 'Restoran linki, login və ya parol yanlışdır.',
    errSaWrongCredentials: 'Super Admin login və ya parolu yanlışdır.',
    errSaNotConfigured: 'Zəhmət olmasa əvvəlcə Super Admin login və parolunuzu aktivləşdirin.',
    errTooMany: 'Çox sayda cəhd edildi. Biraz sonra yenidən yoxlayın.',
    errDisabled: 'Bu restoran hesabı deaktiv edilib.',
    errExpired:
      '30 günlük sessiya müddətiniz başa çatıb. Ödəniş təsdiqi üçün administratorla əlaqə saxlayın.',
    errPopupClosed: 'Giriş pəncərəsi bağlandı.',
    errGeneric: 'Daxil olmaq mümkün olmadı. Məlumatları yoxlayın.',
    footerNote: 'Hər restoran yalnız özünə verilən məlumatlarla öz panelinə daxil olur.',
    backToHome: 'Ana səhifə',
  },
  ru: {
    tabRestaurant: 'Ресторан',
    tabSuperAdmin: 'Super Admin',
    formTitle: 'Вход в кабинет',
    formSubtitle: 'Управляйте цифровым меню и QR-кодами вашего ресторана.',
    saFormTitle: 'Вход Super Admin',
    saFormSubtitle: 'Управляйте клиентскими ресторанами и доступом.',
    saSetupTitle: 'Активация входа Super Admin',
    saSetupSubtitle: 'Задайте логин и пароль один раз — вход сразу станет активным на всех устройствах.',
    saSetupSubmit: 'Активировать и войти',
    saSetupBadge: 'Разовая активация без входа через Google',
    confirmPasswordLabel: 'Подтвердите пароль',
    restaurantLabel: 'Ссылка ресторана',
    restaurantPlaceholder: 'напр: sahil-lounge',
    loginLabel: 'Логин',
    loginPlaceholder: 'admin',
    saLoginPlaceholder: 'superadmin',
    passwordLabel: 'Пароль',
    rememberMe: 'Оставаться в системе',
    submit: 'Войти',
    saSubmit: 'Войти как Super Admin',
    submitting: 'Проверка...',
    orDivider: 'или резервный вход',
    superAdminGoogle: 'Войти через Google',
    connecting: 'Подключение...',
    showPassword: 'Показать пароль',
    hidePassword: 'Скрыть пароль',
    errMissingFields: 'Введите ссылку ресторана, логин и пароль.',
    errSaMissingFields: 'Введите логин и пароль Super Admin.',
    errSaPasswordShort: 'Пароль должен содержать минимум 6 символов.',
    errSaPasswordMismatch: 'Введённые пароли не совпадают.',
    errSaAlreadyConfigured: 'Вход Super Admin уже активирован. Войдите по логину и паролю.',
    errWrongCredentials: 'Неверная ссылка ресторана, логин или пароль.',
    errSaWrongCredentials: 'Неверный логин или пароль Super Admin.',
    errSaNotConfigured: 'Сначала активируйте логин и пароль Super Admin.',
    errTooMany: 'Слишком много попыток. Попробуйте позже.',
    errDisabled: 'Аккаунт этого ресторана отключён.',
    errExpired:
      'Срок действия 30-дневной сессии истёк. Свяжитесь с администратором для подтверждения оплаты.',
    errPopupClosed: 'Окно входа закрыто.',
    errGeneric: 'Не удалось войти. Проверьте данные.',
    footerNote: 'Каждый ресторан входит в свою панель по выданным учётным данным.',
    backToHome: 'На главную',
  },
  en: {
    tabRestaurant: 'Restaurant',
    tabSuperAdmin: 'Super Admin',
    formTitle: 'Workspace sign in',
    formSubtitle: 'Manage your restaurant digital menu and table QR codes.',
    saFormTitle: 'Super Admin sign in',
    saFormSubtitle: 'Manage all client restaurants and workspace access.',
    saSetupTitle: 'Activate Super Admin access',
    saSetupSubtitle: 'Set your login and password once — works immediately on any device.',
    saSetupSubmit: 'Activate & sign in',
    saSetupBadge: 'One-time setup (no Google sign-in required)',
    confirmPasswordLabel: 'Confirm password',
    restaurantLabel: 'Restaurant link',
    restaurantPlaceholder: 'e.g. sahil-lounge',
    loginLabel: 'Login',
    loginPlaceholder: 'admin',
    saLoginPlaceholder: 'superadmin',
    passwordLabel: 'Password',
    rememberMe: 'Keep me signed in',
    submit: 'Sign in',
    saSubmit: 'Sign in as Super Admin',
    submitting: 'Signing in...',
    orDivider: 'or backup sign in',
    superAdminGoogle: 'Sign in with Google',
    connecting: 'Connecting...',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    errMissingFields: 'Please enter the restaurant link, login, and password.',
    errSaMissingFields: 'Please enter the Super Admin login and password.',
    errSaPasswordShort: 'Password must be at least 6 characters.',
    errSaPasswordMismatch: 'Passwords do not match.',
    errSaAlreadyConfigured: 'Super Admin login is already active. Please sign in with your credentials.',
    errWrongCredentials: 'Invalid restaurant link, login, or password.',
    errSaWrongCredentials: 'Invalid Super Admin login or password.',
    errSaNotConfigured: 'Please activate your Super Admin login and password first.',
    errTooMany: 'Too many attempts. Please try again shortly.',
    errDisabled: 'This restaurant account has been disabled.',
    errExpired:
      'Your 30-day session has expired. Please contact the administrator to confirm payment.',
    errPopupClosed: 'Sign-in window was closed.',
    errGeneric: 'Could not sign in. Please check your credentials.',
    footerNote: 'Each restaurant accesses its own panel with assigned credentials.',
    backToHome: 'Back to website',
  },
};

export function LoginPage({
  notice,
  onRestaurantLogin,
  onSuperAdminLogin,
  onGoogleSuccess,
  onBackToHome,
}: LoginPageProps) {
  const { lang, setLang } = useLanguage();
  const [activeTab, setActiveTab] = useState<LoginTab>('restaurant');

  // Restaurant form state
  const [restaurantLink, setRestaurantLink] = useState('');
  const [loginName, setLoginName] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  // Super Admin login/password & one-time activation state
  const [saLogin, setSaLogin] = useState('superadmin');
  const [saPassword, setSaPassword] = useState('');
  const [saConfirmPassword, setSaConfirmPassword] = useState('');
  const [showSaPassword, setShowSaPassword] = useState(false);
  const [saStatusLoaded, setSaStatusLoaded] = useState(false);
  const [saNeedsSetup, setSaNeedsSetup] = useState(false);

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorShakeKey, setErrorShakeKey] = useState(0);

  const copy = LOGIN_COPY[lang];

  useEffect(() => {
    if (activeTab !== 'superadmin' || saStatusLoaded) return;
    let cancelled = false;
    fetchSuperAdminStatus().then((status) => {
      if (cancelled) return;
      setSaNeedsSetup(status.needsInitialSetup);
      setSaStatusLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [activeTab, saStatusLoaded]);

  const triggerError = (message: string) => {
    setError(message);
    setErrorShakeKey((prev) => prev + 1);
  };

  const mapAuthError = (code: string): string => {
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return copy.errWrongCredentials;
      case 'auth/too-many-requests':
        return copy.errTooMany;
      case 'auth/user-disabled':
        return copy.errDisabled;
      case 'auth/popup-closed-by-user':
        return copy.errPopupClosed;
      default:
        return copy.errGeneric;
    }
  };

  const handleRestaurantSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const slug = normalizeSlugInput(restaurantLink);
    const login = normalizeLoginName(loginName);

    if (slug.length < 2 || login.length < 2 || password.length < 4) {
      triggerError(copy.errMissingFields);
      return;
    }

    setLoading(true);
    try {
      const result = await authenticateRestaurant(slug, login, password);
      if (!result.ok) {
        if (result.reason === 'expired') {
          triggerError(copy.errExpired);
        } else if (result.reason === 'disabled') {
          triggerError(copy.errDisabled);
        } else {
          triggerError(copy.errWrongCredentials);
        }
        return;
      }
      onRestaurantLogin(result.session, rememberMe);
    } catch {
      triggerError(copy.errGeneric);
    } finally {
      setLoading(false);
    }
  };

  const handleSuperAdminSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const login = normalizeLoginName(saLogin);
    const pass = saPassword.trim();

    if (saNeedsSetup) {
      if (login.length < 2) {
        triggerError(copy.errSaMissingFields);
        return;
      }
      if (pass.length < 6) {
        triggerError(copy.errSaPasswordShort);
        return;
      }
      if (pass !== saConfirmPassword.trim()) {
        triggerError(copy.errSaPasswordMismatch);
        return;
      }

      setLoading(true);
      try {
        const result = await setupSuperAdminCredentials(login, pass);
        if (!result.ok) {
          if (result.code === 'RATE_LIMITED') {
            triggerError(copy.errTooMany);
          } else if (result.code === 'ALREADY_CONFIGURED') {
            setSaNeedsSetup(false);
            setSaConfirmPassword('');
            triggerError(copy.errSaAlreadyConfigured);
          } else if (result.code === 'INVALID_INPUT') {
            triggerError(copy.errSaPasswordShort);
          } else {
            triggerError(result.message || copy.errGeneric);
          }
          return;
        }
        setSaNeedsSetup(false);
        onSuperAdminLogin(result.session);
      } catch {
        triggerError(copy.errGeneric);
      } finally {
        setLoading(false);
      }
      return;
    }

    if (login.length < 2 || pass.length < 4) {
      triggerError(copy.errSaMissingFields);
      return;
    }

    setLoading(true);
    try {
      const result = await loginSuperAdminWithPassword(login, pass);
      if (!result.ok) {
        if (result.code === 'RATE_LIMITED') {
          triggerError(copy.errTooMany);
        } else if (result.code === 'NOT_CONFIGURED') {
          setSaNeedsSetup(true);
          setSaStatusLoaded(true);
          triggerError(copy.errSaNotConfigured);
        } else if (result.code === 'INVALID_CREDENTIALS') {
          triggerError(copy.errSaWrongCredentials);
        } else {
          triggerError(copy.errGeneric);
        }
        return;
      }
      onSuperAdminLogin(result.session);
    } catch {
      triggerError(copy.errGeneric);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      await setPersistence(
        auth,
        rememberMe ? browserLocalPersistence : browserSessionPersistence,
      );
      await signInWithPopup(auth, googleProvider);
      onGoogleSuccess();
    } catch (err: unknown) {
      const errCode = (err as { code?: string })?.code ?? '';
      triggerError(mapAuthError(errCode));
    } finally {
      setGoogleLoading(false);
    }
  };

  const switchTab = (next: LoginTab) => {
    setActiveTab(next);
    setError(null);
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-transparent px-4 py-16 text-[#F3EFE8]">
      {/* Top Bar: Back to Website + Language Switcher */}
      <div className="fixed top-0 right-0 left-0 z-20 flex items-center justify-between px-5 py-4 sm:px-8">
        <div>
          {onBackToHome && (
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#2F2923] bg-[#141210]/80 px-3 text-xs font-medium text-[#D6CFC5] backdrop-blur-md transition-colors hover:border-[#C9A46B]/55 hover:text-[#F8F5EF] whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#C9A46B]" aria-hidden="true" />
              <span>{copy.backToHome}</span>
            </button>
          )}
        </div>
        <div
          className="inline-flex items-center gap-0.5 rounded-lg border border-[#2F2923] bg-[#141210]/80 p-0.5 backdrop-blur-md"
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
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold uppercase tracking-wide transition-colors duration-150 whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#C9A46B] text-[#0E0D0C]'
                    : 'text-[#B5AEA4] hover:text-[#F3EFE8]'
                }`}
              >
                {code}
              </button>
            );
          })}
        </div>
      </div>

      {/* Centered Dark Frosted-Glass Login Card (Black & Brass) */}
      <main className="relative z-10 w-full max-w-[420px]">
        <div
          className="login-fade-up rounded-2xl border border-[#C9A46B]/28 bg-[#141210]/84 p-7 shadow-[0_32px_90px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:p-9"
          style={{ animationDelay: '60ms' }}
        >
          {/* Brand Wordmark & Heading */}
          <div className="flex flex-col items-center text-center">
            <QrinovaLogo variant="hero" />
            <h1 className="mt-5 text-xl font-semibold tracking-tight text-[#F5F1EA]">
              {activeTab === 'restaurant'
                ? copy.formTitle
                : saNeedsSetup
                  ? copy.saSetupTitle
                  : copy.saFormTitle}
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-[#A8A095] sm:text-[13px]">
              {activeTab === 'restaurant'
                ? copy.formSubtitle
                : saNeedsSetup
                  ? copy.saSetupSubtitle
                  : copy.saFormSubtitle}
            </p>
          </div>

          {/* Mode Switcher: Restaurant vs Super Admin */}
          <div
            className="mt-6 grid grid-cols-2 gap-1 rounded-lg border border-[#2B251F] bg-[#0C0B0A]/90 p-1"
            role="tablist"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'restaurant'}
              onClick={() => switchTab('restaurant')}
              className={`inline-flex min-h-[36px] cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'restaurant'
                  ? 'bg-[#C9A46B] text-[#0E0D0C]'
                  : 'text-[#A8A095] hover:text-[#F3EFE8]'
              }`}
            >
              <Store className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{copy.tabRestaurant}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'superadmin'}
              onClick={() => switchTab('superadmin')}
              className={`inline-flex min-h-[36px] cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'superadmin'
                  ? 'bg-[#C9A46B] text-[#0E0D0C]'
                  : 'text-[#A8A095] hover:text-[#F3EFE8]'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{copy.tabSuperAdmin}</span>
            </button>
          </div>

          {activeTab === 'restaurant' ? (
            <form onSubmit={handleRestaurantSubmit} className="mt-6 space-y-4">
              {notice && !error && (
                <div
                  role="status"
                  className="rounded-lg border border-amber-400/35 bg-amber-500/12 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-amber-200"
                >
                  {notice}
                </div>
              )}

              <div>
                <label
                  htmlFor="login-restaurant"
                  className="mb-1.5 block text-xs font-medium text-[#D6CFC5]"
                >
                  {copy.restaurantLabel}
                </label>
                <div className="relative">
                  <Store
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8C8378]"
                    aria-hidden="true"
                  />
                  <input
                    id="login-restaurant"
                    type="text"
                    autoComplete="organization"
                    spellCheck={false}
                    required
                    value={restaurantLink}
                    onChange={(e) => setRestaurantLink(e.target.value)}
                    placeholder={copy.restaurantPlaceholder}
                    className="h-12 w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 pr-3.5 pl-10 text-sm text-[#F5F1EA] placeholder:text-[#6E665D] transition-colors duration-150 hover:border-[#433B32] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-username"
                  className="mb-1.5 block text-xs font-medium text-[#D6CFC5]"
                >
                  {copy.loginLabel}
                </label>
                <div className="relative">
                  <User
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8C8378]"
                    aria-hidden="true"
                  />
                  <input
                    id="login-username"
                    type="text"
                    autoComplete="username"
                    spellCheck={false}
                    required
                    value={loginName}
                    onChange={(e) => setLoginName(e.target.value)}
                    placeholder={copy.loginPlaceholder}
                    className="h-12 w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 pr-3.5 pl-10 text-sm text-[#F5F1EA] placeholder:text-[#6E665D] transition-colors duration-150 hover:border-[#433B32] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block text-xs font-medium text-[#D6CFC5]"
                >
                  {copy.passwordLabel}
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8C8378]"
                    aria-hidden="true"
                  />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="h-12 w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 pr-11 pl-10 text-sm text-[#F5F1EA] placeholder:text-[#6E665D] transition-colors duration-150 hover:border-[#433B32] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? copy.hidePassword : copy.showPassword}
                    className="absolute top-1/2 right-2.5 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-[#8C8378] transition-colors duration-150 hover:bg-white/6 hover:text-[#F3EFE8]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="pt-0.5">
                <label className="inline-flex cursor-pointer items-center gap-2.5 text-[13px] font-medium text-[#C5BDB2] select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 cursor-pointer rounded border-[#433B32] bg-[#0C0B0A] accent-[#C9A46B] focus:ring-2 focus:ring-[#C9A46B]/40"
                  />
                  <span>{copy.rememberMe}</span>
                </label>
              </div>

              {error && (
                <div
                  key={errorShakeKey}
                  role="alert"
                  className="login-error-shake rounded-lg border border-rose-500/35 bg-rose-500/14 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-rose-200"
                >
                  {error}
                </div>
              )}

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={loading}
                  className="group inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#C9A46B] px-6 text-sm font-semibold text-[#0E0D0C] transition-all duration-150 hover:bg-[#D6B581] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C99A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#141210] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>{copy.submitting}</span>
                    </>
                  ) : (
                    <>
                      <span>{copy.submit}</span>
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-6">
              {saStatusLoaded && saNeedsSetup && !error && (
                <div
                  role="status"
                  className="mb-4 rounded-lg border border-[#C9A46B]/35 bg-[#C9A46B]/12 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-[#EED9B3]"
                >
                  {copy.saSetupBadge}
                </div>
              )}

              <form onSubmit={handleSuperAdminSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="sa-login-username"
                    className="mb-1.5 block text-xs font-medium text-[#D6CFC5]"
                  >
                    {copy.loginLabel}
                  </label>
                  <div className="relative">
                    <User
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8C8378]"
                      aria-hidden="true"
                    />
                    <input
                      id="sa-login-username"
                      type="text"
                      autoComplete="username"
                      spellCheck={false}
                      required
                      value={saLogin}
                      onChange={(e) => setSaLogin(e.target.value)}
                      placeholder={copy.saLoginPlaceholder}
                      className="h-12 w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 pr-3.5 pl-10 text-sm text-[#F5F1EA] placeholder:text-[#6E665D] transition-colors duration-150 hover:border-[#433B32] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="sa-login-password"
                    className="mb-1.5 block text-xs font-medium text-[#D6CFC5]"
                  >
                    {copy.passwordLabel}
                  </label>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8C8378]"
                      aria-hidden="true"
                    />
                    <input
                      id="sa-login-password"
                      type={showSaPassword ? 'text' : 'password'}
                      autoComplete={saNeedsSetup ? 'new-password' : 'current-password'}
                      required
                      value={saPassword}
                      onChange={(e) => setSaPassword(e.target.value)}
                      placeholder="••••••••"
                      className="h-12 w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 pr-11 pl-10 text-sm text-[#F5F1EA] placeholder:text-[#6E665D] transition-colors duration-150 hover:border-[#433B32] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSaPassword((prev) => !prev)}
                      aria-label={showSaPassword ? copy.hidePassword : copy.showPassword}
                      className="absolute top-1/2 right-2.5 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-[#8C8378] transition-colors duration-150 hover:bg-white/6 hover:text-[#F3EFE8]"
                    >
                      {showSaPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {saNeedsSetup && (
                  <div>
                    <label
                      htmlFor="sa-login-confirm"
                      className="mb-1.5 block text-xs font-medium text-[#D6CFC5]"
                    >
                      {copy.confirmPasswordLabel}
                    </label>
                    <div className="relative">
                      <Lock
                        className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8C8378]"
                        aria-hidden="true"
                      />
                      <input
                        id="sa-login-confirm"
                        type={showSaPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        value={saConfirmPassword}
                        onChange={(e) => setSaConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        className="h-12 w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 pr-3.5 pl-10 text-sm text-[#F5F1EA] placeholder:text-[#6E665D] transition-colors duration-150 hover:border-[#433B32] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                      />
                    </div>
                  </div>
                )}

                {error && (
                  <div
                    key={errorShakeKey}
                    role="alert"
                    className="login-error-shake rounded-lg border border-rose-500/35 bg-rose-500/14 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-rose-200"
                  >
                    {error}
                  </div>
                )}

                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={loading}
                    className="group inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#C9A46B] px-6 text-sm font-semibold text-[#0E0D0C] transition-all duration-150 hover:bg-[#D6B581] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C99A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#141210] disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>{copy.submitting}</span>
                      </>
                    ) : (
                      <>
                        <span>{saNeedsSetup ? copy.saSetupSubmit : copy.saSubmit}</span>
                        <ArrowRight
                          className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </>
                    )}
                  </button>
                </div>
              </form>

              {/* Divider + Google Backup Sign-In */}
              <div className="mt-6">
                <div className="relative flex items-center justify-center">
                  <div className="h-px w-full bg-[#2A2520]" />
                  <span className="bg-[#141210] px-3 text-xs text-[#8C8378] whitespace-nowrap">
                    {copy.orDivider}
                  </span>
                  <div className="h-px w-full bg-[#2A2520]" />
                </div>

                <button
                  type="button"
                  disabled={googleLoading}
                  onClick={handleGoogleSignIn}
                  className="mt-5 inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-[#2F2923] bg-[#1B1815]/90 px-4 text-xs font-semibold text-[#E8E2D8] transition-all duration-150 hover:border-[#C9A46B]/55 hover:bg-[#221E1A] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A46B] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {googleLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#C9A46B]" aria-hidden="true" />
                  ) : (
                    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.49 12.27c0-.81-.07-1.6-.2-2.36H12v4.47h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.27-2.09 3.57-5.17 3.57-8.72Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.11A12 12 0 0 0 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.3a7.2 7.2 0 0 1 0-4.6V6.59H1.28a12 12 0 0 0 0 10.82l4-3.11Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.18 15.24 0 12 0A12 12 0 0 0 1.28 6.59l4 3.11c.95-2.84 3.6-4.95 6.72-4.95Z"
                      />
                    </svg>
                  )}
                  <span className="whitespace-nowrap">
                    {googleLoading ? copy.connecting : copy.superAdminGoogle}
                  </span>
                </button>
              </div>
            </div>
          )}

          <p className="mt-6 text-center text-[11px] leading-relaxed text-[#7E766C]">
            {copy.footerNote}
          </p>
        </div>
      </main>
    </div>
  );
}
