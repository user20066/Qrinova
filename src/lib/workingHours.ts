import type { MenuLanguage } from '../types/menu';
import type { DayHoursSchedule, DayKey, WeeklyHoursSchedule } from '../types/saas';

export const DAY_KEYS: readonly DayKey[] = [
  'mon',
  'tue',
  'wed',
  'thu',
  'fri',
  'sat',
  'sun',
] as const;

export const TIME_HHMM_RE = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

export const DAY_LABELS: Record<MenuLanguage, Record<DayKey, { short: string; full: string }>> = {
  az: {
    mon: { short: 'B.e', full: 'Bazar ertəsi' },
    tue: { short: 'Ç.a', full: 'Çərşənbə axşamı' },
    wed: { short: 'Ç.', full: 'Çərşənbə' },
    thu: { short: 'C.a', full: 'Cümə axşamı' },
    fri: { short: 'C.', full: 'Cümə' },
    sat: { short: 'Ş.', full: 'Şənbə' },
    sun: { short: 'B.', full: 'Bazar' },
  },
  en: {
    mon: { short: 'Mon', full: 'Monday' },
    tue: { short: 'Tue', full: 'Tuesday' },
    wed: { short: 'Wed', full: 'Wednesday' },
    thu: { short: 'Thu', full: 'Thursday' },
    fri: { short: 'Fri', full: 'Friday' },
    sat: { short: 'Sat', full: 'Saturday' },
    sun: { short: 'Sun', full: 'Sunday' },
  },
  ru: {
    mon: { short: 'Пн', full: 'Понедельник' },
    tue: { short: 'Вт', full: 'Вторник' },
    wed: { short: 'Ср', full: 'Среда' },
    thu: { short: 'Чт', full: 'Четверг' },
    fri: { short: 'Пт', full: 'Пятница' },
    sat: { short: 'Сб', full: 'Суббота' },
    sun: { short: 'Вс', full: 'Воскресенье' },
  },
  ar: {
    mon: { short: 'إثن', full: 'الإثنين' },
    tue: { short: 'ثلا', full: 'الثلاثاء' },
    wed: { short: 'أرب', full: 'الأربعاء' },
    thu: { short: 'خمي', full: 'الخميس' },
    fri: { short: 'جمع', full: 'الجمعة' },
    sat: { short: 'سبت', full: 'السبت' },
    sun: { short: 'أحد', full: 'الأحد' },
  },
};

export function createDefaultWeeklyHours(
  open = '09:00',
  close = '23:00',
): WeeklyHoursSchedule {
  const safeOpen = TIME_HHMM_RE.test(open) ? open : '09:00';
  const safeClose = TIME_HHMM_RE.test(close) ? close : '23:00';
  return {
    mon: { open: safeOpen, close: safeClose, closed: false },
    tue: { open: safeOpen, close: safeClose, closed: false },
    wed: { open: safeOpen, close: safeClose, closed: false },
    thu: { open: safeOpen, close: safeClose, closed: false },
    fri: { open: safeOpen, close: safeClose, closed: false },
    sat: { open: safeOpen, close: safeClose, closed: false },
    sun: { open: safeOpen, close: safeClose, closed: false },
  };
}

export function sanitizeWeeklyHours(raw: unknown): WeeklyHoursSchedule | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const record = raw as Record<string, unknown>;
  const result = {} as WeeklyHoursSchedule;
  let validCount = 0;

  for (const key of DAY_KEYS) {
    const entry = record[key];
    if (entry && typeof entry === 'object') {
      const obj = entry as Record<string, unknown>;
      const open = typeof obj.open === 'string' && TIME_HHMM_RE.test(obj.open.trim())
        ? obj.open.trim()
        : '09:00';
      const close = typeof obj.close === 'string' && TIME_HHMM_RE.test(obj.close.trim())
        ? obj.close.trim()
        : '23:00';
      const closed = Boolean(obj.closed);
      result[key] = { open, close, closed };
      validCount += 1;
    } else {
      result[key] = { open: '09:00', close: '23:00', closed: false };
    }
  }

  return validCount > 0 ? result : undefined;
}

function parseMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  return Number(hStr) * 60 + Number(mStr);
}

const WEEKDAY_MAP: Record<string, DayKey> = {
  Mon: 'mon',
  Tue: 'tue',
  Wed: 'wed',
  Thu: 'thu',
  Fri: 'fri',
  Sat: 'sat',
  Sun: 'sun',
};

export interface LiveOpenStatus {
  isOpen: boolean;
  todayKey: DayKey;
  todaySchedule: DayHoursSchedule;
  activeCloseTime?: string;
  nextOpen?: {
    dayKey: DayKey;
    time: string;
    isToday: boolean;
  };
}

