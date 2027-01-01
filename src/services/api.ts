import type {
  Article,
  AuditLog,
  Booking,
  BookingStatus,
  Commission,
  ContactSubmission,
  Destination,
  FaqItem,
  Operator,
  PaymentProof,
  PlatformSettings,
  TourPackage,
  TripCategory,
  User,
} from '../types';
import {
  SEED_ARTICLES,
  SEED_AUDIT_LOGS,
  SEED_BOOKINGS,
  SEED_COMMISSIONS,
  SEED_DESTINATIONS,
  SEED_FAQS,
  SEED_OPERATORS,
  SEED_PACKAGES,
  SEED_SETTINGS,
  SEED_TRIP_CATEGORIES,
  SEED_USERS,
} from '../data/seedData';
import {
  calculateBookingTotal,
  computeCommission,
  generateBookingCode,
  validateQuota,
} from '../utils/booking';
import { mergeSettingsWithDefaults } from '../utils/cms';
import {
  mergeRemoteStore,
  resolveApiBaseUrl,
  type MysqlHealthInfo,
  type MysqlSyncState,
} from '../utils/mysqlSync';

export const API_BASE_URL: string = resolveApiBaseUrl(
  import.meta.env?.VITE_API_BASE_URL as string | undefined,
  typeof window !== 'undefined' ? window.location.hostname : ''
);
export const IS_DEMO_MODE = !API_BASE_URL;

