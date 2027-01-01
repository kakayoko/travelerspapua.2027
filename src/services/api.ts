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

export const API_BASE_URL: string = (import.meta.env?.VITE_API_BASE_URL as string | undefined) || '';
export const IS_DEMO_MODE = !API_BASE_URL;

const STORAGE_KEY = 'travelerspapua_store_v4';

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

export function saveStore(state: AppStoreState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts
  }
}

export function resetDemoStore(): AppStoreState {
  const initial = getInitialState();
  saveStore(initial);
  return initial;
}

// Clean REST API helper ready for Flaz Cloud cPanel PHP Native backend (/api/v1/*)
export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  if (!API_BASE_URL) {
    throw new Error('VITE_API_BASE_URL is not configured; using local demo store.');
  }
  const url = `${API_BASE_URL.replace(/\/$/, '')}${path}`;
  const res = await fetch(url, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message || `API request failed (${res.status})`);
  }
  return (await res.json()) as T;
}

export interface CreateBookingPayload {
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
