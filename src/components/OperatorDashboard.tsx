import React, { useState } from 'react';
import {
  Briefcase,
  CalendarCheck,
  Download,
  LayoutDashboard,
  Percent,
  Plus,
  Search,
  Wallet,
  X,
} from 'lucide-react';
import type {
  Booking,
  BookingStatus,
  Commission,
  Destination,
  Language,
  Operator,
  PlatformSettings,
  TourPackage,
  TripCategory,
  TripType,
  User,
} from '../types';
import {
  BOOKING_STATUS_LABELS,
  COMMISSION_STATUS_LABELS,
  TRANSLATIONS,
} from '../i18n/translations';
import { formatRupiah, generateCsvContent, getRemainingQuota } from '../utils/booking';
import { getCategoryLabel } from '../utils/cms';
import { DashboardShell, SemanticStatus, StatCard, type DashboardNavItem } from './DashboardShell';

interface OperatorDashboardProps {
  lang: Language;
  user: User;
  operator?: Operator;
  packages: TourPackage[];
  destinations: Destination[];
  categories?: TripCategory[];
  bookings: Booking[];
  commissions: Commission[];
  settings: PlatformSettings;
  onCreatePackage: (pkg: Omit<TourPackage, 'id' | 'slug'>) => void;
  onUpdateBookingStatus: (bookingCode: string, status: BookingStatus) => void;
  onViewSite: () => void;
  onLogout: () => void;
}

type OperatorTab = 'overview' | 'packages' | 'bookings' | 'commissions';

