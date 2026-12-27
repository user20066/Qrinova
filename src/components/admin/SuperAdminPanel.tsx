import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Calendar,
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  generatePassword,
  normalizeLoginName,
} from '../../lib/accessCode';
import { DESIGN_TEMPLATES } from '../../lib/designTemplates';
import {
  configureSuperAdminCredentials,
  confirmRestaurantPaymentRenewal,
  createRestaurantWithCredentials,
  endRestaurantSessionNow,
  getSuperAdminKeyInfo,
  isReservedSlug,
  isSlugAvailable,
  listAllRestaurants,
  resetRestaurantCredentials,
  syncSuperAdminDirectory,
  toggleRestaurantActive,
  type SuperAdminKeyInfo,
} from '../../lib/firestoreService';
import {
  updateSuperAdminCredentialsViaSession,
  type SuperAdminSession,
} from '../../lib/superAdminSession';
import { buildPublicMenuUrl, resolvePublicMenuOrigin } from '../../lib/publicLinks';
import {
  SESSION_DURATION_DAYS,
  computeSessionWindow,
  formatShortDate,
  getSubscriptionSummary,
  toDateInputValue,
} from '../../lib/sessionDuration';
import {
  sanitizeId,
  slugify,
  type MenuTemplateId,
  type RestaurantDoc,
} from '../../types/saas';
import { useLanguage } from '../../lib/LanguageContext';
import { ADMIN_TRANSLATIONS } from '../../data/adminTranslations';

interface SuperAdminPanelProps {
  adminUid: string;
  isGoogleAdmin: boolean;
  superAdminSession: SuperAdminSession | null;
  onSuperAdminSessionUpdate?: (next: SuperAdminSession) => void;
  onOpenMenu: (slug: string) => void;
}

interface CredentialsCard {
  restaurantName: string;
  slug: string;
  loginName: string;
  password: string;
  startDateLabel?: string;
  expiresDateLabel?: string;
  isReset?: boolean;
}

