export interface RestaurantSession {
  restaurantId: string;
  slug: string;
  loginName: string;
  sessionKey: string;
}

const SESSION_KEY = 'menuhub_rest_session_v1';

function parseSession(raw: string | null): RestaurantSession | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<RestaurantSession>;
    if (
      typeof parsed.restaurantId === 'string' &&
      typeof parsed.slug === 'string' &&
      typeof parsed.loginName === 'string' &&
      typeof parsed.sessionKey === 'string' &&
      /^[a-f0-9]{64}$/.test(parsed.sessionKey)
    ) {
      return parsed as RestaurantSession;
    }
    return null;
  } catch {
    return null;
  }
}

export function readStoredSession(): RestaurantSession | null {
  if (typeof window === 'undefined') return null;
  try {
    return (
      parseSession(window.sessionStorage.getItem(SESSION_KEY)) ??
      parseSession(window.localStorage.getItem(SESSION_KEY))
    );
  } catch {
    return null;
  }
}

export function saveStoredSession(session: RestaurantSession | null, persist: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (!session) {
      window.sessionStorage.removeItem(SESSION_KEY);
      window.localStorage.removeItem(SESSION_KEY);
      return;
    }
    const serialized = JSON.stringify(session);
    if (persist) {
      window.localStorage.setItem(SESSION_KEY, serialized);
      window.sessionStorage.removeItem(SESSION_KEY);
    } else {
      window.sessionStorage.setItem(SESSION_KEY, serialized);
      window.localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // ignore storage errors
  }
}
