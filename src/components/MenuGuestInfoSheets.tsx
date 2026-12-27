import { useEffect, useState } from 'react';
import { Check, Clock, Copy, Eye, EyeOff, Wifi, X } from 'lucide-react';
import type { MenuLanguage } from '../types/menu';
import type { WeeklyHoursSchedule } from '../types/saas';
import {
  DAY_KEYS,
  DAY_LABELS,
  evaluateOpenStatus,
  formatDayRange,
} from '../lib/workingHours';

export interface GuestSheetTheme {
  isLight: boolean;
  bg: string;
  surface: string;
  text: string;
  mutedText: string;
  borderCol: string;
  accent: string;
  btnTextOnAccent: string;
  headingFontStack: string;
  cardRadius: string;
}

const INFO_COPY: Record<
  MenuLanguage,
  {
    wifiTitle: string;
    wifiSubtitle: string;
    networkLabel: string;
    passwordLabel: string;
    noPassword: string;
    copyPassword: string;
    copyNetwork: string;
    copied: string;
    showPass: string;
    hidePass: string;
    hoursTitle: string;
    hoursSubtitle: string;
    openNow: string;
    closedNow: string;
    untilTime: (time: string) => string;
    opensTodayAt: (time: string) => string;
    opensDayAt: (day: string, time: string) => string;
    closedDay: string;
    todayTag: string;
    bakuTimeNote: string;
    close: string;
  }
> = {
  az: {
    wifiTitle: 'Qonaq Wi-Fi',
    wifiSubtitle: 'Şəbəkəyə qoşulmaq üçün parolu bir toxunuşla kopyalayın.',
    networkLabel: 'Şəbəkə adı (SSID)',
    passwordLabel: 'Wi-Fi parolu',
    noPassword: 'Parolsuz açıq şəbəkə',
    copyPassword: 'Parolu kopyala',
    copyNetwork: 'Şəbəkə adını kopyala',
    copied: 'Kopyalandı',
    showPass: 'Parolu göstər',
    hidePass: 'Parolu gizlət',
    hoursTitle: 'İş saatları',
    hoursSubtitle: 'Həftəlik açılış və bağlanış cədvəli',
    openNow: 'Hazırda açıqdır',
    closedNow: 'Hazırda bağlıdır',
    untilTime: (time) => (time === '24/7' ? '24 saat açıqdır' : `${time}-dək açıqdır`),
    opensTodayAt: (time) => `Bu gün ${time}-də açılır`,
    opensDayAt: (day, time) => `${day} ${time}-də açılır`,
    closedDay: 'Bağlıdır',
    todayTag: 'Bu gün',
    bakuTimeNote: 'Bakı vaxtı ilə (GMT+4)',
    close: 'Bağla',
  },
  en: {
    wifiTitle: 'Guest Wi-Fi',
    wifiSubtitle: 'Copy the password in one tap to connect immediately.',
    networkLabel: 'Network name (SSID)',
    passwordLabel: 'Wi-Fi password',
    noPassword: 'Open network (no password)',
    copyPassword: 'Copy password',
    copyNetwork: 'Copy network name',
    copied: 'Copied',
    showPass: 'Show password',
    hidePass: 'Hide password',
    hoursTitle: 'Working Hours',
    hoursSubtitle: 'Weekly opening and closing schedule',
    openNow: 'Open now',
    closedNow: 'Closed now',
    untilTime: (time) => (time === '24/7' ? 'Open 24 hours' : `Open until ${time}`),
    opensTodayAt: (time) => `Opens today at ${time}`,
    opensDayAt: (day, time) => `Opens ${day} at ${time}`,
    closedDay: 'Closed',
    todayTag: 'Today',
    bakuTimeNote: 'Baku local time (GMT+4)',
    close: 'Close',
  },
  ru: {
    wifiTitle: 'Гостевой Wi-Fi',
    wifiSubtitle: 'Скопируйте пароль в одно касание для быстрого подключения.',
    networkLabel: 'Название сети (SSID)',
    passwordLabel: 'Пароль Wi-Fi',
    noPassword: 'Открытая сеть без пароля',
    copyPassword: 'Скопировать пароль',
    copyNetwork: 'Скопировать имя сети',
    copied: 'Скопировано',
    showPass: 'Показать пароль',
    hidePass: 'Скрыть пароль',
    hoursTitle: 'Часы работы',
    hoursSubtitle: 'Еженедельный график работы',
    openNow: 'Сейчас открыто',
    closedNow: 'Сейчас закрыто',
    untilTime: (time) => (time === '24/7' ? 'Круглосуточно' : `Открыто до ${time}`),
    opensTodayAt: (time) => `Откроется сегодня в ${time}`,
    opensDayAt: (day, time) => `Откроется (${day}) в ${time}`,
    closedDay: 'Выходной',
    todayTag: 'Сегодня',
    bakuTimeNote: 'Бакинское время (GMT+4)',
    close: 'Закрыть',
  },
  ar: {
    wifiTitle: 'واي فاي للضيوف',
    wifiSubtitle: 'انسخ كلمة المرور بلمسة واحدة للاتصال فوراً.',
    networkLabel: 'اسم الشبكة (SSID)',
    passwordLabel: 'كلمة مرور الواي فاي',
    noPassword: 'شبكة مفتوحة بدون كلمة مرور',
    copyPassword: 'نسخ كلمة المرور',
    copyNetwork: 'نسخ اسم الشبكة',
    copied: 'تم النسخ',
    showPass: 'إظهار كلمة المرور',
    hidePass: 'إخفاء كلمة المرور',
    hoursTitle: 'ساعات العمل',
    hoursSubtitle: 'جدول العمل الأسبوعي',
    openNow: 'مفتوح الآن',
    closedNow: 'مغلق الآن',
    untilTime: (time) => (time === '24/7' ? 'مفتوح 24 ساعة' : `مفتوح حتى ${time}`),
    opensTodayAt: (time) => `يفتح اليوم الساعة ${time}`,
    opensDayAt: (day, time) => `يفتح ${day} الساعة ${time}`,
    closedDay: 'مغلق',
    todayTag: 'اليوم',
    bakuTimeNote: 'بتوقيت باكو (GMT+4)',
    close: 'إغلاق',
  },
};

