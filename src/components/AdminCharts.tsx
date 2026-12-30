import React, { useMemo, useState } from 'react';
import type { Booking, Destination, Language, TourPackage } from '../types';
import { formatRupiah } from '../utils/booking';

interface RevenueBarChartProps {
  bookings: Booking[];
  packages: TourPackage[];
  destinations: Destination[];
  lang: Language;
}

export function RevenueBarChart({
  bookings,
  packages,
  destinations,
  lang,
}: RevenueBarChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const bars = useMemo(() => {
    const totals = new Map<number, { name: string; revenue: number; count: number }>();
    for (const dest of destinations) {
      totals.set(dest.id, { name: dest.name, revenue: 0, count: 0 });
    }
    for (const b of bookings) {
      if (b.bookingStatus === 'cancelled' || b.bookingStatus === 'rejected') continue;
      const pkg = packages.find((p) => p.id === b.packageId);
      if (!pkg) continue;
      const entry = totals.get(pkg.destinationId);
      if (entry) {
        entry.revenue += b.grandTotal;
        entry.count += 1;
      }
    }
    return Array.from(totals.values()).map((item) => ({
      ...item,
      label: item.name.length > 10 ? `${item.name.slice(0, 9)}…` : item.name,
    }));
  }, [bookings, packages, destinations]);

  const maxRev = Math.max(1000000, ...bars.map((b) => b.revenue));
  const totalChartRevenue = bars.reduce((s, b) => s + b.revenue, 0);

  return (
    <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            {lang === 'id' ? 'ANALITIK DESTINASI' : 'DESTINATION ANALYTICS'}
          </p>
          <h3 className="mt-0.5 text-base font-extrabold text-[#0B2D48]">
            {lang === 'id' ? 'Nilai Transaksi per Kota Papua' : 'Booking Value by City'}
          </h3>
        </div>
        <div className="text-left sm:text-right">
          <span className="block text-[11px] text-slate-400">
            {lang === 'id' ? 'Total Pipeline' : 'Total Pipeline'}
          </span>
          <span className="text-sm font-extrabold text-[#0066CC] tabular-nums">
            {formatRupiah(totalChartRevenue)}
          </span>
        </div>
      </div>

      {/* Responsive interactive bar visualization */}
      <div className="relative h-52 flex items-end justify-between gap-2 sm:gap-3 pt-6 pb-1 px-1">
        {/* Horizontal guide lines */}
        <div className="pointer-events-none absolute inset-x-0 top-6 bottom-7 flex flex-col justify-between">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="w-full border-t border-dashed border-slate-100" />
          ))}
        </div>

        {bars.map((bar, idx) => {
          const pct = Math.max(bar.revenue > 0 ? 12 : 4, Math.round((bar.revenue / maxRev) * 100));
          const isHovered = hoveredIdx === idx;
          return (
            <div
              key={bar.name}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onClick={() => setHoveredIdx(isHovered ? null : idx)}
              className="relative z-10 flex-1 h-full flex flex-col items-center justify-end gap-2 group cursor-pointer"
            >
              {isHovered && (
                <div className="absolute -top-2 z-20 px-2.5 py-1.5 rounded-lg bg-[#0B2D48] text-white text-[10px] font-bold shadow-lg whitespace-nowrap pointer-events-none">
                  <span className="block">{bar.name}</span>
                  <span className="text-[#FACC15] tabular-nums">{formatRupiah(bar.revenue)}</span>
                  <span className="block text-sky-200 font-medium">
                    {bar.count} booking
                  </span>
                </div>
              )}

              <div className="w-full max-w-[38px] flex-1 flex items-end">
                <div
                  style={{ height: `${pct}%` }}
                  className={`w-full rounded-t-lg transition-all duration-300 ${
                    bar.revenue === 0
                      ? 'bg-slate-100'
                      : isHovered
                      ? 'bg-gradient-to-t from-[#0052A3] to-[#38BDF8] shadow-md'
                      : 'bg-gradient-to-t from-[#0066CC] to-[#0EA5E9]'
                  }`}
                />
              </div>

              <span
                className={`text-[9.5px] sm:text-[10.5px] font-semibold truncate max-w-full transition-colors ${
                  isHovered ? 'text-[#0066CC] font-bold' : 'text-slate-500'
                }`}
              >
                {bar.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface BookingStatusDonutProps {
  bookings: Booking[];
  lang: Language;
}

export function BookingStatusDonut({ bookings, lang }: BookingStatusDonutProps) {
  const segments = useMemo(() => {
    const groups = [
      {
        key: 'confirmed',
        label: lang === 'id' ? 'Terkonfirmasi' : 'Confirmed',
        color: '#10B981',
        count: bookings.filter((b) => b.bookingStatus === 'confirmed' || b.bookingStatus === 'in_progress').length,
      },
      {
        key: 'review',
        label: lang === 'id' ? 'Review Bayar' : 'Payment Review',
        color: '#F59E0B',
        count: bookings.filter((b) => b.bookingStatus === 'payment_review').length,
      },
      {
        key: 'pending',
        label: lang === 'id' ? 'Menunggu Bayar' : 'Pending Payment',
        color: '#0EA5E9',
        count: bookings.filter((b) => b.bookingStatus === 'pending_payment').length,
      },
      {
        key: 'completed',
        label: lang === 'id' ? 'Selesai' : 'Completed',
        color: '#0066CC',
        count: bookings.filter((b) => b.bookingStatus === 'completed').length,
      },
      {
        key: 'other',
        label: lang === 'id' ? 'Refund / Batal' : 'Refund / Cancelled',
        color: '#F43F5E',
        count: bookings.filter((b) =>
          ['cancelled', 'rejected', 'refund_pending', 'refunded'].includes(b.bookingStatus)
        ).length,
      },
    ];
    return groups;
  }, [bookings, lang]);

  const total = bookings.length || 1;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;

  return (
    <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          {lang === 'id' ? 'DISTRIBUSI STATUS' : 'STATUS BREAKDOWN'}
        </p>
        <h3 className="mt-0.5 text-base font-extrabold text-[#0B2D48]">
          {lang === 'id' ? 'Ringkasan Status Booking' : 'Booking Status Overview'}
        </h3>
      </div>

      <div className="mt-5 flex flex-col sm:flex-row items-center gap-5">
        <div className="relative w-36 h-36 shrink-0">
          <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90" aria-hidden="true">
            <circle cx="70" cy="70" r={radius} fill="none" stroke="#F1F5F9" strokeWidth="18" />
            {segments.map((seg) => {
              if (seg.count === 0) return null;
              const dashLength = (seg.count / total) * circumference;
              const offset = cumulativeOffset;
              cumulativeOffset += dashLength;
              return (
                <circle
                  key={seg.key}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="18"
                  strokeDasharray={`${dashLength} ${circumference}`}
                  strokeDashoffset={-offset}
                  className="transition-all duration-500"
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-2xl font-extrabold text-[#0B2D48] tabular-nums leading-none">
              {bookings.length}
            </span>
            <span className="text-[10px] font-bold text-slate-400 uppercase mt-1">
              {lang === 'id' ? 'Booking' : 'Orders'}
            </span>
          </div>
        </div>

        <ul className="w-full space-y-2.5 text-xs">
          {segments.map((seg) => (
            <li key={seg.key} className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="text-slate-600 font-medium truncate">{seg.label}</span>
              </span>
              <span className="font-extrabold text-[#0B2D48] tabular-nums shrink-0">
                {seg.count}{' '}
                <span className="text-[10.5px] font-medium text-slate-400">
                  ({Math.round((seg.count / total) * 100)}%)
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
