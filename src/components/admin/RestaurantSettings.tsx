import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  Clock,
  Image as ImageIcon,
  Loader2,
  MessageSquare,
  Palette,
  Upload,
  Wifi,
} from 'lucide-react';
import { resolveDesignConfig } from '../../lib/designTemplates';
import {
  isReservedSlug,
  isSlugAvailable,
  updateRestaurantProfile,
} from '../../lib/firestoreService';
import {
  applyLogoPaletteToDesign,
  extractLogoPalette,
  isFactoryDefaultDesign,
  type GeneratedLogoPalette,
  type LogoPaletteResult,
} from '../../lib/logoPalette';
import { buildPublicMenuUrl, subscribePublicOriginChange } from '../../lib/publicLinks';
import {
  createDefaultWeeklyHours,
  DAY_KEYS,
  DAY_LABELS,
  evaluateOpenStatus,
  sanitizeWeeklyHours,
  summarizeWeeklyHours,
} from '../../lib/workingHours';
import { useLanguage } from '../../lib/LanguageContext';
import { ADMIN_TRANSLATIONS } from '../../data/adminTranslations';
import { slugify, type DayKey, type RestaurantDoc, type WeeklyHoursSchedule } from '../../types/saas';
import { ImagePickerModal } from './ImagePickerModal';

interface RestaurantSettingsProps {
  restaurant: RestaurantDoc;
  sessionKey?: string;
  onSaved: () => Promise<void>;
}

type PaletteModeChoice = 'auto' | 'dark' | 'light';