async function copyTextSafe(value: string): Promise<boolean> {
  if (!value) return false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const el = document.createElement('textarea');
    el.value = value;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

interface WifiInfoSheetProps {
  open: boolean;
  onClose: () => void;
  restaurantName: string;
  wifiName?: string;
  wifiPassword?: string;
  lang: MenuLanguage;
  theme: GuestSheetTheme;
}

export function WifiInfoSheet({
  open,
  onClose,
  restaurantName,
  wifiName,
  wifiPassword,
  lang,
  theme,
}: WifiInfoSheetProps) {
  const copy = INFO_COPY[lang];
  const [showPass, setShowPass] = useState(true);
  const [copiedField, setCopiedField] = useState<'pass' | 'ssid' | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const cleanSsid = (wifiName || '').trim();
  const cleanPass = (wifiPassword || '').trim();

  const handleCopy = async (field: 'pass' | 'ssid', val: string) => {
    const ok = await copyTextSafe(val);
    if (ok) {
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 2200);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={copy.wifiTitle}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
        className="w-full max-w-md rounded-t-3xl border p-5 shadow-2xl transition-transform sm:rounded-2xl sm:p-6"
        style={{
          backgroundColor: theme.surface,
          borderColor: theme.borderCol,
          color: theme.text,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full opacity-25 sm:hidden" style={{ backgroundColor: theme.text }} />
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
              style={{
                borderColor: theme.borderCol,
                backgroundColor: theme.bg,
                color: theme.accent,
              }}
            >
              <Wifi className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                className="text-xl font-semibold tracking-tight"
                style={{ fontFamily: theme.headingFontStack }}
              >
                {copy.wifiTitle}
              </h2>
              <p className="text-xs" style={{ color: theme.mutedText }}>
                {restaurantName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.close}
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition-opacity hover:opacity-80"
            style={{ borderColor: theme.borderCol, color: theme.mutedText }}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed" style={{ color: theme.mutedText }}>
          {copy.wifiSubtitle}
        </p>

        <div className="mt-4 space-y-3">
          {cleanSsid && (
            <div
              className="flex items-center justify-between gap-3 rounded-xl border px-4 py-3"
              style={{ borderColor: theme.borderCol, backgroundColor: theme.bg }}
            >
              <div className="min-w-0">
                <p className="text-[11px] font-medium" style={{ color: theme.mutedText }}>
                  {copy.networkLabel}
                </p>
                <p className="mt-0.5 truncate font-mono text-sm font-semibold">{cleanSsid}</p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('ssid', cleanSsid)}
                className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-opacity hover:opacity-85 whitespace-nowrap"
                style={{ borderColor: theme.borderCol, color: theme.text }}
              >
                {copiedField === 'ssid' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                    <span>{copy.copied}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" style={{ color: theme.accent }} aria-hidden="true" />
                    <span>SSID</span>
                  </>
                )}
              </button>
            </div>
          )}

          <div
            className="rounded-xl border px-4 py-3"
            style={{ borderColor: theme.borderCol, backgroundColor: theme.bg }}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-medium" style={{ color: theme.mutedText }}>
                {copy.passwordLabel}
              </p>
              {cleanPass && (
                <button
                  type="button"
                  onClick={() => setShowPass((prev) => !prev)}
                  aria-label={showPass ? copy.hidePass : copy.showPass}
                  className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 text-xs font-medium transition-opacity hover:opacity-80"
                  style={{ color: theme.mutedText }}
                >
                  {showPass ? (
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              )}
            </div>
            <p className="mt-1 break-all font-mono text-lg font-semibold tracking-wide">
              {cleanPass ? (showPass ? cleanPass : '•'.repeat(Math.min(16, cleanPass.length))) : copy.noPassword}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleCopy(cleanPass ? 'pass' : 'ssid', cleanPass || cleanSsid)}
          disabled={!cleanPass && !cleanSsid}
          className="mt-5 flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-transform active:scale-[0.98] disabled:opacity-50"
          style={{
            backgroundColor: theme.accent,
            color: theme.btnTextOnAccent,
          }}
        >
          {copiedField === 'pass' || (!cleanPass && copiedField === 'ssid') ? (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>{copy.copied}</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" aria-hidden="true" />
              <span>{cleanPass ? copy.copyPassword : copy.copyNetwork}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}

interface WorkingHoursSheetProps {
  open: boolean;
  onClose: () => void;
  restaurantName: string;
  weeklyHours?: WeeklyHoursSchedule;
  legacyHours?: string;
  lang: MenuLanguage;
  theme: GuestSheetTheme;
}

export function WorkingHoursSheet({
  open,
  onClose,
  restaurantName,
  weeklyHours,
  legacyHours,
  lang,
  theme,
}: WorkingHoursSheetProps) {
  const copy = INFO_COPY[lang];

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const status = weeklyHours ? evaluateOpenStatus(weeklyHours) : null;
  const dayLabels = DAY_LABELS[lang];

  const statusDetail = status
    ? status.isOpen && status.activeCloseTime
      ? copy.untilTime(status.activeCloseTime)
      : status.nextOpen
        ? status.nextOpen.isToday
          ? copy.opensTodayAt(status.nextOpen.time)
          : copy.opensDayAt(dayLabels[status.nextOpen.dayKey].full, status.nextOpen.time)
        : ''
    : '';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={copy.hoursTitle}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
        className="w-full max-w-md rounded-t-3xl border p-5 shadow-2xl sm:rounded-2xl sm:p-6"
        style={{
          backgroundColor: theme.surface,
          borderColor: theme.borderCol,
          color: theme.text,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full opacity-25 sm:hidden" style={{ backgroundColor: theme.text }} />
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
              style={{
                borderColor: theme.borderCol,
                backgroundColor: theme.bg,
                color: theme.accent,
              }}
            >
              <Clock className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                className="text-xl font-semibold tracking-tight"
                style={{ fontFamily: theme.headingFontStack }}
              >
                {copy.hoursTitle}
              </h2>
              <p className="text-xs" style={{ color: theme.mutedText }}>
                {restaurantName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.close}
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition-opacity hover:opacity-80"
            style={{ borderColor: theme.borderCol, color: theme.mutedText }}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {status && (
          <div
            className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3"
            style={{
              borderColor: theme.borderCol,
              backgroundColor: theme.bg,
            }}
          >
            <span
              className={`text-sm font-semibold ${
                status.isOpen
                  ? theme.isLight
                    ? 'text-emerald-700'
                    : 'text-emerald-400'
                  : theme.isLight
                    ? 'text-rose-700'
                    : 'text-rose-400'
              }`}
            >
              {status.isOpen ? copy.openNow : copy.closedNow}
            </span>
            {statusDetail && (
              <span className="text-xs font-medium tabular-nums" style={{ color: theme.mutedText }}>
                {statusDetail}
              </span>
            )}
          </div>
        )}

        {weeklyHours ? (
          <div className="mt-4 divide-y" style={{ borderColor: theme.borderCol }}>
            {DAY_KEYS.map((dayKey) => {
              const isToday = status?.todayKey === dayKey;
              const sched = weeklyHours[dayKey];
              return (
                <div
                  key={dayKey}
                  className="flex items-center justify-between gap-3 py-2.5 text-sm"
                  style={{
                    borderColor: theme.borderCol,
                    fontWeight: isToday ? 600 : 400,
                    color: isToday ? theme.text : theme.mutedText,
                  }}
                >
                  <div className="flex items-center gap-2">
                    <span>{dayLabels[dayKey].full}</span>
                    {isToday && (
                      <span className="text-[11px] font-semibold" style={{ color: theme.accent }}>
                        · {copy.todayTag}
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-xs tabular-nums sm:text-sm">
                    {formatDayRange(sched, copy.closedDay)}
                  </span>
                </div>
              );
            })}
          </div>
        ) : legacyHours ? (
          <div
            className="mt-4 rounded-xl border px-4 py-3 text-sm font-medium tabular-nums"
            style={{ borderColor: theme.borderCol, backgroundColor: theme.bg }}
          >
            {legacyHours}
          </div>
        ) : null}

        <p className="mt-4 text-xs" style={{ color: theme.mutedText }}>
          {copy.bakuTimeNote}
        </p>
      </div>
    </div>
  );
}
