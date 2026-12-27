import {
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
  type WriteBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  buildFullCredentialHash,
  buildSuperAdminCredentialHash,
  generateSessionKey,
  normalizeLoginName,
} from './accessCode';
import type { RestaurantSession } from './restaurantSession';
import { isRestaurantSessionExpired } from './sessionDuration';
import { MENU_IMAGES } from '../data/menuData';
import type {
  AnalyticsMetricDoc,
  AnalyticsMetricKind,
  CampaignPopupConfig,
  CategoryDoc,
  CustomerReviewDoc,
  DemoRequestDoc,
  DemoRequestStatus,
  ItemDoc,
  MenuDesignConfig,
  RestaurantDoc,
  RestaurantTheme,
  ReviewStatus,
  ReviewTag,
  StoryDoc,
} from '../types/saas';
import type { FeaturedBadge, LocalizedText, MenuItemSize, MenuLanguage } from '../types/menu';
import type {
  CommitMenuImportResult,
  ImportDraftCategory,
  ImportDraftItem,
} from '../types/import';
import { sanitizeId } from '../types/saas';
import { matchCategoryImage, matchItemImage } from './menuImageMatcher';

const RESERVED_SLUGS = new Set(['admin', 'login', 'api', 'app', 'www']);

export function isReservedSlug(slug: string): boolean {
  return RESERVED_SLUGS.has(slug.trim().toLowerCase());
}

/**
 * Attaches an atomic write-only session proof document to a Firestore batch.
 * Verified via `getAfter()` inside firestore.rules against the admin-only `/restaurantKeys/{id}`.
 */
function attachAuthProof(batch: WriteBatch, restaurantId: string, sessionKey?: string): void {
  if (!sessionKey) return;
  batch.set(doc(db, 'restaurants', restaurantId, '_auth', 'proof'), {
    sessionKey,
    updatedAt: serverTimestamp(),
  });
}

/**
 * Attaches an atomic write-only Super Admin proof document to a Firestore batch.
 * Verified via `getAfter()` inside firestore.rules against `/superAdminKeys/primary`.
 */
function attachSuperAdminProof(batch: WriteBatch, superAdminSessionKey?: string): void {
  if (!superAdminSessionKey) return;
  batch.set(doc(db, 'superAdminAuth', 'proof'), {
    sessionKey: superAdminSessionKey,
    updatedAt: serverTimestamp(),
  });
}

export interface SuperAdminMutationOptions {
  superAdminSessionKey?: string;
  mirrorSessionKey?: string;
}

export interface SuperAdminKeyInfo {
  loginName: string;
  credentialHash: string;
  sessionKey: string;
}

function isNotFoundFirestoreError(error: unknown): boolean {
  const code = (error as { code?: string })?.code ?? '';
  const msg = error instanceof Error ? error.message : String(error);
  return code === 'not-found' || msg.includes('NOT_FOUND') || msg.includes('No document to update');
}

function buildMirrorRestaurantPayload(
  rest: RestaurantDoc,
  now: ReturnType<typeof serverTimestamp>,
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    id: rest.id,
    ownerId: rest.ownerId,
    slug: rest.slug,
    name: rest.name,
    theme: rest.theme,
    accentColor: rest.accentColor,
    active: Boolean(rest.active),
    setupCompleted: Boolean(rest.setupCompleted),
    createdAt: rest.createdAt ?? now,
    updatedAt: now,
  };
  if (rest.designConfig !== undefined) payload.designConfig = rest.designConfig;
  if (rest.loginName !== undefined) payload.loginName = rest.loginName;
  if (rest.logoUrl !== undefined) payload.logoUrl = rest.logoUrl;
  if (rest.coverUrl !== undefined) payload.coverUrl = rest.coverUrl;
  if (rest.address !== undefined) payload.address = rest.address;
  if (rest.hours !== undefined) payload.hours = rest.hours;
  if (rest.weeklyHours !== undefined) payload.weeklyHours = rest.weeklyHours;
  if (rest.wifiName !== undefined) payload.wifiName = rest.wifiName;
  if (rest.wifiPassword !== undefined) payload.wifiPassword = rest.wifiPassword;
  if (rest.aiAssistantEnabled !== undefined) payload.aiAssistantEnabled = rest.aiAssistantEnabled;
  if (rest.seasonalTheme !== undefined) payload.seasonalTheme = rest.seasonalTheme;
  if (rest.phone !== undefined) payload.phone = rest.phone;
  if (rest.instagram !== undefined) payload.instagram = rest.instagram;
  if (rest.serviceChargePercent !== undefined) payload.serviceChargePercent = rest.serviceChargePercent;
  if (rest.googleMapsUrl !== undefined) payload.googleMapsUrl = rest.googleMapsUrl;
  if (rest.campaignPopup !== undefined) payload.campaignPopup = rest.campaignPopup;
  if (rest.menuImportUsed !== undefined) payload.menuImportUsed = rest.menuImportUsed;
  if (rest.menuImportCompletedAt !== undefined) payload.menuImportCompletedAt = rest.menuImportCompletedAt;
  if (rest.sessionStartAt !== undefined) payload.sessionStartAt = rest.sessionStartAt;
  if (rest.sessionExpiresAt !== undefined) payload.sessionExpiresAt = rest.sessionExpiresAt;
  if (rest.paymentConfirmedAt !== undefined) payload.paymentConfirmedAt = rest.paymentConfirmedAt;
  return payload;
}

/**
 * Verifies that a stored restaurant sessionKey still matches the server-side key
 * by performing a lightweight atomic proof write. Returns false only when explicitly
 * rejected for invalid/rotated credentials.
 */
