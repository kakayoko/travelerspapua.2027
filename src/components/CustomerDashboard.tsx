import React, { useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  LayoutDashboard,
  MapPin,
  MessageCircle,
  Printer,
  Upload,
  User as UserIcon,
  Wallet,
  X,
} from 'lucide-react';
import type {
  Booking,
  Language,
  PaymentProof,
  PlatformSettings,
  TourPackage,
  User,
} from '../types';
import {
  BOOKING_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  TRANSLATIONS,
} from '../i18n/translations';
import {
  buildWhatsAppUrl,
  formatRupiah,
  validatePaymentProofFile,
} from '../utils/booking';
import { DashboardShell, SemanticStatus, StatCard, type DashboardNavItem } from './DashboardShell';

interface CustomerDashboardProps {
  lang: Language;
  user: User;
  bookings: Booking[];
  packages: TourPackage[];
  settings: PlatformSettings;
  highlightBookingCode?: string;
  onUploadProof: (
    bookingCode: string,
    proof: Omit<PaymentProof, 'id' | 'bookingCode' | 'uploadedAt'>
  ) => void;
  onRequestCancel: (bookingCode: string, reason: string) => void;
  onUpdateProfile: (payload: { name: string; phone: string }) => void;
  onViewSite: () => void;
  onLogout: () => void;
}

type CustomerTab = 'overview' | 'bookings' | 'banks' | 'profile';

function bookingTone(status: Booking['bookingStatus']) {
  if (status === 'confirmed' || status === 'completed' || status === 'in_progress') return 'success';
  if (status === 'payment_review' || status === 'refund_pending') return 'warning';
  if (status === 'cancelled' || status === 'rejected') return 'danger';
  return 'info';
}