export function OperatorDashboard({
  lang,
  user,
  operator,
  packages,
  destinations,
  categories = [],
  bookings,
  commissions,
  settings,
  onCreatePackage,
  onUpdateBookingStatus,
  onViewSite,
  onLogout,
}: OperatorDashboardProps) {
  const t = TRANSLATIONS[lang];
  const tripTypeCategories = categories
    .filter((c) => c.group === 'trip_type' && c.active)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const myOpId = user.operatorId ?? operator?.id ?? 1;
  const myPackages = packages.filter((p) => p.operatorId === myOpId);
  const myBookings = bookings.filter((b) => b.operatorId === myOpId);
  const myCommissions = commissions.filter((c) => c.operatorId === myOpId);

  const [tab, setTab] = useState<OperatorTab>('overview');
  const [query, setQuery] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  const [titleId, setTitleId] = useState('');
  const [summaryId, setSummaryId] = useState('');
  const [destId, setDestId] = useState<number>(destinations[0]?.id ?? 1);
  const [tripType, setTripType] = useState<TripType>('group_tours');
  const [price, setPrice] = useState('3500000');
  const [days, setDays] = useState('3');
  const [quota, setQuota] = useState('12');
  const [depDate, setDepDate] = useState('2027-03-10');

  const totalRevenue = myBookings
    .filter((b) => b.paymentStatus === 'approved')
    .reduce((acc, b) => acc + b.subtotal - b.discountTotal, 0);
  const totalCommission = myCommissions
    .filter((c) => c.status !== 'reversed')
    .reduce((acc, c) => acc + c.commissionAmount, 0);
  const pendingActionCount = myBookings.filter((b) => b.bookingStatus === 'confirmed').length;

  const filteredBookings = myBookings.filter(
    (b) =>
      b.code.toLowerCase().includes(query.toLowerCase()) ||
      b.customerName.toLowerCase().includes(query.toLowerCase())
  );

  const navItems: DashboardNavItem<OperatorTab>[] = [
    {
      id: 'overview',
      label: lang === 'id' ? 'Ringkasan' : 'Overview',
      icon: LayoutDashboard,
      group: lang === 'id' ? 'UTAMA' : 'MAIN',
    },
    {
      id: 'packages',
      label: lang === 'id' ? 'Paket & Jadwal' : 'Packages',
      icon: Briefcase,
      group: lang === 'id' ? 'OPERASIONAL' : 'OPERATIONS',
    },
    {
      id: 'bookings',
      label: lang === 'id' ? 'Booking Masuk' : 'Bookings',
      icon: CalendarCheck,
      badge: pendingActionCount,
      group: lang === 'id' ? 'OPERASIONAL' : 'OPERATIONS',
    },
    {
      id: 'commissions',
      label: lang === 'id' ? `Komisi (${operator?.commissionRatePercent ?? 5}%)` : 'Commissions',
      icon: Percent,
      group: lang === 'id' ? 'KEUANGAN' : 'FINANCE',
    },
  ];

  const handleExportCsv = () => {
    const csv = generateCsvContent(
      ['Booking Code', 'Customer', 'Guests', 'Total IDR', 'Status', 'Payment'],
      myBookings.map((b) => [
        b.code,
        b.customerName,
        b.guests,
        b.grandTotal,
        b.bookingStatus,
        b.paymentStatus,
      ])
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `operator-bookings-${myOpId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreatePkg = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleId.trim()) return;
    const durationDays = Math.max(1, Number(days) || 3);
    const dep = new Date(depDate);
    const ret = new Date(dep.getTime() + (durationDays - 1) * 86400000);
    const retStr = ret.toISOString().slice(0, 10);
    onCreatePackage({
      destinationId: destId,
      operatorId: myOpId,
      tripType,
      title: { id: titleId.trim(), en: titleId.trim() },
      summary: { id: summaryId.trim() || titleId.trim(), en: summaryId.trim() || titleId.trim() },
      durationDays,
      durationNights: Math.max(0, durationDays - 1),
      pricePerPax: Math.max(100000, Number(price) || 3500000),
      serviceFeePerPax: 40000,
      discountPerPax: 0,
      minGuests: tripType === 'group_tours' ? 1 : 2,
      maxGuests: Number(quota) || 12,
      meetingPoint: { id: 'Bandara lokal destinasi', en: 'Local destination airport' },
      cancellationPolicy: {
        id: 'Refund 100% jika batal H-14.',
        en: '100% refund 14+ days prior.',
      },
      itinerary: [
        {
          day: 1,
          title: { id: 'Kedatangan & Eksplorasi', en: 'Arrival & Exploration' },
          description: { id: 'Penjemputan dan orientasi destinasi.', en: 'Pickup and orientation.' },
        },
      ],
      inclusions: [{ id: 'Transportasi & pemandu lokal', en: 'Transport & local guide' }],
      exclusions: [{ id: 'Tiket pesawat', en: 'Airfare' }],
      imageUrl: destinations.find((d) => d.id === destId)?.imageUrl ?? null,
      imageFallbackTheme: destinations.find((d) => d.id === destId)?.imageFallbackTheme ?? 'ocean',
      featured: false,
      published: true,
      schedules: [
        {
          id: Date.now(),
          packageId: 0,
          departureDate: depDate,
          returnDate: retStr,
          quotaTotal: Math.max(1, Number(quota) || 12),
          quotaBooked: 0,
          status: 'open',
        },
      ],
    });
    setTitleId('');
    setSummaryId('');
    setShowCreate(false);
  };

  return (
    <DashboardShell
      lang={lang}
      user={user}
      settings={settings}
      roleTitle={lang === 'id' ? 'Portal Operator' : 'Operator Portal'}
      roleSubtitle={`${operator?.name ?? user.name} · ${
        lang === 'id' ? 'Komisi platform' : 'Platform fee'
      } ${operator?.commissionRatePercent ?? 5}%`}
      activeTab={tab}
      navItems={navItems}
      onSelectTab={setTab}
      onViewSite={onViewSite}
      onLogout={onLogout}
      topActions={
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-[#0B2D48] cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{t.common.exportCsv}</span>
        </button>
      }
    >
      {tab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <StatCard
              label={lang === 'id' ? 'Paket Aktif' : 'Active Packages'}
              value={String(myPackages.length)}
              icon={Briefcase}
              tone="blue"
            />
            <StatCard
              label={lang === 'id' ? 'Booking Masuk' : 'Assigned Bookings'}
              value={String(myBookings.length)}
              icon={CalendarCheck}
              tone="amber"
            />
            <StatCard
              label={lang === 'id' ? 'Omzet Disetujui' : 'Approved Revenue'}
              value={formatRupiah(totalRevenue)}
              icon={Wallet}
              tone="emerald"
            />
            <StatCard
              label={lang === 'id' ? 'Komisi Platform' : 'Platform Fee'}
              value={formatRupiah(totalCommission)}
              icon={Percent}
              tone="slate"
            />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/85 overflow-x-auto">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#0B2D48]">
                {lang === 'id' ? 'Booking Terbaru' : 'Recent Bookings'}
              </h2>
              <button
                type="button"
                onClick={() => setTab('bookings')}
                className="text-xs font-bold text-[#0066CC] hover:underline cursor-pointer"
              >
                {lang === 'id' ? 'Kelola Semua' : 'Manage All'}
              </button>
            </div>
            <table className="w-full text-left text-xs">
              <tbody className="divide-y divide-slate-100">
                {myBookings.slice(0, 4).map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5 font-mono font-bold text-[#0066CC]">{b.code}</td>
                    <td className="py-3 px-4 font-semibold text-[#0B2D48]">{b.customerName}</td>
                    <td className="py-3 px-4 tabular-nums text-slate-600">
                      {b.guests} {t.common.guests}
                    </td>
                    <td className="py-3 px-4 tabular-nums font-bold text-right">
                      {formatRupiah(b.grandTotal)}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <SemanticStatus
                        label={BOOKING_STATUS_LABELS[b.bookingStatus][lang]}
                        tone={b.bookingStatus === 'confirmed' || b.bookingStatus === 'completed' ? 'success' : 'info'}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'packages' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#0066CC] hover:bg-[#0052A3] text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{lang === 'id' ? 'Tambah Paket Baru' : 'New Package'}</span>
            </button>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/85 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-3 px-4 font-bold">{lang === 'id' ? 'Paket' : 'Package'}</th>
                  <th className="py-3 px-4 font-bold">{lang === 'id' ? 'Tipe' : 'Type'}</th>
                  <th className="py-3 px-4 font-bold text-right">{lang === 'id' ? 'Harga/Pax' : 'Price/Pax'}</th>
                  <th className="py-3 px-4 font-bold">{lang === 'id' ? 'Jadwal & Sisa Kuota' : 'Schedules & Quota'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {myPackages.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 font-bold text-[#0B2D48]">{p.title[lang]}</td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {getCategoryLabel(categories, p.tripType, lang)}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums font-bold text-[#0066CC]">
                      {formatRupiah(p.pricePerPax)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 tabular-nums">
                      {p.schedules
                        .map((s) => `${s.departureDate} (${getRemainingQuota(s)}/${s.quotaTotal})`)
                        .join(' · ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'bookings' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/85 p-3.5">
            <div className="relative max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={lang === 'id' ? 'Cari kode booking atau nama...' : 'Search code or name...'}
                className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/85 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-3 px-4 font-bold">{t.booking.bookingCode}</th>
                  <th className="py-3 px-4 font-bold">{lang === 'id' ? 'Pelanggan' : 'Customer'}</th>
                  <th className="py-3 px-4 font-bold text-right">{t.common.guests}</th>
                  <th className="py-3 px-4 font-bold text-right">{lang === 'id' ? 'Total' : 'Total'}</th>
                  <th className="py-3 px-4 font-bold">Status</th>
                  <th className="py-3 px-4 font-bold text-right">{lang === 'id' ? 'Aksi' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 font-mono font-bold text-[#0066CC]">{b.code}</td>
                    <td className="py-3.5 px-4 font-semibold text-[#0B2D48]">{b.customerName}</td>
                    <td className="py-3.5 px-4 text-right tabular-nums">{b.guests}</td>
                    <td className="py-3.5 px-4 text-right tabular-nums font-bold">
                      {formatRupiah(b.grandTotal)}
                    </td>
                    <td className="py-3.5 px-4">
                      <SemanticStatus
                        label={BOOKING_STATUS_LABELS[b.bookingStatus][lang]}
                        tone={b.bookingStatus === 'confirmed' || b.bookingStatus === 'completed' ? 'success' : 'info'}
                      />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {b.bookingStatus === 'confirmed' && (
                        <button
                          type="button"
                          onClick={() => onUpdateBookingStatus(b.code, 'in_progress')}
                          className="h-7 px-3 rounded-lg bg-sky-100 text-[#0066CC] text-[11px] font-bold cursor-pointer"
                        >
                          {lang === 'id' ? 'Mulai Trip' : 'Start Trip'}
                        </button>
                      )}
                      {b.bookingStatus === 'in_progress' && (
                        <button
                          type="button"
                          onClick={() => onUpdateBookingStatus(b.code, 'completed')}
                          className="h-7 px-3 rounded-lg bg-emerald-100 text-emerald-700 text-[11px] font-bold cursor-pointer"
                        >
                          {lang === 'id' ? 'Selesaikan' : 'Complete'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredBookings.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      {t.common.noResults}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'commissions' && (
        <div className="bg-white rounded-2xl border border-slate-200/85 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4 font-bold">{t.booking.bookingCode}</th>
                <th className="py-3 px-4 font-bold text-right">{lang === 'id' ? 'Dasar Paket' : 'Base Amount'}</th>
                <th className="py-3 px-4 font-bold text-right">{lang === 'id' ? 'Tarif' : 'Rate'}</th>
                <th className="py-3 px-4 font-bold text-right">{lang === 'id' ? 'Nilai Komisi' : 'Commission'}</th>
                <th className="py-3 px-4 font-bold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {myCommissions.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-4 font-mono font-bold text-[#0066CC]">{c.bookingCode}</td>
                  <td className="py-3.5 px-4 text-right tabular-nums">{formatRupiah(c.baseAmount)}</td>
                  <td className="py-3.5 px-4 text-right tabular-nums">{c.ratePercent}%</td>
                  <td className="py-3.5 px-4 text-right tabular-nums font-bold">
                    {formatRupiah(c.commissionAmount)}
                  </td>
                  <td className="py-3.5 px-4">
                    <SemanticStatus label={COMMISSION_STATUS_LABELS[c.status][lang]} tone="info" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Package Modal */}
      {showCreate && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#0B2D48]/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleCreatePkg}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#0B2D48]">
                {lang === 'id' ? 'Tambah Paket Wisata' : 'Add Tour Package'}
              </h2>
              <button type="button" onClick={() => setShowCreate(false)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block">
              <span className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'id' ? 'Judul Paket' : 'Package Title'}
              </span>
              <input
                required
                value={titleId}
                onChange={(e) => setTitleId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">
                  {t.hero.searchDestination}
                </span>
                <select
                  value={destId}
                  onChange={(e) => setDestId(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
                >
                  {destinations.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">
                  {t.hero.searchType}
                </span>
                <select
                  value={tripType}
                  onChange={(e) => setTripType(e.target.value as TripType)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
                >
                  {tripTypeCategories.length > 0 ? (
                    tripTypeCategories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name[lang] || c.name.id}
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="group_tours">Group Tours</option>
                      <option value="underwater_tours">Underwater Tours</option>
                      <option value="culture_tours">Culture Tours</option>
                      <option value="trekking_tours">Trekking Tours</option>
                      <option value="wildlife_nature_tours">Wildlife / Nature Tours</option>
                    </>
                  )}
                </select>
              </label>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Harga</span>
                <input
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full h-10 px-2 rounded-xl border border-slate-200 text-sm tabular-nums"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Hari</span>
                <input
                  type="number"
                  value={days}
                  onChange={(e) => setDays(e.target.value)}
                  className="w-full h-10 px-2 rounded-xl border border-slate-200 text-sm tabular-nums"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Kuota</span>
                <input
                  type="number"
                  value={quota}
                  onChange={(e) => setQuota(e.target.value)}
                  className="w-full h-10 px-2 rounded-xl border border-slate-200 text-sm tabular-nums"
                />
              </label>
            </div>
            <label className="block">
              <span className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'id' ? 'Tanggal Keberangkatan' : 'Departure Date'}
              </span>
              <input
                type="date"
                value={depDate}
                onChange={(e) => setDepDate(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-bold text-slate-700 mb-1">Ringkasan</span>
              <textarea
                rows={2}
                value={summaryId}
                onChange={(e) => setSummaryId(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 text-sm resize-none"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="h-9 px-4 rounded-xl border border-slate-200 text-xs font-bold"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                className="h-9 px-5 rounded-xl bg-[#0066CC] text-white text-xs font-bold cursor-pointer"
              >
                {t.common.save}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardShell>
  );
}