export async function verifyRestaurantSession(
  restaurantId: string,
  sessionKey?: string,
): Promise<boolean> {
  if (!restaurantId || !sessionKey || !/^[a-f0-9]{64}$/.test(sessionKey)) {
    return false;
  }
  try {
    await setDoc(doc(db, 'restaurants', restaurantId, '_auth', 'proof'), {
      sessionKey,
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    const code = (error as { code?: string })?.code ?? '';
    const msg = error instanceof Error ? error.message : String(error);
    if (
      code === 'permission-denied' ||
      msg.includes('Missing or insufficient permissions') ||
      msg.includes('PERMISSION_DENIED')
    ) {
      return false;
    }
    // Do not log out on transient network/offline errors
    return true;
  }
}

export async function checkIsAdminDoc(uid: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function getSuperAdminKeyInfo(): Promise<SuperAdminKeyInfo | null> {
  try {
    const snap = await getDoc(doc(db, 'superAdminKeys', 'primary'));
    if (!snap.exists()) return null;
    const data = snap.data() as Partial<SuperAdminKeyInfo>;
    if (
      typeof data.loginName === 'string' &&
      typeof data.credentialHash === 'string' &&
      typeof data.sessionKey === 'string'
    ) {
      return {
        loginName: data.loginName,
        credentialHash: data.credentialHash,
        sessionKey: data.sessionKey,
      };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Google Admin action: configures or rotates Super Admin login + password credentials
 * and mirrors all existing restaurants into the key-gated Super Admin directory.
 */
export async function configureSuperAdminCredentials(params: {
  loginName: string;
  password: string;
  existingRestaurants: RestaurantDoc[];
}): Promise<{ loginName: string; sessionKey: string }> {
  const cleanLogin = normalizeLoginName(params.loginName).slice(0, 64);
  const credentialHash = await buildSuperAdminCredentialHash(cleanLogin, params.password);
  const newSessionKey = generateSessionKey();
  const path = 'superAdminKeys/primary';

  try {
    const keyRef = doc(db, 'superAdminKeys', 'primary');
    const existingKeySnap = await getDoc(keyRef);
    const metaRef = doc(db, 'superAdminMeta', 'status');
    const existingMetaSnap = await getDoc(metaRef);

    const setupBatch = writeBatch(db);
    const now = serverTimestamp();

    if (existingKeySnap.exists()) {
      const oldData = existingKeySnap.data() as Partial<SuperAdminKeyInfo>;
      if (
        typeof oldData.credentialHash === 'string' &&
        oldData.credentialHash !== credentialHash &&
        /^[a-f0-9]{64}$/.test(oldData.credentialHash)
      ) {
        setupBatch.delete(doc(db, 'superAdminCredentials', oldData.credentialHash));
      }
      setupBatch.update(keyRef, {
        loginName: cleanLogin,
        credentialHash,
        sessionKey: newSessionKey,
        updatedAt: now,
      });
    } else {
      setupBatch.set(keyRef, {
        id: 'primary',
        loginName: cleanLogin,
        credentialHash,
        sessionKey: newSessionKey,
        createdAt: now,
        updatedAt: now,
      });
    }

    setupBatch.set(doc(db, 'superAdminCredentials', credentialHash), {
      credentialHash,
      loginName: cleanLogin,
      sessionKey: newSessionKey,
      createdAt: now,
      updatedAt: now,
    });

    if (existingMetaSnap.exists()) {
      setupBatch.update(metaRef, {
        configured: true,
        updatedAt: now,
      });
    } else {
      setupBatch.set(metaRef, {
        configured: true,
        updatedAt: now,
      });
    }

    await setupBatch.commit();

    // Sync all existing restaurants into the new key-gated Super Admin directory
    for (let i = 0; i < params.existingRestaurants.length; i += 100) {
      const chunk = params.existingRestaurants.slice(i, i + 100);
      const syncBatch = writeBatch(db);
      const syncNow = serverTimestamp();
      for (const rest of chunk) {
        syncBatch.set(
          doc(db, 'superAdminDirectory', newSessionKey, 'restaurants', rest.id),
          buildMirrorRestaurantPayload(rest, syncNow),
        );
      }
      await syncBatch.commit();
    }

    return { loginName: cleanLogin, sessionKey: newSessionKey };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Google Admin background sync: ensures any restaurant edits made by restaurant owners
 * or pre-existing entries stay mirrored in the active Super Admin directory.
 */
export async function syncSuperAdminDirectory(
  sessionKey: string,
  restaurants: RestaurantDoc[],
): Promise<void> {
  if (!sessionKey || restaurants.length === 0) return;
  try {
    const dirCol = collection(db, 'superAdminDirectory', sessionKey, 'restaurants');
    const dirSnap = await getDocs(query(dirCol, limit(200)));
    const existingMap = new Map<string, RestaurantDoc>();
    for (const d of dirSnap.docs) {
      existingMap.set(d.id, d.data() as RestaurantDoc);
    }

    const toUpsert: RestaurantDoc[] = [];
    for (const rest of restaurants) {
      const mirrored = existingMap.get(rest.id);
      if (
        !mirrored ||
        mirrored.name !== rest.name ||
        mirrored.slug !== rest.slug ||
        mirrored.loginName !== rest.loginName ||
        mirrored.active !== rest.active ||
        mirrored.theme !== rest.theme ||
        mirrored.setupCompleted !== rest.setupCompleted ||
        String(mirrored.sessionExpiresAt?.toMillis?.() ?? '') !==
          String(rest.sessionExpiresAt?.toMillis?.() ?? '')
      ) {
        toUpsert.push(rest);
      }
    }

    for (let i = 0; i < toUpsert.length; i += 100) {
      const chunk = toUpsert.slice(i, i + 100);
      const batch = writeBatch(db);
      const now = serverTimestamp();
      for (const rest of chunk) {
        batch.set(
          doc(db, 'superAdminDirectory', sessionKey, 'restaurants', rest.id),
          buildMirrorRestaurantPayload(rest, now),
        );
      }
      await batch.commit();
    }
  } catch {
    // Non-fatal background sync
  }
}

export async function listAllRestaurants(superAdminSessionKey?: string): Promise<RestaurantDoc[]> {
  const path = superAdminSessionKey
    ? `superAdminDirectory/${superAdminSessionKey}/restaurants`
    : 'restaurants';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as RestaurantDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getRestaurantById(restaurantId: string): Promise<RestaurantDoc | null> {
  const path = `restaurants/${restaurantId}`;
  try {
    const snap = await getDoc(doc(db, 'restaurants', restaurantId));
    if (!snap.exists()) return null;
    return snap.data() as RestaurantDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export type PublicRestaurantLookupResult =
  | { status: 'ok'; restaurant: RestaurantDoc }
  | { status: 'not_found' }
  | { status: 'inactive' };

export function isPermissionDeniedError(error: unknown): boolean {
  const code = (error as { code?: string })?.code ?? '';
  const msg = error instanceof Error ? error.message : String(error);
  return (
    code === 'permission-denied' ||
    msg.includes('Missing or insufficient permissions') ||
    msg.includes('PERMISSION_DENIED')
  );
}

export async function getRestaurantBySlug(slug: string): Promise<RestaurantDoc | null> {
  const cleanSlug = slug.trim().toLowerCase();
  if (!cleanSlug || cleanSlug.length < 2) return null;
  const slugPath = `slugs/${cleanSlug}`;
  try {
    const slugSnap = await getDoc(doc(db, 'slugs', cleanSlug));
    if (!slugSnap.exists()) return null;
    const { restaurantId } = slugSnap.data() as { restaurantId: string };
    if (!restaurantId) return null;
    return await getRestaurantById(restaurantId);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, slugPath);
  }
}

export async function lookupPublicRestaurantBySlug(
  slug: string,
): Promise<PublicRestaurantLookupResult> {
  const cleanSlug = slug.trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  if (!cleanSlug || cleanSlug.length < 2) return { status: 'not_found' };
  const slugPath = `slugs/${cleanSlug}`;
  try {
    const slugSnap = await getDoc(doc(db, 'slugs', cleanSlug));
    if (!slugSnap.exists()) return { status: 'not_found' };
    const { restaurantId } = slugSnap.data() as { restaurantId: string };
    if (!restaurantId) return { status: 'not_found' };

    try {
      const restSnap = await getDoc(doc(db, 'restaurants', restaurantId));
      if (!restSnap.exists()) return { status: 'not_found' };
      const restaurant = restSnap.data() as RestaurantDoc;
      if (!restaurant.active || isRestaurantSessionExpired(restaurant)) {
        return { status: 'inactive' };
      }
      return { status: 'ok', restaurant };
    } catch (restError) {
      if (isPermissionDeniedError(restError)) {
        return { status: 'inactive' };
      }
      handleFirestoreError(restError, OperationType.GET, `restaurants/${restaurantId}`);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, slugPath);
  }
}

export async function isSlugAvailable(slug: string, currentRestaurantId?: string): Promise<boolean> {
  const cleanSlug = slug.trim().toLowerCase();
  if (cleanSlug.length < 2 || isReservedSlug(cleanSlug)) return false;
  try {
    const snap = await getDoc(doc(db, 'slugs', cleanSlug));
    if (!snap.exists()) return true;
    const data = snap.data() as { restaurantId?: string };
    return Boolean(currentRestaurantId && data.restaurantId === currentRestaurantId);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `slugs/${cleanSlug}`);
  }
}

interface RestaurantCredentialDoc {
  credentialHash: string;
  restaurantId: string;
  slug: string;
  loginName: string;
  sessionKey: string;
}

export type AuthResult =
  | { ok: true; session: RestaurantSession }
  | { ok: false; reason: 'invalid' | 'disabled' | 'expired' };

/**
 * Console-free restaurant authentication using exact SHA-256(AUTH:slug:login:password).
 * Never requires Firebase Console Email/Password to be enabled.
 */
export async function authenticateRestaurant(
  slug: string,
  login: string,
  password: string,
): Promise<AuthResult> {
  const cleanSlug = slug.trim().toLowerCase();
  const cleanLogin = normalizeLoginName(login);
  const credentialHash = await buildFullCredentialHash(cleanSlug, cleanLogin, password);
  const path = `restaurantCredentials/${credentialHash}`;

  try {
    const credSnap = await getDoc(doc(db, 'restaurantCredentials', credentialHash));
    if (!credSnap.exists()) {
      return { ok: false, reason: 'invalid' };
    }
    const cred = credSnap.data() as RestaurantCredentialDoc;

    // Verify restaurant exists, is active, and 30-day session window has not expired
    let rest: RestaurantDoc | null = null;
    try {
      rest = await getRestaurantById(cred.restaurantId);
    } catch {
      return { ok: false, reason: 'disabled' };
    }
    if (!rest || !rest.active) {
      return { ok: false, reason: 'disabled' };
    }
    if (isRestaurantSessionExpired(rest)) {
      return { ok: false, reason: 'expired' };
    }

    return {
      ok: true,
      session: {
        restaurantId: cred.restaurantId,
        slug: rest.slug,
        loginName: cred.loginName,
        sessionKey: cred.sessionKey,
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export interface CreateRestaurantWithCredentialsParams {
  adminUid: string;
  restaurantId: string;
  name: string;
  slug: string;
  loginName: string;
  password: string;
  theme: RestaurantTheme;
  accentColor: string;
  designConfig?: MenuDesignConfig;
  sessionStartAt: Date;
  sessionExpiresAt: Date;
  superAdminSessionKey?: string;
  mirrorSessionKey?: string;
}

export async function createRestaurantWithCredentials(
  params: CreateRestaurantWithCredentialsParams,
): Promise<void> {
  const cleanSlug = params.slug.trim().toLowerCase();
  const cleanLogin = normalizeLoginName(params.loginName);
  const credentialHash = await buildFullCredentialHash(cleanSlug, cleanLogin, params.password);
  const sessionKey = generateSessionKey();
  const path = `restaurants/${params.restaurantId}`;
  const mirrorKey = params.superAdminSessionKey || params.mirrorSessionKey;

  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();
    const startTs = Timestamp.fromDate(params.sessionStartAt);
    const expiresTs = Timestamp.fromDate(params.sessionExpiresAt);

    attachSuperAdminProof(batch, params.superAdminSessionKey);

    const restaurantData: Record<string, unknown> = {
      id: params.restaurantId,
      ownerId: params.adminUid,
      slug: cleanSlug,
      name: params.name.trim().slice(0, 120),
      loginName: cleanLogin.slice(0, 64),
      theme: params.theme,
      accentColor: params.accentColor,
      active: true,
      setupCompleted: false,
      sessionStartAt: startTs,
      sessionExpiresAt: expiresTs,
      paymentConfirmedAt: startTs,
      createdAt: now,
      updatedAt: now,
    };
    if (params.designConfig) {
      restaurantData.designConfig = params.designConfig;
    }

    batch.set(doc(db, 'restaurants', params.restaurantId), restaurantData);

    if (mirrorKey) {
      batch.set(
        doc(db, 'superAdminDirectory', mirrorKey, 'restaurants', params.restaurantId),
        restaurantData,
      );
    }

    batch.set(doc(db, 'slugs', cleanSlug), {
      slug: cleanSlug,
      restaurantId: params.restaurantId,
      ownerId: params.adminUid,
      createdAt: now,
      updatedAt: now,
    });

    batch.set(doc(db, 'restaurantKeys', params.restaurantId), {
      restaurantId: params.restaurantId,
      sessionKey,
      sessionExpiresAt: expiresTs,
      createdAt: now,
      updatedAt: now,
    });

    batch.set(doc(db, 'restaurantCredentials', credentialHash), {
      credentialHash,
      restaurantId: params.restaurantId,
      slug: cleanSlug,
      loginName: cleanLogin.slice(0, 64),
      sessionKey,
      createdAt: now,
      updatedAt: now,
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Super Admin action: issues new Login + Password and rotates the active sessionKey
 * immediately invalidating any previous sessions while preserving the 30-day expiry window.
 */
export async function resetRestaurantCredentials(
  restaurant: RestaurantDoc,
  loginName: string,
  newPassword: string,
  options?: SuperAdminMutationOptions,
): Promise<void> {
  const cleanLogin = normalizeLoginName(loginName);
  const cleanSlug = restaurant.slug.trim().toLowerCase();
  const credentialHash = await buildFullCredentialHash(cleanSlug, cleanLogin, newPassword);
  const newSessionKey = generateSessionKey();
  const path = `restaurants/${restaurant.id}`;
  const mirrorKey = options?.superAdminSessionKey || options?.mirrorSessionKey;

  const commitReset = async (keyMode: 'update' | 'create') => {
    const keyRef = doc(db, 'restaurantKeys', restaurant.id);
    const batch = writeBatch(db);
    const now = serverTimestamp();

    attachSuperAdminProof(batch, options?.superAdminSessionKey);

    batch.update(doc(db, 'restaurants', restaurant.id), {
      loginName: cleanLogin.slice(0, 64),
      updatedAt: now,
    });

    if (mirrorKey) {
      batch.update(doc(db, 'superAdminDirectory', mirrorKey, 'restaurants', restaurant.id), {
        loginName: cleanLogin.slice(0, 64),
        updatedAt: now,
      });
    }

    if (keyMode === 'update') {
      batch.update(keyRef, {
        sessionKey: newSessionKey,
        updatedAt: now,
      });
    } else {
      const keyData: Record<string, unknown> = {
        restaurantId: restaurant.id,
        sessionKey: newSessionKey,
        createdAt: now,
        updatedAt: now,
      };
      if (restaurant.sessionExpiresAt) {
        keyData.sessionExpiresAt = restaurant.sessionExpiresAt;
      }
      batch.set(keyRef, keyData);
    }

    batch.set(doc(db, 'restaurantCredentials', credentialHash), {
      credentialHash,
      restaurantId: restaurant.id,
      slug: cleanSlug,
      loginName: cleanLogin.slice(0, 64),
      sessionKey: newSessionKey,
      createdAt: now,
      updatedAt: now,
    });

    await batch.commit();
  };

  try {
    if (options?.superAdminSessionKey) {
      try {
        await commitReset('update');
      } catch (firstErr) {
        if (isNotFoundFirestoreError(firstErr)) {
          await commitReset('create');
        } else {
          throw firstErr;
        }
      }
      return;
    }

    const existingKeySnap = await getDoc(doc(db, 'restaurantKeys', restaurant.id));
    await commitReset(existingKeySnap.exists() ? 'update' : 'create');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Super Admin action: confirms payment ("Hə") or assigns initial start date for a restaurant,
 * extending both admin session validity and public QR menu access for a fresh 30-day window.
 */
export async function confirmRestaurantPaymentRenewal(
  restaurantId: string,
  startDate: Date,
  expiresDate: Date,
  options?: SuperAdminMutationOptions,
): Promise<void> {
  const path = `restaurants/${restaurantId}`;
  const mirrorKey = options?.superAdminSessionKey || options?.mirrorSessionKey;
  const startTs = Timestamp.fromDate(startDate);
  const expiresTs = Timestamp.fromDate(expiresDate);

  const commitRenewal = async (includeKeyUpdate: boolean) => {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    attachSuperAdminProof(batch, options?.superAdminSessionKey);

    const restPatch = {
      sessionStartAt: startTs,
      sessionExpiresAt: expiresTs,
      paymentConfirmedAt: now,
      active: true,
      updatedAt: now,
    };

    batch.update(doc(db, 'restaurants', restaurantId), restPatch);

    if (mirrorKey) {
      batch.update(doc(db, 'superAdminDirectory', mirrorKey, 'restaurants', restaurantId), restPatch);
    }

    if (includeKeyUpdate) {
      batch.update(doc(db, 'restaurantKeys', restaurantId), {
        sessionExpiresAt: expiresTs,
        updatedAt: now,
      });
    }

    await batch.commit();
  };

  try {
    if (options?.superAdminSessionKey) {
      try {
        await commitRenewal(true);
      } catch (firstErr) {
        if (isNotFoundFirestoreError(firstErr)) {
          await commitRenewal(false);
        } else {
          throw firstErr;
        }
      }
      return;
    }

    const keySnap = await getDoc(doc(db, 'restaurantKeys', restaurantId));
    await commitRenewal(keySnap.exists());
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Super Admin action: marks payment as not received ("Yox") and ends the restaurant's
 * admin session and public QR menu immediately.
 */
export async function endRestaurantSessionNow(
  restaurantId: string,
  options?: SuperAdminMutationOptions,
): Promise<void> {
  const path = `restaurants/${restaurantId}`;
  const mirrorKey = options?.superAdminSessionKey || options?.mirrorSessionKey;
  const expiredTs = Timestamp.fromMillis(Date.now() - 1000);

  const commitEnd = async (includeKeyUpdate: boolean) => {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    attachSuperAdminProof(batch, options?.superAdminSessionKey);

    batch.update(doc(db, 'restaurants', restaurantId), {
      sessionExpiresAt: expiredTs,
      updatedAt: now,
    });

    if (mirrorKey) {
      batch.update(doc(db, 'superAdminDirectory', mirrorKey, 'restaurants', restaurantId), {
        sessionExpiresAt: expiredTs,
        updatedAt: now,
      });
    }

    if (includeKeyUpdate) {
      batch.update(doc(db, 'restaurantKeys', restaurantId), {
        sessionExpiresAt: expiredTs,
        updatedAt: now,
      });
    }

    await batch.commit();
  };

  try {
    if (options?.superAdminSessionKey) {
      try {
        await commitEnd(true);
      } catch (firstErr) {
        if (isNotFoundFirestoreError(firstErr)) {
          await commitEnd(false);
        } else {
          throw firstErr;
        }
      }
      return;
    }

    const keySnap = await getDoc(doc(db, 'restaurantKeys', restaurantId));
    await commitEnd(keySnap.exists());
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleRestaurantActive(
  restaurantId: string,
  active: boolean,
  options?: SuperAdminMutationOptions,
): Promise<void> {
  const path = `restaurants/${restaurantId}`;
  const mirrorKey = options?.superAdminSessionKey || options?.mirrorSessionKey;
  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();
    attachSuperAdminProof(batch, options?.superAdminSessionKey);
    batch.update(doc(db, 'restaurants', restaurantId), {
      active,
      updatedAt: now,
    });
    if (mirrorKey) {
      batch.update(doc(db, 'superAdminDirectory', mirrorKey, 'restaurants', restaurantId), {
        active,
        updatedAt: now,
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateRestaurantDesign(
  restaurantId: string,
  designConfig: MenuDesignConfig,
  theme: RestaurantTheme,
  sessionKey?: string,
  seasonalTheme?: import('../types/saas').SeasonalThemeId,
): Promise<void> {
  const path = `restaurants/${restaurantId}`;
  try {
    const batch = writeBatch(db);
    attachAuthProof(batch, restaurantId, sessionKey);
    const payload: Record<string, unknown> = {
      designConfig,
      theme,
      accentColor: designConfig.accentColor,
      setupCompleted: true,
      updatedAt: serverTimestamp(),
    };
    if (seasonalTheme !== undefined) {
      payload.seasonalTheme = seasonalTheme;
    }
    batch.update(doc(db, 'restaurants', restaurantId), payload);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface UpdateRestaurantProfileParams {
  restaurant: RestaurantDoc;
  name: string;
  slug: string;
  theme: RestaurantTheme;
  accentColor: string;
  designConfig?: MenuDesignConfig;
  logoUrl: string;
  coverUrl: string;
  address: string;
  hours: string;
  weeklyHours?: import('../types/saas').WeeklyHoursSchedule;
  wifiName?: string;
  wifiPassword?: string;
  aiAssistantEnabled?: boolean;
  seasonalTheme?: import('../types/saas').SeasonalThemeId;
  phone: string;
  instagram: string;
  serviceChargePercent?: number;
  googleMapsUrl?: string;
  setupCompleted?: boolean;
  sessionKey?: string;
}

export async function updateRestaurantProfile(
  params: UpdateRestaurantProfileParams,
): Promise<void> {
  const { restaurant } = params;
  const oldSlug = restaurant.slug.trim().toLowerCase();
  const newSlug = params.slug.trim().toLowerCase();
  const path = `restaurants/${restaurant.id}`;

  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    attachAuthProof(batch, restaurant.id, params.sessionKey);

    const safeServiceCharge =
      params.serviceChargePercent !== undefined && Number.isFinite(params.serviceChargePercent)
        ? Math.max(0, Math.min(30, Math.round(params.serviceChargePercent * 10) / 10))
        : undefined;
    const rawMaps = params.googleMapsUrl !== undefined ? params.googleMapsUrl.trim().slice(0, 400) : undefined;
    const safeMapsUrl =
      rawMaps !== undefined
        ? rawMaps === '' || /^https:\/\//i.test(rawMaps)
          ? rawMaps
          : `https://${rawMaps}`
        : undefined;

    const updatePayload: Record<string, unknown> = {
      name: params.name.trim().slice(0, 120),
      slug: newSlug,
      theme: params.theme,
      accentColor: params.accentColor,
      logoUrl: params.logoUrl.trim().slice(0, 250000),
      coverUrl: params.coverUrl.trim().slice(0, 350000),
      address: params.address.trim().slice(0, 200),
      hours: params.hours.trim().slice(0, 80),
      phone: params.phone.trim().slice(0, 40),
      instagram: params.instagram.trim().slice(0, 80),
      setupCompleted: params.setupCompleted ?? restaurant.setupCompleted,
      updatedAt: now,
    };

    if (params.wifiName !== undefined) {
      updatePayload.wifiName = params.wifiName.trim().slice(0, 64);
    }
    if (params.wifiPassword !== undefined) {
      updatePayload.wifiPassword = params.wifiPassword.trim().slice(0, 64);
    }
    if (params.weeklyHours !== undefined) {
      updatePayload.weeklyHours = params.weeklyHours;
    }
    if (params.aiAssistantEnabled !== undefined) {
      updatePayload.aiAssistantEnabled = Boolean(params.aiAssistantEnabled);
    }
    if (params.seasonalTheme !== undefined) {
      updatePayload.seasonalTheme = params.seasonalTheme;
    }

    if (safeServiceCharge !== undefined) {
      updatePayload.serviceChargePercent = safeServiceCharge;
    }
    if (safeMapsUrl !== undefined) {
      updatePayload.googleMapsUrl = safeMapsUrl.slice(0, 400);
    }

    if (params.designConfig) {
      updatePayload.designConfig = params.designConfig;
    }

    batch.update(doc(db, 'restaurants', restaurant.id), updatePayload);

    if (newSlug !== oldSlug) {
      batch.set(doc(db, 'slugs', newSlug), {
        slug: newSlug,
        restaurantId: restaurant.id,
        ownerId: restaurant.ownerId,
        createdAt: now,
        updatedAt: now,
      });
      batch.delete(doc(db, 'slugs', oldSlug));
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listCategories(restaurantId: string): Promise<CategoryDoc[]> {
  const path = `restaurants/${restaurantId}/categories`;
  try {
    const q = query(collection(db, path), orderBy('order', 'asc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CategoryDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface SaveCategoryParams {
  restaurantId: string;
  id: string;
  parentId?: string;
  group: 'kitchen' | 'bar';
  order: number;
  name: LocalizedText;
  imageUrl: string;
  isNew: boolean;
  sessionKey?: string;
}

export async function saveCategory(params: SaveCategoryParams): Promise<void> {
  const path = `restaurants/${params.restaurantId}/categories/${params.id}`;
  try {
    const cleanName: LocalizedText = {
      az: params.name.az.trim().slice(0, 100),
      en: (params.name.en.trim() || params.name.az.trim()).slice(0, 100),
      ru: (params.name.ru.trim() || params.name.az.trim()).slice(0, 100),
      ...(params.name.ar && params.name.ar.trim()
        ? { ar: params.name.ar.trim().slice(0, 100) }
        : {}),
    };
    const cleanParentId = (params.parentId ?? '').trim();

    const batch = writeBatch(db);
    attachAuthProof(batch, params.restaurantId, params.sessionKey);

    const ref = doc(db, 'restaurants', params.restaurantId, 'categories', params.id);
    if (params.isNew) {
      const now = serverTimestamp();
      const resolvedImageUrl =
        params.imageUrl.trim().slice(0, 350000) ||
        matchCategoryImage({ name: cleanName, group: params.group });
      batch.set(ref, {
        id: params.id,
        restaurantId: params.restaurantId,
        parentId: cleanParentId,
        group: params.group,
        order: Math.max(0, Number(params.order) || 0),
        name: cleanName,
        imageUrl: resolvedImageUrl,
        createdAt: now,
        updatedAt: now,
      });
    } else {
      batch.update(ref, {
        parentId: cleanParentId,
        group: params.group,
        order: Math.max(0, Number(params.order) || 0),
        name: cleanName,
        imageUrl: params.imageUrl.trim().slice(0, 350000),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, params.isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

/**
 * Checks whether a restaurant has 0 folders left. If so, automatically unlocks
 * `menuImportUsed = false` so the restaurant can use the Excel/PDF import again.
 */
async function unlockMenuImportIfEmpty(
  restaurantId: string,
  sessionKey?: string,
): Promise<void> {
  try {
    const remainingSnap = await getDocs(
      query(collection(db, 'restaurants', restaurantId, 'categories'), limit(1)),
    );
    if (!remainingSnap.empty) return;

    const restSnap = await getDoc(doc(db, 'restaurants', restaurantId));
    if (!restSnap.exists()) return;
    const restData = restSnap.data() as RestaurantDoc;
    if (!restData.menuImportUsed) return;

    const unlockBatch = writeBatch(db);
    attachAuthProof(unlockBatch, restaurantId, sessionKey);
    unlockBatch.update(doc(db, 'restaurants', restaurantId), {
      menuImportUsed: false,
      updatedAt: serverTimestamp(),
    });
    await unlockBatch.commit();
  } catch {
    // Non-fatal: UI and server also verify empty-folder state dynamically
  }
}

export async function deleteCategory(
  restaurantId: string,
  categoryId: string,
  sessionKey?: string,
): Promise<void> {
  const path = `restaurants/${restaurantId}/categories/${categoryId}`;
  try {
    const batch = writeBatch(db);
    attachAuthProof(batch, restaurantId, sessionKey);
    batch.delete(doc(db, 'restaurants', restaurantId, 'categories', categoryId));
    await batch.commit();
    await unlockMenuImportIfEmpty(restaurantId, sessionKey);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface DeleteCategoryCascadeParams {
  restaurantId: string;
  categoryIds: string[];
  itemIds: string[];
  sessionKey?: string;
}

/**
 * Deletes a folder along with all nested subfolders and their items in safe chunked
 * Firestore batches, attaching `_auth/proof` on every batch.
 * Deletes items first, then categories so no orphaned references linger.
 */
export async function deleteCategoryCascade(
  params: DeleteCategoryCascadeParams,
): Promise<void> {
  const { restaurantId, categoryIds, itemIds, sessionKey } = params;
  const uniqueCategoryIds = Array.from(new Set(categoryIds.filter(Boolean)));
  const uniqueItemIds = Array.from(new Set(itemIds.filter(Boolean)));
  if (uniqueCategoryIds.length === 0 && uniqueItemIds.length === 0) return;

  const basePath = `restaurants/${restaurantId}/categories/${uniqueCategoryIds[0] ?? ''}`;
  try {
    for (let i = 0; i < uniqueItemIds.length; i += 140) {
      const chunk = uniqueItemIds.slice(i, i + 140);
      const batch = writeBatch(db);
      attachAuthProof(batch, restaurantId, sessionKey);
      for (const itemId of chunk) {
        batch.delete(doc(db, 'restaurants', restaurantId, 'items', itemId));
      }
      await batch.commit();
    }

    for (let i = 0; i < uniqueCategoryIds.length; i += 140) {
      const chunk = uniqueCategoryIds.slice(i, i + 140);
      const batch = writeBatch(db);
      attachAuthProof(batch, restaurantId, sessionKey);
      for (const catId of chunk) {
        batch.delete(doc(db, 'restaurants', restaurantId, 'categories', catId));
      }
      await batch.commit();
    }

    await unlockMenuImportIfEmpty(restaurantId, sessionKey);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, basePath);
  }
}

export async function listItems(restaurantId: string): Promise<ItemDoc[]> {
  const path = `restaurants/${restaurantId}/items`;
  try {
    const q = query(collection(db, path), orderBy('order', 'asc'), limit(400));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ItemDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface SaveItemParams {
  restaurantId: string;
  id: string;
  categoryId: string;
  price: number;
  hasSizes?: boolean;
  sizes?: MenuItemSize[];
  clearSizes?: boolean;
  available: boolean;
  featured?: boolean;
  featuredBadge?: FeaturedBadge;
  order: number;
  portion: string;
  name: LocalizedText;
  description: LocalizedText;
  imageUrl: string;
  isNew: boolean;
  categoryName?: LocalizedText;
  categoryGroup?: 'kitchen' | 'bar';
  sessionKey?: string;
}

export async function saveItem(params: SaveItemParams): Promise<void> {
  const path = `restaurants/${params.restaurantId}/items/${params.id}`;
  const cleanName: LocalizedText = {
    az: params.name.az.trim().slice(0, 140),
    en: (params.name.en.trim() || params.name.az.trim()).slice(0, 140),
    ru: (params.name.ru.trim() || params.name.az.trim()).slice(0, 140),
    ...(params.name.ar && params.name.ar.trim()
      ? { ar: params.name.ar.trim().slice(0, 140) }
      : {}),
  };
  const hasDescription =
    params.description.az.trim() ||
    params.description.en.trim() ||
    params.description.ru.trim() ||
    (params.description.ar ?? '').trim();

  const sanitizedSizes: MenuItemSize[] =
    params.hasSizes && params.sizes
      ? params.sizes.slice(0, 12).map((s, idx) => {
          const az = s.name.az.trim().slice(0, 60);
          const rawPrice = Number(s.price);
          const safePrice = Number.isFinite(rawPrice) ? Math.max(0, Math.min(100000, rawPrice)) : 0;
          const cleanId = s.id
            .toLowerCase()
            .replace(/[^a-z0-9_-]/g, '-')
            .replace(/-+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 64);
          return {
            id: cleanId || `sz-${idx + 1}`,
            name: {
              az,
              en: (s.name.en.trim() || az).slice(0, 60),
              ru: (s.name.ru.trim() || az).slice(0, 60),
              ...(s.name.ar && s.name.ar.trim() ? { ar: s.name.ar.trim().slice(0, 60) } : {}),
            },
            price: safePrice,
          };
        })
      : [];

  const hasSizesEnabled = Boolean(params.hasSizes && sanitizedSizes.length > 0);
  const rawBasePrice = Number(params.price);
  const effectivePrice = hasSizesEnabled
    ? Math.min(...sanitizedSizes.map((s) => s.price))
    : Number.isFinite(rawBasePrice)
      ? Math.max(0, Math.min(100000, rawBasePrice))
      : 0;
  const rawOrder = Number(params.order);
  const safeOrder = Number.isFinite(rawOrder) ? Math.max(0, Math.min(10000, rawOrder)) : 1;

  const resolvedImageUrl =
    params.imageUrl.trim().slice(0, 350000) ||
    (params.isNew
      ? matchItemImage({
          name: cleanName,
          description: hasDescription
            ? {
                az: params.description.az.trim(),
                en: params.description.en.trim(),
                ru: params.description.ru.trim(),
              }
            : undefined,
          categoryName: params.categoryName,
          group: params.categoryGroup,
        })
      : '');

  const isFeatured = Boolean(params.featured);
  const safeFeaturedBadge: FeaturedBadge =
    isFeatured &&
    (params.featuredBadge === 'chef' ||
      params.featuredBadge === 'popular' ||
      params.featuredBadge === 'new')
      ? params.featuredBadge
      : isFeatured
        ? 'chef'
        : '';

  const payload: Record<string, unknown> = {
    categoryId: params.categoryId,
    price: effectivePrice,
    hasSizes: hasSizesEnabled,
    available: Boolean(params.available),
    featured: isFeatured,
    featuredBadge: safeFeaturedBadge,
    order: safeOrder,
    portion: hasSizesEnabled ? '' : params.portion.trim().slice(0, 40),
    name: cleanName,
    imageUrl: resolvedImageUrl,
    updatedAt: serverTimestamp(),
  };

  if (hasSizesEnabled) {
    payload.sizes = sanitizedSizes;
  } else if (!params.isNew && params.clearSizes) {
    payload.sizes = deleteField();
  }

  if (hasDescription) {
    payload.description = {
      az: params.description.az.trim().slice(0, 500),
      en: params.description.en.trim().slice(0, 500),
      ru: params.description.ru.trim().slice(0, 500),
      ...((params.description.ar ?? '').trim()
        ? { ar: (params.description.ar ?? '').trim().slice(0, 500) }
        : {}),
    };
  }

  try {
    const batch = writeBatch(db);
    attachAuthProof(batch, params.restaurantId, params.sessionKey);
    const ref = doc(db, 'restaurants', params.restaurantId, 'items', params.id);

    if (params.isNew) {
      batch.set(ref, {
        id: params.id,
        restaurantId: params.restaurantId,
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      batch.update(ref, payload);
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, params.isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function toggleItemAvailability(
  restaurantId: string,
  itemId: string,
  available: boolean,
  sessionKey?: string,
): Promise<void> {
  const path = `restaurants/${restaurantId}/items/${itemId}`;
  try {
    const batch = writeBatch(db);
    attachAuthProof(batch, restaurantId, sessionKey);
    batch.update(doc(db, 'restaurants', restaurantId, 'items', itemId), {
      available,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteItem(
  restaurantId: string,
  itemId: string,
  sessionKey?: string,
): Promise<void> {
  const path = `restaurants/${restaurantId}/items/${itemId}`;
  try {
    const batch = writeBatch(db);
    attachAuthProof(batch, restaurantId, sessionKey);
    batch.delete(doc(db, 'restaurants', restaurantId, 'items', itemId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Seeds a compact starter menu demonstrating nested folders & subfolders.
 * ONLY triggered by an explicit user action.
 */
export async function seedStarterMenu(
  restaurantId: string,
  sessionKey?: string,
): Promise<void> {
  const basePath = `restaurants/${restaurantId}`;
  try {
    const nowCat = serverTimestamp();
    const rootBatch = writeBatch(db);
    attachAuthProof(rootBatch, restaurantId, sessionKey);
    const rootFolders = [
      {
        id: 'starter-mains',
        parentId: '',
        group: 'kitchen' as const,
        order: 1,
        name: { az: 'Əsas yeməklər', en: 'Main Courses', ru: 'Основные блюда' },
        imageUrl: MENU_IMAGES.ribeyeGrill,
      },
      {
        id: 'starter-salads',
        parentId: '',
        group: 'kitchen' as const,
        order: 2,
        name: { az: 'Salatlar və Şorbalar', en: 'Salads & Soups', ru: 'Салаты и супы' },
        imageUrl: MENU_IMAGES.saladFresh,
      },
      {
        id: 'starter-drinks',
        parentId: '',
        group: 'bar' as const,
        order: 3,
        name: { az: 'İçkilər və Kofe', en: 'Drinks & Coffee', ru: 'Напитки и кофе' },
        imageUrl: MENU_IMAGES.coffeeEspresso,
      },
    ];

    for (const c of rootFolders) {
      rootBatch.set(doc(db, 'restaurants', restaurantId, 'categories', c.id), {
        ...c,
        restaurantId,
        createdAt: nowCat,
        updatedAt: nowCat,
      });
    }
    await rootBatch.commit();

    const subBatch = writeBatch(db);
    attachAuthProof(subBatch, restaurantId, sessionKey);
    subBatch.set(doc(db, 'restaurants', restaurantId, 'categories', 'starter-grill'), {
      id: 'starter-grill',
      restaurantId,
      parentId: 'starter-mains',
      group: 'kitchen',
      order: 1,
      name: { az: 'Qril və Steyklər', en: 'Grill & Steaks', ru: 'Гриль и стейки' },
      imageUrl: MENU_IMAGES.ribeyeGrill,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await subBatch.commit();

    const itemBatch = writeBatch(db);
    attachAuthProof(itemBatch, restaurantId, sessionKey);
    const nowItem = serverTimestamp();
    const items = [
      {
        id: 'sample-ribeye',
        categoryId: 'starter-grill',
        price: 38,
        order: 1,
        portion: '300 q',
        name: { az: 'Rib Eye steyk', en: 'Rib Eye Steak', ru: 'Стейк Рибай' },
        description: {
          az: 'Kömürdə bişmiş mal əti, ədviyyatlı yağ və qrildə tərəvəz ilə.',
          en: 'Chargrilled beef rib eye with herb butter and grilled vegetables.',
          ru: 'Стейк на углях с пряным маслом и овощами гриль.',
        },
        imageUrl: MENU_IMAGES.ribeyeGrill,
      },
      {
        id: 'sample-burger',
        categoryId: 'starter-mains',
        price: 16,
        order: 2,
        portion: '320 q',
        name: { az: 'Chef burger', en: 'Chef Burger', ru: 'Шеф бургер' },
        description: {
          az: 'Çeddar pendiri, xüsusi sous və xırtıldayan kartof fri ilə.',
          en: 'Juicy beef patty with cheddar cheese, house sauce, and fries.',
          ru: 'Сочная котлета, чеддер, фирменный соус и картофель фри.',
        },
        imageUrl: MENU_IMAGES.burgerFries,
      },
      {
        id: 'sample-salad-avocado',
        categoryId: 'starter-salads',
        price: 14,
        order: 1,
        portion: '240 q',
        name: {
          az: 'Avokado və straçatella salatı',
          en: 'Avocado & Stracciatella Salad',
          ru: 'Салат с авокадо и страчателлой',
        },
        description: {
          az: 'Təzə avokado, çerri pomidor, straçatella və pesto sousu.',
          en: 'Fresh avocado, cherry tomatoes, stracciatella, and pesto dressing.',
          ru: 'Свежее авокадо, томаты черри, страчателла и песто.',
        },
        imageUrl: MENU_IMAGES.saladFresh,
      },
      {
        id: 'sample-soup-tomyam',
        categoryId: 'starter-salads',
        price: 15,
        order: 2,
        portion: '300 ml',
        name: { az: 'Tom Yam şorbası', en: 'Tom Yum Soup', ru: 'Суп Том Ям' },
        description: {
          az: 'Krevet, kokos südü, limon otu və jasmin düyü ilə.',
          en: 'Prawns, coconut milk, lemongrass, served with jasmine rice.',
          ru: 'Креветки, кокосовое молоко, лемонграсс и рис жасмин.',
        },
        imageUrl: MENU_IMAGES.soupTomYam,
      },
      {
        id: 'sample-cappuccino',
        categoryId: 'starter-drinks',
        price: 6,
        order: 1,
        portion: '250 ml',
        name: { az: 'Cappuccino', en: 'Cappuccino', ru: 'Капучино' },
        description: {
          az: 'İkiqat espresso və ipək kimi süd köpüyü.',
          en: 'Balanced espresso with velvety steamed milk.',
          ru: 'Сбалансированный эспрессо с бархатистой молочной пенкой.',
        },
        imageUrl: MENU_IMAGES.coffeeEspresso,
      },
      {
        id: 'sample-tarragon',
        categoryId: 'starter-drinks',
        price: 7,
        order: 2,
        portion: '350 ml',
        name: { az: 'Tərxun limonadı', en: 'Tarragon Lemonade', ru: 'Лимонад Тархун' },
        description: {
          az: 'Ev üsulu təzə tərxun və laym ilə sərinləşdirici içki.',
          en: 'House-made refreshing tarragon and fresh lime lemonade.',
          ru: 'Домашний освежающий лимонад со свежим тархуном и лаймом.',
        },
        imageUrl: MENU_IMAGES.tarragonLemonade,
      },
    ];

    for (const item of items) {
      itemBatch.set(doc(db, 'restaurants', restaurantId, 'items', item.id), {
        ...item,
        restaurantId,
        available: true,
        createdAt: nowItem,
        updatedAt: nowItem,
      });
    }
    await itemBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, basePath);
  }
}

export interface CommitMenuImportProgress {
  phase: 'checking' | 'categories' | 'items' | 'finalizing';
  done: number;
  total: number;
}

export interface CommitMenuImportParams {
  restaurantId: string;
  existingCategories: CategoryDoc[];
  draftCategories: ImportDraftCategory[];
  draftItems: ImportDraftItem[];
  sessionKey?: string;
  onProgress?: (progress: CommitMenuImportProgress) => void;
}

function normalizeMatchName(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function makeUniqueDocId(prefix: string, seed: string, usedIds: Set<string>): string {
  const base = sanitizeId(`${prefix}-${seed}`) || `${prefix}-entry`;
  const trimmedBase = base.slice(0, 56);
  let candidate = trimmedBase;
  let counter = 2;
  while (usedIds.has(candidate)) {
    const suffix = `-${counter}`;
    candidate = `${trimmedBase.slice(0, 64 - suffix.length)}${suffix}`;
    counter += 1;
  }
  usedIds.add(candidate);
  return candidate;
}

/**
 * Commits a Firestore writeBatch with a hard timeout so a stalled network/WebChannel
 * can never freeze the UI indefinitely.
 */
async function commitBatchWithTimeout(batch: WriteBatch, timeoutMs = 30000): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      batch.commit(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(
            new Error(
              'TIMEOUT: Server cavab vermədi. İnternet bağlantınızı yoxlayıb yenidən cəhd edin.',
            ),
          );
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

/**
 * Splits items into Firestore batches respecting BOTH:
 *  - maxDocsPerBatch (<= 40) for fast, responsive commits
 *  - maxUniqueGroupsPerBatch (<= 8) so Firestore Security Rules never hit the
 *    20-document-access (`exists()`/`get()`) limit per writeBatch!
 */
function chunkByGroupKey<T>(
  entries: T[],
  getGroupKey: (entry: T) => string,
  maxDocsPerBatch = 40,
  maxUniqueGroupsPerBatch = 8,
): T[][] {
  if (entries.length === 0) return [];
  // Group entries together by key first so identical lookups stay in the same batch
  const grouped = new Map<string, T[]>();
  for (const entry of entries) {
    const key = getGroupKey(entry);
    const list = grouped.get(key);
    if (list) {
      list.push(entry);
    } else {
      grouped.set(key, [entry]);
    }
  }

  const ordered: Array<{ key: string; entry: T }> = [];
  for (const [key, list] of grouped.entries()) {
    for (const entry of list) {
      ordered.push({ key, entry });
    }
  }

  const chunks: T[][] = [];
  let current: T[] = [];
  let currentKeys = new Set<string>();

  for (const item of ordered) {
    const wouldAddNewKey = item.key !== '' && !currentKeys.has(item.key);
    const exceedsDocs = current.length >= maxDocsPerBatch;
    const exceedsKeys = wouldAddNewKey && currentKeys.size >= maxUniqueGroupsPerBatch;

    if (current.length > 0 && (exceedsDocs || exceedsKeys)) {
      chunks.push(current);
      current = [];
      currentKeys = new Set<string>();
    }

    current.push(item.entry);
    if (item.key !== '') {
      currentKeys.add(item.key);
    }
  }

  if (current.length > 0) {
    chunks.push(current);
  }
  return chunks;
}

/**
 * Commits an edited Excel/PDF menu import in strict topological order
 * (root categories -> nested subfolders by depth -> items -> one-time lock)
 * while staying strictly below Firestore's 20-lookup-per-batch security rule cap.
 */
export async function commitMenuImport(
  params: CommitMenuImportParams,
): Promise<CommitMenuImportResult> {
  const { restaurantId, existingCategories, draftCategories, draftItems, sessionKey, onProgress } =
    params;
  const basePath = `restaurants/${restaurantId}`;

  onProgress?.({ phase: 'checking', done: 0, total: 1 });

  // Fail fast if this restaurant already consumed its import AND still has folders
  const currentRest = await getRestaurantById(restaurantId);
  if (!currentRest) {
    throw new Error('Restoran tapılmadı.');
  }

  // Always fetch live categories from Firestore to avoid stale-prop collisions on retry
  let liveCategories: CategoryDoc[] = existingCategories;
  try {
    liveCategories = await listCategories(restaurantId);
  } catch {
    liveCategories = existingCategories;
  }

  if (currentRest.menuImportUsed && liveCategories.length > 0) {
    throw new Error('Bu restoran üçün 1 dəfəlik menyu importu artıq tamamlanıb.');
  }

  const includedCats = draftCategories.filter(
    (c) => c.included && (c.name.az.trim() || c.name.en.trim() || c.name.ru.trim()),
  );
  const includedCatSet = new Set(includedCats.map((c) => c.tempId));
  const includedItems = draftItems.filter(
    (item) =>
      item.included &&
      includedCatSet.has(item.categoryTempId) &&
      (item.name.az.trim() || item.name.en.trim() || item.name.ru.trim()),
  );

  if (includedCats.length === 0) {
    throw new Error('İmport üçün ən azı bir papka seçilməlidir.');
  }
  if (includedItems.length === 0) {
    throw new Error('İmport üçün ən azı bir məhsul seçilməlidir.');
  }

  // Unique per-import nonce so newly generated IDs can NEVER collide with pre-existing docs
  const runNonce = `${Date.now().toString(36).slice(-5)}${Math.random().toString(36).slice(2, 5)}`;

  // Build existing category lookup for clean deduplication within same parent
  const existingByKey = new Map<string, string>();
  const usedCategoryIds = new Set<string>();
  let maxOrder = 0;
  for (const cat of liveCategories) {
    usedCategoryIds.add(cat.id);
    if (cat.order > maxOrder) maxOrder = cat.order;
    const parentKey = (cat.parentId ?? '').trim();
    const names = [cat.name.az, cat.name.en, cat.name.ru].filter(Boolean);
    for (const n of names) {
      existingByKey.set(`${parentKey}::${normalizeMatchName(n)}`, cat.id);
    }
  }

  // Compute safe topological depth for each included category (cycle-safe)
  const catMap = new Map(includedCats.map((c) => [c.tempId, c]));
  const depthMap = new Map<string, number>();

  const computeDepth = (tempId: string, stack: Set<string>): number => {
    const cached = depthMap.get(tempId);
    if (cached !== undefined) return cached;
    const cat = catMap.get(tempId);
    if (!cat || !cat.parentTempId || !catMap.has(cat.parentTempId) || stack.has(cat.parentTempId)) {
      depthMap.set(tempId, 0);
      return 0;
    }
    stack.add(tempId);
    const parentDepth = computeDepth(cat.parentTempId, stack);
    stack.delete(tempId);
    const d = Math.min(parentDepth + 1, 6);
    depthMap.set(tempId, d);
    return d;
  };

  for (const cat of includedCats) {
    computeDepth(cat.tempId, new Set<string>());
  }

  const maxDepth = Math.max(0, ...Array.from(depthMap.values()));
  const tempToRealCatId = new Map<string, string>();
  let createdCategories = 0;
  let mergedCategories = 0;
  let nextCatOrder = Math.min(9000, maxOrder + 1);

  try {
    onProgress?.({ phase: 'categories', done: 0, total: includedCats.length });

    // Commit categories strictly level-by-level so parentId exists() passes in firestore.rules
    for (let depth = 0; depth <= maxDepth; depth += 1) {
      const levelCats = includedCats.filter((c) => (depthMap.get(c.tempId) ?? 0) === depth);
      const toCreate: Array<{
        id: string;
        parentId: string;
        group: 'kitchen' | 'bar';
        order: number;
        name: LocalizedText;
        imageUrl: string;
      }> = [];

      for (const cat of levelCats) {
        const realParentId =
          depth > 0 && cat.parentTempId ? (tempToRealCatId.get(cat.parentTempId) ?? '') : '';
        const az = (cat.name.az.trim() || cat.name.en.trim() || cat.name.ru.trim()).slice(0, 100);
        const en = (cat.name.en.trim() || az).slice(0, 100);
        const ru = (cat.name.ru.trim() || az).slice(0, 100);

        const matchKey = `${realParentId}::${normalizeMatchName(az)}`;
        const existingId = existingByKey.get(matchKey);
        if (existingId) {
          tempToRealCatId.set(cat.tempId, existingId);
          mergedCategories += 1;
          continue;
        }

        const newId = makeUniqueDocId('imp-cat', `${runNonce}-${az}`, usedCategoryIds);
        tempToRealCatId.set(cat.tempId, newId);
        existingByKey.set(matchKey, newId);
        const group: 'kitchen' | 'bar' = cat.group === 'bar' ? 'bar' : 'kitchen';
        const parentName = cat.parentTempId ? catMap.get(cat.parentTempId)?.name : undefined;
        toCreate.push({
          id: newId,
          parentId: realParentId,
          group,
          order: Math.min(10000, nextCatOrder++),
          name: { az, en, ru },
          imageUrl: matchCategoryImage({
            name: { az, en, ru },
            group,
            parentName,
          }),
        });
      }

      // Group subcategories by parentId so every batch stays strictly under Firestore's 20-lookup cap
      const catChunks = chunkByGroupKey(toCreate, (c) => c.parentId, 40, 8);
      for (const chunk of catChunks) {
        const batch = writeBatch(db);
        attachAuthProof(batch, restaurantId, sessionKey);
        const now = serverTimestamp();
        for (const c of chunk) {
          batch.set(doc(db, 'restaurants', restaurantId, 'categories', c.id), {
            id: c.id,
            restaurantId,
            parentId: c.parentId,
            group: c.group,
            order: c.order,
            name: c.name,
            imageUrl: c.imageUrl,
            createdAt: now,
            updatedAt: now,
          });
        }
        await commitBatchWithTimeout(batch);
        createdCategories += chunk.length;
        onProgress?.({
          phase: 'categories',
          done: createdCategories + mergedCategories,
          total: includedCats.length,
        });
      }
    }

    // Prepare items and group by categoryId so every batch stays strictly under Firestore's 20-lookup cap
    const usedItemIds = new Set<string>();
    const perCategoryOrder = new Map<string, number>();
    const preparedItems: Array<{ id: string; categoryId: string; payload: Record<string, unknown> }> =
      [];

    for (const item of includedItems) {
      const realCategoryId = tempToRealCatId.get(item.categoryTempId);
      if (!realCategoryId) continue;

      const az = (item.name.az.trim() || item.name.en.trim() || item.name.ru.trim()).slice(0, 140);
      if (!az) continue;
      const en = (item.name.en.trim() || az).slice(0, 140);
      const ru = (item.name.ru.trim() || az).slice(0, 140);

      const sanitizedSizes: MenuItemSize[] =
        item.hasSizes && Array.isArray(item.sizes)
          ? item.sizes
              .slice(0, 12)
              .map((s, idx) => {
                const sAz = (
                  s.name?.az?.trim() ||
                  s.name?.en?.trim() ||
                  s.name?.ru?.trim() ||
                  ''
                ).slice(0, 120);
                if (!sAz) return null;
                const rawPrice = Number(s.price);
                const safePrice = Number.isFinite(rawPrice)
                  ? Math.round(Math.max(0, Math.min(100000, rawPrice)) * 100) / 100
                  : 0;
                const cleanSizeId = sanitizeId(s.id || `sz-${idx + 1}`) || `sz-${idx + 1}`;
                return {
                  id: cleanSizeId,
                  name: {
                    az: sAz,
                    en: (s.name?.en?.trim() || sAz).slice(0, 120),
                    ru: (s.name?.ru?.trim() || sAz).slice(0, 120),
                  },
                  price: safePrice,
                };
              })
              .filter((s): s is MenuItemSize => s !== null)
          : [];

      const hasSizesEnabled = Boolean(item.hasSizes && sanitizedSizes.length > 0);
      const rawPrice = Number(item.price);
      const effectivePrice = hasSizesEnabled
        ? Math.min(...sanitizedSizes.map((s) => s.price))
        : Number.isFinite(rawPrice)
          ? Math.round(Math.max(0, Math.min(100000, rawPrice)) * 100) / 100
          : 0;

      const nextOrder = Math.min(10000, (perCategoryOrder.get(realCategoryId) ?? 0) + 1);
      perCategoryOrder.set(realCategoryId, nextOrder);

      const itemId = makeUniqueDocId('imp-item', `${runNonce}-${az}`, usedItemIds);
      const descAz = item.description?.az?.trim().slice(0, 500) ?? '';
      const descEn = item.description?.en?.trim().slice(0, 500) ?? '';
      const descRu = item.description?.ru?.trim().slice(0, 500) ?? '';
      const hasDesc = Boolean(descAz || descEn || descRu);
      const baseDesc = descAz || descEn || descRu;
      const normalizedDesc = hasDesc
        ? {
            az: descAz || baseDesc,
            en: descEn || baseDesc,
            ru: descRu || baseDesc,
          }
        : undefined;
      const draftCat = catMap.get(item.categoryTempId);
      const matchedImageUrl = matchItemImage({
        name: { az, en, ru },
        description: normalizedDesc,
        categoryName: draftCat?.name,
        group: draftCat?.group === 'bar' ? 'bar' : 'kitchen',
      });

      const payload: Record<string, unknown> = {
        id: itemId,
        restaurantId,
        categoryId: realCategoryId,
        price: effectivePrice,
        hasSizes: hasSizesEnabled,
        available: Boolean(item.available),
        order: nextOrder,
        portion: hasSizesEnabled ? '' : (item.portion ?? '').trim().slice(0, 40),
        name: { az, en, ru },
        imageUrl: matchedImageUrl,
      };

      if (hasSizesEnabled) {
        payload.sizes = sanitizedSizes;
      }

      if (normalizedDesc) {
        payload.description = normalizedDesc;
      }

      preparedItems.push({ id: itemId, categoryId: realCategoryId, payload });
    }

    onProgress?.({ phase: 'items', done: 0, total: preparedItems.length });

    let createdItems = 0;
    const itemChunks = chunkByGroupKey(preparedItems, (entry) => entry.categoryId, 40, 8);
    for (const chunk of itemChunks) {
      const batch = writeBatch(db);
      attachAuthProof(batch, restaurantId, sessionKey);
      const now = serverTimestamp();
      for (const entry of chunk) {
        batch.set(doc(db, 'restaurants', restaurantId, 'items', entry.id), {
          ...entry.payload,
          createdAt: now,
          updatedAt: now,
        });
      }
      await commitBatchWithTimeout(batch);
      createdItems += chunk.length;
      onProgress?.({ phase: 'items', done: createdItems, total: preparedItems.length });
    }

    onProgress?.({ phase: 'finalizing', done: 0, total: 1 });

    // Permanently mark one-time import as completed on the restaurant document
    const lockBatch = writeBatch(db);
    attachAuthProof(lockBatch, restaurantId, sessionKey);
    const lockNow = serverTimestamp();
    lockBatch.update(doc(db, 'restaurants', restaurantId), {
      menuImportUsed: true,
      menuImportCompletedAt: lockNow,
      updatedAt: lockNow,
    });
    await commitBatchWithTimeout(lockBatch);

    onProgress?.({ phase: 'finalizing', done: 1, total: 1 });

    return {
      createdCategories,
      mergedCategories,
      createdItems,
    };
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('TIMEOUT:')) {
      throw new Error(error.message.replace(/^TIMEOUT:\s*/, ''));
    }
    handleFirestoreError(error, OperationType.WRITE, basePath);
  }
}

export async function listDemoRequests(): Promise<DemoRequestDoc[]> {
  const path = 'demoRequests';
  try {
    const q = query(
      collection(db, 'demoRequests'),
      orderBy('createdAt', 'desc'),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<DemoRequestDoc, 'id'>),
      id: d.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateDemoRequestStatus(
  requestId: string,
  status: DemoRequestStatus,
  options?: SuperAdminMutationOptions,
): Promise<void> {
  const path = `demoRequests/${requestId}`;
  try {
    const batch = writeBatch(db);
    attachSuperAdminProof(batch, options?.superAdminSessionKey);
    batch.update(doc(db, 'demoRequests', requestId), {
      status,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteDemoRequest(
  requestId: string,
  options?: SuperAdminMutationOptions,
): Promise<void> {
  const path = `demoRequests/${requestId}`;
  try {
    const batch = writeBatch(db);
    attachSuperAdminProof(batch, options?.superAdminSessionKey);
    batch.delete(doc(db, 'demoRequests', requestId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ─── Stories & Campaign Pop-up ──────────────────────────────────────────────

function cleanLocalized(input: LocalizedText | undefined, maxLen: number): LocalizedText {
  const az = (input?.az ?? '').trim().slice(0, maxLen);
  const en = ((input?.en ?? '').trim() || az).slice(0, maxLen);
  const ru = ((input?.ru ?? '').trim() || az).slice(0, maxLen);
  const ar = (input?.ar ?? '').trim().slice(0, maxLen);
  return ar ? { az, en, ru, ar } : { az, en, ru };
}

export async function listStories(restaurantId: string): Promise<StoryDoc[]> {
  const path = `restaurants/${restaurantId}/stories`;
  try {
    const q = query(collection(db, path), orderBy('order', 'asc'), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<StoryDoc, 'id'>),
      id: d.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface SaveStoryParams {
  restaurantId: string;
  id: string;
  title: LocalizedText;
  caption: LocalizedText;
  badge?: LocalizedText;
  ctaLabel?: LocalizedText;
  linkedCategoryId?: string;
  imageUrl: string;
  order: number;
  active: boolean;
  isNew: boolean;
  sessionKey?: string;
}

export async function saveStory(params: SaveStoryParams): Promise<void> {
  const path = `restaurants/${params.restaurantId}/stories/${params.id}`;
  const title = cleanLocalized(params.title, 80);
  const caption = cleanLocalized(params.caption, 280);
  const hasBadge = Boolean(
    params.badge?.az?.trim() || params.badge?.en?.trim() || params.badge?.ru?.trim() || params.badge?.ar?.trim(),
  );
  const hasCta = Boolean(
    params.ctaLabel?.az?.trim() ||
      params.ctaLabel?.en?.trim() ||
      params.ctaLabel?.ru?.trim() ||
      params.ctaLabel?.ar?.trim(),
  );

  const payload: Record<string, unknown> = {
    title,
    caption,
    linkedCategoryId: (params.linkedCategoryId ?? '').trim().slice(0, 128),
    imageUrl: params.imageUrl.trim().slice(0, 350000),
    order: Math.max(0, Math.min(1000, Number(params.order) || 1)),
    active: Boolean(params.active),
    updatedAt: serverTimestamp(),
  };

  if (hasBadge) {
    payload.badge = cleanLocalized(params.badge, 32);
  } else if (!params.isNew) {
    payload.badge = deleteField();
  }

  if (hasCta) {
    payload.ctaLabel = cleanLocalized(params.ctaLabel, 48);
  } else if (!params.isNew) {
    payload.ctaLabel = deleteField();
  }

  try {
    const batch = writeBatch(db);
    attachAuthProof(batch, params.restaurantId, params.sessionKey);
    const ref = doc(db, 'restaurants', params.restaurantId, 'stories', params.id);
    if (params.isNew) {
      batch.set(ref, {
        id: params.id,
        restaurantId: params.restaurantId,
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      batch.update(ref, payload);
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, params.isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteStory(
  restaurantId: string,
  storyId: string,
  sessionKey?: string,
): Promise<void> {
  const path = `restaurants/${restaurantId}/stories/${storyId}`;
  try {
    const batch = writeBatch(db);
    attachAuthProof(batch, restaurantId, sessionKey);
    batch.delete(doc(db, 'restaurants', restaurantId, 'stories', storyId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCampaignPopup(
  restaurantId: string,
  popup: CampaignPopupConfig,
  sessionKey?: string,
): Promise<void> {
  const path = `restaurants/${restaurantId}`;
  const cleanPopup: CampaignPopupConfig = {
    enabled: Boolean(popup.enabled),
    title: cleanLocalized(popup.title, 120),
    body: cleanLocalized(popup.body, 400),
    ctaLabel: cleanLocalized(popup.ctaLabel, 60),
    imageUrl: (popup.imageUrl ?? '').trim().slice(0, 350000),
    linkedCategoryId: (popup.linkedCategoryId ?? '').trim().slice(0, 128),
    showOncePerSession: Boolean(popup.showOncePerSession),
  };

  try {
    const batch = writeBatch(db);
    attachAuthProof(batch, restaurantId, sessionKey);
    batch.update(doc(db, 'restaurants', restaurantId), {
      campaignPopup: cleanPopup,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ─── Smart Customer Reviews (Non-PII) ───────────────────────────────────────

export interface SubmitCustomerReviewParams {
  restaurantId: string;
  rating: number;
  routedToGoogle: boolean;
  tags?: ReviewTag[];
  comment: string;
  tableNumber?: string;
  lang: MenuLanguage;
}

export async function submitCustomerReview(
  params: SubmitCustomerReviewParams,
): Promise<string> {
  const reviewId = `rev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `restaurants/${params.restaurantId}/reviews/${reviewId}`;
  const safeRating = Math.max(1, Math.min(5, Math.round(params.rating)));
  const allowedTags = new Set<ReviewTag>(['food', 'service', 'speed', 'ambience', 'value']);
  const safeTags = (params.tags ?? [])
    .filter((t): t is ReviewTag => allowedTags.has(t))
    .slice(0, 5);

  const payload: Record<string, unknown> = {
    id: reviewId,
    restaurantId: params.restaurantId,
    rating: safeRating,
    routedToGoogle: Boolean(params.routedToGoogle),
    comment: params.comment.trim().slice(0, 400),
    lang: params.lang,
    status: 'new',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (safeTags.length > 0) {
    payload.tags = safeTags;
  }
  const cleanTable = (params.tableNumber ?? '').trim().slice(0, 20);
  if (cleanTable) {
    payload.tableNumber = cleanTable;
  }

  try {
    await setDoc(doc(db, 'restaurants', params.restaurantId, 'reviews', reviewId), payload);
    return reviewId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listCustomerReviews(restaurantId: string): Promise<CustomerReviewDoc[]> {
  const path = `restaurants/${restaurantId}/reviews`;
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<CustomerReviewDoc, 'id'>),
      id: d.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateCustomerReviewStatus(
  restaurantId: string,
  reviewId: string,
  status: ReviewStatus,
  sessionKey?: string,
): Promise<void> {
  const path = `restaurants/${restaurantId}/reviews/${reviewId}`;
  try {
    const batch = writeBatch(db);
    attachAuthProof(batch, restaurantId, sessionKey);
    batch.update(doc(db, 'restaurants', restaurantId, 'reviews', reviewId), {
      status,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCustomerReview(
  restaurantId: string,
  reviewId: string,
  sessionKey?: string,
): Promise<void> {
  const path = `restaurants/${restaurantId}/reviews/${reviewId}`;
  try {
    const batch = writeBatch(db);
    attachAuthProof(batch, restaurantId, sessionKey);
    batch.delete(doc(db, 'restaurants', restaurantId, 'reviews', reviewId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ─── Simple Menu Analytics (Monotonic, Quota-Safe) ──────────────────────────

export async function trackAnalyticsMetric(
  restaurantId: string,
  metricId: string,
  kind: AnalyticsMetricKind,
  targetId?: string,
  label?: string,
): Promise<void> {
  const safeId = sanitizeId(metricId).slice(0, 120);
  if (!restaurantId || !safeId) return;
  try {
    const ref = doc(db, 'restaurants', restaurantId, 'analytics', safeId);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const prevCount = Number((snap.data() as { count?: number })?.count ?? 0);
      await updateDoc(ref, {
        count: Math.max(1, Math.floor(prevCount) + 1),
        updatedAt: serverTimestamp(),
      });
    } else {
      const now = serverTimestamp();
      const payload: Record<string, unknown> = {
        id: safeId,
        restaurantId,
        kind,
        count: 1,
        createdAt: now,
        updatedAt: now,
      };
      if (targetId) payload.targetId = sanitizeId(targetId).slice(0, 120);
      if (label) payload.label = label.trim().slice(0, 40);
      await setDoc(ref, payload);
    }
  } catch {
    // Analytics must never interrupt guest browsing
  }
}

export async function listAnalyticsMetrics(restaurantId: string): Promise<AnalyticsMetricDoc[]> {
  const path = `restaurants/${restaurantId}/analytics`;
  try {
    const q = query(collection(db, path), limit(300));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<AnalyticsMetricDoc, 'id'>),
      id: d.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}