const STORAGE_KEY = 'travelerspapua_store_v4';
const OFFLINE_QUEUE_KEY = 'travelerspapua_offline_queue_v1';
const REALTIME_CHANNEL_NAME = 'travelerspapua_realtime_v1';
const TAB_ID = `tp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

// In-memory auth token only (never persisted to localStorage/sessionStorage)
let mysqlBearerToken: string | null = null;
let mysqlConnected = false;
let mysqlSyncListeners: Array<(status: MysqlSyncStatusInfo) => void> = [];
let pendingAutoSyncTimer: ReturnType<typeof setTimeout> | null = null;
let pendingStateForSync: AppStoreState | null = null;
let inFlightRealtimePoll = false;
let inFlightQueueFlush = false;
let realtimeChannel: BroadcastChannel | null = null;
let currentSyncInfo: MysqlSyncStatusInfo = {
  state: API_BASE_URL ? 'checking' : 'disconnected',
  apiBaseUrl: API_BASE_URL,
  lastSyncedAt: null,
  revision: 0,
  lastError: null,
};

export interface MysqlSyncStatusInfo {
  state: MysqlSyncState;
  apiBaseUrl: string;
  lastSyncedAt: string | null;
  revision: number;
  lastError: string | null;
}

function emitSyncStatus(patch: Partial<MysqlSyncStatusInfo>): void {
  currentSyncInfo = { ...currentSyncInfo, ...patch };
  for (const listener of mysqlSyncListeners) {
    try {
      listener(currentSyncInfo);
    } catch {
      // ignore subscriber errors
    }
  }
}

export function getMysqlSyncStatus(): MysqlSyncStatusInfo {
  return currentSyncInfo;
}

export function subscribeMysqlSyncStatus(
  listener: (status: MysqlSyncStatusInfo) => void
): () => void {
  mysqlSyncListeners.push(listener);
  listener(currentSyncInfo);
  return () => {
    mysqlSyncListeners = mysqlSyncListeners.filter((l) => l !== listener);
  };
}

export function setMysqlAuthToken(token: string | null): void {
  mysqlBearerToken = token;
}

export function getMysqlAuthToken(): string | null {
  return mysqlBearerToken;
}

export function isMysqlConnected(): boolean {
  return mysqlConnected;
}

export interface AppStoreState {
  users: User[];
  destinations: Destination[];
  tripCategories: TripCategory[];
  operators: Operator[];
  packages: TourPackage[];
  bookings: Booking[];
  commissions: Commission[];
  articles: Article[];
  faqs: FaqItem[];
  settings: PlatformSettings;
  auditLogs: AuditLog[];
  contactSubmissions: ContactSubmission[];
}

function getInitialState(): AppStoreState {
  return {
    users: structuredClone(SEED_USERS),
    destinations: structuredClone(SEED_DESTINATIONS),
    tripCategories: structuredClone(SEED_TRIP_CATEGORIES),
    operators: structuredClone(SEED_OPERATORS),
    packages: structuredClone(SEED_PACKAGES),
    bookings: structuredClone(SEED_BOOKINGS),
    commissions: structuredClone(SEED_COMMISSIONS),
    articles: structuredClone(SEED_ARTICLES),
    faqs: structuredClone(SEED_FAQS),
    settings: structuredClone(SEED_SETTINGS),
    auditLogs: structuredClone(SEED_AUDIT_LOGS),
    contactSubmissions: [],
  };
}

export function loadStore(): AppStoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getInitialState();
    const parsed = JSON.parse(raw) as Partial<AppStoreState>;
    const initial = getInitialState();
    return {
      ...initial,
      ...parsed,
      destinations: Array.isArray(parsed.destinations)
        ? parsed.destinations
        : initial.destinations,
      tripCategories: Array.isArray(parsed.tripCategories)
        ? parsed.tripCategories
        : initial.tripCategories,
      packages: Array.isArray(parsed.packages) ? parsed.packages : initial.packages,
      operators: Array.isArray(parsed.operators) ? parsed.operators : initial.operators,
      articles: Array.isArray(parsed.articles) ? parsed.articles : initial.articles,
      faqs: Array.isArray(parsed.faqs) ? parsed.faqs : initial.faqs,
      users: parsed.users?.length ? parsed.users : initial.users,
      contactSubmissions: Array.isArray(parsed.contactSubmissions)
        ? parsed.contactSubmissions
        : initial.contactSubmissions,
      settings: mergeSettingsWithDefaults(initial.settings, parsed.settings),
    };
  } catch {
    return getInitialState();
  }
}

export function createAuditLog(
  existing: AuditLog[],
  actor: User,
  action: string,
  entityType: AuditLog['entityType'],
  entityRef: string,
  detail: string
): AuditLog {
  return {
    id: Math.max(0, ...existing.map((l) => l.id)) + 1,
    actorName: actor.name,
    actorRole: actor.role,
    action,
    entityType,
    entityRef,
    detail,
    createdAt: new Date().toISOString(),
  };
}

function getRealtimeChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return null;
  }
  if (!realtimeChannel) {
    try {
      realtimeChannel = new BroadcastChannel(REALTIME_CHANNEL_NAME);
    } catch {
      return null;
    }
  }
  return realtimeChannel;
}

function broadcastStoreUpdate(state: AppStoreState): void {
  const ch = getRealtimeChannel();
  if (!ch) return;
  try {
    ch.postMessage({
      type: 'store_updated',
      tabId: TAB_ID,
      revision: currentSyncInfo.revision,
      updatedAt: new Date().toISOString(),
      state,
    });
  } catch {
    // Ignore broadcast errors in restricted contexts
  }
}

export function subscribeRealtimeStoreChanges(
  onRemoteState: (state: AppStoreState) => void
): () => void {
  if (typeof window === 'undefined') return () => undefined;

  const ch = getRealtimeChannel();
  const handleChannelMessage = (event: MessageEvent) => {
    const data = event.data as
      | { type?: string; tabId?: string; revision?: number; updatedAt?: string; state?: AppStoreState }
      | null;
    if (!data || data.type !== 'store_updated' || data.tabId === TAB_ID || !data.state) {
      return;
    }
    if (typeof data.revision === 'number' && data.revision > currentSyncInfo.revision) {
      emitSyncStatus({
        revision: data.revision,
        lastSyncedAt: data.updatedAt ?? new Date().toISOString(),
      });
    }
    onRemoteState(data.state);
  };

  const handleStorageEvent = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY || !event.newValue) return;
    onRemoteState(loadStore());
  };

  ch?.addEventListener('message', handleChannelMessage);
  window.addEventListener('storage', handleStorageEvent);

  return () => {
    ch?.removeEventListener('message', handleChannelMessage);
    window.removeEventListener('storage', handleStorageEvent);
  };
}

function saveLocalCache(state: AppStoreState, broadcast = true): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts
  }
  if (broadcast) {
    broadcastStoreUpdate(state);
  }
}

export function saveStore(
  state: AppStoreState,
  options?: { skipRemoteSync?: boolean; skipBroadcast?: boolean }
): void {
  saveLocalCache(state, !options?.skipBroadcast);
  if (!options?.skipRemoteSync && mysqlConnected && mysqlBearerToken) {
    scheduleMysqlAutoSync(state);
  }
}

export function resetDemoStore(): AppStoreState {
  const initial = getInitialState();
  saveStore(initial);
  return initial;
}

// REST API helper for Flaz Cloud cPanel PHP Native + MySQL backend (/api/v1/*)
export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  if (!API_BASE_URL) {
    throw new Error('VITE_API_BASE_URL is not configured; using local store.');
  }
  const url = `${API_BASE_URL.replace(/\/$/, '')}${path}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'TravelersPapua-Web',
    ...(init?.headers as Record<string, string> | undefined),
  };
  if (mysqlBearerToken) {
    headers.Authorization = `Bearer ${mysqlBearerToken}`;
  }
  const res = await fetch(url, {
    ...init,
    credentials: 'include',
    headers,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message || body.error || `API request failed (${res.status})`);
  }
  return (await res.json()) as T;
}

