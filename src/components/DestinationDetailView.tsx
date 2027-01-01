import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  ExternalLink,
  Heart,
  Images,
  Info,
  MapPin,
  MessageCircle,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  X,
} from 'lucide-react';
import type {
  AppRoute,
  BilingualText,
  Destination,
  Language,
  Operator,
  PlatformSettings,
  TourPackage,
  TripCategory,
  TripType,
} from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { ASSETS } from '../data/seedData';
import {
  buildWhatsAppUrl,
  DEFAULT_USD_RATE,
  formatDualPrice,
  getRemainingQuota,
} from '../utils/booking';
import { getCategoryLabel } from '../utils/cms';
import {
  formatShortDate,
  getGoogleMapsLink,
} from '../utils/packageDetails';
import { ResilientImage } from './Icons';
import { PapuaMap } from './PapuaMap';

const DEST_WISHLIST_KEY = 'travelerspapua_dest_wishlist_v1';

const CATEGORY_FALLBACK_LABELS: Record<string, BilingualText> = {
  marine: { id: 'Bahari & Diving', en: 'Marine & Diving' },
  island: { id: 'Pulau & Pantai', en: 'Islands & Beaches' },
  culture: { id: 'Budaya', en: 'Culture' },
  highland: { id: 'Pegunungan', en: 'Highlands' },
  wildlife: { id: 'Satwa & Taman Nasional', en: 'Wildlife & Parks' },
};

export interface DestinationDetailViewProps {
  lang: Language;
  destination: Destination;
  relatedPackages: TourPackage[];
  allDestinations: Destination[];
  operators: Operator[];
  categories?: TripCategory[];
  settings: PlatformSettings;
  onNavigate: (route: AppRoute) => void;
}

