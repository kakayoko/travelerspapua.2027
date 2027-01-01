import React, { useEffect, useState } from 'react';
import {
  Activity,
  Briefcase,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  Database,
  Download,
  FileText,
  LayoutDashboard,
  Mail,
  MapPin,
  Palette,
  Percent,
  RefreshCw,
  Save,
  Search,
  Settings,
  Tags,
  Trash2,
  UploadCloud,
  Users,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import type {
  Article,
  AuditLog,
  Booking,
  BookingStatus,
  Commission,
  ContactSubmission,
  Destination,
  FaqItem,
  Language,
  Operator,
  OperatorStatus,
  PlatformSettings,
  TourPackage,
  TripCategory,
  User,
  UserRole,
} from '../types';
import {
  BOOKING_STATUS_LABELS,
  COMMISSION_STATUS_LABELS,
  OPERATOR_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  TRANSLATIONS,
} from '../i18n/translations';
import { DEFAULT_USD_RATE, formatRupiah, generateCsvContent } from '../utils/booking';
import { canAccessSuperAdminCMS } from '../utils/cms';
import type { MysqlSyncStatusInfo } from '../services/api';
import { BookingStatusDonut, RevenueBarChart } from './AdminCharts';
import { DashboardShell, SemanticStatus, StatCard, type DashboardNavItem } from './DashboardShell';
import { BankAccountsPanel, BrandingCmsPanel, PagesCmsPanel, UsersManagerPanel } from './SuperAdminCMS';
import {
  CategoriesManagerPanel,
  ContentManagerPanel,
  DestinationsManagerPanel,
  InquiriesManagerPanel,
  OperatorsCmsPanel,
  PackagesManagerPanel,
} from './SuperAdminCatalogCMS';

interface AdminDashboardProps {
  lang: Language;
  user: User;
  users: User[];
  destinations: Destination[];
  tripCategories: TripCategory[];
  bookings: Booking[];
  packages: TourPackage[];
  operators: Operator[];
  commissions: Commission[];
  articles: Article[];
  faqs: FaqItem[];
  contactSubmissions: ContactSubmission[];
  auditLogs: AuditLog[];
  settings: PlatformSettings;
  onReviewPayment: (bookingCode: string, decision: 'approve' | 'reject', note: string) => void;
  onUpdateBookingStatus: (bookingCode: string, status: BookingStatus, note?: string) => void;
  onDeleteBooking: (bookingCode: string) => void;
  onUpdateOperatorStatus: (operatorId: number, status: OperatorStatus) => void;
  onSaveOperator: (op: Operator, isNew: boolean) => void;
  onDeleteOperator: (id: number) => void;
  onUpdateSettings: (next: PlatformSettings, logDetail?: string) => void;
  onSaveCategory: (cat: TripCategory, isNew: boolean) => void;
  onDeleteCategory: (id: number) => void;
  onSaveDestination: (dest: Destination, isNew: boolean) => void;
  onDeleteDestination: (id: number) => void;
  onSavePackage: (pkg: TourPackage, isNew: boolean) => void;
  onDeletePackage: (id: number) => void;
  onSaveArticle: (article: Article, isNew: boolean) => void;
  onDeleteArticle: (id: number) => void;
  onSaveFaq: (faq: FaqItem, isNew: boolean) => void;
  onDeleteFaq: (id: number) => void;
  onDeleteContactSubmission: (id: number) => void;
  onCreateUser: (payload: Omit<User, 'id' | 'createdAt' | 'avatarInitials'>) => void;
  onUpdateUser: (user: User) => void;
  onUpdateUserRole: (userId: number, role: UserRole) => void;
  onDeleteUser: (userId: number) => void;
  onDeleteAuditLog: (id: number) => void;
  onClearAuditLogs: () => void;
  mysqlStatus?: MysqlSyncStatusInfo;
  onCheckMysql?: () => void;
  onPushMysql?: () => void;
  onPullMysql?: () => void;
  onExportSql?: () => void;
  onViewSite: () => void;
  onLogout: () => void;
}

type AdminTab =
  | 'overview'
  | 'payments'
  | 'bookings'
  | 'operators'
  | 'commissions'
  | 'cms_branding'
  | 'cms_pages'
  | 'cms_categories'
  | 'cms_destinations'
  | 'cms_packages'
  | 'cms_content'
  | 'cms_operators'
  | 'cms_inquiries'
  | 'cms_users'
  | 'settings'
  | 'audit';

export function AdminDashboard({
  lang,
  user,
  users,
  destinations,
  tripCategories,
  bookings,
  packages,
  operators,
  commissions,
  articles,
  faqs,
  contactSubmissions,
  auditLogs,
  settings,
  onReviewPayment,
  onUpdateBookingStatus,
  onDeleteBooking,
  onUpdateOperatorStatus,
  onSaveOperator,
  onDeleteOperator,
  onUpdateSettings,
  onSaveCategory,
  onDeleteCategory,
  onSaveDestination,
  onDeleteDestination,
  onSavePackage,
  onDeletePackage,
  onSaveArticle,
  onDeleteArticle,
  onSaveFaq,
  onDeleteFaq,
  onDeleteContactSubmission,
  onCreateUser,
  onUpdateUser,
  onUpdateUserRole,
  onDeleteUser,
  onDeleteAuditLog,
  onClearAuditLogs,
  mysqlStatus,
  onCheckMysql,
  onPushMysql,
  onPullMysql,
  onExportSql,
  onViewSite,
  onLogout,
}: AdminDashboardProps) {
  const t = TRANSLATIONS[lang];
  const isSuperAdmin = canAccessSuperAdminCMS(user.role);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [bookingQuery, setBookingQuery] = useState('');
  const [reviewNoteMap, setReviewNoteMap] = useState<Record<string, string>>({});
  const [previewProofUrl, setPreviewProofUrl] = useState<string | null>(null);

  // Settings local draft
  const [commissionRateInput, setCommissionRateInput] = useState(
    String(settings.defaultCommissionRatePercent)
  );
  const [waInput, setWaInput] = useState(settings.whatsappNumber);
  const [emailInput, setEmailInput] = useState(settings.supportEmail);
  const [addressInput, setAddressInput] = useState(settings.address);
  const [igInput, setIgInput] = useState(settings.instagramHandle);
  const [deadlineInput, setDeadlineInput] = useState(String(settings.paymentDeadlineHours));
  const [usdRateInput, setUsdRateInput] = useState(
    String(settings.usdExchangeRate || DEFAULT_USD_RATE)
  );
  const [settingsSaved, setSettingsSaved] = useState(false);

  useEffect(() => {
    setCommissionRateInput(String(settings.defaultCommissionRatePercent));
    setWaInput(settings.whatsappNumber);
    setEmailInput(settings.supportEmail);
    setAddressInput(settings.address);
    setIgInput(settings.instagramHandle);
    setDeadlineInput(String(settings.paymentDeadlineHours));
    setUsdRateInput(String(settings.usdExchangeRate || DEFAULT_USD_RATE));
  }, [
    settings.defaultCommissionRatePercent,
    settings.whatsappNumber,
    settings.supportEmail,
    settings.address,
    settings.instagramHandle,
    settings.paymentDeadlineHours,
    settings.usdExchangeRate,
  ]);

  const pendingPayments = bookings.filter((b) => b.paymentStatus === 'proof_uploaded');
  const pendingOperators = operators.filter((o) => o.status === 'pending');
  const approvedRevenue = bookings
    .filter((b) => b.paymentStatus === 'approved')
    .reduce((acc, b) => acc + b.grandTotal, 0);
  const totalCommission = commissions
    .filter((c) => c.status !== 'reversed')
    .reduce((acc, c) => acc + c.commissionAmount, 0);

  const filteredBookings = bookings.filter(
    (b) =>
      b.code.toLowerCase().includes(bookingQuery.toLowerCase()) ||
      b.customerName.toLowerCase().includes(bookingQuery.toLowerCase()) ||
      b.customerEmail.toLowerCase().includes(bookingQuery.toLowerCase())
  );

  const navItems: DashboardNavItem<AdminTab>[] = [
    {
      id: 'overview',
      label: lang === 'id' ? 'Ringkasan' : 'Overview',
      icon: LayoutDashboard,
      group: lang === 'id' ? 'UTAMA' : 'MAIN',
    },
    {
      id: 'payments',
      label: lang === 'id' ? 'Verifikasi Bayar' : 'Payments',
      icon: CreditCard,
      badge: pendingPayments.length,
      group: lang === 'id' ? 'OPERASIONAL' : 'OPERATIONS',
    },
    {
      id: 'bookings',
      label: 'Bookings',
      icon: CalendarCheck,
      group: lang === 'id' ? 'OPERASIONAL' : 'OPERATIONS',
    },
    {
      id: 'operators',
      label: lang === 'id' ? 'Operator' : 'Operators',
      icon: Building2,
      badge: pendingOperators.length,
      group: lang === 'id' ? 'OPERASIONAL' : 'OPERATIONS',
    },
    {
      id: 'commissions',
      label: lang === 'id' ? 'Komisi' : 'Commissions',
      icon: Percent,
      group: lang === 'id' ? 'OPERASIONAL' : 'OPERATIONS',
    },
    ...(isSuperAdmin
      ? ([
          {
            id: 'cms_branding',
            label: lang === 'id' ? 'Logo & Beranda' : 'Logo & Hero CMS',
            icon: Palette,
            group: 'CMS SUPER ADMIN',
          },
          {
            id: 'cms_pages',
            label: lang === 'id' ? 'Halaman & Kebijakan' : 'Pages & Policies',
            icon: FileText,
            group: 'CMS SUPER ADMIN',
          },
          {
            id: 'cms_categories',
            label: lang === 'id' ? 'Kategori Trip' : 'Trip Categories',
            icon: Tags,
            group: 'CMS SUPER ADMIN',
          },
          {
            id: 'cms_destinations',
            label: lang === 'id' ? 'Kelola Destinasi' : 'Destinations',
            icon: MapPin,
            group: 'CMS SUPER ADMIN',
          },
          {
            id: 'cms_packages',
            label: lang === 'id' ? 'Paket & Galeri Trip' : 'Packages & Gallery',
            icon: Briefcase,
            group: 'CMS SUPER ADMIN',
          },
          {
            id: 'cms_content',
            label: lang === 'id' ? 'Artikel & FAQ' : 'Articles & FAQ',
            icon: FileText,
            group: 'CMS SUPER ADMIN',
          },
          {
            id: 'cms_operators',
            label: lang === 'id' ? 'Kelola Operator' : 'Operators CMS',
            icon: Building2,
            group: 'CMS SUPER ADMIN',
          },
          {
            id: 'cms_inquiries',
            label: lang === 'id' ? 'Pesan Masuk' : 'Inquiries',
            icon: Mail,
            badge: contactSubmissions.length || undefined,
            group: 'CMS SUPER ADMIN',
          },
          {
            id: 'cms_users',
            label: lang === 'id' ? 'Manajemen Akun' : 'Users & Roles',
            icon: Users,
            group: 'CMS SUPER ADMIN',
          },
        ] as DashboardNavItem<AdminTab>[])
      : []),
    {
      id: 'settings',
      label: lang === 'id' ? 'Pengaturan & Bank' : 'Settings & Bank',
      icon: Settings,
      group: lang === 'id' ? 'SISTEM' : 'SYSTEM',
    },
    {
      id: 'audit',
      label: 'Audit Log',
      icon: Activity,
      group: lang === 'id' ? 'SISTEM' : 'SYSTEM',
    },
  ];

  const exportBookingsCsv = () => {
    const csv = generateCsvContent(
      ['Code', 'Customer', 'Email', 'Guests', 'Total IDR', 'Booking Status', 'Payment Status', 'Created At'],
      bookings.map((b) => [
        b.code,
        b.customerName,
        b.customerEmail,
        b.guests,
        b.grandTotal,
        b.bookingStatus,
        b.paymentStatus,
        b.createdAt,
      ])
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'travelerspapua-bookings-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardShell
      lang={lang}
      user={user}
      settings={settings}
      roleTitle={isSuperAdmin ? 'Super Admin Console' : 'Admin Console'}
      roleSubtitle={
        isSuperAdmin
          ? lang === 'id'
            ? 'Akses penuh: kelola operasional, logo, teks beranda, destinasi, paket, artikel, dan akun.'
            : 'Full access: manage operations, logo, homepage copy, destinations, packages, content, and users.'
          : lang === 'id'
          ? 'Kelola verifikasi pembayaran, booking, operator, dan laporan.'
          : 'Manage payment verifications, bookings, operators, and reports.'
      }
      activeTab={tab}
      navItems={navItems}
      onSelectTab={setTab}
      onViewSite={onViewSite}
      onLogout={onLogout}
      topActions={
        <button
          type="button"
          onClick={exportBookingsCsv}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-[#0B2D48] cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{t.common.exportCsv}</span>
        </button>
      }
    >
      {/* OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <StatCard
              label={lang === 'id' ? 'Total Booking' : 'Total Bookings'}
              value={String(bookings.length)}
              icon={CalendarCheck}
              tone="blue"
            />
            <StatCard
              label={lang === 'id' ? 'Pendapatan Tercatat' : 'Recorded Revenue'}
              value={formatRupiah(approvedRevenue)}
              icon={Wallet}
              tone="emerald"
            />
            <StatCard
              label={lang === 'id' ? 'Perlu Verifikasi' : 'Pending Review'}
              value={String(pendingPayments.length)}
              hint={`${pendingOperators.length} ${lang === 'id' ? 'operator baru' : 'new operators'}`}
              icon={Clock}
              tone="amber"
            />
            <StatCard
              label={
                lang === 'id'
                  ? `Komisi (${settings.defaultCommissionRatePercent}%)`
                  : `Commission (${settings.defaultCommissionRatePercent}%)`
              }
              value={formatRupiah(totalCommission)}
              icon={Percent}
              tone="slate"
            />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-7">
              <RevenueBarChart
                bookings={bookings}
                packages={packages}
                destinations={destinations}
                lang={lang}
              />
            </div>
            <div className="xl:col-span-5">
              <BookingStatusDonut bookings={bookings} lang={lang} />
            </div>
          </div>

          {/* Super Admin Quick Shortcut Strip */}
          {isSuperAdmin && (
            <div className="bg-white rounded-2xl border border-slate-200/85 p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-extrabold text-[#0B2D48]">
                  {lang === 'id' ? 'Akses Cepat CMS Super Admin' : 'Super Admin CMS Quick Access'}
                </h2>
                <SemanticStatus label={lang === 'id' ? 'Edit Live' : 'Live Edit'} tone="info" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {[
                  { tab: 'cms_branding' as const, label: lang === 'id' ? 'Logo & Hero' : 'Logo & Hero', icon: Palette },
                  { tab: 'cms_categories' as const, label: `${tripCategories.length} ${lang === 'id' ? 'Kategori' : 'Categories'}`, icon: Tags },
                  { tab: 'cms_destinations' as const, label: `${destinations.length} ${lang === 'id' ? 'Destinasi' : 'Cities'}`, icon: MapPin },
                  { tab: 'cms_packages' as const, label: `${packages.length} ${lang === 'id' ? 'Paket & Galeri' : 'Packages'}`, icon: Briefcase },
                  { tab: 'cms_users' as const, label: `${users.length} ${lang === 'id' ? 'Pengguna' : 'Users'}`, icon: Users },
                ].map((quick) => {
                  const Icon = quick.icon;
                  return (
                    <button
                      key={quick.tab}
                      type="button"
                      onClick={() => setTab(quick.tab)}
                      className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 hover:border-[#0066CC]/40 hover:bg-sky-50/70 text-left transition-colors cursor-pointer"
                    >
                      <span className="w-8 h-8 rounded-lg bg-sky-50 text-[#0066CC] flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="text-xs font-bold text-[#0B2D48] truncate">
                        {quick.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Recent Activity Feed */}
          <div className="bg-white rounded-2xl border border-slate-200/85 p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-extrabold text-[#0B2D48]">
                {lang === 'id' ? 'Aktivitas Terbaru' : 'Recent Activity'}
              </h2>
              <button
                type="button"
                onClick={() => setTab('audit')}
                className="text-xs font-bold text-[#0066CC] hover:underline cursor-pointer"
              >
                {lang === 'id' ? 'Lihat Semua' : 'View All'}
              </button>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              {auditLogs.slice(0, 5).map((l) => (
                <div key={l.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-[#0B2D48]">
                      {l.actorName} · <span className="font-mono text-[#0066CC]">{l.entityRef}</span>
                    </p>
                    <p className="text-slate-500">{l.detail}</p>
                  </div>
                  <span className="text-[11px] tabular-nums text-slate-400 shrink-0">
                    {l.createdAt.slice(0, 16).replace('T', ' ')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PAYMENT VERIFICATION QUEUE */}
      {tab === 'payments' && (
        <div className="space-y-4">
          {pendingPayments.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-slate-200/85 text-sm text-slate-500">
              {lang === 'id'
                ? 'Tidak ada bukti transfer yang menunggu verifikasi saat ini.'
                : 'No payment proofs currently awaiting verification.'}
            </div>
          ) : (
            pendingPayments.map((b) => (
              <div
                key={b.id}
                className="bg-white rounded-2xl p-5 border border-slate-200/85 grid grid-cols-1 md:grid-cols-12 gap-5 items-center"
              >
                <div className="md:col-span-3">
                  {b.paymentProof?.previewDataUrl ? (
                    <button
                      type="button"
                      onClick={() => setPreviewProofUrl(b.paymentProof!.previewDataUrl)}
                      className="w-full h-36 rounded-xl overflow-hidden border border-slate-200 cursor-pointer"
                    >
                      <img
                        src={b.paymentProof.previewDataUrl}
                        alt={`Bukti ${b.code}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ) : (
                    <div className="w-full h-36 rounded-xl bg-slate-100 flex items-center justify-center text-xs text-slate-500">
                      No Preview
                    </div>
                  )}
                </div>

                <div className="md:col-span-5 space-y-1 text-sm">
                  <p className="font-mono text-xs font-bold text-[#0066CC]">{b.code}</p>
                  <p className="font-extrabold text-[#0B2D48]">{b.customerName}</p>
                  <p className="text-xs text-slate-600">
                    {b.paymentProof?.bankName} · {b.paymentProof?.senderName}
                  </p>
                  <p className="text-base font-extrabold text-[#0066CC] tabular-nums">
                    {formatRupiah(b.paymentProof?.transferAmount ?? b.grandTotal)}
                  </p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    {b.paymentProof?.fileName} · {b.paymentProof?.uploadedAt.slice(0, 16).replace('T', ' ')}
                  </p>
                </div>

                <div className="md:col-span-4 space-y-2.5">
                  <input
                    type="text"
                    placeholder={lang === 'id' ? 'Catatan verifikasi...' : 'Review note...'}
                    value={reviewNoteMap[b.code] ?? ''}
                    onChange={(e) =>
                      setReviewNoteMap((prev) => ({ ...prev, [b.code]: e.target.value }))
                    }
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onReviewPayment(
                          b.code,
                          'approve',
                          reviewNoteMap[b.code] || 'Pembayaran diverifikasi.'
                        )
                      }
                      className="flex-1 inline-flex items-center justify-center gap-1 h-9 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{lang === 'id' ? 'Setujui' : 'Approve'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onReviewPayment(
                          b.code,
                          'reject',
                          reviewNoteMap[b.code] || 'Nominal/bukti belum sesuai.'
                        )
                      }
                      className="flex-1 inline-flex items-center justify-center gap-1 h-9 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>{lang === 'id' ? 'Tolak' : 'Reject'}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* BOOKINGS */}
      {tab === 'bookings' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/85 p-3.5">
            <div className="relative max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={bookingQuery}
                onChange={(e) => setBookingQuery(e.target.value)}
                placeholder={lang === 'id' ? 'Cari kode booking, nama, atau email...' : 'Search code, name, or email...'}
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
                  <th className="py-3 px-4 font-bold text-right">Total</th>
                  <th className="py-3 px-4 font-bold">Booking</th>
                  <th className="py-3 px-4 font-bold">{lang === 'id' ? 'Bayar' : 'Payment'}</th>
                  <th className="py-3 px-4 font-bold text-right">{lang === 'id' ? 'Tindakan' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono font-bold text-[#0066CC]">{b.code}</td>
                    <td className="py-3 px-4 font-semibold text-[#0B2D48]">{b.customerName}</td>
                    <td className="py-3 px-4 text-right tabular-nums font-bold">
                      {formatRupiah(b.grandTotal)}
                    </td>
                    <td className="py-3 px-4">
                      <SemanticStatus
                        label={BOOKING_STATUS_LABELS[b.bookingStatus][lang]}
                        tone={
                          b.bookingStatus === 'confirmed' || b.bookingStatus === 'completed'
                            ? 'success'
                            : b.bookingStatus === 'payment_review' || b.bookingStatus === 'refund_pending'
                            ? 'warning'
                            : 'info'
                        }
                      />
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {PAYMENT_STATUS_LABELS[b.paymentStatus][lang]}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {b.bookingStatus === 'refund_pending' && (
                          <button
                            type="button"
                            onClick={() => onUpdateBookingStatus(b.code, 'refunded', 'Refund diproses admin.')}
                            className="h-7 px-3 rounded-lg bg-amber-100 text-amber-800 text-[11px] font-bold cursor-pointer"
                          >
                            {lang === 'id' ? 'Tandai Refund' : 'Mark Refunded'}
                          </button>
                        )}
                        {isSuperAdmin && (
                          <button
                            type="button"
                            onClick={() => onDeleteBooking(b.code)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            aria-label={`Hapus booking ${b.code}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* OPERATORS */}
      {tab === 'operators' && (
        <div className="bg-white rounded-2xl border border-slate-200/85 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4 font-bold">Operator</th>
                <th className="py-3 px-4 font-bold">{lang === 'id' ? 'Wilayah' : 'Regions'}</th>
                <th className="py-3 px-4 font-bold">{lang === 'id' ? 'Dokumen' : 'Document'}</th>
                <th className="py-3 px-4 font-bold">Status</th>
                <th className="py-3 px-4 font-bold text-right">{lang === 'id' ? 'Tindakan' : 'Action'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {operators.map((op) => (
                <tr key={op.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <span className="block font-bold text-[#0B2D48]">{op.name}</span>
                    <span className="text-[11px] text-slate-500">{op.email}</span>
                  </td>
                  <td className="py-3 px-4 text-slate-600">{op.regions.join(', ')}</td>
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                    {op.verificationDocName ?? '-'}
                  </td>
                  <td className="py-3 px-4">
                    <SemanticStatus
                      label={OPERATOR_STATUS_LABELS[op.status][lang]}
                      tone={
                        op.status === 'approved'
                          ? 'success'
                          : op.status === 'pending'
                          ? 'warning'
                          : 'danger'
                      }
                    />
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex justify-end gap-1.5">
                      {op.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => onUpdateOperatorStatus(op.id, 'approved')}
                            className="h-7 px-3 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                          >
                            {lang === 'id' ? 'Setujui' : 'Approve'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateOperatorStatus(op.id, 'rejected')}
                            className="h-7 px-3 rounded-lg bg-rose-100 text-rose-700 text-[11px] font-bold cursor-pointer"
                          >
                            {lang === 'id' ? 'Tolak' : 'Reject'}
                          </button>
                        </>
                      )}
                      {op.status === 'approved' && isSuperAdmin && (
                        <button
                          type="button"
                          onClick={() => onUpdateOperatorStatus(op.id, 'suspended')}
                          className="h-7 px-3 rounded-lg border border-slate-200 text-slate-600 hover:bg-rose-50 hover:text-rose-700 text-[11px] font-bold cursor-pointer"
                        >
                          {lang === 'id' ? 'Bekukan' : 'Suspend'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* COMMISSIONS */}
      {tab === 'commissions' && (
        <div className="bg-white rounded-2xl border border-slate-200/85 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4 font-bold">{t.booking.bookingCode}</th>
                <th className="py-3 px-4 font-bold">Operator</th>
                <th className="py-3 px-4 font-bold text-right">{lang === 'id' ? 'Dasar Paket' : 'Base'}</th>
                <th className="py-3 px-4 font-bold text-right">%</th>
                <th className="py-3 px-4 font-bold text-right">{lang === 'id' ? 'Komisi' : 'Commission'}</th>
                <th className="py-3 px-4 font-bold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {commissions.map((c) => {
                const op = operators.find((o) => o.id === c.operatorId);
                return (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono font-bold text-[#0066CC]">{c.bookingCode}</td>
                    <td className="py-3 px-4">{op?.name ?? '-'}</td>
                    <td className="py-3 px-4 text-right tabular-nums">{formatRupiah(c.baseAmount)}</td>
                    <td className="py-3 px-4 text-right tabular-nums">{c.ratePercent}%</td>
                    <td className="py-3 px-4 text-right tabular-nums font-bold">
                      {formatRupiah(c.commissionAmount)}
                    </td>
                    <td className="py-3 px-4">
                      <SemanticStatus label={COMMISSION_STATUS_LABELS[c.status][lang]} tone="info" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* SUPER ADMIN CMS MODULES */}
      {isSuperAdmin && tab === 'cms_branding' && (
        <BrandingCmsPanel
          lang={lang}
          settings={settings}
          onSaveSettings={(next, logDetail) => onUpdateSettings(next, logDetail)}
        />
      )}
      {isSuperAdmin && tab === 'cms_pages' && (
        <PagesCmsPanel
          lang={lang}
          settings={settings}
          onSaveSettings={(next, logDetail) => onUpdateSettings(next, logDetail)}
        />
      )}
      {isSuperAdmin && tab === 'cms_categories' && (
        <CategoriesManagerPanel
          lang={lang}
          categories={tripCategories}
          onSaveCategory={onSaveCategory}
          onDeleteCategory={onDeleteCategory}
        />
      )}
      {isSuperAdmin && tab === 'cms_destinations' && (
        <DestinationsManagerPanel
          lang={lang}
          destinations={destinations}
          categories={tripCategories}
          onSaveDestination={onSaveDestination}
          onDeleteDestination={onDeleteDestination}
        />
      )}
      {isSuperAdmin && tab === 'cms_packages' && (
        <PackagesManagerPanel
          lang={lang}
          packages={packages}
          destinations={destinations}
          operators={operators}
          categories={tripCategories}
          usdExchangeRate={settings.usdExchangeRate}
          onSavePackage={onSavePackage}
          onDeletePackage={onDeletePackage}
        />
      )}
      {isSuperAdmin && tab === 'cms_content' && (
        <ContentManagerPanel
          lang={lang}
          articles={articles}
          faqs={faqs}
          onSaveArticle={onSaveArticle}
          onDeleteArticle={onDeleteArticle}
          onSaveFaq={onSaveFaq}
          onDeleteFaq={onDeleteFaq}
        />
      )}
      {isSuperAdmin && tab === 'cms_operators' && (
        <OperatorsCmsPanel
          lang={lang}
          operators={operators}
          onSaveOperator={onSaveOperator}
          onDeleteOperator={onDeleteOperator}
        />
      )}
      {isSuperAdmin && tab === 'cms_inquiries' && (
        <InquiriesManagerPanel
          lang={lang}
          submissions={contactSubmissions}
          onDeleteSubmission={onDeleteContactSubmission}
        />
      )}
      {isSuperAdmin && tab === 'cms_users' && (
        <UsersManagerPanel
          lang={lang}
          actor={user}
          users={users}
          onCreateUser={onCreateUser}
          onUpdateUser={onUpdateUser}
          onUpdateUserRole={onUpdateUserRole}
          onDeleteUser={onDeleteUser}
        />
      )}

      {/* SETTINGS & BANK */}
      {tab === 'settings' && (
        <div className="space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onUpdateSettings(
                {
                  ...settings,
                  whatsappNumber: waInput.trim() || settings.whatsappNumber,
                  supportEmail: emailInput.trim() || settings.supportEmail,
                  address: addressInput.trim() || settings.address,
                  instagramHandle: igInput.trim().replace(/^@/, '') || settings.instagramHandle,
                  paymentDeadlineHours: Math.max(1, Number(deadlineInput) || 24),
                  usdExchangeRate: Math.max(1000, Number(usdRateInput) || DEFAULT_USD_RATE),
                  defaultCommissionRatePercent: Math.max(
                    0,
                    Math.min(50, Number(commissionRateInput) || 5)
                  ),
                },
                'Konfigurasi kontak, komisi, dan aturan pembayaran diperbarui.'
              );
              setSettingsSaved(true);
              setTimeout(() => setSettingsSaved(false), 3000);
            }}
            className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/85 space-y-4"
          >
            <h2 className="text-base font-extrabold text-[#0B2D48]">
              {lang === 'id' ? 'Konfigurasi Platform & Kontak' : 'Platform & Contact Settings'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'id' ? 'Nomor WhatsApp Resmi' : 'Official WhatsApp'}
                </span>
                <input
                  value={waInput}
                  onChange={(e) => setWaInput(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Email Support</span>
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">Instagram Handle</span>
                <input
                  value={igInput}
                  onChange={(e) => setIgInput(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'id' ? 'Batas Waktu Bayar (Jam)' : 'Payment Deadline (Hours)'}
                </span>
                <input
                  type="number"
                  min={1}
                  max={168}
                  value={deadlineInput}
                  onChange={(e) => setDeadlineInput(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm tabular-nums"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'id' ? 'Tarif Komisi Default (%)' : 'Default Commission Rate (%)'}
                </span>
                <input
                  type="number"
                  min={0}
                  max={50}
                  step={0.5}
                  value={commissionRateInput}
                  onChange={(e) => setCommissionRateInput(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm tabular-nums"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'id' ? 'Kurs Dollar (IDR per $1 USD)' : 'USD Exchange Rate (IDR per $1)'}
                </span>
                <input
                  type="number"
                  min={1000}
                  step={100}
                  value={usdRateInput}
                  onChange={(e) => setUsdRateInput(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm tabular-nums"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'id' ? 'Alamat Kantor' : 'Office Address'}
                </span>
                <input
                  value={addressInput}
                  onChange={(e) => setAddressInput(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
                />
              </label>
            </div>
            <div className="flex items-center justify-between gap-2 pt-2">
              <span className="text-xs font-semibold text-emerald-700">
                {settingsSaved ? (lang === 'id' ? 'Pengaturan tersimpan.' : 'Settings saved.') : ''}
              </span>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 h-9 px-5 rounded-xl bg-[#0066CC] hover:bg-[#0052A3] text-white text-xs font-bold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{lang === 'id' ? 'Simpan / Update Pengaturan' : 'Save / Update Settings'}</span>
              </button>
            </div>
          </form>

          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/85">
            <BankAccountsPanel
              lang={lang}
              accounts={settings.bankAccounts}
              onChange={(bankAccounts) =>
                onUpdateSettings(
                  { ...settings, bankAccounts },
                  'Daftar rekening bank pembayaran diperbarui.'
                )
              }
            />
          </div>

          {isSuperAdmin && (
            <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/85 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-sky-50 text-[#0066CC] flex items-center justify-center shrink-0">
                    <Database className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-extrabold text-[#0B2D48]">
                      {lang === 'id' ? 'Database cPanel MySQL' : 'cPanel MySQL Database'}
                    </h2>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                      {lang === 'id'
                        ? 'Semua perubahan CMS, paket tours, harga IDR/USD, jadwal, booking, user, artikel, FAQ, dan pengaturan tersimpan otomatis ke MySQL cPanel saat terhubung.'
                        : 'All CMS updates, tour packages, IDR/USD pricing, schedules, bookings, users, articles, FAQs, and settings auto-save to cPanel MySQL when connected.'}
                    </p>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-extrabold shrink-0 self-start ${
                    mysqlStatus?.state === 'synced'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : mysqlStatus?.state === 'syncing' || mysqlStatus?.state === 'checking'
                      ? 'bg-sky-50 text-[#0066CC] border border-sky-200'
                      : mysqlStatus?.state === 'error'
                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      mysqlStatus?.state === 'synced'
                        ? 'bg-emerald-500'
                        : mysqlStatus?.state === 'syncing' || mysqlStatus?.state === 'checking'
                        ? 'bg-[#0066CC] animate-pulse'
                        : mysqlStatus?.state === 'error'
                        ? 'bg-rose-500'
                        : 'bg-amber-500'
                    }`}
                  />
                  <span>
                    {mysqlStatus?.state === 'synced'
                      ? lang === 'id'
                        ? `Tersambung · Rev #${mysqlStatus.revision}`
                        : `Connected · Rev #${mysqlStatus.revision}`
                      : mysqlStatus?.state === 'syncing'
                      ? lang === 'id'
                        ? 'Menyimpan otomatis...'
                        : 'Auto-saving...'
                      : mysqlStatus?.state === 'checking'
                      ? lang === 'id'
                        ? 'Memeriksa MySQL...'
                        : 'Checking MySQL...'
                      : mysqlStatus?.state === 'error'
                      ? lang === 'id'
                        ? 'Gagal terhubung'
                        : 'Connection error'
                      : lang === 'id'
                      ? 'Siap di-deploy ke cPanel'
                      : 'Ready for cPanel deploy'}
                  </span>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5">
                  <span className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                    {lang === 'id' ? 'Endpoint API' : 'API Endpoint'}
                  </span>
                  <span className="block mt-0.5 font-semibold text-[#0B2D48] break-all">
                    {mysqlStatus?.apiBaseUrl || (lang === 'id' ? 'Otomatis (/api/v1 saat di cPanel)' : 'Auto (/api/v1 on cPanel)')}
                  </span>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5">
                  <span className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                    {lang === 'id' ? 'Sinkronisasi Terakhir' : 'Last Synced'}
                  </span>
                  <span className="block mt-0.5 font-semibold text-[#0B2D48]">
                    {mysqlStatus?.lastSyncedAt
                      ? new Date(mysqlStatus.lastSyncedAt).toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')
                      : lang === 'id'
                      ? 'Menggunakan penyimpanan lokal sementara'
                      : 'Using temporary local cache'}
                  </span>
                </div>
              </div>

              {mysqlStatus?.lastError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                  {mysqlStatus.lastError}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {onCheckMysql && (
                  <button
                    type="button"
                    onClick={onCheckMysql}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[#0B2D48] text-xs font-bold cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{lang === 'id' ? 'Cek Koneksi' : 'Check Connection'}</span>
                  </button>
                )}
                {onPushMysql && (
                  <button
                    type="button"
                    onClick={onPushMysql}
                    disabled={mysqlStatus?.state !== 'synced' && mysqlStatus?.state !== 'syncing'}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#0066CC] hover:bg-[#0052A3] disabled:opacity-45 text-white text-xs font-bold cursor-pointer"
                  >
                    <UploadCloud className="w-3.5 h-3.5" />
                    <span>{lang === 'id' ? 'Simpan ke MySQL' : 'Push to MySQL'}</span>
                  </button>
                )}
                {onPullMysql && (
                  <button
                    type="button"
                    onClick={onPullMysql}
                    disabled={mysqlStatus?.state !== 'synced'}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 disabled:opacity-45 text-[#0066CC] text-xs font-bold cursor-pointer"
                  >
                    <Database className="w-3.5 h-3.5" />
                    <span>{lang === 'id' ? 'Muat dari MySQL' : 'Pull from MySQL'}</span>
                  </button>
                )}
                {onExportSql && (
                  <button
                    type="button"
                    onClick={onExportSql}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold cursor-pointer sm:ml-auto"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{lang === 'id' ? 'Unduh Backup .SQL' : 'Download .SQL Backup'}</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* AUDIT LOG */}
      {tab === 'audit' && (
        <div className="space-y-3">
          {isSuperAdmin && auditLogs.length > 0 && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClearAuditLogs}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{lang === 'id' ? 'Bersihkan Semua Log' : 'Clear All Logs'}</span>
              </button>
            </div>
          )}
          <div className="bg-white rounded-2xl border border-slate-200/85 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-3 px-4 font-bold">{lang === 'id' ? 'Waktu (UTC)' : 'Time (UTC)'}</th>
                  <th className="py-3 px-4 font-bold">{lang === 'id' ? 'Aktor' : 'Actor'}</th>
                  <th className="py-3 px-4 font-bold">{lang === 'id' ? 'Aksi' : 'Action'}</th>
                  <th className="py-3 px-4 font-bold">{lang === 'id' ? 'Referensi' : 'Ref'}</th>
                  <th className="py-3 px-4 font-bold">{lang === 'id' ? 'Detail' : 'Detail'}</th>
                  {isSuperAdmin && (
                    <th className="py-3 px-4 font-bold text-right">{lang === 'id' ? 'Hapus' : 'Delete'}</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={isSuperAdmin ? 6 : 5} className="py-10 text-center text-slate-400">
                      {lang === 'id' ? 'Belum ada catatan aktivitas.' : 'No audit logs.'}
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 tabular-nums whitespace-nowrap text-slate-500">
                        {l.createdAt.slice(0, 19).replace('T', ' ')}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#0B2D48]">{l.actorName}</td>
                      <td className="py-3 px-4 font-mono text-[#0066CC]">{l.action}</td>
                      <td className="py-3 px-4 font-mono">{l.entityRef}</td>
                      <td className="py-3 px-4 text-slate-600">{l.detail}</td>
                      {isSuperAdmin && (
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => onDeleteAuditLog(l.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            aria-label={`Hapus log ${l.action} ${l.entityRef}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Proof Image Lightbox */}
      {previewProofUrl && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#0B2D48]/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="relative max-w-2xl w-full bg-white rounded-2xl p-3">
            <button
              type="button"
              onClick={() => setPreviewProofUrl(null)}
              className="absolute top-5 right-5 w-9 h-9 rounded-full bg-white text-[#0B2D48] flex items-center justify-center shadow"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={previewProofUrl}
              alt="Payment proof"
              className="w-full max-h-[75vh] object-contain rounded-xl"
            />
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