export async function checkMysqlHealth(): Promise<MysqlHealthInfo | null> {
  if (!API_BASE_URL) {
    mysqlConnected = false;
    emitSyncStatus({ state: 'disconnected', lastError: null });
    return null;
  }
  emitSyncStatus({ state: 'checking', lastError: null });
  try {
    const health = await apiRequest<MysqlHealthInfo>('/health', { method: 'GET' });
    if (health && health.ok && health.engine === 'mysql') {
      mysqlConnected = true;
      emitSyncStatus({
        state: 'synced',
        revision: health.revision ?? 0,
        lastSyncedAt: health.lastUpdatedAt ?? currentSyncInfo.lastSyncedAt,
        lastError: null,
      });
      return health;
    }
    mysqlConnected = false;
    emitSyncStatus({ state: 'disconnected', lastError: null });
    return null;
  } catch (err) {
    mysqlConnected = false;
    emitSyncStatus({
      state: 'error',
      lastError: err instanceof Error ? err.message : 'Gagal menghubungi API cPanel MySQL.',
    });
    return null;
  }
}

export async function fetchStoreFromMysql(
  localFallback: AppStoreState,
  preferAdminEndpoint = false
): Promise<{ state: AppStoreState; initialized: boolean; revision: number } | null> {
  if (!API_BASE_URL || !mysqlConnected) return null;
  const endpoint = preferAdminEndpoint && mysqlBearerToken ? '/store/admin' : '/store';
  try {
    const res = await apiRequest<{
      ok: boolean;
      initialized: boolean;
      revision: number;
      updatedAt?: string;
      data: Partial<AppStoreState> | null;
    }>(endpoint, { method: 'GET' });

    if (!res.ok) return null;
    emitSyncStatus({
      state: 'synced',
      revision: res.revision ?? 0,
      lastSyncedAt: res.updatedAt ?? new Date().toISOString(),
      lastError: null,
    });
    if (!res.initialized || !res.data) {
      return { state: localFallback, initialized: false, revision: 0 };
    }
    const merged = mergeRemoteStore(localFallback, res.data);
    saveLocalCache(merged, true);
    return { state: merged, initialized: true, revision: res.revision ?? 1 };
  } catch (err) {
    emitSyncStatus({
      state: 'error',
      lastError: err instanceof Error ? err.message : 'Gagal mengambil data dari MySQL.',
    });
    return null;
  }
}