export function CustomerDashboard({
  lang,
  user,
  bookings,
  packages,
  settings,
  highlightBookingCode,
  onUploadProof,
  onRequestCancel,
  onUpdateProfile,
  onViewSite,
  onLogout,
}: CustomerDashboardProps) {
  const t = TRANSLATIONS[lang];
  const myBookings = bookings.filter(
    (b) => b.customerId === user.id || b.customerEmail.toLowerCase() === user.email.toLowerCase()
  );

  const [tab, setTab] = useState<CustomerTab>(highlightBookingCode ? 'bookings' : 'overview');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'pending' | 'done'>('all');
  const [uploadTarget, setUploadTarget] = useState<Booking | null>(() =>
    highlightBookingCode ? myBookings.find((b) => b.code === highlightBookingCode) ?? null : null
  );
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [selectedBookingDetail, setSelectedBookingDetail] = useState<Booking | null>(null);
  const [detailTab, setDetailTab] = useState<'invoice' | 'itinerary' | 'maps'>('invoice');

  // Proof form state
  const [bankName, setBankName] = useState(settings.bankAccounts[0]?.bankName ?? 'Bank Mandiri');
  const [senderName, setSenderName] = useState(user.name);
  const [transferAmount, setTransferAmount] = useState('');
  const [proofNotes, setProofNotes] = useState('');
  const [fileError, setFileError] = useState('');
  const [fileMeta, setFileMeta] = useState<{
    fileName: string;
    fileType: string;
    fileSize: number;
    previewDataUrl: string;
  } | null>(null);

  // Profile state
  const [profileName, setProfileName] = useState(user.name);
  const [profilePhone, setProfilePhone] = useState(user.phone);
  const [profileSaved, setProfileSaved] = useState(false);

  const pendingCount = myBookings.filter(
    (b) => b.bookingStatus === 'pending_payment' || b.bookingStatus === 'payment_review'
  ).length;
  const confirmedCount = myBookings.filter(
    (b) => b.bookingStatus === 'confirmed' || b.bookingStatus === 'in_progress'
  ).length;
  const totalSpent = myBookings
    .filter((b) => b.paymentStatus === 'approved')
    .reduce((sum, b) => sum + b.grandTotal, 0);

  const filteredBookings = myBookings.filter((b) => {
    if (statusFilter === 'pending')
      return b.bookingStatus === 'pending_payment' || b.bookingStatus === 'payment_review';
    if (statusFilter === 'active')
      return b.bookingStatus === 'confirmed' || b.bookingStatus === 'in_progress';
    if (statusFilter === 'done')
      return ['completed', 'cancelled', 'refunded', 'rejected'].includes(b.bookingStatus);
    return true;
  });

  const navItems: DashboardNavItem<CustomerTab>[] = [
    {
      id: 'overview',
      label: lang === 'id' ? 'Ringkasan' : 'Overview',
      icon: LayoutDashboard,
      group: lang === 'id' ? 'UTAMA' : 'MAIN',
    },
    {
      id: 'bookings',
      label: lang === 'id' ? 'Booking Saya' : 'My Bookings',
      icon: CalendarCheck,
      badge: pendingCount,
      group: lang === 'id' ? 'UTAMA' : 'MAIN',
    },
    {
      id: 'banks',
      label: lang === 'id' ? 'Rekening Transfer' : 'Bank Accounts',
      icon: CreditCard,
      group: lang === 'id' ? 'PEMBAYARAN' : 'PAYMENT',
    },
    {
      id: 'profile',
      label: lang === 'id' ? 'Profil Saya' : 'My Profile',
      icon: UserIcon,
      group: lang === 'id' ? 'AKUN' : 'ACCOUNT',
    },
  ];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError('');
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = validatePaymentProofFile(file);
    if (!validation.valid) {
      setFileError(
        validation.error === 'too_large'
          ? lang === 'id'
            ? 'Ukuran file melebihi 5 MB.'
            : 'File size exceeds 5 MB.'
          : lang === 'id'
          ? 'Format harus JPG, PNG, WebP, atau PDF.'
          : 'Accepted formats: JPG, PNG, WebP, or PDF.'
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setFileMeta({
        fileName: file.name,
        fileType: file.type || 'image/png',
        fileSize: file.size,
        previewDataUrl: typeof reader.result === 'string' ? reader.result : '',
      });
    };
    reader.readAsDataURL(file);
  };

  const handleProofSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTarget || !fileMeta) {
      setFileError(lang === 'id' ? 'Mohon pilih file bukti transfer.' : 'Please choose a proof file.');
      return;
    }
    onUploadProof(uploadTarget.code, {
      fileName: fileMeta.fileName,
      fileType: fileMeta.fileType,
      fileSize: fileMeta.fileSize,
      previewDataUrl: fileMeta.previewDataUrl,
      transferAmount: Number(transferAmount) || uploadTarget.grandTotal,
      bankName,
      senderName: senderName.trim() || user.name,
      notes: proofNotes.trim(),
    });
    setUploadTarget(null);
    setFileMeta(null);
    setProofNotes('');
  };

  const renderBookingCard = (booking: Booking) => {
    const pkg = packages.find((p) => p.id === booking.packageId);
    const schedule = pkg?.schedules.find((s) => s.id === booking.scheduleId);
    const waUrl = buildWhatsAppUrl(
      settings.whatsappNumber,
      `Halo ${settings.platformName}, konfirmasi booking ${booking.code} (${booking.guests} peserta, status: ${booking.bookingStatus}).`
    );

    return (
      <div
        key={booking.id}
        className={`bg-white rounded-2xl p-4 sm:p-5 border transition-colors ${
          highlightBookingCode === booking.code
            ? 'border-[#0066CC] ring-2 ring-[#0066CC]/10'
            : 'border-slate-200/85'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold text-[#0066CC]">{booking.code}</span>
              <SemanticStatus
                label={BOOKING_STATUS_LABELS[booking.bookingStatus][lang]}
                tone={bookingTone(booking.bookingStatus)}
              />
              <span className="text-[11px] font-semibold text-slate-500">
                {PAYMENT_STATUS_LABELS[booking.paymentStatus][lang]}
              </span>
            </div>
            <h3 className="text-sm sm:text-base font-extrabold text-[#0B2D48] truncate">
              {pkg?.title[lang] ?? 'Paket Wisata Papua'}
            </h3>
            <p className="text-xs text-slate-500 tabular-nums">
              {schedule ? `${schedule.departureDate} → ${schedule.returnDate}` : '-'} ·{' '}
              {booking.guests} {t.common.guests}
            </p>
            {booking.paymentProof?.reviewNote && (
              <p className="text-xs text-slate-600 bg-slate-50 border border-slate-100 px-3 py-1.5 rounded-lg">
                <strong>{lang === 'id' ? 'Catatan Admin:' : 'Admin Note:'}</strong>{' '}
                {booking.paymentProof.reviewNote}
              </p>
            )}
          </div>

          <div className="md:text-right shrink-0 flex flex-col md:items-end gap-2">
            <div>
              <p className="text-[11px] text-slate-500">{t.booking.grandTotal}</p>
              <p className="text-lg font-extrabold text-[#0B2D48] tabular-nums">
                {formatRupiah(booking.grandTotal)}
              </p>
            </div>
            <div className="flex flex-wrap md:justify-end gap-2">
              {(booking.paymentStatus === 'unpaid' || booking.paymentStatus === 'rejected') && (
                <button
                  type="button"
                  onClick={() => {
                    setUploadTarget(booking);
                    setTransferAmount(String(booking.grandTotal));
                    setFileError('');
                    setFileMeta(null);
                  }}
                  className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-xl bg-[#0066CC] hover:bg-[#0052A3] text-white text-xs font-bold cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{t.booking.uploadProof}</span>
                </button>
              )}
              {(booking.bookingStatus === 'pending_payment' ||
                booking.bookingStatus === 'confirmed') && (
                <button
                  type="button"
                  onClick={() => {
                    setCancelTarget(booking);
                    setCancelReason('');
                  }}
                  className="h-8 px-3 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold cursor-pointer"
                >
                  {t.booking.requestCancel}
                </button>
              )}
              {(booking.paymentStatus === 'approved' || booking.bookingStatus === 'confirmed' || booking.bookingStatus === 'completed') && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBookingDetail(booking);
                    setDetailTab('invoice');
                  }}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer shadow-xs"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{lang === 'id' ? 'Invoice & Itinerary' : 'Invoice & Itinerary'}</span>
                </button>
              )}
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl border border-emerald-200 text-emerald-700 hover:bg-emerald-50 text-xs font-bold"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <DashboardShell
      lang={lang}
      user={user}
      settings={settings}
      roleTitle={lang === 'id' ? 'Portal Pelanggan' : 'Customer Portal'}
      roleSubtitle={
        lang === 'id' ? `Selamat datang kembali, ${user.name}` : `Welcome back, ${user.name}`
      }
      activeTab={tab}
      navItems={navItems}
      onSelectTab={setTab}
      onViewSite={onViewSite}
      onLogout={onLogout}
    >
      {tab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <StatCard
              label={lang === 'id' ? 'Total Booking' : 'Total Bookings'}
              value={String(myBookings.length)}
              icon={CalendarCheck}
              tone="blue"
            />
            <StatCard
              label={lang === 'id' ? 'Menunggu Bayar' : 'Pending Payment'}
              value={String(pendingCount)}
              icon={Clock}
              tone="amber"
            />
            <StatCard
              label={lang === 'id' ? 'Terkonfirmasi' : 'Confirmed'}
              value={String(confirmedCount)}
              icon={CheckCircle2}
              tone="emerald"
            />
            <StatCard
              label={lang === 'id' ? 'Total Terbayar' : 'Total Paid'}
              value={formatRupiah(totalSpent)}
              icon={Wallet}
              tone="slate"
            />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/85 p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-extrabold text-[#0B2D48]">
                {lang === 'id' ? 'Pesanan Terbaru' : 'Recent Bookings'}
              </h2>
              <button
                type="button"
                onClick={() => setTab('bookings')}
                className="text-xs font-bold text-[#0066CC] hover:underline cursor-pointer"
              >
                {lang === 'id' ? 'Lihat Semua' : 'View All'}
              </button>
            </div>
            {myBookings.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                {lang === 'id'
                  ? 'Belum ada riwayat pemesanan. Jelajahi paket wisata Papua untuk mulai memesan.'
                  : 'No bookings yet. Explore Papua packages to create your first booking.'}
              </p>
            ) : (
              <div className="space-y-3">{myBookings.slice(0, 3).map(renderBookingCard)}</div>
            )}
          </div>
        </div>
      )}

      {tab === 'bookings' && (
        <div className="space-y-4">
          <div className="inline-flex p-1 bg-white rounded-xl border border-slate-200/85 flex-wrap gap-1">
            {(
              [
                ['all', lang === 'id' ? 'Semua' : 'All'],
                ['pending', lang === 'id' ? 'Menunggu' : 'Pending'],
                ['active', lang === 'id' ? 'Aktif' : 'Active'],
                ['done', lang === 'id' ? 'Selesai / Batal' : 'Past'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  statusFilter === key ? 'bg-[#0066CC] text-white' : 'text-slate-600'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {filteredBookings.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-slate-200/85 text-sm text-slate-500">
              {lang === 'id'
                ? 'Tidak ada booking pada kategori ini.'
                : 'No bookings in this filter.'}
            </div>
          ) : (
            <div className="space-y-3">{filteredBookings.map(renderBookingCard)}</div>
          )}
        </div>
      )}

      {tab === 'banks' && (
        <div className="bg-white rounded-2xl border border-slate-200/85 p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-base font-extrabold text-[#0B2D48]">
              {lang === 'id' ? 'Rekening Transfer Resmi' : 'Official Transfer Accounts'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {lang === 'id'
                ? 'Transfer sesuai total tagihan booking lalu unggah bukti melalui tab Booking Saya.'
                : 'Transfer the exact booking total and upload your receipt under My Bookings.'}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {settings.bankAccounts.map((acc) => (
              <div key={acc.id} className="rounded-xl p-4 border border-slate-200 bg-slate-50/70">
                <p className="text-xs font-bold text-[#0066CC]">{acc.bankName}</p>
                <p className="font-mono font-extrabold text-base text-[#0B2D48] mt-1 tabular-nums">
                  {acc.accountNumber}
                </p>
                <p className="text-xs text-slate-600 mt-0.5">{acc.accountHolder}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'profile' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onUpdateProfile({ name: profileName, phone: profilePhone });
            setProfileSaved(true);
            setTimeout(() => setProfileSaved(false), 3000);
          }}
          className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/85 max-w-lg space-y-4"
        >
          <h2 className="text-base font-extrabold text-[#0B2D48]">
            {lang === 'id' ? 'Informasi Profil' : 'Profile Information'}
          </h2>
          <label className="block">
            <span className="block text-xs font-bold text-slate-700 mb-1">
              {t.booking.customerName}
            </span>
            <input
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-bold text-slate-700 mb-1">Email</span>
            <input
              disabled
              value={user.email}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-slate-50 text-slate-500"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-bold text-slate-700 mb-1">WhatsApp</span>
            <input
              value={profilePhone}
              onChange={(e) => setProfilePhone(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
            />
          </label>
          {profileSaved && (
            <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              {lang === 'id' ? 'Profil berhasil diperbarui.' : 'Profile updated.'}
            </p>
          )}
          <button
            type="submit"
            className="h-9 px-5 rounded-xl bg-[#0066CC] text-white text-xs font-bold cursor-pointer"
          >
            {t.common.save}
          </button>
        </form>
      )}

      {/* Upload Proof Modal */}
      {uploadTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#0B2D48]/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleProofSubmit}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#0B2D48]">{t.booking.uploadProof}</h2>
              <button
                type="button"
                onClick={() => setUploadTarget(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              {t.booking.bookingCode}: <strong className="font-mono">{uploadTarget.code}</strong> ·{' '}
              <strong className="tabular-nums">{formatRupiah(uploadTarget.grandTotal)}</strong>
            </p>
            <label className="block">
              <span className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'id' ? 'Bank Tujuan' : 'Destination Bank'}
              </span>
              <select
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
              >
                {settings.bankAccounts.map((a) => (
                  <option key={a.id} value={a.bankName}>
                    {a.bankName} — {a.accountNumber}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'id' ? 'Nama Pengirim Rekening' : 'Sender Account Name'}
              </span>
              <input
                required
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'id' ? 'Nominal Transfer (IDR)' : 'Transfer Amount (IDR)'}
              </span>
              <input
                type="number"
                required
                value={transferAmount}
                onChange={(e) => setTransferAmount(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm tabular-nums"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'id' ? 'File Bukti (JPG/PNG/PDF, maks 5 MB)' : 'Receipt File (JPG/PNG/PDF, max 5 MB)'}
              </span>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf"
                onChange={handleFileChange}
                className="w-full text-xs text-slate-600"
              />
            </label>
            {fileMeta && fileMeta.fileType.startsWith('image/') && (
              <img
                src={fileMeta.previewDataUrl}
                alt="Preview bukti transfer"
                className="w-full h-36 object-cover rounded-xl border border-slate-200"
              />
            )}
            <label className="block">
              <span className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'id' ? 'Catatan (Opsional)' : 'Notes (Optional)'}
              </span>
              <textarea
                rows={2}
                value={proofNotes}
                onChange={(e) => setProofNotes(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 text-sm resize-none"
              />
            </label>
            {fileError && <p className="text-xs text-rose-600 bg-rose-50 px-3 py-2 rounded-xl">{fileError}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setUploadTarget(null)}
                className="h-9 px-4 rounded-xl border border-slate-200 text-xs font-bold"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                className="h-9 px-5 rounded-xl bg-[#0066CC] text-white text-xs font-bold cursor-pointer"
              >
                {t.common.submit}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Cancel Modal */}
      {cancelTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#0B2D48]/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!cancelReason.trim()) return;
              onRequestCancel(cancelTarget.code, cancelReason);
              setCancelTarget(null);
            }}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <h2 className="text-base font-extrabold text-[#0B2D48]">{t.booking.requestCancel}</h2>
            <p className="text-xs text-slate-600">
              {t.booking.bookingCode}: <strong className="font-mono">{cancelTarget.code}</strong>
            </p>
            <label className="block">
              <span className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'id' ? 'Alasan Pembatalan' : 'Cancellation Reason'}
              </span>
              <textarea
                required
                rows={3}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-200 text-sm resize-none"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="h-9 px-4 rounded-xl border border-slate-200 text-xs font-bold"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                className="h-9 px-5 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
              >
                {t.common.submit}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Booking Details, Invoice, Itinerary & Maps Modal */}
      {selectedBookingDetail && (() => {
        const pkg = packages.find((p) => p.id === selectedBookingDetail.packageId);
        const schedule = pkg?.schedules.find((s) => s.id === selectedBookingDetail.scheduleId);
        const meetingText = pkg?.meetingPoint?.[lang] || pkg?.meetingPoint?.id || settings.address;
        const mapsUrl = `https://maps.google.com/?q=${encodeURIComponent(meetingText)}`;

        return (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 bg-[#0B2D48]/65 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col">
              {/* Header with Thank You message */}
              <div className="bg-gradient-to-r from-[#062E57] to-[#0A4680] text-white p-6 relative">
                <button
                  type="button"
                  onClick={() => setSelectedBookingDetail(null)}
                  className="absolute top-4 right-4 p-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-2.5 mb-2">
                  <div className="w-8 h-8 rounded-full bg-[#FACC15] text-[#0B2D48] flex items-center justify-center font-bold">
                    ✓
                  </div>
                  <span className="text-xs font-extrabold tracking-wider text-[#FACC15] uppercase">
                    {lang === 'id' ? 'PEMBAYARAN DISETUJUI SUPERADMIN' : 'PAYMENT APPROVED'}
                  </span>
                </div>
                <h2 className="text-lg sm:text-xl font-extrabold text-white">
                  {lang === 'id' ? 'Terima Kasih Atas Kepercayaan Anda!' : 'Thank You For Your Booking!'}
                </h2>
                <p className="text-xs text-sky-100 mt-1">
                  {lang === 'id'
                    ? 'Pembayaran Anda telah dikonfirmasi dan disetujui. Berikut adalah Invoice resmi, Itinerary lengkap, serta Peta Meeting Point.'
                    : 'Your payment has been approved. Below is your official invoice, itinerary, and meeting point map.'}
                </p>
              </div>

              {/* Tabs */}
              <div className="flex border-b border-slate-200 px-6 bg-slate-50 gap-2 pt-2">
                {(
                  [
                    ['invoice', lang === 'id' ? '📄 Invoice Otomatis' : '📄 Invoice'],
                    ['itinerary', lang === 'id' ? '🗺️ Itinerary Trip' : '🗺️ Itinerary'],
                    ['maps', lang === 'id' ? '📍 Meeting Point & Peta' : '📍 Meeting Point'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setDetailTab(key)}
                    className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                      detailTab === key
                        ? 'border-[#0066CC] text-[#0066CC] bg-white'
                        : 'border-transparent text-slate-600 hover:text-[#0B2D48]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Body */}
              <div className="p-6 space-y-6 flex-1 overflow-y-auto">
                {detailTab === 'invoice' && (
                  <div className="space-y-5 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                      <div>
                        <h3 className="text-lg font-extrabold text-[#0B2D48]">
                          {settings.platformName}
                        </h3>
                        <p className="text-xs text-slate-500">{settings.address}</p>
                        <p className="text-xs text-slate-500">Email: {settings.supportEmail} · WA: {settings.whatsappNumber}</p>
                      </div>
                      <div className="text-right">
                        <span className="inline-block px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold uppercase">
                          {lang === 'id' ? 'LUNAS / DISETUJUI' : 'PAID / APPROVED'}
                        </span>
                        <p className="font-mono text-xs font-bold text-slate-600 mt-1">
                          INV-{selectedBookingDetail.code}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {selectedBookingDetail.createdAt.slice(0, 10)}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-xs">
                      <div>
                        <p className="text-slate-400 uppercase font-bold tracking-wider">{lang === 'id' ? 'Ditagihkan Kepada:' : 'Billed To:'}</p>
                        <p className="font-extrabold text-[#0B2D48] mt-0.5">{selectedBookingDetail.customerName}</p>
                        <p className="text-slate-600">{selectedBookingDetail.customerEmail}</p>
                        <p className="text-slate-600 tabular-nums">{selectedBookingDetail.customerPhone}</p>
                      </div>
                      <div>
                        <p className="text-slate-400 uppercase font-bold tracking-wider">{lang === 'id' ? 'Detail Trip:' : 'Trip Details:'}</p>
                        <p className="font-extrabold text-[#0B2D48] mt-0.5">{pkg?.title[lang] ?? 'Paket Wisata Papua'}</p>
                        <p className="text-slate-600 tabular-nums">
                          {schedule ? `${schedule.departureDate} → ${schedule.returnDate}` : '-'}
                        </p>
                        <p className="text-slate-600">{selectedBookingDetail.guests} {lang === 'id' ? 'Peserta' : 'Guests'}</p>
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-4">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="text-left text-slate-400 border-b border-slate-100 pb-2">
                            <th className="pb-2">{lang === 'id' ? 'DESKRIPSI' : 'DESCRIPTION'}</th>
                            <th className="pb-2 text-right">{lang === 'id' ? 'JUMLAH' : 'QTY'}</th>
                            <th className="pb-2 text-right">{lang === 'id' ? 'TOTAL' : 'TOTAL'}</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="border-b border-slate-100 py-2">
                            <td className="py-2.5 font-bold text-[#0B2D48]">
                              {pkg?.title[lang]} ({selectedBookingDetail.guests}x {lang === 'id' ? 'Pax' : 'Pax'})
                            </td>
                            <td className="py-2.5 text-right tabular-nums">{selectedBookingDetail.guests}</td>
                            <td className="py-2.5 text-right tabular-nums font-bold">
                              {formatRupiah(selectedBookingDetail.grandTotal)}
                            </td>
                          </tr>
                        </tbody>
                      </table>

                      <div className="flex justify-end pt-4">
                        <div className="w-56 space-y-1.5 text-xs">
                          <div className="flex justify-between font-extrabold text-sm text-[#0B2D48] border-t border-slate-200 pt-1.5">
                            <span>Total Pembayaran:</span>
                            <span className="tabular-nums text-[#0066CC]">
                              {formatRupiah(selectedBookingDetail.grandTotal)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>{lang === 'id' ? 'Cetak / Simpan Invoice' : 'Print / Save Invoice'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {detailTab === 'itinerary' && (
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-base font-extrabold text-[#0B2D48]">
                        {lang === 'id' ? 'Itinerary Perjalanan Sesuai Paket' : 'Trip Itinerary'}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {pkg?.title[lang]} ({pkg?.durationDays} {lang === 'id' ? 'Hari' : 'Days'} {pkg?.durationNights} {lang === 'id' ? 'Malam' : 'Nights'})
                      </p>
                    </div>

                    <div className="space-y-3">
                      {pkg?.itinerary?.map((item) => (
                        <div key={item.day} className="bg-slate-50 rounded-xl p-4 border border-slate-200/80 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-md bg-[#0066CC] text-white text-[10px] font-extrabold uppercase">
                              {lang === 'id' ? `Hari ${item.day}` : `Day ${item.day}`}
                            </span>
                            <h4 className="text-xs sm:text-sm font-extrabold text-[#0B2D48]">
                              {item.title[lang]}
                            </h4>
                          </div>
                          <p className="text-xs text-slate-600 leading-relaxed pl-1">
                            {item.description[lang]}
                          </p>
                        </div>
                      )) || (
                        <p className="text-xs text-slate-500 py-4">
                          {lang === 'id' ? 'Itinerary belum tersedia.' : 'Itinerary not available.'}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {detailTab === 'maps' && (
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-base font-extrabold text-[#0B2D48]">
                        {lang === 'id' ? 'Lokasi & Peta Meeting Point' : 'Meeting Point & Maps'}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {lang === 'id'
                          ? 'Titik berkumpul peserta sebelum keberangkatan trip.'
                          : 'Gathering point for participants before departure.'}
                      </p>
                    </div>

                    <div className="bg-sky-50 rounded-2xl p-5 border border-sky-100 space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-xl bg-[#0066CC] text-white flex items-center justify-center shrink-0 mt-0.5">
                          <MapPin className="w-5 h-5" />
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs font-bold text-slate-500 uppercase">
                            {lang === 'id' ? 'Titik Temu (Meeting Point)' : 'Meeting Point Location'}
                          </p>
                          <p className="text-sm font-extrabold text-[#0B2D48]">
                            {meetingText}
                          </p>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {lang === 'id'
                              ? 'Harap hadir 30 menit sebelum jadwal keberangkatan untuk briefing singkat bersama pemandu.'
                              : 'Please arrive 30 minutes before departure time for a briefing with your guide.'}
                          </p>
                        </div>
                      </div>

                      <div className="pt-2 flex flex-wrap gap-2">
                        <a
                          href={mapsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 h-10 px-5 rounded-xl bg-[#0066CC] hover:bg-[#0052A3] text-white text-xs font-bold shadow-xs transition-colors"
                        >
                          <MapPin className="w-4 h-4" />
                          <span>{lang === 'id' ? 'Buka Peta Google Maps' : 'Open Google Maps'}</span>
                        </a>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedBookingDetail(null)}
                  className="h-9 px-5 rounded-xl bg-[#0B2D48] text-white text-xs font-bold cursor-pointer"
                >
                  {lang === 'id' ? 'Tutup' : 'Close'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </DashboardShell>
  );
}
