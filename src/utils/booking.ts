import type {
  BookingStatus,
  CommissionStatus,
  Language,
  PackageSchedule,
  PaymentStatus,
} from '../types';

export const DEFAULT_USD_RATE = 16000;

export interface PricingInput {
  pricePerPax: number;
  guests: number;
  serviceFeePerPax?: number;
  discountPerPax?: number;
}

export interface PricingBreakdown {
  subtotal: number;
  serviceFeeTotal: number;
  discountTotal: number;
  grandTotal: number;
}

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return 'Rp ' + safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function convertIdrToUsd(amountIdr: number, exchangeRate: number = DEFAULT_USD_RATE): number {
  const safeAmount = Number.isFinite(amountIdr) ? Math.max(0, amountIdr) : 0;
  const safeRate = Number.isFinite(exchangeRate) && exchangeRate > 0 ? exchangeRate : DEFAULT_USD_RATE;
  return Math.round(safeAmount / safeRate);
}

export function formatUsd(amountUsd: number): string {
  const safe = Number.isFinite(amountUsd) ? Math.round(amountUsd) : 0;
  return '$' + safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export interface DualPrice {
  idr: string;
  usd: string;
  usdAmount: number;
  primary: string;
  secondary: string;
}

export function formatDualPrice(
  amountIdr: number,
  lang: Language,
  exchangeRate: number = DEFAULT_USD_RATE,
  usdOverride?: number
): DualPrice {
  const idr = formatRupiah(amountIdr);
  const usdAmount =
    typeof usdOverride === 'number' && Number.isFinite(usdOverride) && usdOverride > 0
      ? Math.round(usdOverride)
      : convertIdrToUsd(amountIdr, exchangeRate);
  const usd = formatUsd(usdAmount);
  return {
    idr,
    usd,
    usdAmount,
    primary: lang === 'en' ? usd : idr,
    secondary: lang === 'en' ? idr : usd,
  };
}

export function calculateBookingTotal(input: PricingInput): PricingBreakdown {
  const guests = Math.max(0, Math.floor(input.guests));
  const pricePerPax = Math.max(0, Math.round(input.pricePerPax));
  const serviceFeePerPax = Math.max(0, Math.round(input.serviceFeePerPax ?? 0));
  const discountPerPax = Math.max(0, Math.round(input.discountPerPax ?? 0));

  const subtotal = pricePerPax * guests;
  const serviceFeeTotal = serviceFeePerPax * guests;
  const rawDiscount = discountPerPax * guests;
  const discountTotal = Math.min(rawDiscount, subtotal);
  const grandTotal = Math.max(0, subtotal + serviceFeeTotal - discountTotal);

  return {
    subtotal,
    serviceFeeTotal,
    discountTotal,
    grandTotal,
  };
}

export function getRemainingQuota(schedule: Pick<PackageSchedule, 'quotaTotal' | 'quotaBooked'>): number {
  return Math.max(0, schedule.quotaTotal - schedule.quotaBooked);
}

export function validateQuota(
  schedule: Pick<PackageSchedule, 'quotaTotal' | 'quotaBooked' | 'status'>,
  requestedGuests: number
): { valid: boolean; remaining: number; reason?: 'invalid_guests' | 'schedule_closed' | 'insufficient_quota' } {
  const remaining = getRemainingQuota(schedule);
  if (!Number.isInteger(requestedGuests) || requestedGuests < 1) {
    return { valid: false, remaining, reason: 'invalid_guests' };
  }
  if (schedule.status === 'closed' || schedule.status === 'full') {
    return { valid: false, remaining, reason: 'schedule_closed' };
  }
  if (requestedGuests > remaining) {
    return { valid: false, remaining, reason: 'insufficient_quota' };
  }
  return { valid: true, remaining };
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateBookingCode(date: Date = new Date(), seedRandom?: () => number): string {
  const rng = seedRandom ?? Math.random;
  const year = date.getUTCFullYear();
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    const idx = Math.floor(rng() * CODE_ALPHABET.length);
    suffix += CODE_ALPHABET[idx];
  }
  return `TP-${year}-${suffix}`;
}

export function computeCommission(
  baseAmount: number,
  ratePercent: number,
  bookingStatus: BookingStatus,
  paymentStatus: PaymentStatus
): { amount: number; status: CommissionStatus } {
  const safeBase = Math.max(0, Math.round(baseAmount));
  const safeRate = Math.max(0, Math.min(100, ratePercent));
  const amount = Math.round((safeBase * safeRate) / 100);

  if (
    bookingStatus === 'cancelled' ||
    bookingStatus === 'rejected' ||
    bookingStatus === 'refund_pending' ||
    bookingStatus === 'refunded' ||
    paymentStatus === 'rejected' ||
    paymentStatus === 'refund_pending' ||
    paymentStatus === 'refunded'
  ) {
    return { amount, status: 'reversed' };
  }

  if (bookingStatus === 'completed' && paymentStatus === 'approved') {
    return { amount, status: 'payable' };
  }

  if ((bookingStatus === 'confirmed' || bookingStatus === 'in_progress') && paymentStatus === 'approved') {
    return { amount, status: 'approved' };
  }

  return { amount, status: 'pending' };
}

const BOOKING_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  draft: ['pending_payment', 'cancelled'],
  pending_payment: ['payment_review', 'cancelled', 'rejected'],
  payment_review: ['confirmed', 'rejected', 'pending_payment', 'cancelled'],
  confirmed: ['in_progress', 'completed', 'refund_pending', 'cancelled'],
  in_progress: ['completed', 'refund_pending'],
  completed: ['refund_pending'],
  cancelled: ['refund_pending', 'refunded'],
  rejected: ['pending_payment'],
  refund_pending: ['refunded'],
  refunded: [],
};

export function canTransitionBookingStatus(from: BookingStatus, to: BookingStatus): boolean {
  if (from === to) return true;
  return BOOKING_TRANSITIONS[from]?.includes(to) ?? false;
}

const ALLOWED_PROOF_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const MAX_PROOF_BYTES = 5 * 1024 * 1024; // 5 MB

export function validatePaymentProofFile(file: { type: string; size: number; name: string }): {
  valid: boolean;
  error?: 'invalid_type' | 'too_large' | 'empty_file';
} {
  if (!file.size || file.size <= 0) {
    return { valid: false, error: 'empty_file' };
  }
  const normalizedType = file.type.toLowerCase();
  const hasAllowedExt = /\.(jpe?g|png|webp|pdf)$/i.test(file.name);
  if (!ALLOWED_PROOF_TYPES.includes(normalizedType) && !hasAllowedExt) {
    return { valid: false, error: 'invalid_type' };
  }
  if (file.size > MAX_PROOF_BYTES) {
    return { valid: false, error: 'too_large' };
  }
  return { valid: true };
}

export function buildWhatsAppUrl(phoneDigits: string, summaryMessage: string): string {
  const cleanPhone = phoneDigits.replace(/[^0-9]/g, '');
  const safeMsg = summaryMessage.slice(0, 400);
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(safeMsg)}`;
}

export function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateCsvContent(headers: string[], rows: unknown[][]): string {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  return lines.join('\r\n');
}