export async function pollMysqlRealtimeSync(
  localFallback: AppStoreState,
  preferAdminEndpoint = false
): Promise<{ changed: boolean; state?: AppStoreState }> {
  if (!API_BASE_URL || inFlightRealtimePoll || pendingAutoSyncTimer !== null || pendingStateForSync !== null) {
    return { changed: false };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { changed: false };
  }
  inFlightRealtimePoll = true;
  try {
    if (!mysqlConnected) {
      const health = await checkMysqlHealth();
      if (!health?.ok) return { changed: false };
    }
    const since = currentSyncInfo.revision ?? 0;
    const res = await apiRequest<{
      ok: boolean;
      initialized: boolean;
      changed: boolean;
      revision: number;
      updatedAt?: string;
      data?: Partial<AppStoreState> | null;
    }>(`/sync?since=${encodeURIComponent(String(since))}`, { method: 'GET' });

    if (!res.ok) return { changed: false };

    emitSyncStatus({
      state: 'synced',
      revision: res.revision ?? since,
      lastSyncedAt: res.updatedAt ?? currentSyncInfo.lastSyncedAt,
      lastError: null,
    });

    if (res.initialized && res.changed && res.data) {
      let nextData = res.data;
      if (preferAdminEndpoint && mysqlBearerToken) {
        const adminRes = await apiRequest<{
          ok: boolean;
          revision: number;
          updatedAt?: string;
          data?: Partial<AppStoreState> | null;
        }>('/store/admin', { method: 'GET' }).catch(() => null);
        if (adminRes?.ok && adminRes.data) {
          nextData = adminRes.data;
        }
      }
      const merged = mergeRemoteStore(localFallback, nextData);
      saveLocalCache(merged, true);
      return { changed: true, state: merged };
    }
    return { changed: false };
  } catch {
    return { changed: false };
  } finally {
    inFlightRealtimePoll = false;
  }
}

export async function pushStoreToMysql(state: AppStoreState): Promise<boolean> {
  if (!API_BASE_URL || !mysqlConnected || !mysqlBearerToken) return false;
  emitSyncStatus({ state: 'syncing', lastError: null });
  try {
    const res = await apiRequest<{ ok: boolean; revision: number; updatedAt: string }>('/store', {
      method: 'PUT',
      body: JSON.stringify({ data: state }),
    });
    if (res.ok) {
      emitSyncStatus({
        state: 'synced',
        revision: res.revision,
        lastSyncedAt: res.updatedAt,
        lastError: null,
      });
      return true;
    }
    emitSyncStatus({ state: 'error', lastError: 'Gagal menyimpan ke MySQL.' });
    return false;
  } catch (err) {
    emitSyncStatus({
      state: 'error',
      lastError: err instanceof Error ? err.message : 'Sinkronisasi MySQL gagal.',
    });
    return false;
  }
}

export function scheduleMysqlAutoSync(state: AppStoreState, delayMs = 450): void {
  pendingStateForSync = state;
  if (pendingAutoSyncTimer) {
    clearTimeout(pendingAutoSyncTimer);
  }
  emitSyncStatus({ state: 'syncing', lastError: null });
  pendingAutoSyncTimer = setTimeout(() => {
    const snapshot = pendingStateForSync;
    pendingAutoSyncTimer = null;
    pendingStateForSync = null;
    if (snapshot) {
      void pushStoreToMysql(snapshot);
    }
  }, delayMs);
}

export function flushMysqlAutoSync(): void {
  if (pendingAutoSyncTimer) {
    clearTimeout(pendingAutoSyncTimer);
    pendingAutoSyncTimer = null;
  }
  if (pendingStateForSync) {
    const snapshot = pendingStateForSync;
    pendingStateForSync = null;
    void pushStoreToMysql(snapshot);
  }
}

export async function loginWithMysql(
  identifier: string,
  password: string
): Promise<{ user: User; token: string } | null> {
  if (!API_BASE_URL || !mysqlConnected) return null;
  const res = await apiRequest<{ ok: boolean; user: User; token: string }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier, password }),
  });
  if (res.ok && res.token && res.user) {
    setMysqlAuthToken(res.token);
    return { user: res.user, token: res.token };
  }
  return null;
}

export async function logoutFromMysql(): Promise<void> {
  if (!API_BASE_URL || !mysqlConnected) {
    setMysqlAuthToken(null);
    return;
  }
  try {
    await apiRequest('/auth/logout', { method: 'POST' });
  } catch {
    // Clear local memory token regardless
  } finally {
    setMysqlAuthToken(null);
  }
}