export function RestaurantSettings({
  restaurant,
  sessionKey,
  onSaved,
}: RestaurantSettingsProps) {
  const { lang } = useLanguage();
  const t = ADMIN_TRANSLATIONS[lang].settings;
  const commonT = ADMIN_TRANSLATIONS[lang].common;

  const [name, setName] = useState(restaurant.name);
  const [slug, setSlug] = useState(restaurant.slug);
  const [logoUrl, setLogoUrl] = useState(restaurant.logoUrl ?? '');
  const [coverUrl, setCoverUrl] = useState(restaurant.coverUrl ?? '');
  const [address, setAddress] = useState(restaurant.address ?? '');
  const [hours, setHours] = useState(restaurant.hours ?? '');
  const [weeklyHours, setWeeklyHours] = useState<WeeklyHoursSchedule>(
    () => sanitizeWeeklyHours(restaurant.weeklyHours) ?? createDefaultWeeklyHours(),
  );
  const [useWeeklyHours, setUseWeeklyHours] = useState<boolean>(
    Boolean(restaurant.weeklyHours),
  );
  const [wifiName, setWifiName] = useState(restaurant.wifiName ?? '');
  const [wifiPassword, setWifiPassword] = useState(restaurant.wifiPassword ?? '');
  const [aiAssistantEnabled, setAiAssistantEnabled] = useState<boolean>(
    restaurant.aiAssistantEnabled !== false,
  );
  const [phone, setPhone] = useState(restaurant.phone ?? '');
  const [instagram, setInstagram] = useState(restaurant.instagram ?? '');
  const [serviceChargePercent, setServiceChargePercent] = useState(
    restaurant.serviceChargePercent !== undefined ? String(restaurant.serviceChargePercent) : '0',
  );
  const [googleMapsUrl, setGoogleMapsUrl] = useState(restaurant.googleMapsUrl ?? '');

  const [logoPalette, setLogoPalette] = useState<LogoPaletteResult | null>(null);
  const [analyzingLogo, setAnalyzingLogo] = useState(false);
  const [applyLogoPalette, setApplyLogoPalette] = useState(
    Boolean(restaurant.logoUrl?.trim() && isFactoryDefaultDesign(restaurant.designConfig)),
  );
  const [paletteMode, setPaletteMode] = useState<PaletteModeChoice>('auto');

  const [pickerTarget, setPickerTarget] = useState<'logo' | 'cover' | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [originTick, setOriginTick] = useState(0);

  useEffect(() => subscribePublicOriginChange(() => setOriginTick((n) => n + 1)), []);

  useEffect(() => {
    const trimmed = logoUrl.trim();
    if (!trimmed) {
      setLogoPalette(null);
      setAnalyzingLogo(false);
      setApplyLogoPalette(false);
      return;
    }

    let cancelled = false;
    setAnalyzingLogo(true);
    extractLogoPalette(trimmed)
      .then((res) => {
        if (cancelled) return;
        setLogoPalette(res);
      })
      .finally(() => {
        if (!cancelled) setAnalyzingLogo(false);
      });

    return () => {
      cancelled = true;
    };
  }, [logoUrl]);

  const activeLogoPalette: GeneratedLogoPalette | null = logoPalette
    ? paletteMode === 'dark'
      ? logoPalette.darkPalette
      : paletteMode === 'light'
        ? logoPalette.lightPalette
        : logoPalette.recommended
    : null;

  const handleLogoChange = (nextUrl: string) => {
    setLogoUrl(nextUrl);
    setPaletteMode('auto');
    if (nextUrl.trim()) {
      setApplyLogoPalette(true);
    } else {
      setApplyLogoPalette(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);

    const cleanSlug = slugify(slug);
    if (!name.trim()) {
      setError(t.errNameRequired);
      return;
    }
    if (cleanSlug.length < 2) {
      setError(t.errSlugShort);
      return;
    }
    if (isReservedSlug(cleanSlug)) {
      setError(t.errSlugReserved);
      return;
    }

    setSaving(true);
    try {
      if (cleanSlug !== restaurant.slug) {
        const free = await isSlugAvailable(cleanSlug, restaurant.id);
        if (!free) {
          setError(t.errSlugTaken(cleanSlug));
          setSaving(false);
          return;
        }
      }

      let resolvedPalette = activeLogoPalette;
      if (applyLogoPalette && logoUrl.trim() && !resolvedPalette) {
        const fresh = await extractLogoPalette(logoUrl.trim());
        if (fresh) {
          setLogoPalette(fresh);
          resolvedPalette =
            paletteMode === 'dark'
              ? fresh.darkPalette
              : paletteMode === 'light'
                ? fresh.lightPalette
                : fresh.recommended;
        }
      }

      const shouldApplyPalette = Boolean(applyLogoPalette && logoUrl.trim() && resolvedPalette);
      const nextDesignConfig =
        shouldApplyPalette && resolvedPalette
          ? applyLogoPaletteToDesign(resolveDesignConfig(restaurant), resolvedPalette)
          : undefined;

      const cleanWeekly = useWeeklyHours ? sanitizeWeeklyHours(weeklyHours) : undefined;
      const effectiveHoursSummary =
        hours.trim() || (cleanWeekly ? summarizeWeeklyHours(cleanWeekly) : '');

      await updateRestaurantProfile({
        restaurant,
        name,
        slug: cleanSlug,
        theme: shouldApplyPalette && resolvedPalette ? resolvedPalette.theme : restaurant.theme,
        accentColor:
          shouldApplyPalette && resolvedPalette
            ? resolvedPalette.accentColor
            : restaurant.accentColor,
        designConfig: nextDesignConfig,
        logoUrl,
        coverUrl,
        address,
        hours: effectiveHoursSummary,
        weeklyHours: cleanWeekly,
        wifiName,
        wifiPassword,
        aiAssistantEnabled,
        phone,
        instagram,
        serviceChargePercent: Math.max(0, Math.min(30, Number(serviceChargePercent) || 0)),
        googleMapsUrl,
        setupCompleted: true,
        sessionKey,
      });

      setSlug(cleanSlug);
      setApplyLogoPalette(false);
      await onSaved();
      setSavedMsg(shouldApplyPalette ? t.savedWithPalette : t.savedSuccess);
      window.setTimeout(() => setSavedMsg(null), 4000);
    } catch {
      setError(t.errSave);
    } finally {
      setSaving(false);
    }
  };

  void originTick;
  const previewUrl = buildPublicMenuUrl(slugify(slug) || restaurant.slug);

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-[#F8F5EF]">{t.title}</h2>
        <p className="text-sm text-[#A8A095]">{t.subtitle}</p>
      </div>

      {/* Brand & Slug */}
      <div className="space-y-4 rounded-xl border border-[#C9A46B]/22 bg-[#141210]/82 p-5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-[#D6CFC5]">{t.nameLabel}</label>
            <input
              type="text"
              required
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 min-h-[42px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 text-sm text-[#F5F1EA] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#D6CFC5]">{t.slugLabel}</label>
            <input
              type="text"
              required
              maxLength={64}
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase())}
              className="mt-1 min-h-[42px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 font-mono text-sm text-[#F5F1EA] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
            />
            <p className="mt-1 truncate text-[11px] text-[#8F867B]">{previewUrl}</p>
          </div>
        </div>

        {/* Cover & Logo */}
        <div className="grid grid-cols-1 gap-4 border-t border-[#2B251F] pt-4 sm:grid-cols-2">
          <div>
            <span className="block text-xs font-medium text-[#D6CFC5]">{t.logoLabel}</span>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              {logoUrl ? (
                <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border border-[#2E2923] bg-[repeating-conic-gradient(#1f1b17_0%_25%,#12100e_0%_50%)] bg-[length:10px_10px] p-1">
                  <img
                    src={logoUrl}
                    alt={t.logoAlt}
                    referrerPolicy="no-referrer"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-[#332D26] bg-[#0C0B0A]/90 text-xs text-[#7E766C]">
                  <ImageIcon className="h-5 w-5" aria-hidden="true" />
                </div>
              )}
              <button
                type="button"
                onClick={() => setPickerTarget('logo')}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#332D26] bg-[#1B1815]/90 px-3 text-xs font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B] whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5 text-[#C9A46B]" aria-hidden="true" />
                <span>{logoUrl ? commonT.change : commonT.uploadFromDevice}</span>
              </button>
              {logoUrl && (
                <button
                  type="button"
                  onClick={() => handleLogoChange('')}
                  className="cursor-pointer text-xs text-[#A8A095] hover:text-rose-300"
                >
                  {commonT.remove}
                </button>
              )}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-[#D6CFC5]">{t.coverLabel}</span>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              {coverUrl ? (
                <img
                  src={coverUrl}
                  alt={t.coverAlt}
                  referrerPolicy="no-referrer"
                  className="h-14 w-24 rounded-md border border-[#2E2923] object-cover"
                />
              ) : (
                <div className="flex h-14 w-24 items-center justify-center rounded-md border border-dashed border-[#332D26] bg-[#0C0B0A]/90 text-[#7E766C]">
                  <ImageIcon className="h-5 w-5" aria-hidden="true" />
                </div>
              )}
              <button
                type="button"
                onClick={() => setPickerTarget('cover')}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#332D26] bg-[#1B1815]/90 px-3 text-xs font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 hover:bg-[#24201B] whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5 text-[#C9A46B]" aria-hidden="true" />
                <span>{coverUrl ? commonT.change : commonT.uploadFromDevice}</span>
              </button>
              {coverUrl && (
                <button
                  type="button"
                  onClick={() => setCoverUrl('')}
                  className="cursor-pointer text-xs text-[#A8A095] hover:text-rose-300"
                >
                  {commonT.remove}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Automatic Logo Color Palette Preview & Toggle */}
        {logoUrl && (analyzingLogo || activeLogoPalette) && (
          <div className="space-y-3 border-t border-[#2B251F] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-[#E8E2D8]">
                <Palette className="h-3.5 w-3.5 text-[#C9A46B]" aria-hidden="true" />
                <span>{t.paletteTitle}</span>
                {logoPalette && (
                  <span className="text-[#8F867B]">
                    · {logoPalette.recommendedTheme === 'dark' ? t.paletteAutoDark : t.paletteAutoLight}
                  </span>
                )}
              </div>

              {logoPalette && (
                <div className="inline-flex rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 p-0.5">
                  {(
                    [
                      { id: 'auto', label: commonT.auto },
                      { id: 'dark', label: commonT.dark },
                      { id: 'light', label: commonT.light },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setPaletteMode(opt.id);
                        setApplyLogoPalette(true);
                      }}
                      className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        paletteMode === opt.id
                          ? 'bg-[#C9A46B] text-[#0E0D0C]'
                          : 'text-[#A8A095] hover:text-[#F5F1EA]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {analyzingLogo ? (
              <div className="flex items-center gap-2 text-xs text-[#A8A095]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C9A46B]" aria-hidden="true" />
                <span>{t.analyzingLogo}</span>
              </div>
            ) : activeLogoPalette ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {[
                    { label: t.tokenBg, hex: activeLogoPalette.backgroundColor },
                    { label: t.tokenSurface, hex: activeLogoPalette.surfaceColor },
                    { label: t.tokenText, hex: activeLogoPalette.textColor },
                    { label: t.tokenAccent, hex: activeLogoPalette.accentColor },
                  ].map((token) => (
                    <div
                      key={token.label}
                      className="flex items-center gap-2 rounded-lg border border-[#2B251F] bg-[#0C0B0A]/80 px-2.5 py-2"
                    >
                      <span
                        className="h-5 w-5 shrink-0 rounded-md border border-white/20"
                        style={{ backgroundColor: token.hex }}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-medium text-[#D6CFC5]">{token.label}</p>
                        <p className="font-mono text-[10px] text-[#8F867B] uppercase">{token.hex}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#D6CFC5]">
                  <input
                    type="checkbox"
                    checked={applyLogoPalette}
                    onChange={(e) => setApplyLogoPalette(e.target.checked)}
                    className="h-4 w-4 rounded border-[#3A332C] accent-[#C9A46B]"
                  />
                  <span>{t.applyPaletteCheckbox}</span>
                </label>
              </div>
            ) : null}
          </div>
        )}
      </div>

      {/* Contact Info */}
      <div className="space-y-4 rounded-xl border border-[#C9A46B]/22 bg-[#141210]/82 p-5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl">
        <h3 className="text-sm font-semibold text-[#F8F5EF]">{t.contactTitle}</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-[#D6CFC5]">{t.addressLabel}</label>
            <input
              type="text"
              maxLength={200}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={t.addressPlaceholder}
              className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 text-sm text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#D6CFC5]">{t.hoursLabel}</label>
            <input
              type="text"
              maxLength={80}
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              placeholder={t.hoursPlaceholder}
              className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 text-sm text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#D6CFC5]">{t.phoneLabel}</label>
            <input
              type="text"
              maxLength={40}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+994 50 000 00 00"
              className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 text-sm text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#D6CFC5]">{t.instagramLabel}</label>
            <input
              type="text"
              maxLength={80}
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
              placeholder={t.instagramPlaceholder}
              className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 text-sm text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#D6CFC5]">
              {lang === 'ru'
                ? 'Сервисный сбор (%)'
                : lang === 'en'
                  ? 'Service charge (%)'
                  : 'Servis haqqı (%)'}
            </label>
            <input
              type="number"
              min={0}
              max={30}
              step="0.5"
              value={serviceChargePercent}
              onChange={(e) => setServiceChargePercent(e.target.value)}
              placeholder="10"
              className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 text-sm text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
            />
            <p className="mt-1 text-[11px] text-[#8F867B]">
              {lang === 'ru'
                ? '0 — скрыть; например 10 покажет «+10% обслуживание» в меню.'
                : lang === 'en'
                  ? 'Set 0 to hide; e.g. 10 displays "+10% service charge" in the menu.'
                  : '0 olduqda gizlənir; məsələn 10 yazdıqda menyuda "+10% servis haqqı" görünür.'}
            </p>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#D6CFC5]">
              {lang === 'ru'
                ? 'Ссылка Google Maps для отзывов (4–5★)'
                : lang === 'en'
                  ? 'Google Maps review link (4–5★)'
                  : 'Google Maps rəy linki (4–5★)'}
            </label>
            <input
              type="url"
              maxLength={400}
              value={googleMapsUrl}
              onChange={(e) => setGoogleMapsUrl(e.target.value)}
              placeholder="https://g.page/r/..."
              className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 text-sm text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
            />
            <p className="mt-1 text-[11px] text-[#8F867B]">
              {lang === 'ru'
                ? 'Гости с оценкой 4–5★ автоматически направляются по этой ссылке.'
                : lang === 'en'
                  ? 'Guests giving 4–5★ are guided straight to this Google Maps link.'
                  : '4–5 ulduz verən qonaqlar bir toxunuşla bu Google Maps linkinə yönləndirilir.'}
            </p>
          </div>
        </div>
      </div>

      {/* Guest Wi-Fi Settings */}
      <div className="space-y-4 rounded-xl border border-[#C9A46B]/22 bg-[#141210]/82 p-5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl">
        <div className="flex items-center gap-2.5">
          <Wifi className="h-4 w-4 text-[#C9A46B]" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-semibold text-[#F8F5EF]">
              {lang === 'ru'
                ? 'Гостевой Wi-Fi в меню'
                : lang === 'en'
                  ? 'Guest Wi-Fi in Menu'
                  : 'Menyuda Qonaq Wi-Fi'}
            </h3>
            <p className="text-xs text-[#A8A095]">
              {lang === 'ru'
                ? 'Гости копируют пароль Wi-Fi в одно касание прямо из шапки QR-меню.'
                : lang === 'en'
                  ? 'Guests copy your Wi-Fi password in one tap from the menu header.'
                  : 'Qonaqlar menyu başlığından 1 kliklə Wi-Fi parolunu kopyalaya bilərlər.'}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-[#D6CFC5]">
              {lang === 'ru'
                ? 'Название сети (SSID)'
                : lang === 'en'
                  ? 'Wi-Fi Network Name (SSID)'
                  : 'Wi-Fi şəbəkə adı (SSID)'}
            </label>
            <input
              type="text"
              maxLength={64}
              value={wifiName}
              onChange={(e) => setWifiName(e.target.value)}
              placeholder="Qrinova_Guest"
              className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 font-mono text-sm text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#D6CFC5]">
              {lang === 'ru'
                ? 'Пароль Wi-Fi'
                : lang === 'en'
                  ? 'Wi-Fi Password'
                  : 'Wi-Fi parolu'}
            </label>
            <input
              type="text"
              maxLength={64}
              value={wifiPassword}
              onChange={(e) => setWifiPassword(e.target.value)}
              placeholder="qrinova2026"
              className="mt-1 min-h-[40px] w-full rounded-lg border border-[#2E2923] bg-[#0C0B0A]/90 px-3 font-mono text-sm text-[#F5F1EA] placeholder:text-[#6E665D] focus:border-[#C9A46B] focus:outline-none focus:ring-2 focus:ring-[#C9A46B]/25"
            />
          </div>
        </div>
      </div>

      {/* 7-Day Working Hours with Live Open/Closed Status */}
      <div className="space-y-4 rounded-xl border border-[#C9A46B]/22 bg-[#141210]/82 p-5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Clock className="h-4 w-4 text-[#C9A46B]" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-[#F8F5EF]">
                {lang === 'ru'
                  ? 'Часы работы по дням (живой статус Открыто/Закрыто)'
                  : lang === 'en'
                    ? '7-Day Working Hours (Live Open/Closed Status)'
                    : '7 Günlük İş Saatları (Canlı Açıq / Bağlı statusu)'}
              </h3>
              <p className="text-xs text-[#A8A095]">
                {lang === 'ru'
                  ? 'Показывает гостям текущий статус по времени Баку и график на неделю.'
                  : lang === 'en'
                    ? 'Automatically displays live Open/Closed status in Baku time and full weekly schedule.'
                    : 'Bakı vaxtı ilə canlı Açıq/Bağlı statusunu və tam həftəlik qrafiki menyuda göstərir.'}
              </p>
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#E8E2D8]">
            <input
              type="checkbox"
              checked={useWeeklyHours}
              onChange={(e) => setUseWeeklyHours(e.target.checked)}
              className="h-4 w-4 rounded border-[#3A332C] accent-[#C9A46B]"
            />
            <span>
              {lang === 'ru' ? 'Включить график' : lang === 'en' ? 'Enable schedule' : 'Aktiv et'}
            </span>
          </label>
        </div>

        {useWeeklyHours && (() => {
          const livePreview = evaluateOpenStatus(weeklyHours);
          const dayLabels = DAY_LABELS[lang];
          const updateDay = (
            dayKey: DayKey,
            patch: Partial<{ open: string; close: string; closed: boolean }>,
          ) => {
            setWeeklyHours((prev) => ({
              ...prev,
              [dayKey]: { ...prev[dayKey], ...patch },
            }));
          };
          const applyMondayToAll = () => {
            const mon = weeklyHours.mon;
            setWeeklyHours({
              mon: { ...mon },
              tue: { ...mon },
              wed: { ...mon },
              thu: { ...mon },
              fri: { ...mon },
              sat: { ...mon },
              sun: { ...mon },
            });
          };

          return (
            <div className="space-y-3 border-t border-[#2B251F] pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span
                  className={`font-semibold ${
                    livePreview.isOpen ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {livePreview.isOpen
                    ? lang === 'ru'
                      ? 'Сейчас открыто (GMT+4)'
                      : lang === 'en'
                        ? 'Currently Open (GMT+4)'
                        : 'Hazırda açıqdır (Bakı vaxtı)'
                    : lang === 'ru'
                      ? 'Сейчас закрыто (GMT+4)'
                      : lang === 'en'
                        ? 'Currently Closed (GMT+4)'
                        : 'Hazırda bağlıdır (Bakı vaxtı)'}
                </span>
                <button
                  type="button"
                  onClick={applyMondayToAll}
                  className="cursor-pointer rounded-md border border-[#332D26] bg-[#1B1815] px-2.5 py-1.5 text-[11px] font-medium text-[#E8E2D8] transition-colors hover:border-[#C9A46B]/55 whitespace-nowrap"
                >
                  {lang === 'ru'
                    ? 'Применить Пн ко всем дням'
                    : lang === 'en'
                      ? 'Apply Monday to all days'
                      : 'Bazar ertəsini bütün günlərə tətbiq et'}
                </button>
              </div>

              <div className="space-y-2">
                {DAY_KEYS.map((dayKey) => {
                  const row = weeklyHours[dayKey];
                  return (
                    <div
                      key={dayKey}
                      className="grid grid-cols-1 items-center gap-2 rounded-lg border border-[#2B251F] bg-[#0C0B0A]/70 px-3 py-2 sm:grid-cols-[150px_auto_1fr]"
                    >
                      <span className="text-xs font-medium text-[#E8E2D8]">
                        {dayLabels[dayKey].full}
                      </span>
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#A8A095]">
                        <input
                          type="checkbox"
                          checked={!row.closed}
                          onChange={(e) => updateDay(dayKey, { closed: !e.target.checked })}
                          className="h-4 w-4 rounded border-[#3A332C] accent-[#C9A46B]"
                        />
                        <span>
                          {!row.closed
                            ? lang === 'ru'
                              ? 'Открыто'
                              : lang === 'en'
                                ? 'Open'
                                : 'Açıq'
                            : lang === 'ru'
                              ? 'Выходной'
                              : lang === 'en'
                                ? 'Closed'
                                : 'Bağlı'}
                        </span>
                      </label>
                      <div className="flex items-center gap-2 sm:justify-end">
                        <input
                          type="time"
                          disabled={row.closed}
                          value={row.open}
                          onChange={(e) => updateDay(dayKey, { open: e.target.value || '09:00' })}
                          className="min-h-[36px] rounded-md border border-[#2E2923] bg-[#141210] px-2 font-mono text-xs text-[#F5F1EA] tabular-nums disabled:opacity-40"
                        />
                        <span className="text-xs text-[#8F867B]">–</span>
                        <input
                          type="time"
                          disabled={row.closed}
                          value={row.close}
                          onChange={(e) => updateDay(dayKey, { close: e.target.value || '23:00' })}
                          className="min-h-[36px] rounded-md border border-[#2E2923] bg-[#141210] px-2 font-mono text-xs text-[#F5F1EA] tabular-nums disabled:opacity-40"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}
      </div>

      {/* Qrinova AI Ordering Assistant Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#C9A46B]/22 bg-[#141210]/82 p-5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#C9A46B]/30 bg-[#0C0B0A] text-[#C9A46B]">
            <MessageSquare className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-[#F8F5EF]">
              {lang === 'ru'
                ? 'AI-ассистент «Qrinova» в меню'
                : lang === 'en'
                  ? 'Qrinova AI Ordering Assistant'
                  : 'Qrinova AI Sifariş Asistantı'}
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-[#A8A095]">
              {lang === 'ru'
                ? 'Автоматически рекомендует блюда строго по вашему активному меню и собирает готовый список заказа для официанта (AZ/RU/EN/AR).'
                : lang === 'en'
                  ? 'Recommends dishes strictly from your live menu and builds a clean Waiter Order List for guests (AZ/RU/EN/AR).'
                  : 'Yalnız aktiv menyunuza əsasən qonaqlara yemək, içki və set tövsiyə edir və ofisianta göstərmək üçün hazır sifariş siyahısı hazırlayır.'}
            </p>
          </div>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-[#F5F1EA]">
          <input
            type="checkbox"
            checked={aiAssistantEnabled}
            onChange={(e) => setAiAssistantEnabled(e.target.checked)}
            className="h-4 w-4 rounded border-[#3A332C] accent-[#C9A46B]"
          />
          <span>
            {aiAssistantEnabled
              ? lang === 'ru'
                ? 'Активен'
                : lang === 'en'
                  ? 'Enabled'
                  : 'Aktivdir'
              : lang === 'ru'
                ? 'Отключён'
                : lang === 'en'
                  ? 'Disabled'
                  : 'Deaktivdir'}
          </span>
        </label>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-rose-500/35 bg-rose-500/14 px-4 py-2.5 text-sm text-rose-200 backdrop-blur-md">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="min-h-[42px] cursor-pointer rounded-lg bg-[#C9A46B] px-5 text-sm font-semibold text-[#0E0D0C] transition-colors hover:bg-[#D6B581] disabled:opacity-60"
        >
          {saving ? commonT.saving : t.saveChangesBtn}
        </button>
        {savedMsg && (
          <span role="status" className="inline-flex items-center gap-1 text-xs font-medium text-emerald-300">
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
            {savedMsg}
          </span>
        )}
      </div>

      <ImagePickerModal
        open={pickerTarget !== null}
        slot={pickerTarget ?? 'logo'}
        currentUrl={pickerTarget === 'logo' ? logoUrl : coverUrl}
        onSelect={(url) => {
          if (pickerTarget === 'logo') handleLogoChange(url);
          if (pickerTarget === 'cover') setCoverUrl(url);
        }}
        onClose={() => setPickerTarget(null)}
      />
    </form>
  );
}
