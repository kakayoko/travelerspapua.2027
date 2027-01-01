import React, { useEffect, useRef, useState } from 'react';
import type {
  AppRoute,
  Article,
  BookingStatus,
  Destination,
  FaqItem,
  Language,
  Operator,
  OperatorStatus,
  PaymentProof,
  PlatformSettings,
  TourPackage,
  TripCategory,
  User,
  UserRole,
} from './types';
import {
  API_BASE_URL,
  attachPaymentProofInStore,
  checkMysqlHealth,
  createAuditLog,
  createBookingInStore,
  enqueueOfflineMutation,
  fetchStoreFromMysql,
  flushMysqlAutoSync,
  flushOfflineQueue,
  getMysqlSyncStatus,
  isMysqlConnected,
  loadStore,
  logoutFromMysql,
  pollMysqlRealtimeSync,
  postPublicBookingToMysql,
  postPublicCancellationToMysql,
  postPublicContactToMysql,
  postPublicPaymentProofToMysql,
  pushStoreToMysql,
  requestCancellationInStore,
  reviewPaymentInStore,
  saveStore,
  subscribeMysqlSyncStatus,
  subscribeRealtimeStoreChanges,
  updateBookingStatusInStore,
  type AppStoreState,
  type MysqlSyncStatusInfo,
} from './services/api';
import { canAccessSuperAdminCMS, canDeleteUser } from './utils/cms';
import { buildSqlBackup } from './utils/mysqlSync';
import { toPublicUser } from './utils/auth';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { DestinationDetailPage, DestinationsListPage } from './components/DestinationsPage';
import { PackageDetailPage, PackagesListPage } from './components/PackagesPage';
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
import { OfflineIndicator, PWAInstallAutoPopup } from './components/PWAComponents';
import { UnderwaterParallaxBg } from './components/UnderwaterParallaxBg';
import { scrollToTopImmediate, useLenisSmoothScroll } from './hooks/useSmoothScroll';
import { usePWAUpdateCheck } from './hooks/usePWA';

const SESSION_KEY = 'travelerspapua_session_v2';