export function DestinationDetailView({
  lang,
  destination,
  relatedPackages,
  allDestinations,
  operators,
  categories = [],
  settings,
  onNavigate,
}: DestinationDetailViewProps) {
  const destCategoryLabel = getCategoryLabel(
    categories,
    destination.category,
    lang,
    CATEGORY_FALLBACK_LABELS[destination.category]?.[lang] ?? destination.category
  );
  const t = TRANSLATIONS[lang];
  const usdRate = settings.usdExchangeRate || DEFAULT_USD_RATE;
  const tripsSectionRef = useRef<HTMLElement | null>(null);

  const publishedPackages = useMemo(
    () => relatedPackages.filter((p) => p.published),
    [relatedPackages]
  );
  const uniqueCategoryCount = useMemo(
    () => new Set(publishedPackages.map((p) => p.tripType)).size,
    [publishedPackages]
  );

  const [tripFilter, setTripFilter] = useState<TripType | 'all'>('all');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [overviewExpanded, setOverviewExpanded] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [shareCopied, setShareCopied] = useState(false);
  const [enquiryName, setEnquiryName] = useState('');
  const [enquiryMsg, setEnquiryMsg] = useState('');
  const [wishlisted, setWishlisted] = useState<boolean>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DEST_WISHLIST_KEY) || '[]') as string[];
      return saved.includes(destination.slug);
    } catch {
      return false;
    }
  });

  useEffect(() => {
    setTripFilter('all');
    setLightboxIdx(null);
    setOverviewExpanded(false);
    setOpenFaqIdx(0);
    try {
      const saved = JSON.parse(localStorage.getItem(DEST_WISHLIST_KEY) || '[]') as string[];
      setWishlisted(saved.includes(destination.slug));
    } catch {
      setWishlisted(false);
    }
  }, [destination.id, destination.slug, publishedPackages.length]);

  const gallery = useMemo(() => {
    const list: Array<{
      url: string | null;
      fallbackTheme: Destination['imageFallbackTheme'];
      caption: BilingualText;
    }> = [
      {
        url: destination.imageUrl,
        fallbackTheme: destination.imageFallbackTheme,
        caption: {
          id: `${destination.name} — ${destination.tagline.id}`,
          en: `${destination.name} — ${destination.tagline.en}`,
        },
      },
    ];
    const extraUrls = [
      ...destination.gallery,
      ...publishedPackages.map((p) => p.imageUrl),
      ASSETS.heroRajaAmpat,
      ASSETS.destRajaAmpat,
      ASSETS.footerGazebo,
      ASSETS.destBiak,
    ];
    for (const url of extraUrls) {
      if (list.length >= 5) break;
      if (url && !list.some((item) => item.url === url)) {
        list.push({
          url,
          fallbackTheme: destination.imageFallbackTheme,
          caption: {
            id: `Pesona ${destination.name}`,
            en: `Discover ${destination.name}`,
          },
        });
      }
    }
    return list;
  }, [destination, publishedPackages]);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowLeft') {
        setLightboxIdx((i) => ((i ?? 0) - 1 + gallery.length) % gallery.length);
      }
      if (e.key === 'ArrowRight') {
        setLightboxIdx((i) => ((i ?? 0) + 1) % gallery.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIdx, gallery.length]);

  const toggleWishlist = () => {
    setWishlisted((prev) => {
      const next = !prev;
      try {
        const saved = JSON.parse(localStorage.getItem(DEST_WISHLIST_KEY) || '[]') as string[];
        const updated = next
          ? Array.from(new Set([...saved, destination.slug]))
          : saved.filter((s) => s !== destination.slug);
        localStorage.setItem(DEST_WISHLIST_KEY, JSON.stringify(updated));
      } catch {
        // Ignore quota errors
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

  const filteredTrips = useMemo(() => {
    if (tripFilter === 'all') return publishedPackages;
    return publishedPackages.filter((p) => p.tripType === tripFilter);
  }, [tripFilter, publishedPackages]);

  const tripFilterTabs = useMemo(() => {
    const typeSlugs = new Set<string>(publishedPackages.map((p) => p.tripType));
    const ordered: Array<[TripType | 'all', string]> = [];
    const activeTypes = categories
      .filter((c) => c.group === 'trip_type' && c.active)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    ordered.push(['all', `${t.common.all} (${publishedPackages.length})`]);
    if (activeTypes.length > 0) {
      for (const cat of activeTypes) {
        const count = publishedPackages.filter((p) => p.tripType === cat.slug).length;
        if (count > 0) {
          ordered.push([cat.slug, `${cat.name[lang] || cat.name.id} (${count})`]);
          typeSlugs.delete(cat.slug);
        }
      }
      for (const extraSlug of typeSlugs) {
        const count = publishedPackages.filter((p) => p.tripType === extraSlug).length;
        ordered.push([extraSlug, `${getCategoryLabel(categories, extraSlug, lang)} (${count})`]);
      }
    }
    return ordered;
  }, [categories, publishedPackages, lang, t]);

  const lowestNetPrice = useMemo(() => {
    if (!publishedPackages.length) return destination.priceFrom;
    return Math.min(...publishedPackages.map((p) => p.pricePerPax - p.discountPerPax));
  }, [publishedPackages, destination.priceFrom]);

  const rating = 4.9;
  const reviewCount = 24 + (destination.id % 11);
  const mapsUrl = getGoogleMapsLink(destination, `${destination.name}, ${destination.provinceName}`);

  const cityFaqs = useMemo(
    () => [
      {
        question: {
          id: `Apakah bisa ikut tour ${destination.name} sendirian (solo traveler)?`,
          en: `Can I join a ${destination.name} tour solo?`,
        },
        answer: {
          id: `Bisa! Seluruh pilihan Group Tours di ${destination.name} menerima peserta mulai dari 1 orang (min. 1 pax). Anda akan digabung bersama peserta lain sesuai jadwal keberangkatan.`,
          en: `Yes! All Group Tours in ${destination.name} accept solo travelers starting from 1 guest and pair you with the scheduled group.`,
        },
      },
      {
        question: {
          id: `Kapan musim terbaik berlibur ke ${destination.name}?`,
          en: `When is the best season to visit ${destination.name}?`,
        },
        answer: {
          id: `Waktu terbaik berkunjung ke ${destination.name} adalah ${destination.bestTimeToVisit.id}. Pastikan memesan jadwal lebih awal saat musim ramai.`,
          en: `The best season for ${destination.name} is ${destination.bestTimeToVisit.en}. Early booking is advised during peak months.`,
        },
      },
      {
        question: {
          id: `Bagaimana cara memilih dan memesan jadwal tour di ${destination.name}?`,
          en: `How do I book a tour schedule in ${destination.name}?`,
        },
        answer: {
          id: 'Klik tombol "Lihat Detail" pada paket pilihan Anda di atas, pilih tanggal keberangkatan yang tersedia, lalu ikuti langkah pemesanan dan verifikasi transfer manual.',
          en: 'Click "View Details" on any package above, choose an available departure date, and proceed with booking and manual transfer verification.',
        },
      },
    ],
    [destination]
  );

  const cityReviews = useMemo(
    () => [
      {
        id: 1,
        author: 'Aulia Rahman',
        origin: 'Bandung',
        rating: 5,
        dateLabel: { id: '3 minggu lalu', en: '3 weeks ago' },
        title: {
          id: `Tour ${destination.name} seru & terorganisir`,
          en: `Well-organized ${destination.name} Tour`,
        },
        comment: {
          id: `Berangkat sendirian tetap nyaman karena rombongan ramah dan jadwal di ${destination.name} tertata rapi. Pemandu lokal juga sangat informatif.`,
          en: `Joining solo felt super welcoming and the ${destination.name} schedule ran smoothly. Local guides were very knowledgeable.`,
        },
      },
      {
        id: 2,
        author: 'Kevin Saputra',
        origin: 'Jakarta',
        rating: 5,
        dateLabel: { id: '1 bulan lalu', en: '1 month ago' },
        title: {
          id: 'Pilihan paket jelas & transparan',
          en: 'Clear package options & pricing',
        },
        comment: {
          id: `Senang sekali semua pilihan tour di ${destination.name} terkumpul di satu halaman, tinggal bandingkan tanggal, kuota, dan durasinya.`,
          en: `Loved having every ${destination.name} tour gathered on one page to compare dates, seats, and durations easily.`,
        },
      },
      {
        id: 3,
        author: 'Siti Nurhaliza',
        origin: 'Yogyakarta',
        rating: 5,
        dateLabel: { id: '2 bulan lalu', en: '2 months ago' },
        title: {
          id: 'Pemandangan Papua yang luar biasa',
          en: 'Unforgettable Papua scenery',
        },
        comment: {
          id: `${destination.tagline.id} memang sesuai kenyataan! Tim WhatsApp membantu dari info tiket pesawat sampai titik kumpul.`,
          en: `${destination.tagline.en} lives up to its name! WhatsApp support guided us from flight timing right to the meeting point.`,
        },
      },
    ],
    [destination]
  );

  const otherDestinations = allDestinations
    .filter((d) => d.id !== destination.id)
    .slice(0, 4);

  const waGeneralUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    lang === 'id'
      ? `Halo TravelersPapua, saya ingin bertanya tentang paket tour di ${destination.name}.`
      : `Hello TravelersPapua, I would like to ask about tours in ${destination.name}.`
  );

  const enquiryMessage =
    lang === 'id'
      ? `Halo TravelersPapua, saya ${enquiryName.trim() || 'wisatawan'}. Pertanyaan untuk paket tour di ${destination.name}: ${enquiryMsg.trim() || 'Mohon info jadwal dan ketersediaan kursi terbaru.'}`
      : `Hello TravelersPapua, I am ${enquiryName.trim() || 'a traveler'}. Question about tours in ${destination.name}: ${enquiryMsg.trim() || 'Please share the latest schedule and seat availability.'}`;
  const enquiryWaUrl = buildWhatsAppUrl(settings.whatsappNumber, enquiryMessage);

  const scrollToTrips = () => {
    tripsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const renderTripCard = (pkg: TourPackage) => {
    const op = operators.find((o) => o.id === pkg.operatorId);
    const nextSchedule = pkg.schedules[0];
    const remaining = nextSchedule ? getRemainingQuota(nextSchedule) : 0;
    const netPrice = pkg.pricePerPax - pkg.discountPerPax;
    const totalSeatsOpen = pkg.schedules.reduce((sum, s) => sum + getRemainingQuota(s), 0);

    return (
      <article
        key={pkg.id}
        className="group bg-white rounded-2xl overflow-hidden border border-sky-100 hover:border-[#0066CC]/40 shadow-xs hover:shadow-lg transition-all flex flex-col sm:flex-row"
      >
        <button
          type="button"
          onClick={() => onNavigate({ page: 'package-detail', slug: pkg.slug })}
          className="relative w-full sm:w-[215px] h-[168px] sm:h-auto shrink-0 overflow-hidden text-left cursor-pointer"
        >
          <ResilientImage
            src={pkg.imageUrl}
            alt={pkg.title[lang]}
            fallbackTheme={pkg.imageFallbackTheme}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#06233B]/75 via-transparent to-transparent" />
          <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide shadow-sm ${
                pkg.tripType === 'group_tours'
                  ? 'bg-[#FACC15] text-[#0B2D48]'
                  : 'bg-[#0B3B73] text-white'
              }`}
            >
              {getCategoryLabel(categories, pkg.tripType, lang)}
            </span>
          </div>
          <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] font-bold text-white">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3 text-[#FACC15]" />
              {pkg.durationDays}H{pkg.durationNights}M
            </span>
            <span className="tabular-nums bg-[#0B2D48]/65 px-2 py-0.5 rounded-full">
              {remaining} {t.featured.seatsLeft}
            </span>
          </div>
        </button>

        <div className="p-4 sm:p-5 flex-1 min-w-0 flex flex-col justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500 mb-1">
              <span className="inline-flex items-center gap-1 font-semibold text-[#0066CC]">
                <Calendar className="w-3 h-3" />
                {nextSchedule
                  ? formatShortDate(nextSchedule.departureDate, lang)
                  : lang === 'id'
                  ? 'Jadwal fleksibel'
                  : 'Flexible dates'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {pkg.schedules.length} {lang === 'id' ? 'jadwal' : 'dates'} ({totalSeatsOpen}{' '}
                {lang === 'id' ? 'kursi' : 'seats'})
              </span>
            </div>

            <h3 className="text-base sm:text-lg font-extrabold text-[#0B2D48] leading-snug">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'package-detail', slug: pkg.slug })}
                className="text-left hover:text-[#0066CC] transition-colors cursor-pointer"
              >
                {pkg.title[lang]}
              </button>
            </h3>

            <p className="mt-1.5 text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed">
              {pkg.summary[lang]}
            </p>

            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3 h-3 text-[#0066CC] shrink-0" />
                <span className="truncate max-w-[200px] sm:max-w-[240px]">
                  {pkg.meetingPoint[lang]}
                </span>
              </span>
              {op && (
                <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                  <ShieldCheck className="w-3 h-3 shrink-0" />
                  {op.name}
                </span>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="tabular-nums leading-tight">
              {pkg.discountPerPax > 0 && (
                <span className="block text-[11px] text-slate-400 line-through leading-none mb-0.5">
                  {formatDualPrice(pkg.pricePerPax, lang, usdRate).primary}
                </span>
              )}
              <div className="flex items-baseline gap-1">
                <span className="text-lg sm:text-xl font-extrabold text-[#0066CC]">
                  {formatDualPrice(netPrice, lang, usdRate, pkg.priceUsdOverride).primary}
                </span>
                <span className="text-xs text-slate-500">{t.featured.perPax}</span>
              </div>
              <span className="block text-[11px] font-semibold text-slate-500">
                ≈ {formatDualPrice(netPrice, lang, usdRate, pkg.priceUsdOverride).secondary} {lang === 'id' ? 'USD' : 'IDR'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onNavigate({ page: 'package-detail', slug: pkg.slug })}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0066CC] hover:bg-[#0052A3] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{t.featured.viewDetails}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </article>
    );
  };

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
          onClick={() => onNavigate({ page: 'destinations' })}
          className="hover:text-[#0066CC] cursor-pointer"
        >
          {t.nav.destinations}
        </button>
        <span aria-hidden="true">›</span>
        <span className="font-bold text-[#0B2D48]">{destination.name}</span>
      </nav>

      {/* 2. Hero Banner matching PackageDetailView */}
      <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden shadow-lg min-h-[290px] sm:min-h-[390px] lg:min-h-[430px] flex flex-col justify-between">
        <div className="absolute inset-0">
          <ResilientImage
            src={destination.imageUrl}
            alt={destination.name}
            fallbackTheme={destination.imageFallbackTheme}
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
                ? 'Simpan Kota'
                : 'Save City'}
            </span>
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 h-8 px-2.5 sm:h-9 sm:px-3 rounded-full bg-white/95 text-[#0B2D48] hover:bg-white text-xs font-bold shadow-md cursor-pointer"
            aria-label={lang === 'id' ? 'Bagikan destinasi' : 'Share destination'}
          >
            {shareCopied ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Share2 className="w-3.5 h-3.5" />
            )}
            {shareCopied && (
              <span className="text-[11px] text-emerald-700">
                {lang === 'id' ? 'Tersalin' : 'Copied'}
              </span>
            )}
          </button>
        </div>

        {/* Bottom overlay: Left title + rating / Right yellow price card + glass pills */}
        <div className="relative z-10 p-4 sm:p-7 lg:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-6">
          <div className="max-w-2xl text-white">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-2">
              <span className="px-2.5 py-1 rounded-full bg-[#FACC15] text-[#0B2D48] text-[10px] sm:text-[11px] font-extrabold tracking-wide uppercase">
                {publishedPackages.length} TOURS · {destination.provinceName}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white/90 text-[#0B2D48] text-[10px] sm:text-[11px] font-bold uppercase">
                {destCategoryLabel}
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl lg:text-[44px] font-extrabold leading-[1.08] drop-shadow-sm">
              {destination.name}
            </h1>

            <p className="mt-2 text-xs sm:text-sm text-sky-100 font-medium flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-[#FACC15] font-bold">{destination.tagline[lang]}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#FACC15]" />
                {destination.regency}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Star className="w-3.5 h-3.5 text-[#FACC15] fill-[#FACC15]" />
                <strong className="text-white">{rating.toFixed(1)}</strong>
                <span>
                  ({reviewCount} {lang === 'id' ? 'ulasan' : 'reviews'})
                </span>
              </span>
            </p>
          </div>

          <div className="flex flex-col items-stretch sm:items-end gap-2 w-full lg:w-[260px] shrink-0">
            <button
              type="button"
              onClick={scrollToTrips}
              className="text-left bg-gradient-to-r from-[#FACC15] to-[#F59E0B] text-[#0B2D48] rounded-2xl px-4 py-2.5 shadow-lg hover:brightness-105 transition cursor-pointer"
            >
              <span className="block text-[9.5px] font-extrabold tracking-[0.14em] uppercase opacity-80">
                {lang === 'id' ? 'TOURS MULAI DARI' : 'TOURS FROM'}
              </span>
              <div className="flex items-baseline gap-1 tabular-nums">
                <span className="text-lg sm:text-2xl font-extrabold leading-tight">
                  {formatDualPrice(lowestNetPrice, lang, usdRate).primary}
                </span>
                <span className="text-[11px] font-bold opacity-85">{t.featured.perPax}</span>
              </div>
              <span className="block text-[11px] font-bold opacity-85 tabular-nums leading-tight mt-0.5">
                ≈ {formatDualPrice(lowestNetPrice, lang, usdRate).secondary} {t.featured.perPax}
              </span>
            </button>

            <div className="hidden sm:flex flex-col gap-1.5 w-full">
              <div className="bg-[#0B2D48]/55 backdrop-blur-md border border-white/25 rounded-xl px-3 py-1.5 text-white flex items-center gap-2">
                <Compass className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
                <div className="min-w-0 leading-tight">
                  <span className="block text-[9px] uppercase tracking-wider text-sky-200 font-bold">
                    {lang === 'id' ? 'Pilihan Paket' : 'Available Trips'}
                  </span>
                  <span className="block text-[11px] font-bold">
                    {publishedPackages.length} {lang === 'id' ? 'Paket Tour' : 'Tours'}
                    {uniqueCategoryCount > 1 ? ` · ${uniqueCategoryCount} ${lang === 'id' ? 'Kategori' : 'Categories'}` : ''}
                  </span>
                </div>
              </div>
              <div className="bg-[#0B2D48]/55 backdrop-blur-md border border-white/25 rounded-xl px-3 py-1.5 text-white flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                <div className="min-w-0 leading-tight">
                  <span className="block text-[9px] uppercase tracking-wider text-sky-200 font-bold">
                    {lang === 'id' ? 'Durasi Rekomendasi' : 'Recommended Stay'}
                  </span>
                  <span className="block text-[11px] font-bold">{destination.durationHint}</span>
                </div>
              </div>
              <div className="bg-[#0B2D48]/55 backdrop-blur-md border border-white/25 rounded-xl px-3 py-1.5 text-white flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <div className="min-w-0 leading-tight">
                  <span className="block text-[9px] uppercase tracking-wider text-sky-200 font-bold">
                    {lang === 'id' ? 'Musim Terbaik' : 'Best Season'}
                  </span>
                  <span className="block text-[11px] font-bold truncate">
                    {destination.bestTimeToVisit[lang]}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Thumbnail Gallery Strip + View All Photos */}
      <div className="mt-3 sm:mt-4 grid grid-cols-3 sm:grid-cols-4 gap-2 sm:gap-3">
        {gallery.slice(0, 4).map((photo, idx) => {
          const desktopLastIdx = Math.min(3, gallery.length - 1);
          const mobileLastIdx = Math.min(2, gallery.length - 1);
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
                      {lang === 'id' ? `Lihat ${gallery.length} Foto` : `View All ${gallery.length}`}
                    </span>
                  </span>
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 4. Quick Facts Metadata Strip (6 items) */}
      <div className="mt-4 bg-white rounded-2xl border border-sky-100 shadow-xs p-3 sm:p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-2 lg:divide-x divide-sky-100">
        {[
          {
            icon: Users,
            label: lang === 'id' ? 'TOURS AKTIF' : 'ACTIVE TOURS',
            val: `${publishedPackages.length} ${lang === 'id' ? 'Paket Tersedia' : 'Active Tours'}`,
          },
          {
            icon: Clock,
            label: lang === 'id' ? 'DURASI IDEAL' : 'IDEAL STAY',
            val: destination.durationHint,
          },
          {
            icon: Sparkles,
            label: lang === 'id' ? 'KATEGORI' : 'CATEGORY',
            val: destCategoryLabel,
          },
          {
            icon: MapPin,
            label: lang === 'id' ? 'PROVINSI' : 'PROVINCE',
            val: destination.provinceName,
          },
          {
            icon: Calendar,
            label: lang === 'id' ? 'MUSIM TERBAIK' : 'BEST SEASON',
            val: destination.bestTimeToVisit[lang],
          },
          {
            icon: Compass,
            label: lang === 'id' ? 'KABUPATEN / KOTA' : 'REGENCY',
            val: destination.regency,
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

      {/* 5. Main Two-Column Content + Sticky Sidebar */}
      <div className="mt-5 sm:mt-7 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-7 items-start">
        <div className="lg:col-span-7 xl:col-span-8 space-y-4 sm:space-y-6">
          {/* PRIMARY: All Open Trips in this City */}
          <section
            ref={tripsSectionRef}
            className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-sky-100 shadow-sm scroll-mt-20"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-4">
              <div>
                <p className="text-[10px] font-extrabold tracking-[0.14em] text-[#0066CC] uppercase">
                  {lang === 'id'
                    ? `PILIHAN TRIP DI ${destination.name.toUpperCase()}`
                    : `TRIPS IN ${destination.name.toUpperCase()}`}
                </p>
                <h2 className="mt-0.5 text-lg sm:text-2xl font-extrabold text-[#0B2D48]">
                  {tripFilter === 'all'
                    ? lang === 'id'
                      ? `Semua Paket Wisata di ${destination.name}`
                      : `All Tour Packages in ${destination.name}`
                    : `${getCategoryLabel(categories, tripFilter, lang)} ${lang === 'id' ? 'di' : 'in'} ${destination.name}`}
                </h2>
              </div>

              <div className="inline-flex items-center p-1 rounded-full bg-sky-50 border border-sky-100 self-start sm:self-auto overflow-x-auto max-w-full">
                {tripFilterTabs.map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setTripFilter(value)}
                    className={`px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      tripFilter === value
                        ? 'bg-[#0066CC] text-white shadow-xs'
                        : 'text-[#0B2D48] hover:text-[#0066CC]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {filteredTrips.length === 0 ? (
              <div className="rounded-2xl bg-sky-50/60 border border-sky-100 p-6 text-center space-y-3">
                <p className="text-sm text-slate-600">
                  {lang === 'id'
                    ? `Belum ada jadwal aktif untuk kategori ini di ${destination.name}. Hubungi tim kami via WhatsApp untuk permintaan khusus.`
                    : `No active schedules in this category for ${destination.name} yet. Reach out on WhatsApp for custom trips.`}
                </p>
                <a
                  href={waGeneralUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#00796B] text-white text-xs font-bold"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>{t.booking.chatWhatsApp}</span>
                </a>
              </div>
            ) : (
              <div className="space-y-4">{filteredTrips.map(renderTripCard)}</div>
            )}
          </section>

          {/* Spots, Activities & Tags */}
          <section className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-sky-100 shadow-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-[10px] font-extrabold tracking-[0.14em] text-[#0066CC] uppercase mb-2">
                  {lang === 'id' ? 'SPOT & AKTIVITAS POPULER' : 'TOP SPOTS & ACTIVITIES'}
                </p>
                <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700">
                  {destination.activities.map((act, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#0066CC] shrink-0 mt-0.5" />
                      <span>{act[lang]}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-[10px] font-extrabold tracking-[0.14em] text-[#0066CC] uppercase mb-2">
                  {lang === 'id' ? 'TAG & KARAKTER WISATA' : 'TRAVEL TAGS'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <span className="px-2.5 py-1 rounded-full bg-sky-50 text-[#0B3B73] text-xs font-semibold">
                    {destCategoryLabel}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-sky-50 text-[#0B3B73] text-xs font-semibold">
                    {destination.provinceName}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-semibold">
                    {lang === 'id' ? 'Ramah Solo Traveler' : 'Solo Friendly'}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                    {lang === 'id' ? 'Pemandu Lokal Resmi' : 'Licensed Local Guides'}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-bold text-[#0066CC]">
                  <span>#OpenTrip{destination.name.replace(/\s+/g, '')}</span>
                  <span>#ExplorePapua</span>
                  <span>#{destination.provinceName.replace(/\s+/g, '')}</span>
                </div>
              </div>
            </div>
          </section>

          {/* Expandable City Overview */}
          <section className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-sky-100 shadow-xs">
            <p className="text-[10px] font-extrabold tracking-[0.14em] text-[#0066CC] uppercase">
              {lang === 'id' ? 'TENTANG KOTA' : 'ABOUT THE CITY'}
            </p>
            <h2 className="mt-1 text-lg sm:text-2xl font-extrabold text-[#0B2D48]">
              {lang === 'id' ? `Mengenal ${destination.name}` : `Overview of ${destination.name}`}
            </h2>
            <p
              className={`mt-2.5 text-sm text-slate-700 leading-relaxed ${
                overviewExpanded ? '' : 'line-clamp-3'
              }`}
            >
              {destination.description[lang]} {destination.essentialInfo[lang]}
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
              {lang === 'id' ? `Sorotan Utama ${destination.name}` : `${destination.name} Highlights`}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {destination.activities.map((hl, idx) => (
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

          {/* Location Map + Google Maps Button */}
          <section className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-sky-100 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-extrabold tracking-[0.14em] text-[#0066CC] uppercase">
                  {destination.provinceName}
                </p>
                <h2 className="text-lg sm:text-2xl font-extrabold text-[#0B2D48]">
                  {lang === 'id' ? `Lokasi ${destination.name} di Peta` : `${destination.name} on Map`}
                </h2>
              </div>
              <a
                href={mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-sky-50 hover:bg-[#0066CC] text-[#0066CC] hover:text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0"
              >
                <span>{lang === 'id' ? 'Buka di Google Maps' : 'Open in Google Maps'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
            <PapuaMap
              destinations={[destination]}
              lang={lang}
              focusSlug={destination.slug}
              heightClass="h-[260px] sm:h-[300px]"
            />
          </section>

          {/* Essential Info */}
          <section className="bg-gradient-to-br from-amber-50/70 via-white to-sky-50/50 rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-amber-100 shadow-xs flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Info className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-[#0B2D48]">
                {lang === 'id' ? 'Informasi Penting & Persiapan' : 'Essential Travel Info'}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-700 leading-relaxed">
                {destination.essentialInfo[lang]}
              </p>
            </div>
          </section>

          {/* FAQ Accordion */}
          <section className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-sky-100 shadow-xs">
            <h2 className="text-lg sm:text-2xl font-extrabold text-[#0B2D48] mb-3.5">
              {lang === 'id' ? `Pertanyaan Umum (FAQ) ${destination.name}` : `${destination.name} FAQ`}
            </h2>
            <div className="space-y-2">
              {cityFaqs.map((faq, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={idx} className="rounded-xl border border-slate-100 overflow-hidden">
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

          {/* Reviews */}
          <section className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-sky-100 shadow-xs">
            <div className="flex flex-wrap items-end justify-between gap-2 mb-4">
              <div>
                <p className="text-[10px] font-extrabold tracking-[0.14em] text-[#0066CC] uppercase">
                  {lang === 'id' ? 'CERITA WISATAWAN' : 'GUEST STORIES'}
                </p>
                <h2 className="mt-0.5 text-lg sm:text-2xl font-extrabold text-[#0B2D48]">
                  {lang === 'id' ? `Ulasan Trip ${destination.name}` : `${destination.name} Reviews`}
                </h2>
              </div>
              <div className="flex items-center gap-1.5 text-sm font-extrabold text-[#0B2D48] tabular-nums">
                <Star className="w-4 h-4 text-[#FACC15] fill-[#FACC15]" />
                <span>{rating.toFixed(1)}</span>
                <span className="text-xs font-medium text-slate-500">
                  ({reviewCount} {lang === 'id' ? 'ulasan' : 'reviews'})
                </span>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {cityReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-2xl bg-slate-50/70 border border-slate-100 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-xs font-extrabold text-[#0B2D48]">{rev.author}</span>
                    <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-600">
                      <Star className="w-3 h-3 fill-[#FACC15] text-[#FACC15]" />
                      {rev.rating}.0
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mb-2">
                    {rev.origin} · {rev.dateLabel[lang]}
                  </p>
                  <h3 className="text-xs font-extrabold text-[#0B2D48] mb-1">
                    {rev.title[lang]}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{rev.comment[lang]}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[11px] text-slate-400">
              {lang === 'id'
                ? 'Ulasan contoh ditampilkan pada mode pratinjau lokal.'
                : 'Sample reviews shown in local preview mode.'}
            </p>
          </section>

          {/* Ask About Trips in This City */}
          <section className="bg-gradient-to-br from-[#EFF8FF] to-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-sky-100 shadow-xs">
            <h2 className="text-lg sm:text-xl font-extrabold text-[#0B2D48]">
              {lang === 'id'
                ? `Tanya Tentang Tours di ${destination.name}`
                : `Ask About ${destination.name} Tours`}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 mb-4">
              {lang === 'id'
                ? 'Butuh rekomendasi tanggal, tiket pesawat, atau rombongan kantor? Kirim langsung ke WhatsApp tim kami.'
                : 'Need advice on dates, flights, or group trips? Message our WhatsApp team directly.'}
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
                  lang === 'id' ? 'Tulis pertanyaan singkat Anda...' : 'Write your question...'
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

        {/* Sticky Right Summary Sidebar */}
        <aside className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-20 space-y-4">
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-sky-100 shadow-lg space-y-4">
            <div className="pb-3 border-b border-slate-100">
              <p className="text-[10px] font-extrabold tracking-[0.14em] text-[#0066CC] uppercase">
                {destination.provinceName}
              </p>
              <h2 className="mt-0.5 text-lg sm:text-xl font-extrabold text-[#0B2D48]">
                {lang === 'id' ? `Ringkasan Tours ${destination.name}` : `${destination.name} Tours Summary`}
              </h2>
              <div className="mt-1.5 tabular-nums">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xs text-slate-500">{lang === 'id' ? 'Mulai' : 'From'}</span>
                  <span className="text-2xl font-extrabold text-[#0066CC]">
                    {formatDualPrice(lowestNetPrice, lang, usdRate).primary}
                  </span>
                  <span className="text-xs text-slate-500">{t.featured.perPax}</span>
                </div>
                <span className="block text-[11px] font-semibold text-slate-500">
                  ≈ {formatDualPrice(lowestNetPrice, lang, usdRate).secondary} {lang === 'id' ? 'USD' : 'IDR'}
                </span>
              </div>
            </div>

            {publishedPackages.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#0B2D48]">
                  {lang === 'id'
                    ? `Daftar Tours (${publishedPackages.length})`
                    : `Available Tours (${publishedPackages.length})`}
                </p>
                {publishedPackages.map((pkg) => {
                  const net = pkg.pricePerPax - pkg.discountPerPax;
                  const next = pkg.schedules[0];
                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => onNavigate({ page: 'package-detail', slug: pkg.slug })}
                      className="w-full p-2.5 rounded-xl bg-sky-50/70 hover:bg-sky-100/80 border border-sky-100 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <span className="block text-xs font-extrabold text-[#0B2D48] truncate">
                          {pkg.title[lang]}
                        </span>
                        <span className="block text-[10.5px] text-slate-500 tabular-nums">
                          {pkg.durationDays}H{pkg.durationNights}M
                          {next ? ` · ${next.departureDate}` : ''}
                        </span>
                      </div>
                      <div className="text-right tabular-nums leading-tight shrink-0">
                        <span className="block text-xs font-extrabold text-[#0066CC] whitespace-nowrap">
                          {formatDualPrice(net, lang, usdRate, pkg.priceUsdOverride).primary}
                        </span>
                        <span className="block text-[10px] font-semibold text-slate-500 whitespace-nowrap">
                          ≈ {formatDualPrice(net, lang, usdRate, pkg.priceUsdOverride).secondary}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="pt-3 border-t border-slate-100 space-y-2.5 text-xs text-slate-600">
              <div className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-[#0066CC] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#0B2D48]">
                    {lang === 'id' ? 'Durasi Rekomendasi:' : 'Recommended Stay:'}
                  </strong>{' '}
                  {destination.durationHint}
                </span>
              </div>
              <div className="flex items-start gap-2">
                <Calendar className="w-4 h-4 text-[#0066CC] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#0B2D48]">
                    {lang === 'id' ? 'Musim Terbaik:' : 'Best Season:'}
                  </strong>{' '}
                  {destination.bestTimeToVisit[lang]}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={scrollToTrips}
              className="w-full py-3 rounded-full bg-[#0066CC] hover:bg-[#0052A3] text-white text-sm font-bold shadow-md transition-colors cursor-pointer"
            >
              {lang === 'id'
                ? `Lihat ${publishedPackages.length} Tours di ${destination.name}`
                : `View ${publishedPackages.length} Tours`}
            </button>

            <button
              type="button"
              onClick={() =>
                onNavigate({
                  page: 'packages',
                  destinationSlug: destination.slug,
                  tripType: 'all',
                })
              }
              className="w-full py-2.5 rounded-full bg-sky-50 hover:bg-sky-100 text-[#0B3B73] text-xs font-bold transition-colors cursor-pointer"
            >
              {lang === 'id' ? 'Buka di Katalog Tours' : 'Open in Tours Catalog'}
            </button>

            <a
              href={waGeneralUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full py-2.5 rounded-full border border-emerald-600/40 text-emerald-700 hover:bg-emerald-50 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{t.booking.chatWhatsApp}</span>
            </a>
          </div>
        </aside>
      </div>

      {/* 6. Other Papua Cities */}
      {otherDestinations.length > 0 && (
        <section className="mt-8 sm:mt-12 pt-6 sm:pt-8 border-t border-sky-100">
          <div className="flex items-end justify-between gap-2 mb-4">
            <div>
              <p className="text-[10px] font-extrabold tracking-[0.14em] text-[#0066CC] uppercase">
                {lang === 'id' ? 'JELAJAHI KOTA LAINNYA' : 'EXPLORE MORE CITIES'}
              </p>
              <h2 className="mt-0.5 text-lg sm:text-2xl font-extrabold text-[#0B2D48]">
                {lang === 'id' ? 'Destinasi Papua Lainnya' : 'Other Papua Destinations'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'destinations' })}
              className="text-xs sm:text-sm font-bold text-[#0066CC] hover:text-[#004A99] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>{t.topDestinations.cta}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4">
            {otherDestinations.map((dest) => (
              <button
                key={dest.id}
                type="button"
                onClick={() => onNavigate({ page: 'destination-detail', slug: dest.slug })}
                className="group relative h-[108px] sm:h-[130px] rounded-2xl overflow-hidden text-left shadow-xs hover:shadow-md transition-all cursor-pointer"
              >
                <ResilientImage
                  src={dest.imageUrl}
                  alt={dest.name}
                  fallbackTheme={dest.imageFallbackTheme}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#06233B]/88 via-[#06233B]/25 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-3 text-white">
                  <p className="text-[10px] text-sky-200 font-semibold truncate">
                    {dest.provinceName}
                  </p>
                  <p className="text-sm font-extrabold leading-tight truncate">{dest.name}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 7. Mobile Sticky Bottom CTA */}
      <div
        className="lg:hidden fixed inset-x-0 z-30 bg-white/97 backdrop-blur-md border-t border-sky-100 shadow-[0_-6px_18px_rgba(6,50,92,0.10)] px-3.5 py-2 flex items-center justify-between gap-3"
        style={{ bottom: 'calc(58px + env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="min-w-0">
          <span className="block text-[9.5px] font-semibold text-slate-500 leading-none">
            {publishedPackages.length} Tours · {lang === 'id' ? 'Mulai' : 'From'}
          </span>
          <span className="block text-sm font-extrabold text-[#0066CC] tabular-nums leading-tight mt-0.5">
            {formatDualPrice(lowestNetPrice, lang, usdRate).primary}
          </span>
          <span className="block text-[10px] font-semibold text-slate-500 tabular-nums leading-tight">
            ≈ {formatDualPrice(lowestNetPrice, lang, usdRate).secondary}
          </span>
        </div>
        <button
          type="button"
          onClick={scrollToTrips}
          className="px-4 py-2 rounded-full bg-[#0066CC] hover:bg-[#0052A3] text-white text-xs font-extrabold shadow-sm cursor-pointer whitespace-nowrap shrink-0"
        >
          {lang === 'id' ? 'Lihat Tours' : 'View Tours'}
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
            onClick={() => setLightboxIdx((i) => ((i ?? 0) - 1 + gallery.length) % gallery.length)}
            className="absolute left-3 sm:left-6 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
            aria-label="Previous photo"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          <div className="max-w-4xl w-full flex flex-col items-center gap-3">
            <div className="w-full max-h-[75vh] aspect-[16/10] rounded-2xl overflow-hidden shadow-2xl bg-black/40">
              <ResilientImage
                src={gallery[lightboxIdx]?.url ?? null}
                alt={gallery[lightboxIdx]?.caption[lang] ?? destination.name}
                fallbackTheme={
                  gallery[lightboxIdx]?.fallbackTheme ?? destination.imageFallbackTheme
                }
                className="w-full h-full object-cover"
              />
            </div>
            <p className="text-xs sm:text-sm text-sky-100 font-medium text-center">
              {gallery[lightboxIdx]?.caption[lang]} ({lightboxIdx + 1}/{gallery.length})
            </p>
          </div>

          <button
            type="button"
            onClick={() => setLightboxIdx((i) => ((i ?? 0) + 1) % gallery.length)}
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
