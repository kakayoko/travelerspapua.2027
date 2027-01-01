import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Globe,
  Heart,
  Images,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import type {
  AppRoute,
  Destination,
  Language,
  Operator,
  PlatformSettings,
  TourPackage,
  TripCategory,
  User,
} from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import {
  buildWhatsAppUrl,
  calculateBookingTotal,
  DEFAULT_USD_RATE,
  formatDualPrice,
  formatRupiah,
  getRemainingQuota,
  validateQuota,
} from '../utils/booking';
import { getCategoryLabel } from '../utils/cms';
import {
  formatShortDate,
  getEnrichedTourDetails,
  getGoogleMapsLink,
} from '../utils/packageDetails';
import { ResilientImage } from './Icons';

const WISHLIST_KEY = 'travelerspapua_wishlist_v1';

export interface PackageDetailViewProps {
  lang: Language;
  pkg: TourPackage;
  destination?: Destination;
  operator?: Operator;
  allPackages: TourPackage[];
  allDestinations: Destination[];
  categories?: TripCategory[];
  settings: PlatformSettings;
  user: User | null;
  onNavigate: (route: AppRoute) => void;
  onSubmitBooking: (payload: {
    packageId: number;
    scheduleId: number;
    guests: number;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    notes: string;
    acceptedTerms: boolean;
  }) => { ok: boolean; error?: string; bookingCode?: string };
}