function getTimeInZone(
  date: Date,
  timeZone: string,
): { dayKey: DayKey; minutes: number } {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(date);
    const weekdayStr = parts.find((p) => p.type === 'weekday')?.value ?? 'Mon';
    const hourVal = Number(parts.find((p) => p.type === 'hour')?.value ?? '0') % 24;
    const minVal = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
    return {
      dayKey: WEEKDAY_MAP[weekdayStr] ?? 'mon',
      minutes: hourVal * 60 + minVal,
    };
  } catch {
    const jsDay = date.getDay(); // 0=Sun..6=Sat
    const dayKey = DAY_KEYS[(jsDay + 6) % 7];
    return {
      dayKey,
      minutes: date.getHours() * 60 + date.getMinutes(),
    };
  }
}

export function evaluateOpenStatus(
  weeklyHours: WeeklyHoursSchedule,
  now: Date = new Date(),
  timeZone = 'Asia/Baku',
): LiveOpenStatus {
  const { dayKey: todayKey, minutes: nowMin } = getTimeInZone(now, timeZone);
  const todayIdx = DAY_KEYS.indexOf(todayKey);
  const prevKey = DAY_KEYS[(todayIdx + 6) % 7];

  const todaySchedule = weeklyHours[todayKey];
  const prevSchedule = weeklyHours[prevKey];

  // 1) Check yesterday's overnight shift spilling into early hours of today
  if (!prevSchedule.closed) {
    const prevOpen = parseMinutes(prevSchedule.open);
    const prevClose = parseMinutes(prevSchedule.close);
    if (prevClose < prevOpen && nowMin < prevClose) {
      return {
        isOpen: true,
        todayKey,
        todaySchedule,
        activeCloseTime: prevSchedule.close,
      };
    }
  }

  // 2) Check today's schedule
  if (!todaySchedule.closed) {
    const openMin = parseMinutes(todaySchedule.open);
    const closeMin = parseMinutes(todaySchedule.close);

    // 24-hour open (e.g. 00:00 - 00:00)
    if (openMin === closeMin) {
      return {
        isOpen: true,
        todayKey,
        todaySchedule,
        activeCloseTime: '24/7',
      };
    }

    // Standard daytime hours (e.g. 09:00 - 23:00)
    if (closeMin > openMin) {
      if (nowMin >= openMin && nowMin < closeMin) {
        return {
          isOpen: true,
          todayKey,
          todaySchedule,
          activeCloseTime: todaySchedule.close,
        };
      }
      if (nowMin < openMin) {
        return {
          isOpen: false,
          todayKey,
          todaySchedule,
          nextOpen: {
            dayKey: todayKey,
            time: todaySchedule.open,
            isToday: true,
          },
        };
      }
    } else {
      // Overnight hours starting today (e.g. 10:00 - 02:00)
      if (nowMin >= openMin) {
        return {
          isOpen: true,
          todayKey,
          todaySchedule,
          activeCloseTime: todaySchedule.close,
        };
      }
      return {
        isOpen: false,
        todayKey,
        todaySchedule,
        nextOpen: {
          dayKey: todayKey,
          time: todaySchedule.open,
          isToday: true,
        },
      };
    }
  }

  // 3) Closed now — find next opening day within 7 days
  for (let offset = 1; offset <= 7; offset += 1) {
    const candidateKey = DAY_KEYS[(todayIdx + offset) % 7];
    const candidate = weeklyHours[candidateKey];
    if (!candidate.closed) {
      return {
        isOpen: false,
        todayKey,
        todaySchedule,
        nextOpen: {
          dayKey: candidateKey,
          time: candidate.open,
          isToday: false,
        },
      };
    }
  }

  return {
    isOpen: false,
    todayKey,
    todaySchedule,
  };
}

export function formatDayRange(schedule: DayHoursSchedule, closedLabel: string): string {
  if (schedule.closed) return closedLabel;
  if (schedule.open === schedule.close) return '24/7';
  return `${schedule.open} – ${schedule.close}`;
}

export function summarizeWeeklyHours(weeklyHours: WeeklyHoursSchedule): string {
  const first = weeklyHours.mon;
  const allSame = DAY_KEYS.every(
    (k) =>
      weeklyHours[k].closed === first.closed &&
      weeklyHours[k].open === first.open &&
      weeklyHours[k].close === first.close,
  );
  if (allSame && !first.closed) {
    return first.open === first.close ? '24/7' : `${first.open} – ${first.close}`;
  }
  const openDays = DAY_KEYS.filter((k) => !weeklyHours[k].closed);
  if (openDays.length === 0) return '';
  const sample = weeklyHours[openDays[0]];
  return `${sample.open} – ${sample.close}`;
}