export async function postPublicBookingToMysql(
  payload: CreateBookingPayload
): Promise<{ ok: true; code: string; booking: Booking } | null> {
  if (!API_BASE_URL || !mysqlConnected) return null;
  const res = await apiRequest<{ ok: boolean; code: string; booking: Booking }>(
    '/public/bookings',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  if (res.ok && res.booking) {
    return { ok: true, code: res.code, booking: res.booking };
  }
  return null;
}

export async function postPublicContactToMysql(payload: {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}): Promise<boolean> {
  if (!API_BASE_URL || !mysqlConnected) return false;
  const res = await apiRequest<{ ok: boolean }>('/public/contact', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return Boolean(res.ok);
}

export async function postPublicPaymentProofToMysql(
  bookingCode: string,
  proof: Omit<PaymentProof, 'id' | 'bookingCode' | 'uploadedAt'>
): Promise<boolean> {
  if (!API_BASE_URL || !mysqlConnected) return false;
  const res = await apiRequest<{ ok: boolean }>('/public/payment-proof', {
    method: 'POST',
    body: JSON.stringify({ bookingCode, ...proof }),
  });
  return Boolean(res.ok);
}

export async function postPublicCancellationToMysql(
  bookingCode: string,
  reason: string,
  customerEmail: string
): Promise<boolean> {
  if (!API_BASE_URL || !mysqlConnected) return false;
  const res = await apiRequest<{ ok: boolean }>('/public/cancellation', {
    method: 'POST',
    body: JSON.stringify({ bookingCode, reason, customerEmail }),
  });
  return Boolean(res.ok);
}

export type OfflineMutationItem =
  | { id: string; kind: 'booking'; payload: CreateBookingPayload; createdAt: string }
  | {
      id: string;
      kind: 'proof';
      payload: {
        bookingCode: string;
        proof: Omit<PaymentProof, 'id' | 'bookingCode' | 'uploadedAt'>;
      };
      createdAt: string;
    }
  | {
      id: string;
      kind: 'cancel';
      payload: { bookingCode: string; reason: string; customerEmail: string };
      createdAt: string;
    }
  | {
      id: string;
      kind: 'contact';
      payload: { name: string; email: string; phone: string; subject: string; message: string };
      createdAt: string;
    };

function readOfflineQueue(): OfflineMutationItem[] {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OfflineMutationItem[]) : [];
  } catch {
    return [];
  }
}

function writeOfflineQueue(items: OfflineMutationItem[]): void {
  try {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(items.slice(-50)));
  } catch {
    // Ignore storage quota errors
  }
}

export function getOfflineQueueCount(): number {
  return readOfflineQueue().length;
}

