import type { MenuLanguage } from '../types/menu';

declare const __SHARED_APP_URL__: string | undefined;

const CUSTOM_ORIGIN_STORAGE_KEY = 'menuhub_public_origin_v1';
const PUBLIC_ORIGIN_CHANGED_EVENT = 'qrinova:public-origin-changed';

function stripTrailingSlashes(url: string): string {
  return url.replace(/\/+$/, '');
}

/**
 * Normalizes a user-entered domain or URL into an origin (scheme + host + optional port).
 * Rejects non-http(s) schemes for safety.
 */
export function normalizeOriginInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      if (parsed.hostname !== 'localhost') return null;
    }
    return stripTrailingSlashes(parsed.origin);
  } catch {
    return null;
  }
}

export const CANONICAL_DOMAIN = 'qrinova.az';
export const DEFAULT_PUBLIC_ORIGIN = 'https://qrinova.az';

/**
 * Detects private/sandbox preview or local origins that cannot be opened reliably
 * by unauthenticated external mobile devices until the app is published.
 */
export function isPrivatePreviewUrl(rawUrl: string): boolean {
  const normalized = normalizeOriginInput(rawUrl);
  if (!normalized) return false;
  try {
    const { hostname } = new URL(normalized);
    const lower = hostname.toLowerCase();
    return (
      lower === 'localhost' ||
      lower === '127.0.0.1' ||
      lower === '0.0.0.0' ||
      lower.endsWith('.local') ||
      lower.endsWith('.internal') ||
      lower.startsWith('ais-dev-') ||
      lower.startsWith('ais-pre-')
    );
  } catch {
    return false;
  }
}

export function isPublicOrigin(rawUrl: string): boolean {
  const normalized = normalizeOriginInput(rawUrl);
  return Boolean(normalized && !isPrivatePreviewUrl(normalized));
}

/**
 * Automatically resolves the best origin for QR menu links.
 * Priority:
 *  1. Explicit VITE_PUBLIC_APP_URL env override (when not a preview URL)
 *  2. Current browser origin when running on a published *.run.app Cloud Run URL
 *     or custom production domain (excluding private ais-dev / ais-pre / localhost previews)
 *  3. Published shared URL (excluding private previews)
 *  4. Canonical fallback origin: https://qrinova.az
 */
export function resolveAutoPublicOrigin(): string {
  const envPublic =
    typeof import.meta !== 'undefined' &&
    import.meta.env &&
    typeof import.meta.env.VITE_PUBLIC_APP_URL === 'string'
      ? normalizeOriginInput(import.meta.env.VITE_PUBLIC_APP_URL)
      : null;
  if (envPublic && !isPrivatePreviewUrl(envPublic)) {
    return envPublic;
  }

  if (typeof window !== 'undefined' && window.location?.origin) {
    const currentOrigin = stripTrailingSlashes(window.location.origin);
    const normalizedCurrent = normalizeOriginInput(currentOrigin);
    if (normalizedCurrent && !isPrivatePreviewUrl(normalizedCurrent)) {
      try {
        const host = new URL(normalizedCurrent).hostname.toLowerCase();
        if (host === `www.${CANONICAL_DOMAIN}`) {
          return DEFAULT_PUBLIC_ORIGIN;
        }
        return normalizedCurrent;
      } catch {
        // fall through
      }
    }
  }

  const sharedUrl =
    typeof __SHARED_APP_URL__ === 'string' && __SHARED_APP_URL__.trim()
      ? normalizeOriginInput(__SHARED_APP_URL__)
      : null;
  if (sharedUrl && !isPrivatePreviewUrl(sharedUrl)) {
    return sharedUrl;
  }

  return DEFAULT_PUBLIC_ORIGIN;
}

export function readSavedCustomOrigin(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CUSTOM_ORIGIN_STORAGE_KEY);
    if (!raw) return null;
    const normalized = normalizeOriginInput(raw);
    if (!normalized || isPrivatePreviewUrl(normalized)) return null;
    return normalized;
  } catch {
    return null;
  }
}

export function saveCustomOrigin(origin: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!origin) {
      window.localStorage.removeItem(CUSTOM_ORIGIN_STORAGE_KEY);
      window.dispatchEvent(new CustomEvent(PUBLIC_ORIGIN_CHANGED_EVENT));
      return;
    }
    const normalized = normalizeOriginInput(origin);
    if (normalized && !isPrivatePreviewUrl(normalized)) {
      window.localStorage.setItem(CUSTOM_ORIGIN_STORAGE_KEY, normalized);
      window.dispatchEvent(new CustomEvent(PUBLIC_ORIGIN_CHANGED_EVENT));
    }
  } catch {
    // ignore storage errors
  }
}

export function subscribePublicOriginChange(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const onStorage = (e: StorageEvent) => {
    if (!e.key || e.key === CUSTOM_ORIGIN_STORAGE_KEY) {
      listener();
    }
  };
  window.addEventListener(PUBLIC_ORIGIN_CHANGED_EVENT, listener);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(PUBLIC_ORIGIN_CHANGED_EVENT, listener);
    window.removeEventListener('storage', onStorage);
  };
}

/**
 * Returns the effective public origin: user's saved custom domain if present,
 * otherwise the automatically resolved canonical origin (https://qrinova.az).
 */
export function resolvePublicMenuOrigin(): string {
  return readSavedCustomOrigin() ?? resolveAutoPublicOrigin();
}

export interface PublicMenuUrlOptions {
  baseUrl?: string;
  table?: string;
  lang?: MenuLanguage;
}

/**
 * Builds a clean public menu URL: https://qrinova.az/menu/<slug>
 * Appends optional ?table=... and ?lang=... query params when provided.
 */
export function buildPublicMenuUrl(slug: string, options: PublicMenuUrlOptions = {}): string {
  const cleanSlug = slug.trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  const fallbackOrigin = resolvePublicMenuOrigin();
  const normalizedBase = options.baseUrl ? normalizeOriginInput(options.baseUrl) : null;
  const effectiveOrigin = normalizedBase ?? fallbackOrigin;
  const menuPath = `/menu/${encodeURIComponent(cleanSlug)}`;

  try {
    const parsed = new URL(menuPath, `${effectiveOrigin}/`);
    const cleanTable = options.table?.trim();
    if (cleanTable) {
      parsed.searchParams.set('table', cleanTable);
    }
    if (options.lang && options.lang !== 'az') {
      parsed.searchParams.set('lang', options.lang);
    }
    return parsed.toString();
  } catch {
    const params = new URLSearchParams();
    if (options.table?.trim()) params.set('table', options.table.trim());
    if (options.lang && options.lang !== 'az') params.set('lang', options.lang);
    const qs = params.toString();
    return `${effectiveOrigin}${menuPath}${qs ? `?${qs}` : ''}`;
  }
}

/**
 * Builds a safe external Google Maps search URL from the restaurant's entered address text.
 * If the address itself is already a valid HTTPS Google Maps URL, returns it directly.
 */
export function buildGoogleMapsUrl(address: string): string {
  const trimmed = address.trim();
  if (!trimmed) return 'https://www.google.com/maps';

  if (/^https:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      const host = parsed.hostname.toLowerCase();
      if (
        host === 'maps.google.com' ||
        host === 'www.google.com' ||
        host === 'google.com' ||
        host === 'maps.app.goo.gl' ||
        host === 'goo.gl'
      ) {
        return parsed.toString();
      }
    } catch {
      // fall through to standard query search
    }
  }

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(trimmed)}`;
}
