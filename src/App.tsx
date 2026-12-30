import React, { useEffect, useState } from 'react';
import type {
  AppRoute,
  Article,
  BookingStatus,
  Destination,
  FaqItem,
  Language,
  OperatorStatus,
  PaymentProof,
  PlatformSettings,
  TourPackage,
  User,
  UserRole,
} from './types';
import {
  attachPaymentProofInStore,
  createAuditLog,
  createBookingInStore,
  loadStore,
  requestCancellationInStore,
  reviewPaymentInStore,
  saveStore,
  updateBookingStatusInStore,
  type AppStoreState,
} from './services/api';
import { canAccessSuperAdminCMS, canDeleteUser } from './utils/cms';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { DestinationDetailPage, DestinationsListPage } from './components/DestinationsPage';
import { PackageDetailPage, PackagesListPage } from './components/PackagesPage';
import { SpeedboatPage } from './components/SpeedboatPage';
import {
  AboutPage,
  BlogPage,
  ContactPage,
  FaqPage,
  PoliciesPage,
} from './components/InfoPages';
import { AuthModal } from './components/AuthModal';
import { CustomerDashboard } from './components/CustomerDashboard';
import { OperatorDashboard } from './components/OperatorDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { MobileBottomTabBar } from './components/MobileBottomTabBar';
import { FloatingPillDock } from './components/FloatingPillDock';
import { OfflineIndicator } from './components/PWAComponents';
import { scrollToTopImmediate, useLenisSmoothScroll } from './hooks/useSmoothScroll';

const SESSION_KEY = 'travelerspapua_demo_user_v1';