export function SuperAdminPanel({
  adminUid,
  isGoogleAdmin,
  superAdminSession,
  onSuperAdminSessionUpdate,
  onOpenMenu,
}: SuperAdminPanelProps) {
  const { lang } = useLanguage();
  const t = ADMIN_TRANSLATIONS[lang].superAdmin;
  const designT = ADMIN_TRANSLATIONS[lang].designStudio;
  const commonT = ADMIN_TRANSLATIONS[lang].common;

  const [restaurants, setRestaurants] = useState<RestaurantDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  // Create form state
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [loginName, setLoginName] = useState('admin');
  const [password, setPassword] = useState(() => generatePassword(10));
  const [showPassword, setShowPassword] = useState(true);
  const [templateId, setTemplateId] = useState<MenuTemplateId>('editorial-dark');
  const [startDate, setStartDate] = useState(() => toDateInputValue());
  const [submitting, setSubmitting] = useState(false);

  // Reset credentials modal state
  const [resetTarget, setResetTarget] = useState<RestaurantDoc | null>(null);
  const [resetLogin, setResetLogin] = useState('admin');
  const [resetPassword, setResetPassword] = useState(() => generatePassword(10));
  const [showResetPassword, setShowResetPassword] = useState(true);
  const [resetting, setResetting] = useState(false);

  // Payment renewal ("Hə") & session end ("Yox") modal state
  const [renewTarget, setRenewTarget] = useState<RestaurantDoc | null>(null);
  const [renewStartDate, setRenewStartDate] = useState(() => toDateInputValue());
  const [renewSubmitting, setRenewSubmitting] = useState(false);
  const [endTarget, setEndTarget] = useState<RestaurantDoc | null>(null);
  const [endSubmitting, setEndSubmitting] = useState(false);

  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [createdCard, setCreatedCard] = useState<CredentialsCard | null>(null);
  const [copiedMode, setCopiedMode] = useState<'creds' | 'full' | null>(null);

  // Super Admin password login configuration state (Google Admin only)
  const [saKeyInfo, setSaKeyInfo] = useState<SuperAdminKeyInfo | null>(null);
  const [saKeyLoaded, setSaKeyLoaded] = useState(false);
  const [saCredsModalOpen, setSaCredsModalOpen] = useState(false);
  const [saLoginInput, setSaLoginInput] = useState('superadmin');
  const [saPasswordInput, setSaPasswordInput] = useState('');
  const [showSaPassword, setShowSaPassword] = useState(false);
  const [saSaving, setSaSaving] = useState(false);
  const [saSavedNotice, setSaSavedNotice] = useState<string | null>(null);

  const mutationOptions = useMemo(
    () => ({
      superAdminSessionKey: superAdminSession?.sessionKey,
      mirrorSessionKey: saKeyInfo?.sessionKey,
    }),
    [superAdminSession?.sessionKey, saKeyInfo?.sessionKey],
  );

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const restList = await listAllRestaurants(superAdminSession?.sessionKey);
      setRestaurants(restList);

      if (isGoogleAdmin && !superAdminSession) {
        const keyInfo = await getSuperAdminKeyInfo();
        setSaKeyInfo(keyInfo);
        setSaKeyLoaded(true);
        if (keyInfo?.sessionKey) {
          void syncSuperAdminDirectory(keyInfo.sessionKey, restList);
        }
      } else {
        setSaKeyLoaded(true);
      }
    } catch {
      setError(t.errLoadList);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [isGoogleAdmin, superAdminSession?.sessionKey]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return restaurants;
    return restaurants.filter((r) =>
      `${r.name} ${r.slug} ${r.loginName ?? ''}`.toLowerCase().includes(q),
    );
  }, [restaurants, search]);

  const createWindow = useMemo(() => computeSessionWindow(startDate), [startDate]);
  const renewWindow = useMemo(() => computeSessionWindow(renewStartDate), [renewStartDate]);

  const openCreateModal = () => {
    setError(null);
    setName('');
    setSlug('');
    setLoginName('admin');
    setPassword(generatePassword(10));
    setShowPassword(true);
    setTemplateId('editorial-dark');
    setStartDate(toDateInputValue());
    setModalOpen(true);
  };

  const openResetModal = (rest: RestaurantDoc) => {
    setError(null);
    setResetTarget(rest);
    setResetLogin(rest.loginName || 'admin');
    setResetPassword(generatePassword(10));
    setShowResetPassword(true);
  };

  const openRenewModal = (rest: RestaurantDoc) => {
    setError(null);
    setRenewTarget(rest);
    setRenewStartDate(toDateInputValue());
  };

  const openEndModal = (rest: RestaurantDoc) => {
    setError(null);
    setEndTarget(rest);
  };

  const openSaCredsModal = () => {
    setError(null);
    setSaLoginInput(superAdminSession?.loginName || saKeyInfo?.loginName || 'superadmin');
    setSaPasswordInput('');
    setShowSaPassword(false);
    setSaCredsModalOpen(true);
  };

  const handleSaveSaCreds = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanLogin = normalizeLoginName(saLoginInput);
    const cleanPass = saPasswordInput.trim();
    if (cleanLogin.length < 2) {
      setError(t.errLoginShort);
      return;
    }
    if (cleanPass.length < 6) {
      setError(t.errPasswordShort);
      return;
    }

    setSaSaving(true);
    try {
      if (superAdminSession) {
        const res = await updateSuperAdminCredentialsViaSession(
          superAdminSession.bearerToken,
          cleanLogin,
          cleanPass,
        );
        if (!res.ok) {
          setError(res.message || t.saCredsErrSave);
          return;
        }
        onSuperAdminSessionUpdate?.(res.session);
        setSaPasswordInput('');
        setSaCredsModalOpen(false);
        setSaSavedNotice(t.saCredsSavedNotice(res.session.loginName));
      } else {
        const result = await configureSuperAdminCredentials({
          loginName: cleanLogin,
          password: cleanPass,
          existingRestaurants: restaurants,
        });
        setSaKeyInfo({
          loginName: result.loginName,
          credentialHash: '',
          sessionKey: result.sessionKey,
        });
        setSaPasswordInput('');
        setSaCredsModalOpen(false);
        setSaSavedNotice(t.saCredsSavedNotice(result.loginName));
      }
    } catch {
      setError(t.saCredsErrSave);
    } finally {
      setSaSaving(false);
    }
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanSlug = slugify(slug || name);
    const cleanLogin = normalizeLoginName(loginName);
    const cleanPass = password.trim();

    if (!name.trim()) {
      setError(t.errNameRequired);
      return;
    }
    if (cleanSlug.length < 2 || isReservedSlug(cleanSlug)) {
      setError(t.errSlugInvalid);
      return;
    }
    if (cleanLogin.length < 2) {
      setError(t.errLoginShort);
      return;
    }
    if (cleanPass.length < 6) {
      setError(t.errPasswordShort);
      return;
    }
    if (!startDate) {
      setError(t.errStartDateRequired);
      return;
    }

    setSubmitting(true);
    try {
      const slugFree = await isSlugAvailable(cleanSlug);
      if (!slugFree) {
        setError(t.errSlugTaken(cleanSlug));
        setSubmitting(false);
        return;
      }

      const selectedTemplate =
        DESIGN_TEMPLATES.find((tpl) => tpl.id === templateId) ?? DESIGN_TEMPLATES[0];

      const restaurantId = sanitizeId(`rest-${cleanSlug}-${Date.now().toString(36).slice(-4)}`);
      const { startDate: sessionStartAt, expiresDate: sessionExpiresAt } =
        computeSessionWindow(startDate);

      await createRestaurantWithCredentials({
        adminUid,
        restaurantId,
        name: name.trim(),
        slug: cleanSlug,
        loginName: cleanLogin,
        password: cleanPass,
        theme: selectedTemplate.theme,
        accentColor: selectedTemplate.config.accentColor,
        designConfig: selectedTemplate.config,
        sessionStartAt,
        sessionExpiresAt,
        superAdminSessionKey: superAdminSession?.sessionKey,
        mirrorSessionKey: saKeyInfo?.sessionKey,
      });

      setCreatedCard({
        restaurantName: name.trim(),
        slug: cleanSlug,
        loginName: cleanLogin,
        password: cleanPass,
        startDateLabel: formatShortDate(sessionStartAt),
        expiresDateLabel: formatShortDate(sessionExpiresAt),
        isReset: false,
      });

      setModalOpen(false);
      await loadData();
    } catch {
      setError(t.errCreate);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setError(null);
    const cleanLogin = normalizeLoginName(resetLogin);
    const cleanPass = resetPassword.trim();

    if (cleanLogin.length < 2) {
      setError(t.errLoginShort);
      return;
    }
    if (cleanPass.length < 6) {
      setError(t.errPasswordShort);
      return;
    }

    setResetting(true);
    try {
      await resetRestaurantCredentials(resetTarget, cleanLogin, cleanPass, mutationOptions);
      setCreatedCard({
        restaurantName: resetTarget.name,
        slug: resetTarget.slug,
        loginName: cleanLogin,
        password: cleanPass,
        isReset: true,
      });
      setResetTarget(null);
      await loadData();
    } catch {
      setError(t.errReset);
    } finally {
      setResetting(false);
    }
  };

  const handleRenewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!renewTarget) return;
    if (!renewStartDate) {
      setError(t.errStartDateRequired);
      return;
    }
    setError(null);
    setRenewSubmitting(true);
    try {
      const { startDate: nextStart, expiresDate: nextExpires } =
        computeSessionWindow(renewStartDate);
      await confirmRestaurantPaymentRenewal(
        renewTarget.id,
        nextStart,
        nextExpires,
        mutationOptions,
      );
      setRenewTarget(null);
      await loadData();
    } catch {
      setError(t.errRenew);
    } finally {
      setRenewSubmitting(false);
    }
  };

  const handleConfirmEndSession = async () => {
    if (!endTarget) return;
    setError(null);
    setEndSubmitting(true);
    try {
      await endRestaurantSessionNow(endTarget.id, mutationOptions);
      setEndTarget(null);
      await loadData();
    } catch {
      setError(t.errEndSession);
    } finally {
      setEndSubmitting(false);
    }
  };

  const handleToggleActive = async (rest: RestaurantDoc) => {
    setTogglingId(rest.id);
    try {
      await toggleRestaurantActive(rest.id, !rest.active, mutationOptions);
      await loadData();
    } catch {
      setError(t.errToggleStatus);
    } finally {
      setTogglingId(null);
    }
  };

  const handleCopyCreds = async () => {
    if (!createdCard) return;
    const periodLine =
      createdCard.startDateLabel && createdCard.expiresDateLabel
        ? `\n${t.sessionPeriodLine(SESSION_DURATION_DAYS, createdCard.startDateLabel, createdCard.expiresDateLabel)}`
        : '';
    const text = `${t.colRestaurant}: ${createdCard.slug}\n${t.colLogin}: ${createdCard.loginName}\n${t.colPassword}: ${createdCard.password}${periodLine}`;
    await navigator.clipboard.writeText(text).catch(() => {});
    setCopiedMode('creds');
    window.setTimeout(() => setCopiedMode(null), 2000);
  };

  const handleCopyShareMessage = async () => {
    if (!createdCard) return;
    const origin = resolvePublicMenuOrigin();
    const menuUrl = buildPublicMenuUrl(createdCard.slug);
    const periodLine =
      createdCard.startDateLabel && createdCard.expiresDateLabel
        ? `\n${t.sessionPeriodLine(SESSION_DURATION_DAYS, createdCard.startDateLabel, createdCard.expiresDateLabel)}`
        : '';
    const text = `${t.shareGreeting(createdCard.restaurantName)}\n\n${t.shareAdminLogin} ${origin}/\n${t.colSlug}: ${createdCard.slug}\n${t.colLogin}: ${createdCard.loginName}\n${t.colPassword}: ${createdCard.password}${periodLine}\n${t.shareLiveMenu} ${menuUrl}`;
    await navigator.clipboard.writeText(text).catch(() => {});
    setCopiedMode('full');
    window.setTimeout(() => setCopiedMode(null), 2000);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[#F8F5EF]">{t.title}</h2>
          <p className="text-sm text-[#A8A095]">{t.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(isGoogleAdmin || Boolean(superAdminSession)) && (
            <button
              type="button"
              onClick={openSaCredsModal}
              className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#332D26] bg-[#1B1815]/90 px-3.5 text-sm font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B] whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="h-4 w-4 text-[#C9A46B]" aria-hidden="true" />
              <span>{t.saCredsBtn}</span>
            </button>
          )}
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#C9A46B] px-4 text-sm font-semibold text-[#0E0D0C] transition-colors hover:bg-[#D6B581] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{t.createBtn}</span>
          </button>
        </div>
      </div>

      {/* Super Admin Login/Password Activation Banner (Google Admin only, when not yet configured) */}
      {isGoogleAdmin && !superAdminSession && saKeyLoaded && !saKeyInfo && (
        <div className="flex flex-col gap-3 rounded-xl border border-[#C9A46B]/35 bg-[#191510]/90 p-4 shadow-[0_20px_50px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#C9A46B]/30 bg-[#C9A46B]/14 text-[#C9A46B]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#F8F5EF]">{t.saCredsBannerTitle}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-[#B5AEA4]">{t.saCredsBannerDesc}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={openSaCredsModal}
            className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#C9A46B] px-3.5 text-xs font-semibold text-[#0E0D0C] transition-colors hover:bg-[#D6B581] whitespace-nowrap"
          >
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.saCredsBannerBtn}</span>
          </button>
        </div>
      )}

      {saSavedNotice && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-xl border border-emerald-400/35 bg-[#101C16]/88 px-4 py-3 text-xs font-medium leading-relaxed text-emerald-100 backdrop-blur-xl"
        >
          <div className="flex items-start gap-2.5">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
            <span>{saSavedNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setSaSavedNotice(null)}
            aria-label={commonT.close}
            className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-emerald-200 hover:bg-emerald-500/20"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* One-time Credentials Card */}
      {createdCard && (
        <div className="rounded-xl border border-emerald-400/35 bg-[#101C16]/88 p-5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-2.5">
              <p className="text-sm font-semibold text-emerald-100">
                {createdCard.restaurantName} —{' '}
                {createdCard.isReset ? t.credsTitleReset : t.credsTitleReady}
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div className="rounded-md border border-emerald-400/25 bg-[#0C0B0A]/85 px-3 py-2">
                  <p className="text-[11px] font-medium text-[#A8A095]">{t.colSlug}</p>
                  <p className="font-mono text-sm font-semibold text-[#F8F5EF]">{createdCard.slug}</p>
                </div>
                <div className="rounded-md border border-emerald-400/25 bg-[#0C0B0A]/85 px-3 py-2">
                  <p className="text-[11px] font-medium text-[#A8A095]">{t.colLogin}</p>
                  <p className="font-mono text-sm font-semibold text-[#F8F5EF]">{createdCard.loginName}</p>
                </div>
                <div className="rounded-md border border-emerald-400/25 bg-[#0C0B0A]/85 px-3 py-2">
                  <p className="text-[11px] font-medium text-[#A8A095]">{t.colPassword}</p>
                  <p className="font-mono text-sm font-semibold text-[#C9A46B]">{createdCard.password}</p>
                </div>
              </div>
              {createdCard.startDateLabel && createdCard.expiresDateLabel && (
                <p className="text-xs font-medium text-emerald-200 tabular-nums">
                  {t.sessionPeriodLine(
                    SESSION_DURATION_DAYS,
                    createdCard.startDateLabel,
                    createdCard.expiresDateLabel,
                  )}
                </p>
              )}
              <p className="text-[11px] text-emerald-300/85">{t.passwordOnceWarning}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyCreds}
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border border-emerald-400/35 bg-[#14261D] px-3 text-xs font-semibold text-emerald-100 transition-colors hover:bg-emerald-900/70 whitespace-nowrap"
              >
                {copiedMode === 'creds' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedMode === 'creds' ? commonT.copied : t.copyCredsBtn}</span>
              </button>
              <button
                type="button"
                onClick={handleCopyShareMessage}
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md bg-emerald-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 whitespace-nowrap"
              >
                {copiedMode === 'full' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedMode === 'full' ? commonT.copied : t.copyFullMsgBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => setCreatedCard(null)}
                aria-label={commonT.close}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-emerald-200 hover:bg-emerald-500/20"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Search */}
      <div className="relative max-w-sm">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8C8378]"
          aria-hidden="true"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t.searchPlaceholder}
          className="min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#141210]/85 pr-3 pl-9 text-sm text-[#F5F1EA] placeholder:text-[#6E665D] backdrop-blur-xl transition-colors hover:border-[#433B32] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
        />
      </div>

      {error && !modalOpen && !resetTarget && !renewTarget && !endTarget && !saCredsModalOpen && (
        <div role="alert" className="rounded-lg border border-rose-500/35 bg-rose-500/14 px-4 py-2.5 text-sm text-rose-200 backdrop-blur-md">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-[#C9A46B]/22 bg-[#141210]/82 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl">
        {loading ? (
          <p className="px-6 py-10 text-center text-sm text-[#A8A095]">{commonT.loading}</p>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-[#A8A095]">{t.emptyList}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="border-b border-[#2B251F] bg-[#1A1714]/85 text-xs font-medium text-[#A8A095]">
                <tr>
                  <th className="px-4 py-3">{t.colRestaurant}</th>
                  <th className="px-4 py-3">{t.colSlug}</th>
                  <th className="px-4 py-3">{t.colLogin}</th>
                  <th className="px-4 py-3">{t.colSession(SESSION_DURATION_DAYS)}</th>
                  <th className="px-4 py-3">{t.colPaid}</th>
                  <th className="px-4 py-3">{t.colStatus}</th>
                  <th className="px-4 py-3 text-right">{t.colActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#25201B]">
                {filtered.map((rest) => {
                  const summary = getSubscriptionSummary(rest);
                  return (
                    <tr key={rest.id} className="transition-colors hover:bg-[#1E1A16]/75">
                      <td className="px-4 py-3 font-medium text-[#F5F1EA]">{rest.name}</td>
                      <td className="px-4 py-3 font-mono text-xs text-[#C9A46B]">{rest.slug}</td>
                      <td className="px-4 py-3 font-mono text-xs text-[#C5BDB2]">
                        {rest.loginName || '—'}
                      </td>
                      <td className="px-4 py-3">
                        {summary.state === 'unset' ? (
                          <span className="text-xs text-[#7E766C]">{t.dateUnset}</span>
                        ) : (
                          <div className="space-y-0.5 tabular-nums">
                            <p className="text-xs font-medium text-[#E8E2D8] whitespace-nowrap">
                              {formatShortDate(summary.startDate)} – {formatShortDate(summary.expiresDate)}
                            </p>
                            <p
                              className={`text-[11px] font-semibold ${
                                summary.state === 'expired'
                                  ? 'text-rose-300'
                                  : summary.state === 'expiring'
                                    ? 'text-amber-300'
                                    : 'text-emerald-300'
                              }`}
                            >
                              {summary.state === 'expired'
                                ? t.expiredClosed
                                : t.daysLeft(summary.daysRemaining ?? 0)}
                            </p>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {summary.state === 'unset' ? (
                          <button
                            type="button"
                            onClick={() => openRenewModal(rest)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#332D26] bg-[#1B1815]/90 px-2.5 py-1.5 text-xs font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B] whitespace-nowrap"
                          >
                            <Calendar className="h-3.5 w-3.5 text-[#C9A46B]" aria-hidden="true" />
                            <span>{t.setDateBtn}</span>
                          </button>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openRenewModal(rest)}
                              className="cursor-pointer rounded-md border border-emerald-400/35 bg-emerald-500/14 px-2.5 py-1 text-xs font-semibold text-emerald-200 transition-colors hover:bg-emerald-600 hover:text-white whitespace-nowrap"
                              title={t.paidYesTitle}
                            >
                              {commonT.yes}
                            </button>
                            <button
                              type="button"
                              disabled={summary.state === 'expired'}
                              onClick={() => openEndModal(rest)}
                              className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                                summary.state === 'expired'
                                  ? 'cursor-default border-rose-500/50 bg-rose-600 text-white'
                                  : 'cursor-pointer border-rose-400/35 bg-rose-500/14 text-rose-200 hover:bg-rose-600 hover:text-white'
                              }`}
                              title={
                                summary.state === 'expired'
                                  ? t.paidNoExpiredTitle
                                  : t.paidNoActiveTitle
                              }
                            >
                              {commonT.no}
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          disabled={togglingId === rest.id}
                          onClick={() => handleToggleActive(rest)}
                          className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                            rest.active
                              ? 'border-emerald-400/35 bg-emerald-500/14 text-emerald-200 hover:bg-emerald-500/24'
                              : 'border-[#332D26] bg-[#1C1916] text-[#9E968C] hover:bg-[#26221D]'
                          }`}
                        >
                          {rest.active ? commonT.active : commonT.inactive}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openResetModal(rest)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#332D26] bg-[#1B1815]/90 px-2.5 py-1.5 text-xs font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B] whitespace-nowrap"
                          >
                            <KeyRound className="h-3 w-3 text-[#C9A46B]" aria-hidden="true" />
                            <span>{t.resetCredsBtn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenMenu(rest.slug)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#332D26] bg-[#1B1815]/90 px-2.5 py-1.5 text-xs font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B] whitespace-nowrap"
                          >
                            <span>{t.openMenuBtn}</span>
                            <ExternalLink className="h-3 w-3 text-[#C9A46B]" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Restaurant + Credentials Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="modal-backdrop-in fixed inset-0 z-40 flex items-center justify-center bg-[#060505]/75 p-4 backdrop-blur-sm"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="modal-sheet-in w-full max-w-md overflow-hidden rounded-xl border border-[#C9A46B]/28 bg-[#141210]/94 text-[#F3EFE8] shadow-[0_32px_90px_-20px_rgba(0,0,0,0.95)] backdrop-blur-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#2B251F] px-5 py-4">
              <h3 className="text-base font-semibold text-[#F8F5EF]">{t.createModalTitle}</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label={commonT.close}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#A8A095] transition-colors hover:bg-white/6 hover:text-[#F8F5EF]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 p-5">
              <div>
                <label className="block text-xs font-medium text-[#D6CFC5]">{t.nameLabel}</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={name}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setName(nextName);
                    setSlug(slugify(nextName));
                  }}
                  placeholder={t.namePlaceholder}
                  className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 text-sm text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#D6CFC5]">{t.slugLabel}</label>
                  <input
                    type="text"
                    required
                    maxLength={64}
                    value={slug}
                    onChange={(e) => setSlug(slugify(e.target.value))}
                    placeholder="sahil-lounge"
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 font-mono text-sm text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#D6CFC5]">{t.loginLabel}</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={64}
                    value={loginName}
                    onChange={(e) => setLoginName(normalizeLoginName(e.target.value))}
                    placeholder="admin"
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 font-mono text-sm text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D6CFC5]">{t.passwordLabel}</label>
                <div className="mt-1 flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      maxLength={64}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 pr-9 pl-3 font-mono text-sm font-medium text-[#F5F1EA] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? t.hidePasswordAria : t.showPasswordAria}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-[#8C8378] hover:text-[#F3EFE8]"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPassword(generatePassword(10))}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-1 rounded-lg border border-[#332D26] bg-[#1B1815]/90 px-3 text-xs font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B] whitespace-nowrap"
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-[#C9A46B]" aria-hidden="true" />
                    <span>{t.regenerateBtn}</span>
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-[#8F867B]">{t.credentialsHint}</p>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D6CFC5]">
                  {t.startDateLabel(SESSION_DURATION_DAYS)}
                </label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 text-sm text-[#F5F1EA] [color-scheme:dark] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                />
                <p className="mt-1 text-[11px] text-[#A8A095] tabular-nums">
                  {t.expiresHintPrefix}{' '}
                  <span className="font-semibold text-[#C9A46B]">
                    {formatShortDate(createWindow.expiresDate)}
                  </span>{' '}
                  {t.expiresHintSuffix(SESSION_DURATION_DAYS)}
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D6CFC5]">
                  {t.initialTemplateLabel}
                </label>
                <select
                  value={templateId}
                  onChange={(e) => setTemplateId(e.target.value as MenuTemplateId)}
                  className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 text-sm text-[#F5F1EA] [color-scheme:dark] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                >
                  {DESIGN_TEMPLATES.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {designT.templateNames[tpl.id]?.name ?? tpl.name}
                    </option>
                  ))}
                </select>
              </div>

              {error && (
                <p role="alert" className="text-xs text-rose-300">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-2 border-t border-[#2B251F] pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[40px] cursor-pointer rounded-lg border border-[#332D26] bg-[#1B1815]/90 px-4 text-sm font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B]"
                >
                  {commonT.cancel}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[40px] cursor-pointer rounded-lg bg-[#C9A46B] px-4 text-sm font-semibold text-[#0E0D0C] transition-colors hover:bg-[#D6B581] disabled:opacity-60"
                >
                  {submitting ? t.creatingBtn : t.createSubmitBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Credentials Modal */}
      {resetTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="modal-backdrop-in fixed inset-0 z-40 flex items-center justify-center bg-[#060505]/75 p-4 backdrop-blur-sm"
          onClick={() => setResetTarget(null)}
        >
          <div
            className="modal-sheet-in w-full max-w-md overflow-hidden rounded-xl border border-[#C9A46B]/28 bg-[#141210]/94 text-[#F3EFE8] shadow-[0_32px_90px_-20px_rgba(0,0,0,0.95)] backdrop-blur-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#2B251F] px-5 py-4">
              <h3 className="text-base font-semibold text-[#F8F5EF]">
                {t.resetModalTitle(resetTarget.name)}
              </h3>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                aria-label={commonT.close}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#A8A095] transition-colors hover:bg-white/6 hover:text-[#F8F5EF]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleResetSubmit} className="space-y-4 p-5">
              <div className="rounded-lg border border-[#2E2923] bg-[#0C0B0A]/85 px-3 py-2">
                <p className="text-[11px] font-medium text-[#8F867B]">{t.colSlug}</p>
                <p className="font-mono text-sm font-semibold text-[#C9A46B]">{resetTarget.slug}</p>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D6CFC5]">{t.loginLabel}</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={64}
                  value={resetLogin}
                  onChange={(e) => setResetLogin(normalizeLoginName(e.target.value))}
                  className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 font-mono text-sm text-[#F5F1EA] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D6CFC5]">
                  {t.newPasswordLabel}
                </label>
                <div className="mt-1 flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type={showResetPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      maxLength={64}
                      value={resetPassword}
                      onChange={(e) => setResetPassword(e.target.value)}
                      className="min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 pr-9 pl-3 font-mono text-sm font-medium text-[#F5F1EA] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                    />
                    <button
                      type="button"
                      onClick={() => setShowResetPassword((prev) => !prev)}
                      aria-label={showResetPassword ? t.hidePasswordAria : t.showPasswordAria}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-[#8C8378] hover:text-[#F3EFE8]"
                    >
                      {showResetPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setResetPassword(generatePassword(10))}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-1 rounded-lg border border-[#332D26] bg-[#1B1815]/90 px-3 text-xs font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B] whitespace-nowrap"
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-[#C9A46B]" aria-hidden="true" />
                    <span>{t.regenerateBtn}</span>
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-[#8F867B]">{t.resetWarning}</p>
              </div>

              {error && (
                <p role="alert" className="text-xs text-rose-300">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-2 border-t border-[#2B251F] pt-4">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="min-h-[40px] cursor-pointer rounded-lg border border-[#332D26] bg-[#1B1815]/90 px-4 text-sm font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B]"
                >
                  {commonT.cancel}
                </button>
                <button
                  type="submit"
                  disabled={resetting}
                  className="min-h-[40px] cursor-pointer rounded-lg bg-[#C9A46B] px-4 text-sm font-semibold text-[#0E0D0C] transition-colors hover:bg-[#D6B581] disabled:opacity-60"
                >
                  {resetting ? t.updatingBtn : t.resetSubmitBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment Confirmation / 30-Day Renewal Modal */}
      {renewTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="modal-backdrop-in fixed inset-0 z-40 flex items-center justify-center bg-[#060505]/75 p-4 backdrop-blur-sm"
          onClick={() => setRenewTarget(null)}
        >
          <div
            className="modal-sheet-in w-full max-w-md overflow-hidden rounded-xl border border-[#C9A46B]/28 bg-[#141210]/94 text-[#F3EFE8] shadow-[0_32px_90px_-20px_rgba(0,0,0,0.95)] backdrop-blur-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#2B251F] px-5 py-4">
              <h3 className="text-base font-semibold text-[#F8F5EF]">
                {t.renewModalTitle(renewTarget.name)}
              </h3>
              <button
                type="button"
                onClick={() => setRenewTarget(null)}
                aria-label={commonT.close}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#A8A095] transition-colors hover:bg-white/6 hover:text-[#F8F5EF]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleRenewSubmit} className="space-y-4 p-5">
              <p className="text-xs leading-relaxed text-[#C5BDB2]">
                {t.renewModalDesc(SESSION_DURATION_DAYS)}
              </p>

              <div>
                <label className="block text-xs font-medium text-[#D6CFC5]">
                  {t.renewStartDateLabel}
                </label>
                <input
                  type="date"
                  required
                  value={renewStartDate}
                  onChange={(e) => setRenewStartDate(e.target.value)}
                  className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 text-sm text-[#F5F1EA] [color-scheme:dark] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                />
                <p className="mt-1.5 text-xs text-emerald-300 tabular-nums">
                  {t.renewNewExpires}{' '}
                  <span className="font-semibold">{formatShortDate(renewWindow.expiresDate)}</span>{' '}
                  {t.renewDaysSuffix(SESSION_DURATION_DAYS)}
                </p>
              </div>

              {error && (
                <p role="alert" className="text-xs text-rose-300">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-2 border-t border-[#2B251F] pt-4">
                <button
                  type="button"
                  onClick={() => setRenewTarget(null)}
                  className="min-h-[40px] cursor-pointer rounded-lg border border-[#332D26] bg-[#1B1815]/90 px-4 text-sm font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B]"
                >
                  {commonT.cancel}
                </button>
                <button
                  type="submit"
                  disabled={renewSubmitting}
                  className="min-h-[40px] cursor-pointer rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:opacity-60"
                >
                  {renewSubmitting ? t.updatingBtn : t.renewConfirmBtn(SESSION_DURATION_DAYS)}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* End Session Confirmation Modal */}
      {endTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="modal-backdrop-in fixed inset-0 z-40 flex items-center justify-center bg-[#060505]/75 p-4 backdrop-blur-sm"
          onClick={() => setEndTarget(null)}
        >
          <div
            className="modal-sheet-in w-full max-w-md overflow-hidden rounded-xl border border-[#C9A46B]/28 bg-[#141210]/94 text-[#F3EFE8] shadow-[0_32px_90px_-20px_rgba(0,0,0,0.95)] backdrop-blur-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#2B251F] px-5 py-4">
              <h3 className="text-base font-semibold text-[#F8F5EF]">
                {t.endModalTitle(endTarget.name)}
              </h3>
              <button
                type="button"
                onClick={() => setEndTarget(null)}
                aria-label={commonT.close}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#A8A095] transition-colors hover:bg-white/6 hover:text-[#F8F5EF]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <p className="text-sm leading-relaxed text-[#C5BDB2]">
                {t.endModalDescBefore}{' '}
                <span className="font-semibold text-[#F8F5EF]">{endTarget.name}</span>{' '}
                {t.endModalDescMiddle}{' '}
                <span className="font-semibold text-emerald-300">{commonT.yes}</span>{' '}
                {t.endModalDescAfter(SESSION_DURATION_DAYS)}
              </p>

              {error && (
                <p role="alert" className="text-xs text-rose-300">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-2 border-t border-[#2B251F] pt-4">
                <button
                  type="button"
                  onClick={() => setEndTarget(null)}
                  className="min-h-[40px] cursor-pointer rounded-lg border border-[#332D26] bg-[#1B1815]/90 px-4 text-sm font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B]"
                >
                  {commonT.cancel}
                </button>
                <button
                  type="button"
                  disabled={endSubmitting}
                  onClick={handleConfirmEndSession}
                  className="min-h-[40px] cursor-pointer rounded-lg bg-rose-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-rose-500 disabled:opacity-60"
                >
                  {endSubmitting ? t.stoppingBtn : t.endConfirmBtn}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Super Admin Login & Password Setup Modal */}
      {saCredsModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="modal-backdrop-in fixed inset-0 z-40 flex items-center justify-center bg-[#060505]/75 p-4 backdrop-blur-sm"
          onClick={() => setSaCredsModalOpen(false)}
        >
          <div
            className="modal-sheet-in w-full max-w-md overflow-hidden rounded-xl border border-[#C9A46B]/28 bg-[#141210]/94 text-[#F3EFE8] shadow-[0_32px_90px_-20px_rgba(0,0,0,0.95)] backdrop-blur-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#2B251F] px-5 py-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#C9A46B]" aria-hidden="true" />
                <h3 className="text-base font-semibold text-[#F8F5EF]">{t.saCredsModalTitle}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSaCredsModalOpen(false)}
                aria-label={commonT.close}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#A8A095] transition-colors hover:bg-white/6 hover:text-[#F8F5EF]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveSaCreds} className="space-y-4 p-5">
              <p className="text-xs leading-relaxed text-[#B5AEA4]">{t.saCredsModalDesc}</p>

              {saKeyInfo?.loginName && (
                <div className="rounded-lg border border-emerald-400/25 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-200">
                  {t.saCredsActiveBadge(saKeyInfo.loginName)}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#D6CFC5]">
                  {t.saCredsLoginLabel}
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={64}
                  autoComplete="username"
                  value={saLoginInput}
                  onChange={(e) => setSaLoginInput(normalizeLoginName(e.target.value))}
                  placeholder="superadmin"
                  className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 font-mono text-sm text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D6CFC5]">
                  {t.saCredsPasswordLabel}
                </label>
                <div className="relative mt-1">
                  <input
                    type={showSaPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    maxLength={128}
                    autoComplete="new-password"
                    value={saPasswordInput}
                    onChange={(e) => setSaPasswordInput(e.target.value)}
                    placeholder="••••••••"
                    className="min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 pr-10 pl-3 font-mono text-sm text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSaPassword((prev) => !prev)}
                    aria-label={showSaPassword ? t.hidePasswordAria : t.showPasswordAria}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-[#8C8378] hover:text-[#F3EFE8]"
                  >
                    {showSaPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-[#8F867B]">{t.saCredsPasswordHint}</p>
              </div>

              {error && (
                <p role="alert" className="text-xs text-rose-300">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-2 border-t border-[#2B251F] pt-4">
                <button
                  type="button"
                  onClick={() => setSaCredsModalOpen(false)}
                  className="min-h-[40px] cursor-pointer rounded-lg border border-[#332D26] bg-[#1B1815]/90 px-4 text-sm font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B]"
                >
                  {commonT.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saSaving}
                  className="min-h-[40px] cursor-pointer rounded-lg bg-[#C9A46B] px-4 text-sm font-semibold text-[#0E0D0C] transition-colors hover:bg-[#D6B581] disabled:opacity-60"
                >
                  {saSaving ? t.saCredsSaving : t.saCredsSaveBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