export function PackageDetailView({
  lang,
  pkg,
  destination,
  operator,
  allPackages,
  allDestinations,
  categories = [],
  settings,
  user,
  onNavigate,
  onSubmitBooking,
}: PackageDetailViewProps) {
  const t = TRANSLATIONS[lang];
  const bookingFormRef = useRef<HTMLDivElement | null>(null);

  const enriched = useMemo(
    () => getEnrichedTourDetails(pkg, destination),
    [pkg, destination]
  );

  const [selectedScheduleId, setSelectedScheduleId] = useState<number>(
    pkg.schedules[0]?.id ?? 0
  );
  const [guests, setGuests] = useState<number>(Math.max(1, pkg.minGuests));
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [customerName, setCustomerName] = useState(user?.name ?? '');
  const [customerEmail, setCustomerEmail] = useState(user?.email ?? '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone ?? '');
  const [notes, setNotes] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [formError, setFormError] = useState('');

  // UI interactive states matching reference page
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [overviewExpanded, setOverviewExpanded] = useState(false);
  const [openDays, setOpenDays] = useState<Record<number, boolean>>(() => ({
    [pkg.itinerary[0]?.day ?? 1]: true,
  }));
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [showAllTerms, setShowAllTerms] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [enquiryName, setEnquiryName] = useState('');
  const [enquiryMsg, setEnquiryMsg] = useState('');

  const [wishlisted, setWishlisted] = useState<boolean>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(WISHLIST_KEY) || '[]') as string[];
      return saved.includes(pkg.slug);
    } catch {
      return false;
    }
  });

  // Reset state when switching to a Similar Tour
  useEffect(() => {
    setSelectedScheduleId(pkg.schedules[0]?.id ?? 0);
    setGuests(Math.max(1, pkg.minGuests));
    setSelectedAddons([]);
    setOpenDays({ [pkg.itinerary[0]?.day ?? 1]: true });
    setLightboxIdx(null);
    setOverviewExpanded(false);
    setShowAllTerms(false);
    setOpenFaqIdx(0);
    try {
      const saved = JSON.parse(localStorage.getItem(WISHLIST_KEY) || '[]') as string[];
      setWishlisted(saved.includes(pkg.slug));
    } catch {
      setWishlisted(false);
    }
  }, [pkg.id, pkg.slug, pkg.minGuests, pkg.schedules, pkg.itinerary]);

  const toggleWishlist = () => {
    setWishlisted((prev) => {
      const next = !prev;
      try {
        const saved = JSON.parse(localStorage.getItem(WISHLIST_KEY) || '[]') as string[];
        const updated = next
          ? Array.from(new Set([...saved, pkg.slug]))
          : saved.filter((s) => s !== pkg.slug);
        localStorage.setItem(WISHLIST_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage quota issues
      }
      return next;
    });
  };

  const handleShare = () => {
    const shareUrl = window.location.href;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareUrl).catch(() => {});
    }
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 2200);
  };

  const selectedSchedule =
    pkg.schedules.find((s) => s.id === selectedScheduleId) ?? pkg.schedules[0];
  const pricePerPax = selectedSchedule?.priceOverride ?? pkg.pricePerPax;
  const pricing = calculateBookingTotal({
    pricePerPax,
    guests,
    serviceFeePerPax: pkg.serviceFeePerPax,
    discountPerPax: pkg.discountPerPax,
  });

  const addonsTotal = selectedAddons.reduce((sum, id) => {
    const addon = enriched.addons.find((a) => a.id === id);
    return sum + (addon ? addon.pricePerPax * guests : 0);
  }, 0);
  const displayGrandTotal = pricing.grandTotal + addonsTotal;
  const usdRate = settings.usdExchangeRate || DEFAULT_USD_RATE;
  const customNetUsd =
    !selectedSchedule?.priceOverride && pkg.priceUsdOverride && pkg.priceUsdOverride > 0
      ? pkg.priceUsdOverride
      : undefined;
  const netDualPrice = formatDualPrice(
    pricePerPax - pkg.discountPerPax,
    lang,
    usdRate,
    customNetUsd
  );
  const grandTotalDualPrice = formatDualPrice(displayGrandTotal, lang, usdRate);

  const quotaCheck = selectedSchedule
    ? validateQuota(selectedSchedule, guests)
    : { valid: false, remaining: 0 };

  const maxAllowedGuests = Math.max(
    pkg.minGuests,
    Math.min(pkg.maxGuests, quotaCheck.remaining || pkg.maxGuests)
  );

  const toggleAddon = (id: string) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBook = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!customerName.trim() || !customerEmail.trim() || !customerPhone.trim()) {
      setFormError(
        lang === 'id'
          ? 'Mohon lengkapi nama, email, dan nomor WhatsApp.'
          : 'Please complete your name, email, and WhatsApp number.'
      );
      return;
    }
    if (!/\S+@\S+\.\S+/.test(customerEmail)) {
      setFormError(
        lang === 'id' ? 'Format email tidak valid.' : 'Invalid email address format.'
      );
      return;
    }
    if (!acceptedTerms) {
      setFormError(
        lang === 'id'
          ? 'Anda harus menyetujui syarat dan ketentuan.'
          : 'Please accept the terms and conditions.'
      );
      return;
    }

    const addonLabels = selectedAddons
      .map((id) => enriched.addons.find((a) => a.id === id)?.label[lang])
      .filter(Boolean);
    const mergedNotes = [
      notes.trim(),
      addonLabels.length
        ? `${lang === 'id' ? 'Tambahan dipilih' : 'Add-ons'}: ${addonLabels.join(', ')} (+${formatRupiah(addonsTotal)})`
        : '',
    ]
      .filter(Boolean)
      .join(' | ');

    const res = onSubmitBooking({
      packageId: pkg.id,
      scheduleId: selectedSchedule.id,
      guests,
      customerName,
      customerEmail,
      customerPhone,
      notes: mergedNotes,
      acceptedTerms,
    });
    if (!res.ok) {
      setFormError(res.error || 'Booking failed.');
      return;
    }
    onNavigate({ page: 'dashboard', tab: 'bookings', bookingCode: res.bookingCode });
  };

  const waUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    lang === 'id'
      ? `Halo TravelersPapua, saya ingin bertanya tentang paket: ${pkg.title[lang]}`
      : `Hello TravelersPapua, I would like to ask about: ${pkg.title[lang]}`
  );

  const enquiryMessage =
    lang === 'id'
      ? `Halo TravelersPapua, saya ${enquiryName.trim() || 'wisatawan'}. Pertanyaan untuk paket "${pkg.title.id}": ${enquiryMsg.trim() || 'Mohon info jadwal dan ketersediaan terbaru.'}`
      : `Hello TravelersPapua, I am ${enquiryName.trim() || 'a traveler'}. Question about "${pkg.title.en}": ${enquiryMsg.trim() || 'Please share the latest schedule and availability.'}`;
  const enquiryWaUrl = buildWhatsAppUrl(settings.whatsappNumber, enquiryMessage);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowLeft') {
        setLightboxIdx(
          (i) => ((i ?? 0) - 1 + enriched.gallery.length) % enriched.gallery.length
        );
      }
      if (e.key === 'ArrowRight') {
        setLightboxIdx((i) => ((i ?? 0) + 1) % enriched.gallery.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIdx, enriched.gallery.length]);

  const similarTours = allPackages
    .filter((p) => p.published && p.id !== pkg.id)
    .slice(0, 3);

  const visibleTerms = showAllTerms ? enriched.terms : enriched.terms.slice(0, 3);
  const netPricePerPax = pricePerPax - pkg.discountPerPax;
  const mapsUrl = getGoogleMapsLink(destination, pkg.meetingPoint[lang]);

  return (
    <div className="max-w-[1320px] mx-auto px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-8 lg:pb-12">
      {/* 1. Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs text-slate-500 mb-3 sm:mb-4"
      >
        <button
          type="button"
          onClick={() => onNavigate({ page: 'home' })}
          className="hover:text-[#0066CC] cursor-pointer"
        >
          {t.nav.home}
        </button>
        <span aria-hidden="true">›</span>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'packages', tripType: pkg.tripType })}
          className="hover:text-[#0066CC] cursor-pointer"
        >
          {getCategoryLabel(categories, pkg.tripType, lang)}
        </button>
        <span aria-hidden="true">›</span>
        <span className="font-bold text-[#0B2D48] truncate max-w-[210px] sm:max-w-md">
          {pkg.title[lang]}
        </span>
      </nav>

      {/* 2. Hero Banner matching LocalExperience hierarchy in TravelersPapua ocean palette */}
      <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden shadow-lg min-h-[290px] sm:min-h-[390px] lg:min-h-[430px] flex flex-col justify-between">
        <div className="absolute inset-0">
          <ResilientImage
            src={pkg.imageUrl}
            alt={pkg.title[lang]}
            fallbackTheme={pkg.imageFallbackTheme}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#042442]/92 via-[#042442]/38 to-[#042442]/20" />
        </div>

        {/* Top-right Wishlist + Share */}
        <div className="relative z-10 flex justify-end items-center gap-2 p-3 sm:p-5">
          <button
            type="button"
            onClick={toggleWishlist}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-full text-xs font-bold shadow-md transition-colors cursor-pointer ${
              wishlisted
                ? 'bg-rose-500 text-white'
                : 'bg-white/95 text-[#0B2D48] hover:bg-white'
            }`}
            aria-pressed={wishlisted}
          >
            <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-white' : ''}`} />
            <span className="hidden sm:inline">
              {wishlisted
                ? lang === 'id'
                  ? 'Tersimpan'
                  : 'Saved'
                : lang === 'id'
                ? 'Simpan Wishlist'
                : 'Add To Wishlist'}
            </span>
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 h-8 px-2.5 sm:h-9 sm:px-3 rounded-full bg-white/95 text-[#0B2D48] hover:bg-white text-xs font-bold shadow-md cursor-pointer"
            aria-label={lang === 'id' ? 'Bagikan paket' : 'Share tour'}
          >
            {shareCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
            {shareCopied && (
              <span className="text-[11px] text-emerald-700">
                {lang === 'id' ? 'Tersalin' : 'Copied'}
              </span>
            )}
          </button>
        </div>

        {/* Bottom overlay: Left title + rating / Right yellow price badge + glass pills */}
        <div className="relative z-10 p-4 sm:p-7 lg:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-6">
          <div className="max-w-2xl text-white">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-2">
              <span className="px-2.5 py-1 rounded-full bg-[#FACC15] text-[#0B2D48] text-[10px] sm:text-[11px] font-extrabold tracking-wide uppercase">
                {getCategoryLabel(categories, pkg.tripType, lang)}{' '}
                · {pkg.durationDays}H{pkg.durationNights}M
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white/90 text-[#0B2D48] text-[10px] sm:text-[11px] font-bold uppercase">
                {destination?.provinceName ?? 'PAPUA'}
              </span>
            </div>

            <h1 className="text-xl sm:text-3xl lg:text-[40px] font-extrabold leading-[1.12] drop-shadow-sm">
              {pkg.title[lang]}
            </h1>

            <p className="mt-2 text-xs sm:text-sm text-sky-100 font-medium flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#FACC15]" />
                {destination?.regency ?? destination?.name ?? 'Papua'}
              </span>
            </p>
          </div>

          {/* Right price badge + compact meta pills */}
          <div className="flex flex-col items-stretch sm:items-end gap-2 w-full lg:w-[250px] shrink-0">
            <div className="bg-gradient-to-r from-[#FACC15] to-[#F59E0B] text-[#0B2D48] rounded-2xl px-4 py-2.5 shadow-lg">
              <span className="block text-[9.5px] font-extrabold tracking-[0.14em] uppercase opacity-80">
                {lang === 'id' ? 'MULAI DARI' : 'FROM'}
              </span>
              <div className="flex items-baseline gap-1 tabular-nums">
                <span className="text-lg sm:text-2xl font-extrabold leading-tight">
                  {netDualPrice.primary}
                </span>
                <span className="text-[11px] font-bold opacity-85">{t.featured.perPax}</span>
              </div>
              <span className="block text-[11px] font-bold opacity-85 tabular-nums leading-tight mt-0.5">
                ≈ {netDualPrice.secondary} {t.featured.perPax}
              </span>
            </div>

            <div className="hidden sm:flex flex-col gap-1.5 w-full">
              <div className="bg-[#0B2D48]/55 backdrop-blur-md border border-white/25 rounded-xl px-3 py-1.5 text-white flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
                <div className="min-w-0 leading-tight">
                  <span className="block text-[9px] uppercase tracking-wider text-sky-200 font-bold">
                    Meeting Point
                  </span>
                  <span className="block text-[11px] font-bold truncate">
                    {pkg.meetingPoint[lang]}
                  </span>
                </div>
              </div>
              <div className="bg-[#0B2D48]/55 backdrop-blur-md border border-white/25 rounded-xl px-3 py-1.5 text-white flex items-center gap-2">
                <Users className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                <div className="min-w-0 leading-tight">
                  <span className="block text-[9px] uppercase tracking-wider text-sky-200 font-bold">
                    {lang === 'id' ? 'Kuota' : 'Quota'}
                  </span>
                  <span className="block text-[11px] font-bold">
                    Min. {pkg.minGuests} – Max. {pkg.maxGuests} {lang === 'id' ? 'orang' : 'guests'}
                  </span>
                </div>
              </div>
              {selectedSchedule && (
                <div className="bg-[#0B2D48]/55 backdrop-blur-md border border-white/25 rounded-xl px-3 py-1.5 text-white flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  <div className="min-w-0 leading-tight">
                    <span className="block text-[9px] uppercase tracking-wider text-sky-200 font-bold">
                      {lang === 'id' ? 'Jadwal Terdekat' : 'Next Departure'}
                    </span>
                    <span className="block text-[11px] font-bold tabular-nums">
                      {formatShortDate(selectedSchedule.departureDate, lang)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Thumbnail Gallery Strip + View All Photos */}
      <div id="tour-photos" className="mt-3 sm:mt-4 grid grid-cols-3 sm:grid-cols-4 gap-2 sm:gap-3 scroll-mt-24">
        {enriched.gallery.slice(0, 4).map((photo, idx) => {
          const desktopLastIdx = Math.min(3, enriched.gallery.length - 1);
          const mobileLastIdx = Math.min(2, enriched.gallery.length - 1);
          const isDesktopLast = idx === desktopLastIdx;
          const isMobileLast = idx === mobileLastIdx;
          const showBadge = isDesktopLast || isMobileLast;
          return (
            <button
              key={`${photo.url ?? 'fb'}-${idx}`}
              type="button"
              onClick={() => setLightboxIdx(idx)}
              className={`group relative h-[76px] sm:h-[115px] rounded-xl sm:rounded-2xl overflow-hidden shadow-xs cursor-pointer ${
                idx === 3 ? 'hidden sm:block' : ''
              }`}
              aria-label={`${photo.caption[lang]} (${idx + 1})`}
            >
              <ResilientImage
                src={photo.url}
                alt={photo.caption[lang]}
                fallbackTheme={photo.fallbackTheme}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              {showBadge && (
                <span
                  className={`absolute inset-0 bg-[#0B2D48]/45 items-center justify-center ${
                    isMobileLast && isDesktopLast
                      ? 'flex'
                      : isMobileLast
                      ? 'flex sm:hidden'
                      : 'hidden sm:flex'
                  }`}
                >
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0B2D48]/90 text-white text-[10px] sm:text-xs font-bold shadow whitespace-nowrap">
                    <Images className="w-3 h-3" />
                    <span>
                      {lang === 'id'
                        ? `Lihat ${enriched.gallery.length} Foto`
                        : `View All ${enriched.gallery.length}`}
                    </span>
                  </span>
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 3b. Compact Section Jump Bar (Intro, Foto, Itinerary, Harga, Booking) */}
      <nav
        aria-label={lang === 'id' ? 'Navigasi detail tour' : 'Tour detail sections'}
        className="mt-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1"
      >
        {(
          [
            ['tour-intro', lang === 'id' ? 'Intro' : 'Intro'],
            ['tour-photos', lang === 'id' ? 'Foto Tour' : 'Photos'],
            ['tour-itinerary', 'Itinerary'],
            ['tour-prices', lang === 'id' ? 'Harga & Fasilitas' : 'Prices & Inclusions'],
            ['tour-booking', lang === 'id' ? 'Detail Booking' : 'Booking'],
          ] as const
        ).map(([targetId, label]) => (
          <button
            key={targetId}
            type="button"
            onClick={() => {
              const el = document.getElementById(targetId);
              if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className={`px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-bold whitespace-nowrap cursor-pointer border transition-colors ${
              targetId === 'tour-booking'
                ? 'bg-[#0066CC] text-white border-[#0066CC] hover:bg-[#0052A3]'
                : 'bg-white text-[#0B2D48] border-sky-200/80 hover:border-[#0066CC] hover:text-[#0066CC]'
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {/* 4. Quick Facts Metadata Strip (6 items) */}
      <div className="mt-3 bg-white rounded-2xl border border-sky-100 shadow-xs p-3 sm:p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-2 lg:divide-x divide-sky-100">
        {[
          {
            icon: Clock,
            label: lang === 'id' ? 'DURASI' : 'DURATION',
            val: `${pkg.durationDays} ${lang === 'id' ? 'Hari' : 'Days'} ${pkg.durationNights} ${lang === 'id' ? 'Malam' : 'Nights'}`,
          },
          {
            icon: Users,
            label: lang === 'id' ? 'PESERTA' : 'TRAVELERS',
            val: `${pkg.minGuests} – ${pkg.maxGuests} ${lang === 'id' ? 'org' : 'pax'}`,
          },
          {
            icon: Sparkles,
            label: lang === 'id' ? 'USIA' : 'AGE',
            val: `${enriched.ageRange} ${lang === 'id' ? 'thn' : 'yrs'}`,
          },
          {
            icon: Globe,
            label: lang === 'id' ? 'BAHASA' : 'LANGUAGES',
            val: enriched.languages,
          },
          {
            icon: Utensils,
            label: lang === 'id' ? 'MAKAN' : 'MEALS',
            val: enriched.mealsInfo[lang],
          },
          {
            icon: Calendar,
            label: lang === 'id' ? 'MUSIM TERBAIK' : 'BEST SEASON',
            val: enriched.bestSeason[lang],
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="flex items-start gap-2 lg:px-3">
              <span className="w-7 h-7 rounded-lg bg-sky-50 text-[#0066CC] flex items-center justify-center shrink-0 mt-0.5">
                <Icon className="w-3.5 h-3.5" />
              </span>
              <div className="min-w-0">
                <span className="block text-[9.5px] font-extrabold tracking-wider text-slate-400">
                  {item.label}
                </span>
                <span className="block text-xs font-extrabold text-[#0B2D48] leading-tight mt-0.5">
                  {item.val}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* 5. Main Two-Column Content + Sticky Booking Sidebar */}
      <div className="mt-5 sm:mt-7 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-7 items-start">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-4 sm:space-y-6">
          {/* Destinations, Activities & Tags */}
          <section className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-sky-100 shadow-xs space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-[10px] font-extrabold tracking-[0.14em] text-[#0066CC] uppercase mb-2">
                  {lang === 'id' ? 'DESTINASI & SPOT KUNJUNGAN' : 'DESTINATIONS & SPOTS'}
                </p>
                <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700">
                  {enriched.spots.map((spot) => (
                    <li key={spot.name} className="flex items-start gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#0066CC] shrink-0 mt-0.5" />
                      <span>{spot.detail[lang]}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-[10px] font-extrabold tracking-[0.14em] text-[#0066CC] uppercase mb-2">
                  {lang === 'id' ? 'AKTIVITAS UTAMA' : 'ACTIVITIES'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {enriched.activities.map((act) => (
                    <span
                      key={act.en}
                      className="px-2.5 py-1 rounded-full bg-sky-50 text-[#0B3B73] text-xs font-semibold"
                    >
                      {act[lang]}
                    </span>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {enriched.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[11px] font-bold text-[#0066CC]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Overview / Intro */}
          <section id="tour-intro" className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-sky-100 shadow-xs scroll-mt-24">
            <p className="text-[10px] font-extrabold tracking-[0.14em] text-[#0066CC] uppercase">
              {lang === 'id' ? 'INTRO & PENGALAMAN' : 'INTRO & EXPERIENCE'}
            </p>
            <h2 className="mt-1 text-lg sm:text-2xl font-extrabold text-[#0B2D48]">
              {lang === 'id' ? 'Intro & Ringkasan Tour' : 'Tour Intro & Overview'}
            </h2>
            <p
              className={`mt-2.5 text-sm text-slate-700 leading-relaxed ${
                overviewExpanded ? '' : 'line-clamp-3'
              }`}
            >
              {pkg.summary[lang]}{' '}
              {destination?.description[lang] ?? ''}
            </p>
            <button
              type="button"
              onClick={() => setOverviewExpanded((v) => !v)}
              className="mt-2 text-xs font-bold text-[#0066CC] hover:text-[#004A99] inline-flex items-center gap-1 cursor-pointer"
            >
              <span>
                {overviewExpanded
                  ? lang === 'id'
                    ? 'Tutup'
                    : 'Show less'
                  : lang === 'id'
                  ? 'Baca selengkapnya'
                  : 'Read more'}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  overviewExpanded ? 'rotate-180' : ''
                }`}
              />
            </button>
          </section>

          {/* Highlights */}
          <section className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-sky-100 shadow-xs">
            <h2 className="text-lg sm:text-2xl font-extrabold text-[#0B2D48] mb-3">
              {lang === 'id' ? 'Sorotan Utama (Highlights)' : 'Highlights'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {enriched.highlights.map((hl, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 p-2.5 rounded-xl bg-sky-50/60 border border-sky-100/70"
                >
                  <Sparkles className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span className="text-xs sm:text-sm font-semibold text-[#0B2D48]">
                    {hl[lang]}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Detailed Timed Expandable Itinerary */}
          <section id="tour-itinerary" className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-sky-100 shadow-xs scroll-mt-24">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <p className="text-[10px] font-extrabold tracking-[0.14em] text-[#0066CC] uppercase">
                  {lang === 'id' ? 'JADWAL LENGKAP' : 'DAY-BY-DAY PLAN'}
                </p>
                <h2 className="mt-0.5 text-lg sm:text-2xl font-extrabold text-[#0B2D48]">
                  Itinerary
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  const allOpen = pkg.itinerary.every((d) => openDays[d.day]);
                  const nextState: Record<number, boolean> = {};
                  pkg.itinerary.forEach((d) => {
                    nextState[d.day] = !allOpen;
                  });
                  setOpenDays(nextState);
                }}
                className="text-xs font-bold text-[#0066CC] hover:text-[#004A99] cursor-pointer whitespace-nowrap"
              >
                {pkg.itinerary.every((d) => openDays[d.day])
                  ? lang === 'id'
                    ? 'Tutup semua'
                    : 'Collapse all'
                  : lang === 'id'
                  ? 'Buka semua'
                  : 'Expand all'}
              </button>
            </div>

            <div className="space-y-3">
              {pkg.itinerary.map((day) => {
                const isOpen = Boolean(openDays[day.day]);
                const stops = enriched.dayStops[day.day] ?? [];
                return (
                  <div
                    key={day.day}
                    className="rounded-2xl border border-sky-100 overflow-hidden bg-slate-50/40"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setOpenDays((prev) => ({ ...prev, [day.day]: !prev[day.day] }))
                      }
                      className="w-full px-3.5 sm:px-4 py-3 flex items-center justify-between gap-3 text-left bg-white hover:bg-sky-50/50 transition-colors cursor-pointer"
                      aria-expanded={isOpen}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-11 h-11 rounded-xl bg-[#0066CC] text-white flex flex-col items-center justify-center shrink-0 leading-none">
                          <span className="text-[9px] font-bold uppercase opacity-80">
                            {lang === 'id' ? 'HARI' : 'DAY'}
                          </span>
                          <span className="text-base font-extrabold tabular-nums">
                            {String(day.day).padStart(2, '0')}
                          </span>
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-sm sm:text-base font-extrabold text-[#0B2D48] truncate">
                            {day.title[lang]}
                          </h3>
                          <p className="text-[11px] sm:text-xs text-slate-500 line-clamp-1">
                            {day.description[lang]}
                          </p>
                        </div>
                      </div>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {isOpen && (
                      <div className="px-4 sm:px-5 py-3.5 border-t border-sky-100 space-y-2.5">
                        {stops.map((stop, sIdx) => (
                          <div key={sIdx} className="flex items-start gap-3">
                            <div className="flex flex-col items-center shrink-0 pt-1">
                              <span className="w-2.5 h-2.5 rounded-full bg-[#0066CC] ring-4 ring-sky-100" />
                              {sIdx < stops.length - 1 && (
                                <span className="w-px h-6 bg-sky-200 mt-1" aria-hidden="true" />
                              )}
                            </div>
                            <div className="min-w-0 pb-1">
                              <span className="inline-block text-[11px] font-extrabold text-[#0066CC] tabular-nums">
                                {stop.time}
                              </span>
                              <p className="text-xs sm:text-sm text-slate-700 leading-snug">
                                {stop.activity[lang]}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Included, Not Included & Price Summary */}
          <section id="tour-prices" className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-sky-100 shadow-xs scroll-mt-24">
            <p className="text-[10px] font-extrabold tracking-[0.14em] text-[#0066CC] uppercase">
              {lang === 'id' ? 'HARGA & FASILITAS' : 'PRICES & INCLUSIONS'}
            </p>
            <div className="mt-0.5 flex flex-wrap items-baseline justify-between gap-2 mb-3">
              <h2 className="text-lg sm:text-2xl font-extrabold text-[#0B2D48]">
                {lang === 'id' ? 'Harga, Termasuk & Tidak Termasuk' : "Pricing & What's Included"}
              </h2>
              <div className="text-right tabular-nums">
                <span className="text-sm sm:text-base font-extrabold text-[#0066CC]">
                  {netDualPrice.primary}{' '}
                  <span className="text-xs font-medium text-slate-500">{t.featured.perPax}</span>
                </span>
                <span className="block text-[11px] font-semibold text-slate-500 leading-tight">
                  ≈ {netDualPrice.secondary} {lang === 'id' ? 'USD' : 'IDR'}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-emerald-50/50 border border-emerald-100 p-4">
                <h3 className="text-sm sm:text-base font-extrabold text-emerald-800 mb-3 flex items-center gap-1.5">
                  <Check className="w-4 h-4" />
                  {lang === 'id' ? 'Termasuk (Included)' : 'Included'}
                </h3>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
                  {pkg.inclusions.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{item[lang]}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl bg-rose-50/50 border border-rose-100 p-4">
                <h3 className="text-sm sm:text-base font-extrabold text-rose-800 mb-3 flex items-center gap-1.5">
                  <X className="w-4 h-4" />
                  {lang === 'id' ? 'Tidak Termasuk (Excluded)' : 'Not included'}
                </h3>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
                  {pkg.exclusions.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <X className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                      <span>{item[lang]}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* Meeting Point Card + Open in Google Maps */}
          <section className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-sky-100 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="w-11 h-11 rounded-2xl bg-sky-50 text-[#0066CC] flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </span>
              <div>
                <p className="text-[10px] font-extrabold tracking-[0.14em] text-[#0066CC] uppercase">
                  {destination?.regency ?? destination?.provinceName ?? 'PAPUA'}
                </p>
                <h2 className="text-base sm:text-lg font-extrabold text-[#0B2D48]">
                  {lang === 'id' ? 'Titik Kumpul (Meeting Point)' : 'Meeting Point'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  {pkg.meetingPoint[lang]}
                </p>
              </div>
            </div>

            <a
              href={mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-sky-50 hover:bg-[#0066CC] text-[#0066CC] hover:text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <span>{lang === 'id' ? 'Buka di Google Maps' : 'Open in Google Maps'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </section>

          {/* FAQ Accordion */}
          <section className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-sky-100 shadow-xs">
            <h2 className="text-lg sm:text-2xl font-extrabold text-[#0B2D48] mb-3.5">
              {lang === 'id' ? 'Pertanyaan Umum (FAQ)' : 'Frequently Asked Questions'}
            </h2>
            <div className="space-y-2">
              {enriched.faqs.map((faq, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-100 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      className="w-full px-3.5 py-3 text-left flex items-center justify-between gap-3 bg-slate-50/50 hover:bg-sky-50/50 cursor-pointer"
                      aria-expanded={isOpen}
                    >
                      <span className="text-xs sm:text-sm font-bold text-[#0B2D48]">
                        {faq.question[lang]}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-3.5 pb-3 pt-2 text-xs sm:text-sm text-slate-600 leading-relaxed bg-white border-t border-slate-100">
                        {faq.answer[lang]}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Terms & Conditions */}
          <section className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-sky-100 shadow-xs">
            <h2 className="text-lg sm:text-2xl font-extrabold text-[#0B2D48] mb-3">
              {lang === 'id' ? 'Syarat & Ketentuan' : 'Terms & Conditions'}
            </h2>
            <ul className="space-y-2 text-xs sm:text-sm text-slate-700 leading-relaxed list-disc pl-5">
              {visibleTerms.map((term, idx) => (
                <li key={idx}>{term[lang]}</li>
              ))}
            </ul>
            {enriched.terms.length > 3 && (
              <button
                type="button"
                onClick={() => setShowAllTerms((v) => !v)}
                className="mt-3 text-xs font-bold text-[#0066CC] hover:text-[#004A99] cursor-pointer"
              >
                {showAllTerms
                  ? lang === 'id'
                    ? 'Tampilkan ringkas'
                    : 'Show less'
                  : lang === 'id'
                  ? 'Tampilkan semua syarat'
                  : 'Show all terms'}
              </button>
            )}
          </section>

          {/* Ask About This Tour (WhatsApp quick inquiry) */}
          <section className="bg-gradient-to-br from-[#EFF8FF] to-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-sky-100 shadow-xs">
            <h2 className="text-lg sm:text-xl font-extrabold text-[#0B2D48]">
              {lang === 'id' ? 'Tanya Tentang Paket Ini' : 'Ask About This Tour'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 mb-4">
              {lang === 'id'
                ? 'Punya pertanyaan soal jadwal khusus, tiket pesawat, atau rombongan? Kirim langsung ke WhatsApp tim kami.'
                : 'Questions about custom dates, flights, or group rates? Send directly to our WhatsApp team.'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                type="text"
                value={enquiryName}
                onChange={(e) => setEnquiryName(e.target.value)}
                placeholder={lang === 'id' ? 'Nama Anda' : 'Your name'}
                className="sm:col-span-4 h-10 px-3 rounded-xl border border-sky-200 bg-white text-xs sm:text-sm"
              />
              <input
                type="text"
                value={enquiryMsg}
                onChange={(e) => setEnquiryMsg(e.target.value)}
                placeholder={
                  lang === 'id'
                    ? 'Tulis pertanyaan singkat Anda...'
                    : 'Write your question...'
                }
                className="sm:col-span-5 h-10 px-3 rounded-xl border border-sky-200 bg-white text-xs sm:text-sm"
              />
              <a
                href={enquiryWaUrl}
                target="_blank"
                rel="noreferrer"
                className="sm:col-span-3 h-10 px-4 rounded-xl bg-[#00796B] hover:bg-[#00695C] text-white text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{lang === 'id' ? 'Kirim Pertanyaan' : 'Send enquiry'}</span>
              </a>
            </div>
          </section>
        </div>

        {/* RIGHT STICKY BOOKING SIDEBAR */}
        <aside id="tour-booking" ref={bookingFormRef} className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-20 scroll-mt-24">
          <form
            onSubmit={handleBook}
            className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-sky-100 shadow-lg space-y-4"
          >
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-[#0B2D48]">
                  {t.booking.bookTitle}
                </h2>
                <div className="mt-1 tabular-nums">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-xl sm:text-2xl font-extrabold text-[#0066CC]">
                      {netDualPrice.primary}
                    </span>
                    <span className="text-xs text-slate-500">{t.featured.perPax}</span>
                  </div>
                  <span className="block text-[11px] font-semibold text-slate-500 leading-tight">
                    ≈ {netDualPrice.secondary} {t.featured.perPax}
                  </span>
                </div>
              </div>
              {operator && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold shrink-0">
                  <ShieldCheck className="w-3 h-3" />
                  {lang === 'id' ? 'Terverifikasi' : 'Verified'}
                </span>
              )}
            </div>

            {/* Schedule selector */}
            <label className="block">
              <span className="block text-xs font-bold text-slate-700 mb-1">
                {t.booking.selectSchedule}
              </span>
              <select
                value={selectedScheduleId}
                onChange={(e) => setSelectedScheduleId(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs sm:text-sm bg-slate-50/50 tabular-nums"
              >
                {pkg.schedules.map((s) => {
                  const left = getRemainingQuota(s);
                  return (
                    <option key={s.id} value={s.id} disabled={left === 0 || s.status === 'closed'}>
                      {s.departureDate} → {s.returnDate} ({left} {t.featured.seatsLeft})
                    </option>
                  );
                })}
              </select>
            </label>

            {/* Guest count stepper */}
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-sky-50/60 border border-sky-100">
              <div>
                <span className="block text-xs font-bold text-[#0B2D48]">
                  {t.booking.guestCount}
                </span>
                <span className="block text-[10.5px] text-slate-500">
                  Min {pkg.minGuests} · Max {maxAllowedGuests}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setGuests((g) => Math.max(pkg.minGuests, g - 1))}
                  className="w-8 h-8 rounded-full bg-white border border-sky-200 flex items-center justify-center text-[#0B2D48] hover:bg-sky-100 cursor-pointer"
                  aria-label="Decrease guests"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-7 text-center text-sm font-extrabold text-[#0B2D48] tabular-nums">
                  {guests}
                </span>
                <button
                  type="button"
                  onClick={() => setGuests((g) => Math.min(maxAllowedGuests, g + 1))}
                  className="w-8 h-8 rounded-full bg-[#0066CC] flex items-center justify-center text-white hover:bg-[#0052A3] cursor-pointer"
                  aria-label="Increase guests"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Optional Add-ons (Additional Facilities matching LocalExperience) */}
            <div>
              <span className="block text-xs font-bold text-slate-700 mb-1.5">
                {lang === 'id' ? 'Fasilitas Tambahan (Opsional)' : 'Additional Facilities'}
              </span>
              <div className="space-y-2">
                {enriched.addons.map((addon) => {
                  const checked = selectedAddons.includes(addon.id);
                  return (
                    <label
                      key={addon.id}
                      className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                        checked
                          ? 'border-[#0066CC] bg-sky-50/70'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAddon(addon.id)}
                        className="mt-0.5 accent-[#0066CC]"
                      />
                      <span className="flex-1 min-w-0">
                        <span className="flex items-center justify-between gap-2 font-bold text-[#0B2D48]">
                          <span>{addon.label[lang]}</span>
                          <span className="text-[#0066CC] tabular-nums whitespace-nowrap text-right leading-tight">
                            <span className="block">+{formatDualPrice(addon.pricePerPax, lang, usdRate).primary}</span>
                            <span className="block text-[10px] font-medium text-slate-500">
                              ≈ {formatDualPrice(addon.pricePerPax, lang, usdRate).secondary}
                            </span>
                          </span>
                        </span>
                        <span className="block text-[10.5px] text-slate-500 mt-0.5">
                          {addon.description[lang]}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Traveler inputs */}
            <label className="block">
              <span className="block text-xs font-bold text-slate-700 mb-1">
                {t.booking.customerName}
              </span>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Rina Lestari"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">
                  {t.booking.customerEmail}
                </span>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-700 mb-1">
                  {t.booking.customerPhone}
                </span>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+62 821..."
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
                />
              </label>
            </div>

            <label className="block">
              <span className="block text-xs font-bold text-slate-700 mb-1">
                {t.booking.notes}
              </span>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm resize-none"
              />
            </label>

            {/* Price Breakdown */}
            <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs sm:text-sm tabular-nums">
              <div className="flex justify-between text-slate-600">
                <span>
                  {t.booking.subtotal} ({guests}x)
                </span>
                <span>{formatDualPrice(pricing.subtotal, lang, usdRate).primary}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{t.booking.serviceFee}</span>
                <span>{formatDualPrice(pricing.serviceFeeTotal, lang, usdRate).primary}</span>
              </div>
              {addonsTotal > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>{lang === 'id' ? 'Fasilitas tambahan' : 'Add-ons'}</span>
                  <span>{formatDualPrice(addonsTotal, lang, usdRate).primary}</span>
                </div>
              )}
              {pricing.discountTotal > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>{t.booking.discount}</span>
                  <span>-{formatDualPrice(pricing.discountTotal, lang, usdRate).primary}</span>
                </div>
              )}
              <div className="pt-2 border-t border-slate-100 flex items-start justify-between text-base font-extrabold text-[#0B2D48]">
                <span>{t.booking.grandTotal}</span>
                <div className="text-right">
                  <span className="block text-[#0066CC] leading-tight">
                    {grandTotalDualPrice.primary}
                  </span>
                  <span className="block text-[11px] font-semibold text-slate-500 leading-tight mt-0.5">
                    ≈ {grandTotalDualPrice.secondary}
                  </span>
                </div>
              </div>
            </div>

            <label className="flex items-start gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 accent-[#0066CC]"
              />
              <span>{t.booking.acceptTerms}</span>
            </label>

            {formError && (
              <p className="text-xs font-semibold text-rose-600 bg-rose-50 px-3 py-2 rounded-xl">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={!quotaCheck.valid}
              className="w-full py-3 rounded-full bg-[#0066CC] hover:bg-[#0052A3] disabled:bg-slate-300 text-white text-sm font-bold shadow-md transition-colors cursor-pointer"
            >
              {lang === 'id' ? 'Lanjut ke Pemesanan' : 'Continue to Booking'}
            </button>

            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full py-2.5 rounded-full border border-emerald-600/40 text-emerald-700 hover:bg-emerald-50 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{t.booking.chatWhatsApp}</span>
            </a>

            {operator && (
              <p className="text-[11px] text-slate-500 text-center pt-1">
                {lang === 'id' ? 'Dioperasikan oleh' : 'Operated by'}{' '}
                <strong className="text-[#0B2D48]">{operator.name}</strong>
              </p>
            )}
          </form>
        </aside>
      </div>

      {/* 6. Similar Tours */}
      {similarTours.length > 0 && (
        <section className="mt-8 sm:mt-12 pt-6 sm:pt-8 border-t border-sky-100">
          <div className="flex items-end justify-between gap-2 mb-4">
            <div>
              <p className="text-[10px] font-extrabold tracking-[0.14em] text-[#0066CC] uppercase">
                {lang === 'id' ? 'REKOMENDASI LAINNYA' : 'MORE TO EXPLORE'}
              </p>
              <h2 className="mt-0.5 text-lg sm:text-2xl font-extrabold text-[#0B2D48]">
                {lang === 'id' ? 'Trip Serupa Lainnya' : 'Similar Tours'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'packages', tripType: 'all' })}
              className="text-xs sm:text-sm font-bold text-[#0066CC] hover:text-[#004A99] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>{t.featured.viewAll}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-5">
            {similarTours.map((item) => {
              const itemDest = allDestinations.find((d) => d.id === item.destinationId);
              const itemNet = item.pricePerPax - item.discountPerPax;
              return (
                <article
                  key={item.id}
                  className="bg-white rounded-2xl overflow-hidden border border-sky-100 shadow-xs hover:shadow-md transition-all flex flex-row sm:flex-col"
                >
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'package-detail', slug: item.slug })}
                    className="relative w-[108px] sm:w-full min-h-[104px] sm:h-40 shrink-0 overflow-hidden text-left cursor-pointer"
                  >
                    <ResilientImage
                      src={item.imageUrl}
                      alt={item.title[lang]}
                      fallbackTheme={item.imageFallbackTheme}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                    />
                  </button>
                  <div className="p-3 sm:p-4 flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <p className="text-[10.5px] font-bold text-[#0066CC]">
                        {itemDest?.name ?? 'Papua'} · {item.durationDays}H{item.durationNights}M
                      </p>
                      <h3 className="mt-1 text-xs sm:text-sm font-extrabold text-[#0B2D48] line-clamp-2">
                        <button
                          type="button"
                          onClick={() => onNavigate({ page: 'package-detail', slug: item.slug })}
                          className="text-left hover:text-[#0066CC] cursor-pointer"
                        >
                          {item.title[lang]}
                        </button>
                      </h3>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="tabular-nums leading-tight">
                        <span className="block text-xs sm:text-sm font-extrabold text-[#0066CC]">
                          {formatDualPrice(itemNet, lang, usdRate, item.priceUsdOverride).primary}
                        </span>
                        <span className="block text-[10px] font-semibold text-slate-500">
                          ≈ {formatDualPrice(itemNet, lang, usdRate, item.priceUsdOverride).secondary}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate({ page: 'package-detail', slug: item.slug })}
                        className="text-[11px] font-bold text-[#0B3B73] hover:text-[#0066CC] cursor-pointer whitespace-nowrap"
                      >
                        {t.featured.viewDetails} →
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 7. Mobile Sticky Bottom Booking CTA Bar */}
      <div
        className="lg:hidden fixed inset-x-0 z-30 bg-white/97 backdrop-blur-md border-t border-sky-100 shadow-[0_-6px_18px_rgba(6,50,92,0.10)] px-3.5 py-2 flex items-center justify-between gap-3"
        style={{ bottom: 'calc(58px + env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="min-w-0">
          <span className="block text-[9.5px] font-semibold text-slate-500 leading-none">
            {lang === 'id' ? 'Total estimasi' : 'Estimated total'}
          </span>
          <span className="block text-sm font-extrabold text-[#0066CC] tabular-nums leading-tight mt-0.5">
            {grandTotalDualPrice.primary}
          </span>
          <span className="block text-[10px] font-semibold text-slate-500 tabular-nums leading-tight">
            ≈ {grandTotalDualPrice.secondary}
          </span>
        </div>
        <button
          type="button"
          onClick={() =>
            bookingFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }
          className="px-4 py-2 rounded-full bg-[#0066CC] hover:bg-[#0052A3] text-white text-xs font-extrabold shadow-sm cursor-pointer whitespace-nowrap shrink-0"
        >
          {t.nav.bookNow}
        </button>
      </div>

      {/* 8. Fullscreen Photo Lightbox */}
      {lightboxIdx !== null && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#041C32]/92 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
            aria-label="Close gallery"
          >
            <X className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() =>
              setLightboxIdx(
                (i) => ((i ?? 0) - 1 + enriched.gallery.length) % enriched.gallery.length
              )
            }
            className="absolute left-3 sm:left-6 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
            aria-label="Previous photo"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          <div className="max-w-4xl w-full flex flex-col items-center gap-3">
            <div className="w-full max-h-[75vh] aspect-[16/10] rounded-2xl overflow-hidden shadow-2xl bg-black/40">
              <ResilientImage
                src={enriched.gallery[lightboxIdx]?.url ?? null}
                alt={enriched.gallery[lightboxIdx]?.caption[lang] ?? pkg.title[lang]}
                fallbackTheme={
                  enriched.gallery[lightboxIdx]?.fallbackTheme ?? pkg.imageFallbackTheme
                }
                className="w-full h-full object-cover"
              />
            </div>
            <p className="text-xs sm:text-sm text-sky-100 font-medium text-center">
              {enriched.gallery[lightboxIdx]?.caption[lang]} ({lightboxIdx + 1}/
              {enriched.gallery.length})
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              setLightboxIdx((i) => ((i ?? 0) + 1) % enriched.gallery.length)
            }
            className="absolute right-3 sm:right-6 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
            aria-label="Next photo"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>
      )}
    </div>
  );
}
