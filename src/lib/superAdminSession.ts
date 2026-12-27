/**
 * In-memory Super Admin session issued by the server (/api/superadmin/*).
 * Held strictly in React memory (never persisted to localStorage or sessionStorage).
 */
export interface SuperAdminSession {
  loginName: string;
  bearerToken: string;
  sessionKey: string;
}

export interface SuperAdminStatusResponse {
  configured: boolean;
  envConfigured: boolean;
  firestoreConfigured: boolean;
  needsInitialSetup: boolean;
}

export type SuperAdminLoginResult =
  | { ok: true; session: SuperAdminSession }
  | {
      ok: false;
      code:
        | 'NOT_CONFIGURED'
        | 'ALREADY_CONFIGURED'
        | 'INVALID_CREDENTIALS'
        | 'INVALID_INPUT'
        | 'ENV_MANAGED'
        | 'RATE_LIMITED'
        | 'UNAUTHORIZED'
        | 'ERROR';
      message?: string;
    };

export async function fetchSuperAdminStatus(): Promise<SuperAdminStatusResponse> {
  try {
    const res = await fetch('/api/superadmin/status', {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      return {
        configured: false,
        envConfigured: false,
        firestoreConfigured: false,
        needsInitialSetup: true,
      };
    }
    const data = (await res.json()) as Partial<SuperAdminStatusResponse>;
    const configured = Boolean(data.configured);
    const envConfigured = Boolean(data.envConfigured);
    const firestoreConfigured = Boolean(data.firestoreConfigured);
    return {
      configured,
      envConfigured,
      firestoreConfigured,
      needsInitialSetup:
        typeof data.needsInitialSetup === 'boolean'
          ? data.needsInitialSetup
          : !envConfigured && !firestoreConfigured,
    };
  } catch {
    return {
      configured: false,
      envConfigured: false,
      firestoreConfigured: false,
      needsInitialSetup: true,
    };
  }
}

function parseSessionPayload(
  res: Response,
  data: {
    ok?: boolean;
    token?: string;
    loginName?: string;
    sessionKey?: string;
    code?: string;
    error?: string;
  },
): SuperAdminLoginResult {
  if (
    res.ok &&
    data.ok &&
    typeof data.token === 'string' &&
    typeof data.loginName === 'string' &&
    typeof data.sessionKey === 'string' &&
    /^[a-f0-9]{64}$/.test(data.sessionKey)
  ) {
    return {
      ok: true,
      session: {
        loginName: data.loginName,
        bearerToken: data.token,
        sessionKey: data.sessionKey,
      },
    };
  }

  if (res.status === 429 || data.code === 'RATE_LIMITED') {
    return { ok: false, code: 'RATE_LIMITED', message: data.error };
  }
  if (res.status === 409 || data.code === 'ALREADY_CONFIGURED') {
    return { ok: false, code: 'ALREADY_CONFIGURED', message: data.error };
  }
  if (res.status === 412 || data.code === 'NOT_CONFIGURED') {
    return { ok: false, code: 'NOT_CONFIGURED', message: data.error };
  }
  if (res.status === 403 || data.code === 'ENV_MANAGED') {
    return { ok: false, code: 'ENV_MANAGED', message: data.error };
  }
  if (res.status === 400 || data.code === 'INVALID_INPUT') {
    return { ok: false, code: 'INVALID_INPUT', message: data.error };
  }
  if (res.status === 401 && data.code === 'UNAUTHORIZED') {
    return { ok: false, code: 'UNAUTHORIZED', message: data.error };
  }
  if (res.status === 401 || data.code === 'INVALID_CREDENTIALS') {
    return { ok: false, code: 'INVALID_CREDENTIALS', message: data.error };
  }
  return { ok: false, code: 'ERROR', message: data.error };
}

export async function setupSuperAdminCredentials(
  login: string,
  password: string,
): Promise<SuperAdminLoginResult> {
  try {
    const res = await fetch('/api/superadmin/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ login, password }),
    });
    const data = (await res.json().catch(() => ({}))) as Parameters<typeof parseSessionPayload>[1];
    return parseSessionPayload(res, data);
  } catch {
    return { ok: false, code: 'ERROR' };
  }
}

export async function loginSuperAdminWithPassword(
  login: string,
  password: string,
): Promise<SuperAdminLoginResult> {
  try {
    const res = await fetch('/api/superadmin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ login, password }),
    });
    const data = (await res.json().catch(() => ({}))) as Parameters<typeof parseSessionPayload>[1];
    return parseSessionPayload(res, data);
  } catch {
    return { ok: false, code: 'ERROR' };
  }
}

export async function updateSuperAdminCredentialsViaSession(
  bearerToken: string,
  login: string,
  password: string,
): Promise<SuperAdminLoginResult> {
  try {
    const res = await fetch('/api/superadmin/credentials', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${bearerToken}`,
        Accept: 'application/json',
      },
      body: JSON.stringify({ login, password }),
    });
    const data = (await res.json().catch(() => ({}))) as Parameters<typeof parseSessionPayload>[1];
    return parseSessionPayload(res, data);
  } catch {
    return { ok: false, code: 'ERROR' };
  }
}

export async function verifySuperAdminBearerSession(bearerToken: string): Promise<boolean> {
  try {
    const res = await fetch('/api/superadmin/session', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${bearerToken}`,
        Accept: 'application/json',
      },
    });
    return res.ok;
  } catch {
    // Do not log out on transient network blip
    return true;
  }
}
