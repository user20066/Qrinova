import type { Timestamp } from 'firebase/firestore';
import type { RestaurantDoc } from '../types/saas';

export const SESSION_DURATION_DAYS = 30;

export type SubscriptionState = 'unset' | 'active' | 'expiring' | 'expired';

export interface SubscriptionSummary {
  state: SubscriptionState;
  startDate: Date | null;
  expiresDate: Date | null;
  daysRemaining: number | null;
}

/**
 * Formats a Date as YYYY-MM-DD in local time for `<input type="date">`.
 */
export function toDateInputValue(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Computes the 30-day session token window from a YYYY-MM-DD start date string.
 * Start is 00:00:00 of the chosen day; expiration is 23:59:59.999 of day + 30.
 */
export function computeSessionWindow(startDateStr: string): {
  startDate: Date;
  expiresDate: Date;
} {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startDateStr.trim());
  const now = new Date();
  const year = match ? Number(match[1]) : now.getFullYear();
  const month = match ? Number(match[2]) - 1 : now.getMonth();
  const day = match ? Number(match[3]) : now.getDate();

  const startDate = new Date(year, month, day, 0, 0, 0, 0);
  const expiresDate = new Date(
    year,
    month,
    day + SESSION_DURATION_DAYS,
    23,
    59,
    59,
    999,
  );
  return { startDate, expiresDate };
}

/**
 * Formats a Date as DD.MM.YYYY for clean display in admin tables and cards.
 */
export function formatShortDate(date: Date | null | undefined): string {
  if (!date || Number.isNaN(date.getTime())) return '—';
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const y = date.getFullYear();
  return `${d}.${m}.${y}`;
}

export function timestampToDate(ts?: Timestamp | null): Date | null {
  if (!ts) return null;
  if (typeof ts.toDate === 'function') {
    return ts.toDate();
  }
  return null;
}

export function isRestaurantSessionExpired(
  rest: Pick<RestaurantDoc, 'sessionExpiresAt'> | null | undefined,
  nowMs: number = Date.now(),
): boolean {
  const expiresDate = timestampToDate(rest?.sessionExpiresAt);
  if (!expiresDate) return false;
  return nowMs > expiresDate.getTime();
}

export function getSubscriptionSummary(
  rest: Pick<RestaurantDoc, 'sessionStartAt' | 'sessionExpiresAt'>,
  nowMs: number = Date.now(),
): SubscriptionSummary {
  const startDate = timestampToDate(rest.sessionStartAt);
  const expiresDate = timestampToDate(rest.sessionExpiresAt);

  if (!expiresDate) {
    return {
      state: 'unset',
      startDate,
      expiresDate: null,
      daysRemaining: null,
    };
  }

  const diffMs = expiresDate.getTime() - nowMs;
  if (diffMs <= 0) {
    return {
      state: 'expired',
      startDate,
      expiresDate,
      daysRemaining: 0,
    };
  }

  const daysRemaining = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  return {
    state: daysRemaining <= 5 ? 'expiring' : 'active',
    startDate,
    expiresDate,
    daysRemaining,
  };
}