export function enqueueOfflineMutation(
  item:
    | { kind: 'booking'; payload: CreateBookingPayload }
    | {
        kind: 'proof';
        payload: {
          bookingCode: string;
          proof: Omit<PaymentProof, 'id' | 'bookingCode' | 'uploadedAt'>;
        };
      }
    | {
        kind: 'cancel';
        payload: { bookingCode: string; reason: string; customerEmail: string };
      }
    | {
        kind: 'contact';
        payload: { name: string; email: string; phone: string; subject: string; message: string };
      }
): void {
  if (!API_BASE_URL) return;
  const existing = readOfflineQueue();
  if (
    item.kind === 'booking' &&
    item.payload.code &&
    existing.some((q) => q.kind === 'booking' && q.payload.code === item.payload.code)
  ) {
    return;
  }
  const entry: OfflineMutationItem = {
    ...item,
    id: `${item.kind}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  } as OfflineMutationItem;
  writeOfflineQueue([...existing, entry]);
}

export async function flushOfflineQueue(): Promise<{ flushed: number; remaining: number }> {
  if (!API_BASE_URL || inFlightQueueFlush) {
    return { flushed: 0, remaining: readOfflineQueue().length };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { flushed: 0, remaining: readOfflineQueue().length };
  }
  const queue = readOfflineQueue();
  if (queue.length === 0) return { flushed: 0, remaining: 0 };

  inFlightQueueFlush = true;
  let flushed = 0;
  const remaining: OfflineMutationItem[] = [];
  try {
    if (!mysqlConnected) {
      const health = await checkMysqlHealth();
      if (!health?.ok) return { flushed: 0, remaining: queue.length };
    }
    for (const item of queue) {
      try {
        if (item.kind === 'booking') {
          const res = await postPublicBookingToMysql(item.payload);
          if (res?.ok) flushed += 1;
          else remaining.push(item);
        } else if (item.kind === 'proof') {
          const ok = await postPublicPaymentProofToMysql(item.payload.bookingCode, item.payload.proof);
          if (ok) flushed += 1;
          else remaining.push(item);
        } else if (item.kind === 'cancel') {
          const ok = await postPublicCancellationToMysql(
            item.payload.bookingCode,
            item.payload.reason,
            item.payload.customerEmail
          );
          if (ok) flushed += 1;
          else remaining.push(item);
        } else if (item.kind === 'contact') {
          const ok = await postPublicContactToMysql(item.payload);
          if (ok) flushed += 1;
          else remaining.push(item);
        }
      } catch {
        remaining.push(item);
      }
    }
    writeOfflineQueue(remaining);
    return { flushed, remaining: remaining.length };
  } finally {
    inFlightQueueFlush = false;
  }
}

export interface CreateBookingPayload {
  code?: string;
  packageId: number;
  scheduleId: number;
  customerId: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  guests: number;
  notes: string;
  acceptedTerms: boolean;
}

export function createBookingInStore(
  state: AppStoreState,
  payload: CreateBookingPayload
): { ok: true; state: AppStoreState; booking: Booking } | { ok: false; error: string } {
  const pkg = state.packages.find((p) => p.id === payload.packageId);
  if (!pkg) return { ok: false, error: 'Paket tidak ditemukan / Package not found.' };

  const scheduleIdx = pkg.schedules.findIndex((s) => s.id === payload.scheduleId);
  if (scheduleIdx === -1) return { ok: false, error: 'Jadwal tidak ditemukan / Schedule not found.' };
  const schedule = pkg.schedules[scheduleIdx];

  const quotaCheck = validateQuota(schedule, payload.guests);
  if (!quotaCheck.valid) {
    if (quotaCheck.reason === 'insufficient_quota') {
      return {
        ok: false,
        error: `Kuota tidak mencukupi. Sisa ${quotaCheck.remaining} kursi / Insufficient seats (${quotaCheck.remaining} left).`,
      };
    }
    return { ok: false, error: 'Jadwal tidak tersedia untuk jumlah peserta ini.' };
  }

  if (!payload.acceptedTerms) {
    return { ok: false, error: 'Harap setujui syarat & ketentuan / Please accept the terms.' };
  }

  const pricePerPax = schedule.priceOverride ?? pkg.pricePerPax;
  const pricing = calculateBookingTotal({
    pricePerPax,
    guests: payload.guests,
    serviceFeePerPax: pkg.serviceFeePerPax,
    discountPerPax: pkg.discountPerPax,
  });

  const now = new Date();
  const expires = new Date(now.getTime() + state.settings.paymentDeadlineHours * 3600 * 1000);
  let code = generateBookingCode(now);
  while (state.bookings.some((b) => b.code === code)) {
    code = generateBookingCode(now);
  }

  const operator = state.operators.find((o) => o.id === pkg.operatorId);
  const commissionRate = operator?.commissionRatePercent ?? state.settings.defaultCommissionRatePercent;
  const commissionCalc = computeCommission(pricing.subtotal - pricing.discountTotal, commissionRate, 'pending_payment', 'unpaid');

  const newBooking: Booking = {
    id: Math.max(0, ...state.bookings.map((b) => b.id)) + 1,
    code,
    packageId: pkg.id,
    scheduleId: schedule.id,
    operatorId: pkg.operatorId,
    customerId: payload.customerId,
    customerName: payload.customerName.trim(),
    customerEmail: payload.customerEmail.trim(),
    customerPhone: payload.customerPhone.trim(),
    guests: payload.guests,
    passengers: [{ fullName: payload.customerName.trim(), phone: payload.customerPhone.trim() }],
    notes: payload.notes.trim(),
    subtotal: pricing.subtotal,
    serviceFeeTotal: pricing.serviceFeeTotal,
    discountTotal: pricing.discountTotal,
    grandTotal: pricing.grandTotal,
    bookingStatus: 'pending_payment',
    paymentStatus: 'unpaid',
    acceptedTerms: true,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    expiresAt: expires.toISOString(),
  };

  // Atomic seat reservation update
  const updatedQuotaBooked = schedule.quotaBooked + payload.guests;
  const updatedSchedule = {
    ...schedule,
    quotaBooked: updatedQuotaBooked,
    status:
      updatedQuotaBooked >= schedule.quotaTotal
        ? ('full' as const)
        : schedule.quotaTotal - updatedQuotaBooked <= 3
        ? ('almost_full' as const)
        : ('open' as const),
  };

  const nextPackages = state.packages.map((p) => {
    if (p.id !== pkg.id) return p;
    const nextSchedules = [...p.schedules];
    nextSchedules[scheduleIdx] = updatedSchedule;
    return { ...p, schedules: nextSchedules };
  });

  const newCommission: Commission = {
    id: Math.max(0, ...state.commissions.map((c) => c.id)) + 1,
    bookingCode: code,
    operatorId: pkg.operatorId,
    baseAmount: pricing.subtotal - pricing.discountTotal,
    ratePercent: commissionRate,
    commissionAmount: commissionCalc.amount,
    status: commissionCalc.status,
    updatedAt: now.toISOString(),
    note: 'Menunggu pembayaran & verifikasi admin.',
  };

  const newLog: AuditLog = {
    id: Math.max(0, ...state.auditLogs.map((l) => l.id)) + 1,
    actorName: payload.customerName.trim(),
    actorRole: 'customer',
    action: 'CREATE_BOOKING',
    entityType: 'booking',
    entityRef: code,
    detail: `Booking dibuat untuk ${payload.guests} peserta. Sisa kuota jadwal diperbarui menjadi ${updatedSchedule.quotaTotal - updatedSchedule.quotaBooked}.`,
    createdAt: now.toISOString(),
  };

  const nextState: AppStoreState = {
    ...state,
    packages: nextPackages,
    bookings: [newBooking, ...state.bookings],
    commissions: [newCommission, ...state.commissions],
    auditLogs: [newLog, ...state.auditLogs],
  };
  saveStore(nextState);
  return { ok: true, state: nextState, booking: newBooking };
}

export function attachPaymentProofInStore(
  state: AppStoreState,
  bookingCode: string,
  proof: Omit<PaymentProof, 'id' | 'bookingCode' | 'uploadedAt'>,
  actorName: string
): AppStoreState {
  const now = new Date().toISOString();
  const nextBookings = state.bookings.map((b) => {
    if (b.code !== bookingCode) return b;
    return {
      ...b,
      bookingStatus: 'payment_review' as BookingStatus,
      paymentStatus: 'proof_uploaded' as const,
      updatedAt: now,
      paymentProof: {
        id: Date.now(),
        bookingCode,
        uploadedAt: now,
        ...proof,
      },
    };
  });

  const newLog: AuditLog = {
    id: Math.max(0, ...state.auditLogs.map((l) => l.id)) + 1,
    actorName,
    actorRole: 'customer',
    action: 'UPLOAD_PAYMENT_PROOF',
    entityType: 'payment',
    entityRef: bookingCode,
    detail: `Bukti transfer (${proof.fileName}) diunggah sebesar ${proof.transferAmount}.`,
    createdAt: now,
  };

  const nextState = { ...state, bookings: nextBookings, auditLogs: [newLog, ...state.auditLogs] };
  saveStore(nextState);
  return nextState;
}

export function reviewPaymentInStore(
  state: AppStoreState,
  bookingCode: string,
  decision: 'approve' | 'reject',
  reviewNote: string,
  actor: User
): AppStoreState {
  const now = new Date().toISOString();
  const booking = state.bookings.find((b) => b.code === bookingCode);
  if (!booking) return state;

  const nextBookingStatus: BookingStatus = decision === 'approve' ? 'confirmed' : 'rejected';
  const nextPaymentStatus = decision === 'approve' ? ('approved' as const) : ('rejected' as const);

  const nextBookings = state.bookings.map((b) => {
    if (b.code !== bookingCode) return b;
    return {
      ...b,
      bookingStatus: nextBookingStatus,
      paymentStatus: nextPaymentStatus,
      updatedAt: now,
      paymentProof: b.paymentProof
        ? {
            ...b.paymentProof,
            reviewNote,
            reviewedBy: actor.name,
            reviewedAt: now,
          }
        : undefined,
    };
  });

  const nextCommissions = state.commissions.map((c) => {
    if (c.bookingCode !== bookingCode) return c;
    const calc = computeCommission(c.baseAmount, c.ratePercent, nextBookingStatus, nextPaymentStatus);
    return {
      ...c,
      commissionAmount: calc.amount,
      status: calc.status,
      updatedAt: now,
      note: decision === 'approve' ? 'Pembayaran disetujui admin.' : `Ditolak: ${reviewNote || 'bukti tidak sesuai'}`,
    };
  });

  const newLog: AuditLog = {
    id: Math.max(0, ...state.auditLogs.map((l) => l.id)) + 1,
    actorName: actor.name,
    actorRole: actor.role,
    action: decision === 'approve' ? 'APPROVE_PAYMENT' : 'REJECT_PAYMENT',
    entityType: 'payment',
    entityRef: bookingCode,
    detail: `Keputusan: ${decision.toUpperCase()}. Catatan: ${reviewNote || '-'}`,
    createdAt: now,
  };

  const nextState = {
    ...state,
    bookings: nextBookings,
    commissions: nextCommissions,
    auditLogs: [newLog, ...state.auditLogs],
  };
  saveStore(nextState);
  return nextState;
}

export function requestCancellationInStore(
  state: AppStoreState,
  bookingCode: string,
  reason: string,
  actor: User
): AppStoreState {
  const now = new Date().toISOString();
  const nextBookings = state.bookings.map((b) => {
    if (b.code !== bookingCode) return b;
    return {
      ...b,
      bookingStatus: 'refund_pending' as BookingStatus,
      paymentStatus: b.paymentStatus === 'approved' ? ('refund_pending' as const) : b.paymentStatus,
      updatedAt: now,
      cancellation: {
        reason: reason.trim(),
        requestedAt: now,
        refundAmount: b.paymentStatus === 'approved' ? Math.round(b.grandTotal * 0.5) : 0,
        status: 'pending' as const,
      },
    };
  });

  const nextCommissions = state.commissions.map((c) => {
    if (c.bookingCode !== bookingCode) return c;
    return {
      ...c,
      status: 'reversed' as const,
      updatedAt: now,
      note: `Dibatalkan sementara: ${reason.trim()}`,
    };
  });

  const newLog: AuditLog = {
    id: Math.max(0, ...state.auditLogs.map((l) => l.id)) + 1,
    actorName: actor.name,
    actorRole: actor.role,
    action: 'REQUEST_CANCELLATION',
    entityType: 'booking',
    entityRef: bookingCode,
    detail: `Pengajuan pembatalan: ${reason.trim()}`,
    createdAt: now,
  };

  const nextState = {
    ...state,
    bookings: nextBookings,
    commissions: nextCommissions,
    auditLogs: [newLog, ...state.auditLogs],
  };
  saveStore(nextState);
  return nextState;
}

export function updateBookingStatusInStore(
  state: AppStoreState,
  bookingCode: string,
  nextStatus: BookingStatus,
  actor: User,
  note?: string
): AppStoreState {
  const now = new Date().toISOString();
  const nextBookings = state.bookings.map((b) => {
    if (b.code !== bookingCode) return b;
    return {
      ...b,
      bookingStatus: nextStatus,
      paymentStatus: nextStatus === 'refunded' ? ('refunded' as const) : b.paymentStatus,
      updatedAt: now,
      cancellation:
        nextStatus === 'refunded' && b.cancellation
          ? { ...b.cancellation, status: 'refunded' as const, processedBy: actor.name, processedAt: now, note }
          : b.cancellation,
    };
  });

  const nextCommissions = state.commissions.map((c) => {
    if (c.bookingCode !== bookingCode) return c;
    const b = nextBookings.find((item) => item.code === bookingCode);
    if (!b) return c;
    const calc = computeCommission(c.baseAmount, c.ratePercent, b.bookingStatus, b.paymentStatus);
    return {
      ...c,
      status: calc.status,
      updatedAt: now,
      note: note || `Status booking diperbarui menjadi ${nextStatus}.`,
    };
  });

  const newLog: AuditLog = {
    id: Math.max(0, ...state.auditLogs.map((l) => l.id)) + 1,
    actorName: actor.name,
    actorRole: actor.role,
    action: 'UPDATE_BOOKING_STATUS',
    entityType: 'booking',
    entityRef: bookingCode,
    detail: `Status diubah menjadi ${nextStatus}. ${note || ''}`,
    createdAt: now,
  };

  const nextState = {
    ...state,
    bookings: nextBookings,
    commissions: nextCommissions,
    auditLogs: [newLog, ...state.auditLogs],
  };
  saveStore(nextState);
  return nextState;
}