export default function App() {
  useLenisSmoothScroll();
  const [store, setStore] = useState<AppStoreState>(() => loadStore());
  const [lang, setLang] = useState<Language>('id');
  const [route, setRoute] = useState<AppRoute>({ page: 'home' });
  const [authOpen, setAuthOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    document.title =
      lang === 'id'
        ? `${store.settings.platformName} — Jelajahi Surga Timur Indonesia`
        : `${store.settings.platformName} — Explore Eastern Indonesia's Paradise`;
  }, [store.settings.platformName, lang]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(currentUser));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  }, [currentUser]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3600);
  };

  const navigate = (next: AppRoute) => {
    setRoute(next);
    scrollToTopImmediate();
  };

  const handleToggleLang = () => {
    setLang((prev) => (prev === 'id' ? 'en' : 'id'));
  };

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    showToast(
      lang === 'id'
        ? `Masuk sebagai ${user.name} (${user.role}).`
        : `Signed in as ${user.name} (${user.role}).`
    );
  };

  const handleLogout = () => {
    setCurrentUser(null);
    navigate({ page: 'home' });
    showToast(lang === 'id' ? 'Anda telah keluar.' : 'Signed out.');
  };

  const handleRegisterCustomer = (payload: { name: string; email: string; phone: string }) => {
    const newUser: User = {
      id: Math.max(100, ...store.users.map((u) => u.id)) + 1,
      name: payload.name,
      email: payload.email,
      phone: payload.phone,
      role: 'customer',
      avatarInitials: payload.name
        .split(' ')
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() || '')
        .join(''),
      createdAt: new Date().toISOString(),
    };
    const nextStore = { ...store, users: [...store.users, newUser] };
    setStore(nextStore);
    saveStore(nextStore);
    setCurrentUser(newUser);
    showToast(lang === 'id' ? 'Akun pelanggan dibuat!' : 'Customer account created!');
  };

  const handleSubmitBooking = (payload: {
    packageId: number;
    scheduleId: number;
    guests: number;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    notes: string;
    acceptedTerms: boolean;
  }) => {
    let activeUser = currentUser;
    if (!activeUser) {
      // Automatically create a local customer session matching the booking form
      activeUser = {
        id: Math.max(100, ...store.users.map((u) => u.id)) + 1,
        name: payload.customerName,
        email: payload.customerEmail,
        phone: payload.customerPhone,
        role: 'customer',
        avatarInitials: payload.customerName.slice(0, 2).toUpperCase(),
        createdAt: new Date().toISOString(),
      };
      setCurrentUser(activeUser);
    }

    const res = createBookingInStore(store, {
      ...payload,
      customerId: activeUser.id,
    });
    if (!res.ok) {
      return { ok: false, error: res.error };
    }
    setStore(res.state);
    showToast(
      lang === 'id'
        ? `Booking ${res.booking.code} berhasil dibuat! Silakan unggah bukti transfer.`
        : `Booking ${res.booking.code} created! Please upload your payment proof.`
    );
    return { ok: true, bookingCode: res.booking.code };
  };

  const handleUploadProof = (
    bookingCode: string,
    proof: Omit<PaymentProof, 'id' | 'bookingCode' | 'uploadedAt'>
  ) => {
    const next = attachPaymentProofInStore(
      store,
      bookingCode,
      proof,
      currentUser?.name ?? 'Pelanggan'
    );
    setStore(next);
    showToast(
      lang === 'id'
        ? `Bukti transfer untuk ${bookingCode} berhasil diunggah.`
        : `Payment proof uploaded for ${bookingCode}.`
    );
  };

  const handleRequestCancel = (bookingCode: string, reason: string) => {
    if (!currentUser) return;
    const next = requestCancellationInStore(store, bookingCode, reason, currentUser);
    setStore(next);
    showToast(
      lang === 'id'
        ? `Pengajuan pembatalan ${bookingCode} diterima.`
        : `Cancellation request submitted for ${bookingCode}.`
    );
  };

  const handleReviewPayment = (
    bookingCode: string,
    decision: 'approve' | 'reject',
    note: string
  ) => {
    if (!currentUser) return;
    const next = reviewPaymentInStore(store, bookingCode, decision, note, currentUser);
    setStore(next);
    showToast(
      lang === 'id'
        ? `Pembayaran ${bookingCode} ${decision === 'approve' ? 'disetujui' : 'ditolak'}.`
        : `Payment ${bookingCode} ${decision === 'approve' ? 'approved' : 'rejected'}.`
    );
  };

  const handleUpdateBookingStatus = (
    bookingCode: string,
    status: BookingStatus,
    note?: string
  ) => {
    if (!currentUser) return;
    const next = updateBookingStatusInStore(store, bookingCode, status, currentUser, note);
    setStore(next);
    showToast(
      lang === 'id'
        ? `Status ${bookingCode} diperbarui.`
        : `Status for ${bookingCode} updated.`
    );
  };

  const handleUpdateOperatorStatus = (operatorId: number, status: OperatorStatus) => {
    const now = new Date().toISOString();
    const target = store.operators.find((o) => o.id === operatorId);
    const next: AppStoreState = {
      ...store,
      operators: store.operators.map((o) =>
        o.id === operatorId ? { ...o, status, verified: status === 'approved' } : o
      ),
      auditLogs: [
        {
          id: Math.max(0, ...store.auditLogs.map((l) => l.id)) + 1,
          actorName: currentUser?.name ?? 'Admin',
          actorRole: currentUser?.role ?? 'admin',
          action: status === 'approved' ? 'APPROVE_OPERATOR' : 'UPDATE_OPERATOR_STATUS',
          entityType: 'operator',
          entityRef: target?.slug ?? String(operatorId),
          detail: `Status operator diubah menjadi ${status}.`,
          createdAt: now,
        },
        ...store.auditLogs,
      ],
    };
    setStore(next);
    saveStore(next);
    showToast(
      lang === 'id'
        ? `Status operator ${target?.name ?? ''} diperbarui.`
        : `Operator status updated.`
    );
  };

  const handleCreatePackage = (pkgInput: Omit<TourPackage, 'id' | 'slug'>) => {
    const newId = Math.max(0, ...store.packages.map((p) => p.id)) + 1;
    const slug = `${pkgInput.title.id.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${newId}`;
    const newPkg: TourPackage = {
      ...pkgInput,
      id: newId,
      slug,
      schedules: pkgInput.schedules.map((s) => ({ ...s, packageId: newId })),
    };
    const next: AppStoreState = {
      ...store,
      packages: [newPkg, ...store.packages],
      operators: store.operators.map((o) =>
        o.id === pkgInput.operatorId
          ? { ...o, activePackageCount: o.activePackageCount + 1 }
          : o
      ),
    };
    setStore(next);
    saveStore(next);
    showToast(lang === 'id' ? 'Paket wisata baru ditambahkan!' : 'New package created!');
  };

  const handleUpdateSettings = (nextSettings: PlatformSettings, logDetail?: string) => {
    const auditLogs =
      currentUser && logDetail
        ? [
            createAuditLog(
              store.auditLogs,
              currentUser,
              'UPDATE_SETTINGS',
              'cms',
              nextSettings.platformName,
              logDetail
            ),
            ...store.auditLogs,
          ]
        : store.auditLogs;
    const next: AppStoreState = {
      ...store,
      settings: nextSettings,
      auditLogs,
    };
    setStore(next);
    saveStore(next);
    showToast(
      lang === 'id'
        ? 'Perubahan website disimpan & langsung diterapkan!'
        : 'Website changes saved & applied live!'
    );
  };

  const handleSaveDestination = (dest: Destination, isNew: boolean) => {
    if (!currentUser || !canAccessSuperAdminCMS(currentUser.role)) return;
    const nextId = isNew ? Math.max(0, ...store.destinations.map((d) => d.id)) + 1 : dest.id;
    const saved: Destination = { ...dest, id: nextId };
    const destinations = isNew
      ? [saved, ...store.destinations]
      : store.destinations.map((d) => (d.id === saved.id ? saved : d));
    const auditLogs = [
      createAuditLog(
        store.auditLogs,
        currentUser,
        isNew ? 'CREATE_DESTINATION' : 'UPDATE_DESTINATION',
        'destination',
        saved.slug,
        `${isNew ? 'Menambahkan' : 'Memperbarui'} destinasi ${saved.name}.`
      ),
      ...store.auditLogs,
    ];
    const next: AppStoreState = { ...store, destinations, auditLogs };
    setStore(next);
    saveStore(next);
    showToast(
      lang === 'id'
        ? `Destinasi ${saved.name} berhasil disimpan.`
        : `Destination ${saved.name} saved.`
    );
  };

  const handleDeleteDestination = (id: number) => {
    if (!currentUser || !canAccessSuperAdminCMS(currentUser.role)) return;
    if (store.destinations.length <= 1) {
      showToast(
        lang === 'id'
          ? 'Minimal satu destinasi harus tetap tersedia.'
          : 'At least one destination must remain.'
      );
      return;
    }
    const target = store.destinations.find((d) => d.id === id);
    const destinations = store.destinations.filter((d) => d.id !== id);
    const auditLogs = [
      createAuditLog(
        store.auditLogs,
        currentUser,
        'DELETE_DESTINATION',
        'destination',
        target?.slug ?? String(id),
        `Menghapus destinasi ${target?.name ?? id}.`
      ),
      ...store.auditLogs,
    ];
    const next: AppStoreState = { ...store, destinations, auditLogs };
    setStore(next);
    saveStore(next);
    showToast(
      lang === 'id'
        ? `Destinasi ${target?.name ?? ''} dihapus.`
        : `Destination deleted.`
    );
  };

  const handleSavePackage = (pkg: TourPackage, isNew: boolean) => {
    if (!currentUser || !canAccessSuperAdminCMS(currentUser.role)) return;
    const nextId = isNew ? Math.max(0, ...store.packages.map((p) => p.id)) + 1 : pkg.id;
    const saved: TourPackage = {
      ...pkg,
      id: nextId,
      schedules: pkg.schedules.map((s) => ({ ...s, packageId: nextId })),
    };
    const packages = isNew
      ? [saved, ...store.packages]
      : store.packages.map((p) => (p.id === saved.id ? saved : p));
    const operators = isNew
      ? store.operators.map((o) =>
          o.id === saved.operatorId ? { ...o, activePackageCount: o.activePackageCount + 1 } : o
        )
      : store.operators;
    const auditLogs = [
      createAuditLog(
        store.auditLogs,
        currentUser,
        isNew ? 'CREATE_PACKAGE' : 'UPDATE_PACKAGE',
        'package',
        saved.slug,
        `${isNew ? 'Menambahkan' : 'Memperbarui'} paket ${saved.title.id}.`
      ),
      ...store.auditLogs,
    ];
    const next: AppStoreState = { ...store, packages, operators, auditLogs };
    setStore(next);
    saveStore(next);
    showToast(
      lang === 'id'
        ? `Paket "${saved.title.id}" berhasil disimpan.`
        : `Package "${saved.title.en}" saved.`
    );
  };

  const handleDeletePackage = (id: number) => {
    if (!currentUser || !canAccessSuperAdminCMS(currentUser.role)) return;
    if (store.packages.length <= 1) {
      showToast(
        lang === 'id'
          ? 'Minimal satu paket trip harus tetap tersedia.'
          : 'At least one trip package must remain.'
      );
      return;
    }
    const target = store.packages.find((p) => p.id === id);
    const packages = store.packages.filter((p) => p.id !== id);
    const operators = target
      ? store.operators.map((o) =>
          o.id === target.operatorId
            ? { ...o, activePackageCount: Math.max(0, o.activePackageCount - 1) }
            : o
        )
      : store.operators;
    const auditLogs = [
      createAuditLog(
        store.auditLogs,
        currentUser,
        'DELETE_PACKAGE',
        'package',
        target?.slug ?? String(id),
        `Menghapus paket ${target?.title.id ?? id}.`
      ),
      ...store.auditLogs,
    ];
    const next: AppStoreState = { ...store, packages, operators, auditLogs };
    setStore(next);
    saveStore(next);
    showToast(lang === 'id' ? 'Paket trip dihapus.' : 'Trip package deleted.');
  };

  const handleSaveArticle = (article: Article, isNew: boolean) => {
    if (!currentUser || !canAccessSuperAdminCMS(currentUser.role)) return;
    const nextId = isNew ? Math.max(0, ...store.articles.map((a) => a.id)) + 1 : article.id;
    const saved: Article = { ...article, id: nextId };
    const articles = isNew
      ? [saved, ...store.articles]
      : store.articles.map((a) => (a.id === saved.id ? saved : a));
    const auditLogs = [
      createAuditLog(
        store.auditLogs,
        currentUser,
        isNew ? 'CREATE_ARTICLE' : 'UPDATE_ARTICLE',
        'article',
        saved.slug,
        `${isNew ? 'Menambahkan' : 'Memperbarui'} artikel ${saved.title.id}.`
      ),
      ...store.auditLogs,
    ];
    const next: AppStoreState = { ...store, articles, auditLogs };
    setStore(next);
    saveStore(next);
    showToast(lang === 'id' ? 'Artikel berhasil disimpan.' : 'Article saved.');
  };

  const handleDeleteArticle = (id: number) => {
    if (!currentUser || !canAccessSuperAdminCMS(currentUser.role)) return;
    const target = store.articles.find((a) => a.id === id);
    const articles = store.articles.filter((a) => a.id !== id);
    const auditLogs = [
      createAuditLog(
        store.auditLogs,
        currentUser,
        'DELETE_ARTICLE',
        'article',
        target?.slug ?? String(id),
        `Menghapus artikel ${target?.title.id ?? id}.`
      ),
      ...store.auditLogs,
    ];
    const next: AppStoreState = { ...store, articles, auditLogs };
    setStore(next);
    saveStore(next);
    showToast(lang === 'id' ? 'Artikel dihapus.' : 'Article deleted.');
  };

  const handleSaveFaq = (faq: FaqItem, isNew: boolean) => {
    if (!currentUser || !canAccessSuperAdminCMS(currentUser.role)) return;
    const nextId = isNew ? Math.max(0, ...store.faqs.map((f) => f.id)) + 1 : faq.id;
    const saved: FaqItem = { ...faq, id: nextId };
    const faqs = isNew
      ? [...store.faqs, saved]
      : store.faqs.map((f) => (f.id === saved.id ? saved : f));
    const auditLogs = [
      createAuditLog(
        store.auditLogs,
        currentUser,
        isNew ? 'CREATE_FAQ' : 'UPDATE_FAQ',
        'faq',
        String(saved.id),
        `${isNew ? 'Menambahkan' : 'Memperbarui'} FAQ "${saved.question.id}".`
      ),
      ...store.auditLogs,
    ];
    const next: AppStoreState = { ...store, faqs, auditLogs };
    setStore(next);
    saveStore(next);
    showToast(lang === 'id' ? 'FAQ berhasil disimpan.' : 'FAQ saved.');
  };

  const handleDeleteFaq = (id: number) => {
    if (!currentUser || !canAccessSuperAdminCMS(currentUser.role)) return;
    const target = store.faqs.find((f) => f.id === id);
    const faqs = store.faqs.filter((f) => f.id !== id);
    const auditLogs = [
      createAuditLog(
        store.auditLogs,
        currentUser,
        'DELETE_FAQ',
        'faq',
        String(id),
        `Menghapus FAQ "${target?.question.id ?? id}".`
      ),
      ...store.auditLogs,
    ];
    const next: AppStoreState = { ...store, faqs, auditLogs };
    setStore(next);
    saveStore(next);
    showToast(lang === 'id' ? 'FAQ dihapus.' : 'FAQ deleted.');
  };

  const handleCreateUser = (payload: Omit<User, 'id' | 'createdAt' | 'avatarInitials'>) => {
    if (!currentUser || !canAccessSuperAdminCMS(currentUser.role)) return;
    const initials = payload.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('') || 'U';
    const newUser: User = {
      ...payload,
      id: Math.max(100, ...store.users.map((u) => u.id)) + 1,
      avatarInitials: initials,
      createdAt: new Date().toISOString(),
    };
    const auditLogs = [
      createAuditLog(
        store.auditLogs,
        currentUser,
        'CREATE_USER',
        'user',
        newUser.email,
        `Menambahkan akun ${newUser.name} (${newUser.role}).`
      ),
      ...store.auditLogs,
    ];
    const next: AppStoreState = { ...store, users: [newUser, ...store.users], auditLogs };
    setStore(next);
    saveStore(next);
    showToast(
      lang === 'id' ? `Akun ${newUser.name} ditambahkan.` : `User ${newUser.name} created.`
    );
  };

  const handleUpdateUserRole = (userId: number, role: UserRole) => {
    if (!currentUser || !canAccessSuperAdminCMS(currentUser.role)) return;
    const target = store.users.find((u) => u.id === userId);
    if (!target) return;
    const users = store.users.map((u) => (u.id === userId ? { ...u, role } : u));
    const auditLogs = [
      createAuditLog(
        store.auditLogs,
        currentUser,
        'UPDATE_USER_ROLE',
        'user',
        target.email,
        `Mengubah role ${target.name} dari ${target.role} menjadi ${role}.`
      ),
      ...store.auditLogs,
    ];
    const next: AppStoreState = { ...store, users, auditLogs };
    setStore(next);
    saveStore(next);
    if (currentUser.id === userId) {
      setCurrentUser({ ...currentUser, role });
    }
    showToast(
      lang === 'id'
        ? `Role ${target.name} diperbarui ke ${role}.`
        : `Role updated to ${role}.`
    );
  };

  const handleDeleteUser = (userId: number) => {
    if (!currentUser || !canAccessSuperAdminCMS(currentUser.role)) return;
    const target = store.users.find((u) => u.id === userId);
    if (!target || !canDeleteUser(currentUser, target, store.users)) {
      showToast(
        lang === 'id'
          ? 'Akun ini tidak dapat dihapus.'
          : 'This account cannot be deleted.'
      );
      return;
    }
    const users = store.users.filter((u) => u.id !== userId);
    const auditLogs = [
      createAuditLog(
        store.auditLogs,
        currentUser,
        'DELETE_USER',
        'user',
        target.email,
        `Menghapus akun ${target.name} (${target.role}).`
      ),
      ...store.auditLogs,
    ];
    const next: AppStoreState = { ...store, users, auditLogs };
    setStore(next);
    saveStore(next);
    showToast(lang === 'id' ? `Akun ${target.name} dihapus.` : 'User deleted.');
  };

  const handleUpdateProfile = (payload: { name: string; phone: string }) => {
    if (!currentUser) return;
    const updatedUser = { ...currentUser, name: payload.name, phone: payload.phone };
    setCurrentUser(updatedUser);
    const next = {
      ...store,
      users: store.users.map((u) => (u.id === currentUser.id ? updatedUser : u)),
    };
    setStore(next);
    saveStore(next);
  };

  const handleSubmitContact = (payload: {
    name: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
  }) => {
    const next = {
      ...store,
      contactSubmissions: [
        {
          id: Date.now(),
          ...payload,
          createdAt: new Date().toISOString(),
        },
        ...store.contactSubmissions,
      ],
    };
    setStore(next);
    saveStore(next);
  };

  const renderPage = () => {
    switch (route.page) {
      case 'home':
        return (
          <HomePage
            lang={lang}
            destinations={store.destinations}
            packages={store.packages}
            operators={store.operators}
            articles={store.articles}
            settings={store.settings}
            onNavigate={navigate}
          />
        );
      case 'destinations':
        return (
          <DestinationsListPage
            lang={lang}
            destinations={store.destinations}
            initialProvinceId={route.provinceId}
            initialOpenMap={route.openMap}
            onNavigate={navigate}
          />
        );
      case 'destination-detail': {
        const dest =
          store.destinations.find((d) => d.slug === route.slug) ?? store.destinations[0];
        return (
          <DestinationDetailPage
            lang={lang}
            destination={dest}
            relatedPackages={store.packages.filter((p) => p.destinationId === dest.id)}
            allDestinations={store.destinations}
            operators={store.operators}
            settings={store.settings}
            onNavigate={navigate}
          />
        );
      }
      case 'packages':
        return (
          <PackagesListPage
            lang={lang}
            packages={store.packages}
            destinations={store.destinations}
            operators={store.operators}
            initialTripType={route.tripType}
            initialDestinationSlug={route.destinationSlug}
            initialDate={route.date}
            onNavigate={navigate}
          />
        );
      case 'package-detail': {
        const pkg = store.packages.find((p) => p.slug === route.slug) ?? store.packages[0];
        return (
          <PackageDetailPage
            lang={lang}
            pkg={pkg}
            destination={store.destinations.find((d) => d.id === pkg.destinationId)}
            operator={store.operators.find((o) => o.id === pkg.operatorId)}
            allPackages={store.packages}
            allDestinations={store.destinations}
            settings={store.settings}
            user={currentUser}
            onNavigate={navigate}
            onSubmitBooking={handleSubmitBooking}
          />
        );
      }
      case 'speedboat':
        return (
          <SpeedboatPage lang={lang} settings={store.settings} onNavigate={navigate} />
        );
      case 'about':
        return <AboutPage lang={lang} />;
      case 'blog':
        return <BlogPage lang={lang} articles={store.articles} initialSlug={route.slug} />;
      case 'faq':
        return <FaqPage lang={lang} faqs={store.faqs} />;
      case 'contact':
        return (
          <ContactPage
            lang={lang}
            settings={store.settings}
            onSubmitContact={handleSubmitContact}
          />
        );
      case 'policies':
        return (
          <PoliciesPage lang={lang} initialTab={route.tab} settings={store.settings} />
        );
      case 'dashboard': {
        if (!currentUser) {
          return (
            <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
              <h1 className="text-2xl font-extrabold text-[#0B2D48]">
                {lang === 'id' ? 'Masuk Diperlukan' : 'Sign In Required'}
              </h1>
              <p className="text-sm text-slate-600">
                {lang === 'id'
                  ? 'Silakan masuk atau pilih akun demo untuk mengakses dashboard.'
                  : 'Please sign in or choose a demo role to access the dashboard.'}
              </p>
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="px-6 py-2.5 rounded-full bg-[#0066CC] text-white text-sm font-bold cursor-pointer"
              >
                {lang === 'id' ? 'Masuk / Portal' : 'Sign In / Portal'}
              </button>
            </div>
          );
        }
        if (currentUser.role === 'admin' || currentUser.role === 'super_admin') {
          return (
            <AdminDashboard
              lang={lang}
              user={currentUser}
              users={store.users}
              destinations={store.destinations}
              bookings={store.bookings}
              packages={store.packages}
              operators={store.operators}
              commissions={store.commissions}
              articles={store.articles}
              faqs={store.faqs}
              auditLogs={store.auditLogs}
              settings={store.settings}
              onReviewPayment={handleReviewPayment}
              onUpdateBookingStatus={handleUpdateBookingStatus}
              onUpdateOperatorStatus={handleUpdateOperatorStatus}
              onUpdateSettings={handleUpdateSettings}
              onSaveDestination={handleSaveDestination}
              onDeleteDestination={handleDeleteDestination}
              onSavePackage={handleSavePackage}
              onDeletePackage={handleDeletePackage}
              onSaveArticle={handleSaveArticle}
              onDeleteArticle={handleDeleteArticle}
              onSaveFaq={handleSaveFaq}
              onDeleteFaq={handleDeleteFaq}
              onCreateUser={handleCreateUser}
              onUpdateUserRole={handleUpdateUserRole}
              onDeleteUser={handleDeleteUser}
              onViewSite={() => navigate({ page: 'home' })}
              onLogout={handleLogout}
            />
          );
        }
        if (currentUser.role === 'operator') {
          return (
            <OperatorDashboard
              lang={lang}
              user={currentUser}
              operator={store.operators.find((o) => o.id === currentUser.operatorId)}
              packages={store.packages}
              destinations={store.destinations}
              bookings={store.bookings}
              commissions={store.commissions}
              settings={store.settings}
              onCreatePackage={handleCreatePackage}
              onUpdateBookingStatus={handleUpdateBookingStatus}
              onViewSite={() => navigate({ page: 'home' })}
              onLogout={handleLogout}
            />
          );
        }
        return (
          <CustomerDashboard
            lang={lang}
            user={currentUser}
            bookings={store.bookings}
            packages={store.packages}
            settings={store.settings}
            highlightBookingCode={route.bookingCode}
            onUploadProof={handleUploadProof}
            onRequestCancel={handleRequestCancel}
            onUpdateProfile={handleUpdateProfile}
            onViewSite={() => navigate({ page: 'home' })}
            onLogout={handleLogout}
          />
        );
      }
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5FAFF] text-[#0B2D48]">
      <Header
        route={route}
        lang={lang}
        user={currentUser}
        settings={store.settings}
        onNavigate={navigate}
        onToggleLang={handleToggleLang}
        onOpenAuth={() => setAuthOpen(true)}
      />

      <main className="flex-1">{renderPage()}</main>

      <Footer
        lang={lang}
        settings={store.settings}
        onNavigate={navigate}
      />

      <FloatingPillDock
        route={route}
        lang={lang}
        user={currentUser}
        settings={store.settings}
        hasStickyBookingBar={
          route.page === 'package-detail' ||
          route.page === 'destination-detail' ||
          route.page === 'speedboat'
        }
        onNavigate={navigate}
        onOpenAuth={() => setAuthOpen(true)}
      />

      <MobileBottomTabBar
        route={route}
        lang={lang}
        user={currentUser}
        onNavigate={navigate}
        onOpenAuth={() => setAuthOpen(true)}
      />

      <OfflineIndicator lang={lang} />

      {authOpen && (
        <AuthModal
          lang={lang}
          demoUsers={store.users.slice(0, 4)}
          onClose={() => setAuthOpen(false)}
          onLogin={handleLogin}
          onRegisterCustomer={handleRegisterCustomer}
        />
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-[76px] lg:bottom-5 left-1/2 -translate-x-1/2 lg:left-auto lg:translate-x-0 lg:right-5 z-50 bg-[#0B2D48] text-white px-5 py-3 rounded-2xl shadow-xl text-sm font-semibold max-w-[90vw] sm:max-w-sm"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