export default function App() {
  useLenisSmoothScroll();
  usePWAUpdateCheck(30000);
  const [store, setStore] = useState<AppStoreState>(() => loadStore());
  const [lang, setLang] = useState<Language>('id');
  const [route, setRoute] = useState<AppRoute>({ page: 'home' });
  const [authOpen, setAuthOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [mysqlStatus, setMysqlStatus] = useState<MysqlSyncStatusInfo>(() => getMysqlSyncStatus());
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? toPublicUser(JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  });

  const storeRef = useRef(store);
  const currentUserRef = useRef(currentUser);

  useEffect(() => {
    storeRef.current = store;
  }, [store]);

  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const unsubscribeMysql = subscribeMysqlSyncStatus(setMysqlStatus);
    const unsubscribeRealtime = subscribeRealtimeStoreChanges((remoteState) => {
      setStore(remoteState);
    });
    let active = true;

    const runRealtimeSync = async (flushQueueFirst = false) => {
      if (!active || !API_BASE_URL) return;
      if (flushQueueFirst) {
        await flushOfflineQueue();
      }
      const preferAdmin = Boolean(
        currentUserRef.current && canAccessSuperAdminCMS(currentUserRef.current.role)
      );
      const synced = await pollMysqlRealtimeSync(storeRef.current, preferAdmin);
      if (active && synced.changed && synced.state) {
        setStore(synced.state);
      }
    };

    const bootstrapMysql = async () => {
      const health = await checkMysqlHealth();
      if (!active || !health?.ok) return;
      await flushOfflineQueue();
      const preferAdmin = Boolean(
        currentUserRef.current && canAccessSuperAdminCMS(currentUserRef.current.role)
      );
      const remote = await fetchStoreFromMysql(loadStore(), preferAdmin);
      if (active && remote?.initialized) {
        setStore(remote.state);
      }
    };
    void bootstrapMysql();

    const syncInterval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void runRealtimeSync(false);
      }
    }, 6000);

    const handleBeforeUnload = () => flushMysqlAutoSync();
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushMysqlAutoSync();
      } else {
        void runRealtimeSync(true);
      }
    };
    const handleFocus = () => {
      void runRealtimeSync(true);
    };
    const handleOnline = () => {
      void runRealtimeSync(true);
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      active = false;
      window.clearInterval(syncInterval);
      unsubscribeMysql();
      unsubscribeRealtime();
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  useEffect(() => {
    const brand = store.settings.platformName;
    if (route.page === 'package-detail') {
      const pkg = store.packages.find((p) => p.slug === route.slug);
      document.title = pkg
        ? `${pkg.title[lang]} – ${brand}`
        : `${brand} – Jelajahi Jejak Tersembunyi Papua Barat Daya`;
    } else if (route.page === 'destination-detail') {
      const dest = store.destinations.find((d) => d.slug === route.slug);
      document.title = dest
        ? `${dest.name}, Papua – Tours & Panduan | ${brand}`
        : `${brand} – Jelajahi Jejak Tersembunyi Papua Barat Daya`;
    } else if (route.page === 'about') {
      document.title =
        lang === 'id'
          ? `Tentang Kami – ${brand} Sorong, Papua Barat Daya`
          : `About Us – ${brand} Sorong, Southwest Papua`;
    } else if (route.page === 'packages') {
      document.title =
        lang === 'id'
          ? `Tours Papua Barat Daya – Group, Underwater, Culture, Trekking & Wildlife | ${brand}`
          : `Southwest Papua Tours – Group, Underwater, Culture, Trekking & Wildlife | ${brand}`;
    } else {
      document.title =
        lang === 'id'
          ? `${brand} – Jelajahi Jejak Tersembunyi Papua Barat Daya`
          : `${brand} – Explore the Hidden Trails of Southwest Papua`;
    }

    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;
    let ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.content = canonicalUrl;
  }, [route, store.settings.platformName, store.packages, store.destinations, lang]);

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
    const safeUser = toPublicUser(user);
    setCurrentUser(safeUser);
    navigate({ page: 'dashboard' });
    showToast(
      lang === 'id'
        ? `Selamat datang, ${safeUser.name}.`
        : `Welcome back, ${safeUser.name}.`
    );

    if (isMysqlConnected() && canAccessSuperAdminCMS(safeUser.role)) {
      void (async () => {
        const remote = await fetchStoreFromMysql(store, true);
        if (remote && !remote.initialized) {
          await pushStoreToMysql(store);
        } else if (remote?.initialized) {
          setStore(remote.state);
        }
      })();
    }
  };

  const handleLogout = () => {
    flushMysqlAutoSync();
    void logoutFromMysql();
    setCurrentUser(null);
    navigate({ page: 'home' });
    showToast(lang === 'id' ? 'Anda telah keluar.' : 'Signed out.');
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
    const bookingSyncPayload = {
      ...payload,
      code: res.booking.code,
      customerId: activeUser.id,
    };
    if (API_BASE_URL) {
      if (isMysqlConnected()) {
        void postPublicBookingToMysql(bookingSyncPayload)
          .then((ok) => {
            if (!ok) {
              enqueueOfflineMutation({ kind: 'booking', payload: bookingSyncPayload });
            } else {
              void pollMysqlRealtimeSync(res.state, false);
            }
          })
          .catch(() => {
            enqueueOfflineMutation({ kind: 'booking', payload: bookingSyncPayload });
          });
      } else {
        enqueueOfflineMutation({ kind: 'booking', payload: bookingSyncPayload });
      }
    }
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
    if (API_BASE_URL) {
      if (isMysqlConnected()) {
        void postPublicPaymentProofToMysql(bookingCode, proof)
          .then((ok) => {
            if (!ok) enqueueOfflineMutation({ kind: 'proof', payload: { bookingCode, proof } });
            else void pollMysqlRealtimeSync(next, false);
          })
          .catch(() => enqueueOfflineMutation({ kind: 'proof', payload: { bookingCode, proof } }));
      } else {
        enqueueOfflineMutation({ kind: 'proof', payload: { bookingCode, proof } });
      }
    }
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
    if (API_BASE_URL) {
      const cancelPayload = { bookingCode, reason, customerEmail: currentUser.email };
      if (isMysqlConnected()) {
        void postPublicCancellationToMysql(bookingCode, reason, currentUser.email)
          .then((ok) => {
            if (!ok) enqueueOfflineMutation({ kind: 'cancel', payload: cancelPayload });
            else void pollMysqlRealtimeSync(next, false);
          })
          .catch(() => enqueueOfflineMutation({ kind: 'cancel', payload: cancelPayload }));
      } else {
        enqueueOfflineMutation({ kind: 'cancel', payload: cancelPayload });
      }
    }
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

  const handleSaveCategory = (cat: TripCategory, isNew: boolean) => {
    if (!currentUser || !canAccessSuperAdminCMS(currentUser.role)) return;
    const nextId = isNew ? Math.max(0, ...store.tripCategories.map((c) => c.id)) + 1 : cat.id;
    const saved: TripCategory = { ...cat, id: nextId };
    const tripCategories = isNew
      ? [...store.tripCategories, saved]
      : store.tripCategories.map((c) => (c.id === saved.id ? saved : c));
    const auditLogs = [
      createAuditLog(
        store.auditLogs,
        currentUser,
        isNew ? 'CREATE_CATEGORY' : 'UPDATE_CATEGORY',
        'category',
        saved.slug,
        `${isNew ? 'Menambahkan' : 'Memperbarui'} kategori trip "${saved.name.id}".`
      ),
      ...store.auditLogs,
    ];
    const next: AppStoreState = { ...store, tripCategories, auditLogs };
    setStore(next);
    saveStore(next);
    showToast(
      lang === 'id'
        ? `Kategori "${saved.name.id}" berhasil disimpan / diperbarui.`
        : `Category "${saved.name.en}" saved / updated.`
    );
  };

  const handleDeleteCategory = (id: number) => {
    if (!currentUser || !canAccessSuperAdminCMS(currentUser.role)) return;
    const target = store.tripCategories.find((c) => c.id === id);
    const tripCategories = store.tripCategories.filter((c) => c.id !== id);
    const auditLogs = [
      createAuditLog(
        store.auditLogs,
        currentUser,
        'DELETE_CATEGORY',
        'category',
        target?.slug ?? String(id),
        `Menghapus kategori trip "${target?.name.id ?? id}".`
      ),
      ...store.auditLogs,
    ];
    const next: AppStoreState = { ...store, tripCategories, auditLogs };
    setStore(next);
    saveStore(next);
    showToast(
      lang === 'id'
        ? `Kategori "${target?.name.id ?? ''}" dihapus.`
        : 'Trip category deleted.'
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
        ? `Destinasi ${saved.name} berhasil disimpan / diperbarui.`
        : `Destination ${saved.name} saved / updated.`
    );
  };

  const handleDeleteDestination = (id: number) => {
    if (!currentUser || !canAccessSuperAdminCMS(currentUser.role)) return;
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

  const handleSaveOperator = (op: Operator, isNew: boolean) => {
    if (!currentUser || !canAccessSuperAdminCMS(currentUser.role)) return;
    const nextId = isNew ? Math.max(0, ...store.operators.map((o) => o.id)) + 1 : op.id;
    const saved: Operator = { ...op, id: nextId };
    const operators = isNew
      ? [saved, ...store.operators]
      : store.operators.map((o) => (o.id === saved.id ? saved : o));
    const auditLogs = [
      createAuditLog(
        store.auditLogs,
        currentUser,
        isNew ? 'CREATE_OPERATOR' : 'UPDATE_OPERATOR',
        'operator',
        saved.slug,
        `${isNew ? 'Menambahkan' : 'Memperbarui'} operator ${saved.name}.`
      ),
      ...store.auditLogs,
    ];
    const next: AppStoreState = { ...store, operators, auditLogs };
    setStore(next);
    saveStore(next);
    showToast(
      lang === 'id'
        ? `Operator ${saved.name} berhasil disimpan / diperbarui.`
        : `Operator ${saved.name} saved / updated.`
    );
  };

  const handleDeleteOperator = (id: number) => {
    if (!currentUser || !canAccessSuperAdminCMS(currentUser.role)) return;
    const target = store.operators.find((o) => o.id === id);
    const operators = store.operators.filter((o) => o.id !== id);
    const auditLogs = [
      createAuditLog(
        store.auditLogs,
        currentUser,
        'DELETE_OPERATOR',
        'operator',
        target?.slug ?? String(id),
        `Menghapus operator ${target?.name ?? id}.`
      ),
      ...store.auditLogs,
    ];
    const next: AppStoreState = { ...store, operators, auditLogs };
    setStore(next);
    saveStore(next);
    showToast(lang === 'id' ? 'Operator dihapus.' : 'Operator deleted.');
  };

  const handleDeleteBooking = (bookingCode: string) => {
    if (!currentUser || !canAccessSuperAdminCMS(currentUser.role)) return;
    const bookings = store.bookings.filter((b) => b.code !== bookingCode);
    const commissions = store.commissions.filter((c) => c.bookingCode !== bookingCode);
    const auditLogs = [
      createAuditLog(
        store.auditLogs,
        currentUser,
        'DELETE_BOOKING',
        'booking',
        bookingCode,
        `Menghapus booking ${bookingCode}.`
      ),
      ...store.auditLogs,
    ];
    const next: AppStoreState = { ...store, bookings, commissions, auditLogs };
    setStore(next);
    saveStore(next);
    showToast(lang === 'id' ? `Booking ${bookingCode} dihapus.` : `Booking ${bookingCode} deleted.`);
  };

  const handleDeleteContactSubmission = (id: number) => {
    if (!currentUser || !canAccessSuperAdminCMS(currentUser.role)) return;
    const contactSubmissions = store.contactSubmissions.filter((c) => c.id !== id);
    const auditLogs = [
      createAuditLog(
        store.auditLogs,
        currentUser,
        'DELETE_INQUIRY',
        'contact',
        String(id),
        'Menghapus pesan kontak masuk.'
      ),
      ...store.auditLogs,
    ];
    const next: AppStoreState = { ...store, contactSubmissions, auditLogs };
    setStore(next);
    saveStore(next);
    showToast(lang === 'id' ? 'Pesan kontak dihapus.' : 'Contact message deleted.');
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

  const handleUpdateUser = (updated: User) => {
    if (!currentUser || !canAccessSuperAdminCMS(currentUser.role)) return;
    const initials = updated.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('') || updated.avatarInitials;
    const saved: User = { ...updated, avatarInitials: initials };
    const users = store.users.map((u) => (u.id === saved.id ? saved : u));
    const auditLogs = [
      createAuditLog(
        store.auditLogs,
        currentUser,
        'UPDATE_USER',
        'user',
        saved.email,
        `Memperbarui data akun ${saved.name} (${saved.role}).`
      ),
      ...store.auditLogs,
    ];
    const next: AppStoreState = { ...store, users, auditLogs };
    setStore(next);
    saveStore(next);
    if (currentUser.id === saved.id) {
      setCurrentUser(toPublicUser(saved));
    }
    showToast(
      lang === 'id' ? `Akun ${saved.name} berhasil diperbarui.` : `User ${saved.name} updated.`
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

  const handleDeleteAuditLog = (id: number) => {
    if (!currentUser || !canAccessSuperAdminCMS(currentUser.role)) return;
    const auditLogs = store.auditLogs.filter((l) => l.id !== id);
    const next: AppStoreState = { ...store, auditLogs };
    setStore(next);
    saveStore(next);
    showToast(lang === 'id' ? 'Log aktivitas dihapus.' : 'Audit log entry deleted.');
  };

  const handleClearAuditLogs = () => {
    if (!currentUser || !canAccessSuperAdminCMS(currentUser.role)) return;
    const next: AppStoreState = { ...store, auditLogs: [] };
    setStore(next);
    saveStore(next);
    showToast(lang === 'id' ? 'Semua log aktivitas dibersihkan.' : 'Audit log cleared.');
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
    if (API_BASE_URL) {
      if (isMysqlConnected()) {
        void postPublicContactToMysql(payload)
          .then((ok) => {
            if (!ok) enqueueOfflineMutation({ kind: 'contact', payload });
            else void pollMysqlRealtimeSync(next, false);
          })
          .catch(() => enqueueOfflineMutation({ kind: 'contact', payload }));
      } else {
        enqueueOfflineMutation({ kind: 'contact', payload });
      }
    }
  };

  const handleCheckMysql = () => {
    void (async () => {
      const health = await checkMysqlHealth();
      showToast(
        health?.ok
          ? lang === 'id'
            ? 'Tersambung ke database MySQL cPanel.'
            : 'Connected to cPanel MySQL database.'
          : lang === 'id'
          ? 'API MySQL cPanel belum terhubung. Pastikan sudah di-deploy di cPanel.'
          : 'cPanel MySQL API is not reachable yet.'
      );
    })();
  };

  const handlePushMysql = () => {
    void (async () => {
      const ok = await pushStoreToMysql(store);
      showToast(
        ok
          ? lang === 'id'
            ? 'Semua data berhasil disimpan ke MySQL cPanel.'
            : 'All data saved to cPanel MySQL.'
          : lang === 'id'
          ? 'Gagal menyimpan ke MySQL. Periksa login admin & koneksi server.'
          : 'Failed to save to MySQL.'
      );
    })();
  };

  const handlePullMysql = () => {
    void (async () => {
      const remote = await fetchStoreFromMysql(
        store,
        Boolean(currentUser && canAccessSuperAdminCMS(currentUser.role))
      );
      if (remote?.initialized) {
        setStore(remote.state);
        showToast(
          lang === 'id'
            ? 'Data terbaru berhasil dimuat dari MySQL cPanel.'
            : 'Latest data loaded from cPanel MySQL.'
        );
      } else {
        showToast(
          lang === 'id'
            ? 'Belum ada data di MySQL cPanel.'
            : 'No data initialized in cPanel MySQL yet.'
        );
      }
    })();
  };

  const handleExportSql = () => {
    const sqlContent = buildSqlBackup(
      store as unknown as Parameters<typeof buildSqlBackup>[0],
      currentUser?.email || 'super_admin'
    );
    const blob = new Blob([sqlContent], { type: 'application/sql;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `travelerspapua-mysql-backup-${new Date().toISOString().slice(0, 10)}.sql`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(
      lang === 'id'
        ? 'Backup database .SQL siap diimpor ke phpMyAdmin cPanel.'
        : 'Database .SQL backup downloaded for phpMyAdmin.'
    );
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
            faqs={store.faqs}
            categories={store.tripCategories}
            settings={store.settings}
            onNavigate={navigate}
            onSubmitContact={handleSubmitContact}
          />
        );
      case 'destinations':
        return (
          <DestinationsListPage
            lang={lang}
            destinations={store.destinations}
            categories={store.tripCategories}
            initialProvinceId={route.provinceId}
            initialOpenMap={route.openMap}
            onNavigate={navigate}
          />
        );
      case 'destination-detail': {
        const dest =
          store.destinations.find((d) => d.slug === route.slug) ?? store.destinations[0];
        if (!dest) {
          return (
            <div className="max-w-lg mx-auto px-4 py-20 text-center text-sm text-slate-500">
              {lang === 'id' ? 'Belum ada destinasi yang tersedia.' : 'No destinations available.'}
            </div>
          );
        }
        return (
          <DestinationDetailPage
            lang={lang}
            destination={dest}
            relatedPackages={store.packages.filter((p) => p.destinationId === dest.id)}
            allDestinations={store.destinations}
            operators={store.operators}
            categories={store.tripCategories}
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
            categories={store.tripCategories}
            usdExchangeRate={store.settings.usdExchangeRate}
            initialTripType={route.tripType}
            initialDestinationSlug={route.destinationSlug}
            initialDate={route.date}
            onNavigate={navigate}
          />
        );
      case 'package-detail': {
        const pkg = store.packages.find((p) => p.slug === route.slug) ?? store.packages[0];
        if (!pkg) {
          return (
            <div className="max-w-lg mx-auto px-4 py-20 text-center text-sm text-slate-500">
              {lang === 'id' ? 'Belum ada paket trip yang tersedia.' : 'No trip packages available.'}
            </div>
          );
        }
        return (
          <PackageDetailPage
            lang={lang}
            pkg={pkg}
            destination={store.destinations.find((d) => d.id === pkg.destinationId)}
            operator={store.operators.find((o) => o.id === pkg.operatorId)}
            allPackages={store.packages}
            allDestinations={store.destinations}
            categories={store.tripCategories}
            settings={store.settings}
            user={currentUser}
            onNavigate={navigate}
            onSubmitBooking={handleSubmitBooking}
          />
        );
      }
      case 'about':
        return <AboutPage lang={lang} settings={store.settings} onNavigate={navigate} />;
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
              tripCategories={store.tripCategories}
              bookings={store.bookings}
              packages={store.packages}
              operators={store.operators}
              commissions={store.commissions}
              articles={store.articles}
              faqs={store.faqs}
              contactSubmissions={store.contactSubmissions}
              auditLogs={store.auditLogs}
              settings={store.settings}
              onReviewPayment={handleReviewPayment}
              onUpdateBookingStatus={handleUpdateBookingStatus}
              onDeleteBooking={handleDeleteBooking}
              onUpdateOperatorStatus={handleUpdateOperatorStatus}
              onSaveOperator={handleSaveOperator}
              onDeleteOperator={handleDeleteOperator}
              onUpdateSettings={handleUpdateSettings}
              onSaveCategory={handleSaveCategory}
              onDeleteCategory={handleDeleteCategory}
              onSaveDestination={handleSaveDestination}
              onDeleteDestination={handleDeleteDestination}
              onSavePackage={handleSavePackage}
              onDeletePackage={handleDeletePackage}
              onSaveArticle={handleSaveArticle}
              onDeleteArticle={handleDeleteArticle}
              onSaveFaq={handleSaveFaq}
              onDeleteFaq={handleDeleteFaq}
              onDeleteContactSubmission={handleDeleteContactSubmission}
              onCreateUser={handleCreateUser}
              onUpdateUser={handleUpdateUser}
              onUpdateUserRole={handleUpdateUserRole}
              onDeleteUser={handleDeleteUser}
              onDeleteAuditLog={handleDeleteAuditLog}
              onClearAuditLogs={handleClearAuditLogs}
              mysqlStatus={mysqlStatus}
              onCheckMysql={handleCheckMysql}
              onPushMysql={handlePushMysql}
              onPullMysql={handlePullMysql}
              onExportSql={handleExportSql}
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
              categories={store.tripCategories}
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
    <div className="relative isolate min-h-screen flex flex-col text-[#0B2D48]">
      <UnderwaterParallaxBg />

      <Header
        route={route}
        lang={lang}
        user={currentUser}
        settings={store.settings}
        onNavigate={navigate}
        onToggleLang={handleToggleLang}
        onOpenAuth={() => setAuthOpen(true)}
      />

      <main className="flex-1">
        {route.page === 'home' ? (
          renderPage()
        ) : (
          <div className="bg-[#F5FAFF]/92 backdrop-blur-[2px] min-h-[calc(100vh-140px)]">
            {renderPage()}
          </div>
        )}
      </main>

      <Footer
        lang={lang}
        settings={store.settings}
        onNavigate={navigate}
      />

      <FloatingPillDock
        lang={lang}
        settings={store.settings}
        hasStickyBookingBar={
          route.page === 'package-detail' ||
          route.page === 'destination-detail'
        }
      />

      <MobileBottomTabBar
        route={route}
        lang={lang}
        user={currentUser}
        onNavigate={navigate}
        onOpenAuth={() => setAuthOpen(true)}
      />

      <PWAInstallAutoPopup lang={lang} delayMs={10000} durationMs={3000} />

      <OfflineIndicator lang={lang} />

      {authOpen && (
        <AuthModal
          lang={lang}
          users={store.users}
          settings={store.settings}
          onClose={() => setAuthOpen(false)}
          onLogin={handleLogin}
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
