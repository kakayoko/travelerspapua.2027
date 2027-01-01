import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Clock,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import type {
  AppRoute,
  Article,
  Destination,
  FaqItem,
  Language,
  Operator,
  PlatformSettings,
  TourPackage,
  TripCategory,
} from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { ASSETS } from '../data/seedData';
import {
  DEFAULT_USD_RATE,
  formatDualPrice,
  getRemainingQuota,
  buildWhatsAppUrl,
} from '../utils/booking';
import { getCategoryLabel } from '../utils/cms';
import { AirplaneIllustration, ResilientImage } from './Icons';
import {
  BackpackCompassDecor,
  TravelCompassDecor,
  TifaDrumDecor,
  TrustCommunityBadge,
  TrustExperienceBadge,
  TrustShieldBadge,
  TrustSupportBadge,
} from './PapuaIcons';

interface HomePageProps {
  lang: Language;
  destinations: Destination[];
  packages: TourPackage[];
  operators: Operator[];
  articles: Article[];
  faqs?: FaqItem[];
  categories?: TripCategory[];
  settings: PlatformSettings;
  onNavigate: (route: AppRoute) => void;
  onSubmitContact?: (payload: {
    name: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
  }) => void;
}

export function HomePage({
  lang,
  destinations,
  packages,
  operators,
  articles,
  faqs = [],
  categories = [],
  settings,
  onNavigate,
}: HomePageProps) {
  const t = TRANSLATIONS[lang];
  const [openFaqId, setOpenFaqId] = useState<number | null>(faqs[0]?.id ?? null);
  const [policyTab, setPolicyTab] = useState<'terms' | 'privacy' | 'cancellation'>('terms');
  const [selectedTourCategory, setSelectedTourCategory] = useState<string | null>(null);

  useEffect(() => {
    if (openFaqId === null && faqs.length > 0) {
      setOpenFaqId(faqs[0].id);
    }
  }, [faqs, openFaqId]);

  const heroImageSrc = settings.heroImageUrl || ASSETS.heroRajaAmpat;
  const heroCopy = {
    kicker: settings.heroContent?.kicker?.[lang] || t.hero.kicker,
    titleTop: settings.heroContent?.titleTop?.[lang] || t.hero.titleTop,
    titleHighlight: settings.heroContent?.titleHighlight?.[lang] || t.hero.titleHighlight,
    subtitle: settings.heroContent?.subtitle?.[lang] || t.hero.subtitle,
    scriptAccent: settings.heroContent?.scriptAccent?.[lang] || t.hero.scriptAccent,
  };

  const compactDestinations = destinations.slice(0, 8);
  const publishedPackages = packages.filter((p) => p.published);
  const activeTourCategories = categories
    .filter((c) => c.group === 'trip_type' && c.active)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const tourCategories: ReadonlyArray<{
    slug: string;
    name: string;
    description: string;
    imageUrl: string | null;
    fallbackTheme: 'wamena' | 'ocean' | 'forest' | 'coast';
    count: number;
  }> = (
    activeTourCategories.length > 0
      ? activeTourCategories.map((c) => {
          const matching = publishedPackages.filter((p) => p.tripType === c.slug);
          return {
            slug: c.slug,
            name: c.name[lang] || c.name.id,
            description: c.description?.[lang] || c.description?.id || '',
            imageUrl: c.imageUrl || matching[0]?.imageUrl || null,
            fallbackTheme: matching[0]?.imageFallbackTheme ?? 'ocean',
            count: matching.length,
          };
        })
      : [
          { slug: 'group_tours', name: 'Group Tours', description: lang === 'id' ? 'Perjalanan seru bersama rombongan' : 'Fun shared group journeys' },
          { slug: 'underwater_tours', name: 'Underwater Tours', description: lang === 'id' ? 'Diving & snorkeling terbaik Papua' : 'Best diving & snorkeling' },
          { slug: 'culture_tours', name: 'Culture Tours', description: lang === 'id' ? 'Tradisi & kampung adat autentik' : 'Authentic tribal heritage' },
          { slug: 'trekking_tours', name: 'Trekking Tours', description: lang === 'id' ? 'Pendakian karst & lembah alam' : 'Karst & valley trekking' },
          { slug: 'wildlife_nature_tours', name: 'Wildlife / Nature Tours', description: lang === 'id' ? 'Birdwatching & ekosistem liar' : 'Birdwatching & wild nature' },
        ].map((item) => {
          const matching = publishedPackages.filter((p) => p.tripType === item.slug);
          return {
            ...item,
            imageUrl: matching[0]?.imageUrl || null,
            fallbackTheme: matching[0]?.imageFallbackTheme ?? 'ocean',
            count: matching.length,
          };
        })
  );
  const activeCategoryMeta = selectedTourCategory
    ? tourCategories.find((c) => c.slug === selectedTourCategory) ?? null
    : null;
  const filteredTours = selectedTourCategory
    ? publishedPackages.filter((p) => p.tripType === selectedTourCategory)
    : [];
  const aboutTitle =
    settings.aboutPage?.title?.[lang] || 'Jelajahi Jejak Tersembunyi Papua, Indonesia';
  const aboutBody =
    settings.aboutPage?.body?.[lang] ||
    (lang === 'id'
      ? 'Hi, kami TravelersPapua — berlokasi di Sorong, Papua Barat Daya, Indonesia. Kami memberikan informasi dan akan menemani Anda untuk berkunjung serta menjelajahi keindahan Papua Barat Daya di berbagai kota dan destinasi di dalamnya. Dapatkan inspirasi dari berbagai kemungkinan wisata di Papua Barat Daya yang kami tawarkan. Kami dengan senang hati akan mengatur perjalanan Anda.'
      : 'Hi, we are TravelersPapua — based in Sorong, Southwest Papua, Indonesia. We provide guidance and accompany you to visit and explore the beauty of Southwest Papua across its cities and islands. Get inspired by the tour possibilities we offer, and we will gladly arrange your journey.');
  const travelTips = articles.slice(0, 3);
  const tripsSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scopeEl = tripsSectionRef.current;
    if (prefersReduced || !scopeEl) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      const headerEl = scopeEl.querySelector<HTMLElement>('[data-trips-header]');
      if (headerEl) {
        gsap.fromTo(
          headerEl,
          { y: 16, opacity: 0.01 },
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: scopeEl,
              start: 'top 92%',
              once: true,
            },
          }
        );
      }
    }, scopeEl);

    return () => ctx.revert();
  }, []);

  const trustItems = [
    { icon: TrustShieldBadge, title: t.trust.safe.title, sub: t.trust.safe.sub },
    { icon: TrustSupportBadge, title: t.trust.support.title, sub: t.trust.support.sub },
    { icon: TrustCommunityBadge, title: t.trust.community.title, sub: t.trust.community.sub },
    { icon: TrustExperienceBadge, title: t.trust.experience.title, sub: t.trust.experience.sub },
  ];

  return (
    <div className="w-full overflow-x-clip">
      {/* 1. HERO SECTION — Video Background with Text Overlay & Piaynemo Theme */}
      <section className="relative min-h-[440px] sm:min-h-[490px] lg:min-h-[540px] flex flex-col justify-between overflow-x-clip bg-[#031526]">
        {/* Video Background with Piaynemo poster fallback */}
        <div className="absolute inset-0 overflow-hidden">
          <video
            autoPlay
            muted
            loop
            playsInline
            poster={heroImageSrc}
            className="w-full h-full object-cover object-center scale-[1.01]"
          >
            <source src="https://assets.mixkit.co/videos/preview/mixkit-aerial-view-of-sea-shores-and-islands-41584-large.mp4" type="video/mp4" />
          </video>
          <div className="absolute inset-0 bg-gradient-to-r from-[#04366B]/82 via-[#085296]/42 to-[#0B2D48]/30" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#041E35] via-[#062947]/30 to-[#042B55]/35" />
        </div>

        {/* Animated explorer compass rose travel icon */}
        <div className="hidden sm:block absolute top-10 left-4 lg:left-6 w-14 h-14 lg:w-[72px] lg:h-[72px] pointer-events-none animate-float-slow z-10 drop-shadow-md">
          <TravelCompassDecor className="w-full h-full" />
        </div>

        {/* Authentic Papua Carved Tifa Drum */}
        <div className="hidden md:block absolute bottom-2 lg:bottom-3 -left-4 lg:left-0 w-28 lg:w-40 pointer-events-none z-20 drop-shadow-2xl">
          <TifaDrumDecor />
        </div>

        {/* Backpack + Compass */}
        <div className="hidden md:block absolute bottom-3 lg:bottom-4 right-0 lg:right-2 w-36 lg:w-48 pointer-events-none z-20 drop-shadow-2xl">
          <BackpackCompassDecor />
        </div>

        {/* Animated airplane soaring */}
        <div className="hidden sm:block absolute top-6 lg:top-8 right-[12%] lg:right-[15%] w-36 lg:w-48 pointer-events-none animate-plane-glide z-10">
          <AirplaneIllustration />
        </div>

        {/* Handwritten script accent on the right */}
        <div className="hidden lg:block absolute top-32 right-[7%] text-white z-10 rotate-[-6deg] pointer-events-none">
          <p className="font-script text-[46px] font-bold leading-none drop-shadow-md">
            {heroCopy.scriptAccent}
          </p>
          <svg viewBox="0 0 180 14" className="w-40 mt-1 text-[#FACC15]" fill="none" aria-hidden="true">
            <path d="M4 10 Q90 1 176 8" stroke="currentColor" strokeWidth="3.8" strokeLinecap="round" />
          </svg>
        </div>

        {/* Main Hero Content (Buttons and Logo inside the Piaynemo background banner) */}
        <div className="relative z-20 max-w-[1220px] w-full mx-auto px-4 sm:px-8 lg:px-14 pt-8 sm:pt-14 lg:pt-16 pb-6 sm:pb-8">
          <div className="max-w-2xl md:pl-12 lg:pl-16 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white shadow-sm">
              <span className="w-2 h-2 rounded-full bg-[#FACC15] animate-ping" />
              <span className="text-[11px] sm:text-xs font-extrabold tracking-[0.18em] uppercase">
                {heroCopy.kicker}
              </span>
            </div>

            <h1
              className="font-extrabold tracking-tight leading-[1.03] drop-shadow-md"
              style={{ fontSize: 'clamp(2.25rem, 6vw, 4.5rem)', textWrap: 'balance' }}
            >
              <span className="block text-white">{heroCopy.titleTop}</span>
              <span className="block text-[#FACC15]">{heroCopy.titleHighlight}</span>
            </h1>

            <p className="text-sm sm:text-base lg:text-lg text-white/95 font-medium leading-relaxed max-w-lg drop-shadow">
              {heroCopy.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'packages', tripType: 'all' })}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FACC15] hover:bg-yellow-300 text-[#0B2D48] text-xs sm:text-sm font-extrabold shadow-lg transition-all hover:scale-105 cursor-pointer"
              >
                <span>{lang === 'id' ? 'Jelajahi Paket Tour' : 'Explore Tour Packages'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href={buildWhatsAppUrl(settings.whatsappNumber, lang === 'id' ? 'Halo TravelersPapua, saya ingin konsultasi trip.' : 'Hello TravelersPapua, I want to consult a trip.')}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/15 hover:bg-white/25 border border-white/30 backdrop-blur-md text-white text-xs sm:text-sm font-bold transition-all cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 text-[#FACC15]" />
                <span>{lang === 'id' ? 'Konsultasi WhatsApp' : 'WhatsApp Consultation'}</span>
              </a>
            </div>
          </div>
        </div>

        {/* Soft rolling ocean wave edge */}
        <div className="relative z-20 h-16 sm:h-20 lg:h-24 pointer-events-none">
          <svg
            viewBox="0 0 1440 120"
            className="absolute inset-x-0 bottom-0 w-full h-16 sm:h-20 lg:h-24 pointer-events-none"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M0,78 C90,26 175,30 250,62 C335,20 450,24 540,58 C655,14 785,22 890,56 C995,20 1125,28 1225,62 C1310,28 1390,34 1440,68 L1440,120 L0,120 Z"
              fill="#0A4369"
              opacity="0.46"
            />
            <path
              d="M0,92 C120,58 240,68 370,92 C510,56 670,70 810,94 C950,62 1120,66 1270,92 C1360,72 1410,74 1440,86 L1440,120 L0,120 Z"
              fill="#041E35"
              opacity="0.88"
            />
          </svg>
        </div>
      </section>

      {/* 2. TOP DESTINATIONS IN PAPUA — Compact Small Boxes Grid */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-9 pb-5">
        <div className="flex flex-wrap items-end justify-between gap-2.5 mb-3.5">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-[11px] font-extrabold tracking-[0.14em] text-[#FACC15]">
                {t.topDestinations.kicker}
              </p>
              <span className="h-px w-10 bg-sky-300/45" aria-hidden="true" />
            </div>
            <h2 className="mt-0.5 text-xl sm:text-2xl font-extrabold text-white leading-tight drop-shadow-xs">
              {t.topDestinations.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigate({ page: 'destinations' })}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[34px] rounded-full border border-white/30 bg-white/12 backdrop-blur-xs text-white hover:bg-[#FACC15] hover:border-[#FACC15] hover:text-[#0B2D48] text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>{t.topDestinations.cta}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
          {compactDestinations.map((dest) => {
            const tripCount = packages.filter(
              (p) => p.published && p.destinationId === dest.id
            ).length;
            const badgeLabel = `${tripCount} ${lang === 'id' ? 'Tour' : 'Tours'}`;
            return (
              <button
                key={dest.id}
                type="button"
                onClick={() => onNavigate({ page: 'destination-detail', slug: dest.slug })}
                className="group relative h-[96px] sm:h-[108px] rounded-xl overflow-hidden text-left shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0066CC]"
                aria-label={`${dest.name} — ${badgeLabel}`}
              >
                <ResilientImage
                  src={dest.imageUrl}
                  alt={dest.name}
                  fallbackTheme={dest.imageFallbackTheme}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#06233B]/90 via-[#06233B]/28 to-[#06233B]/15" />
                {tripCount > 0 && (
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#FACC15] text-[#0B2D48] text-[9.5px] sm:text-[10px] font-extrabold leading-none shadow-xs">
                    {badgeLabel}
                  </span>
                )}
                <div className="absolute inset-x-0 bottom-0 p-2.5 sm:p-3 flex items-end justify-between gap-1.5">
                  <div className="flex items-start gap-1 min-w-0">
                    <MapPin className="w-3.5 h-3.5 text-[#FACC15] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <h3 className="text-[13px] sm:text-sm font-extrabold text-white leading-tight truncate">
                        {dest.name}
                      </h3>
                      <p className="text-[10.5px] sm:text-[11px] text-sky-100/95 truncate">
                        {dest.tagline[lang]}
                      </p>
                    </div>
                  </div>
                  <span className="w-6 h-6 rounded-full bg-white/95 text-[#0B2D48] group-hover:bg-[#FACC15] flex items-center justify-center shrink-0 transition-colors">
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. TRUST STRIP */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
        <div className="bg-white rounded-2xl sm:rounded-3xl p-3 sm:p-6 shadow-[0_12px_32px_rgba(11,45,72,0.07)] border border-sky-100 flex items-center">
          <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-x-2.5 gap-y-2.5 sm:gap-2 items-center sm:items-start sm:divide-x divide-sky-100">
            {trustItems.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex sm:block items-center gap-2 sm:text-center px-1 sm:px-2"
                >
                  <div className="flex justify-center shrink-0 sm:mb-2.5">
                    <Icon className="w-8 h-8 sm:w-12 sm:h-12" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-[11.5px] sm:text-sm font-extrabold text-[#0B2D48] leading-tight">
                      {item.title}
                    </h3>
                    <p className="mt-0.5 sm:mt-1 text-[10px] sm:text-xs text-slate-500 leading-tight line-clamp-2 sm:line-clamp-none">
                      {item.sub}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CARA PEMESANAN SECTION — Modern & Compact */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-2 sm:py-3">
        <div className="bg-gradient-to-r from-[#062E57] via-[#0A4680] to-[#062E57] rounded-2xl p-3.5 sm:p-5 text-white shadow-sm border border-sky-400/20">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-extrabold tracking-[0.16em] text-[#FACC15] uppercase">
                {lang === 'id' ? 'LANGKAH MUDAH' : 'EASY STEPS'}
              </p>
              <h2 className="text-sm sm:text-base font-extrabold text-white">
                {lang === 'id' ? 'Cara Pemesanan Trip Papua' : 'How to Book Your Trip'}
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 flex-1 max-w-2xl">
              <div className="p-2 bg-white/10 rounded-xl border border-white/15 flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-lg bg-[#FACC15] text-[#0B2D48] font-black text-xs flex items-center justify-center shrink-0">1</span>
                <div className="min-w-0">
                  <p className="text-[11.5px] font-bold truncate">{lang === 'id' ? 'Pilih Paket & Jadwal' : 'Pick Package & Date'}</p>
                  <p className="text-[9.5px] text-sky-100/80 truncate">{lang === 'id' ? 'Pilih destinasi impian' : 'Select dream destination'}</p>
                </div>
              </div>
              <div className="p-2 bg-white/10 rounded-xl border border-white/15 flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-lg bg-[#FACC15] text-[#0B2D48] font-black text-xs flex items-center justify-center shrink-0">2</span>
                <div className="min-w-0">
                  <p className="text-[11.5px] font-bold truncate">{lang === 'id' ? 'Isi Data & Transfer' : 'Fill Details & Transfer'}</p>
                  <p className="text-[9.5px] text-sky-100/80 truncate">{lang === 'id' ? 'Unggah bukti transfer' : 'Upload payment receipt'}</p>
                </div>
              </div>
              <div className="p-2 bg-white/10 rounded-xl border border-white/15 flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-lg bg-[#FACC15] text-[#0B2D48] font-black text-xs flex items-center justify-center shrink-0">3</span>
                <div className="min-w-0">
                  <p className="text-[11.5px] font-bold truncate">{lang === 'id' ? 'Trip Dikonfirmasi' : 'Trip Confirmed'}</p>
                  <p className="text-[9.5px] text-sky-100/80 truncate">{lang === 'id' ? 'Siap berangkat ke Papua' : 'Ready for departure'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3b. COMPACT TENTANG KAMI — Sorong, Papua Barat Daya */}
      <section
        id="tentang-kami"
        className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-1 pb-3 sm:pb-4"
      >
        <div className="bg-gradient-to-br from-[#062E57] via-[#0A4680] to-[#0E5DA2] rounded-2xl p-4 sm:p-6 lg:p-7 text-white shadow-sm border border-sky-900/20 flex flex-col lg:flex-row lg:items-center justify-between gap-4 lg:gap-6">
          <div className="max-w-3xl space-y-1.5 sm:space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-extrabold tracking-[0.16em] text-[#FACC15] uppercase">
                {lang === 'id' ? 'TENTANG KAMI' : 'ABOUT US'}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 border border-white/20 text-[10.5px] font-bold text-sky-50">
                <MapPin className="w-3 h-3 text-[#FACC15]" />
                Sorong, Papua Barat Daya
              </span>
            </div>
            <h2 className="text-lg sm:text-2xl font-extrabold leading-tight tracking-tight">
              {aboutTitle}
            </h2>
            <p className="text-xs sm:text-[13.5px] text-sky-50/90 leading-relaxed">
              {aboutBody}
            </p>
          </div>

          <div className="flex flex-wrap lg:flex-col items-center lg:items-end gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'about' })}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FACC15] hover:bg-yellow-300 text-[#0B2D48] text-xs font-extrabold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{lang === 'id' ? 'Profil Lengkap' : 'About Us'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'packages', tripType: 'all' })}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/12 hover:bg-white/20 border border-white/25 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{lang === 'id' ? 'Lihat Semua Tours' : 'Browse All Tours'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4. TOURS BY CATEGORY */}
      <section
        ref={tripsSectionRef}
        id="tours"
        className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-3 sm:pb-5"
      >
        <div
          data-trips-header
          className="flex flex-wrap sm:flex-nowrap items-end justify-between gap-2 sm:gap-4 mb-3 sm:mb-4"
        >
          <div>
            <p className="text-[10px] sm:text-xs font-extrabold tracking-[0.14em] text-[#FACC15]">
              {lang === 'id' ? 'KATEGORI TOURS PAPUA' : 'PAPUA TOUR CATEGORIES'}
            </p>
            <h2 className="mt-0.5 text-lg sm:text-2xl font-extrabold text-white leading-tight drop-shadow-xs">
              {activeCategoryMeta
                ? activeCategoryMeta.name
                : lang === 'id'
                ? 'Pilih Kategori Tour Anda'
                : 'Choose Your Tour Category'}
            </h2>
            {activeCategoryMeta?.description && (
              <p className="mt-0.5 text-xs text-sky-100/85">
                {activeCategoryMeta.description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() =>
              onNavigate({
                page: 'packages',
                tripType: selectedTourCategory ?? 'all',
              })
            }
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-sky-200 hover:text-[#FACC15] cursor-pointer whitespace-nowrap transition-colors"
          >
            <span>
              {activeCategoryMeta
                ? lang === 'id'
                  ? 'Lihat di Katalog'
                  : 'View in Catalog'
                : t.featured.viewAll}
            </span>
            <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>

        {!selectedTourCategory ? (
          <div
            data-category-grid
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3"
          >
            {tourCategories.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                data-category-card={cat.slug}
                onClick={() => setSelectedTourCategory(cat.slug)}
                className="group relative h-[156px] sm:h-[178px] lg:h-[192px] rounded-2xl overflow-hidden text-left shadow-sm hover:shadow-lg transition-all hover:-translate-y-0.5 cursor-pointer border border-sky-100/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0066CC]"
                aria-label={`${cat.name} — ${cat.count} ${lang === 'id' ? 'Tour' : 'Tours'}`}
              >
                <ResilientImage
                  src={cat.imageUrl}
                  alt={cat.name}
                  fallbackTheme={cat.fallbackTheme}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#04213B]/92 via-[#04213B]/38 to-[#04213B]/15" />

                <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#FACC15] text-[#0B2D48] text-[10px] font-extrabold shadow-xs tabular-nums">
                  {cat.count} {cat.count === 1 ? 'Tour' : 'Tours'}
                </span>

                <div className="absolute inset-x-0 bottom-0 p-3 flex flex-col gap-1">
                  <div className="flex items-end justify-between gap-2">
                    <h3 className="text-[13px] sm:text-sm font-extrabold text-white leading-tight">
                      {cat.name}
                    </h3>
                    <span className="w-6 h-6 rounded-full bg-white/95 text-[#0B2D48] group-hover:bg-[#FACC15] flex items-center justify-center shrink-0 transition-colors">
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  {cat.description && (
                    <p className="text-[10.5px] sm:text-[11px] text-sky-100/90 leading-snug line-clamp-2">
                      {cat.description}
                    </p>
                  )}
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              <button
                type="button"
                data-category-back
                onClick={() => setSelectedTourCategory(null)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-bold bg-[#0B3B73] text-white hover:bg-[#0066CC] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{lang === 'id' ? 'Semua Kategori' : 'All Categories'}</span>
              </button>

              {tourCategories.map((cat) => {
                const active = selectedTourCategory === cat.slug;
                return (
                  <button
                    key={cat.slug}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedTourCategory(cat.slug)}
                    className={`px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#0066CC] border-[#0066CC] text-white shadow-xs'
                        : 'bg-white border-sky-100 text-[#0B2D48] hover:border-[#0066CC]/45 hover:text-[#0066CC]'
                    }`}
                  >
                    {cat.name} ({cat.count})
                  </button>
                );
              })}
            </div>

            {filteredTours.length === 0 ? (
              <div className="bg-white rounded-2xl border border-sky-100 p-6 text-center text-xs sm:text-sm text-slate-600">
                {lang === 'id'
                  ? 'Belum ada paket untuk kategori ini saat ini.'
                  : 'No packages are currently listed in this category.'}
              </div>
            ) : (
              <div
                data-trips-grid
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3.5"
              >
                {filteredTours.map((pkg) => {
                  const dest = destinations.find((d) => d.id === pkg.destinationId);
                  const nextSchedule = pkg.schedules[0];
                  const remaining = nextSchedule ? getRemainingQuota(nextSchedule) : 0;
                  const netPrice = pkg.pricePerPax - pkg.discountPerPax;
                  const catLabel = getCategoryLabel(categories, pkg.tripType, lang);

                  return (
                    <article
                      key={pkg.id}
                      data-trip-card
                      className="bg-white rounded-xl sm:rounded-2xl overflow-hidden border border-sky-100/90 shadow-xs hover:shadow-md transition-all flex flex-row sm:flex-col group"
                    >
                      <button
                        type="button"
                        onClick={() => onNavigate({ page: 'package-detail', slug: pkg.slug })}
                        className="relative w-[108px] sm:w-full min-h-[108px] sm:h-[156px] shrink-0 overflow-hidden text-left cursor-pointer"
                      >
                        <ResilientImage
                          src={pkg.imageUrl}
                          alt={pkg.title[lang]}
                          fallbackTheme={pkg.imageFallbackTheme}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0B2D48]/70 via-transparent to-transparent" />
                        <span className="hidden sm:inline-block absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#FACC15] text-[#0B2D48] text-[10px] font-extrabold shadow-xs">
                          {catLabel}
                        </span>
                        <div className="absolute bottom-1.5 sm:bottom-2 left-2 sm:left-3 right-2 sm:right-3 flex flex-col sm:flex-row sm:items-center justify-between text-white text-[10px] sm:text-[11px] font-bold leading-tight">
                          <span className="truncate">{dest?.name ?? 'Papua Barat Daya'}</span>
                          <span className="text-sky-100 sm:text-white shrink-0">
                            {pkg.durationDays}H{pkg.durationNights}M
                          </span>
                        </div>
                      </button>

                      <div className="p-2.5 sm:p-3.5 flex-1 min-w-0 flex flex-col">
                        <div className="text-[10.5px] text-slate-500 flex items-center gap-1.5 mb-0.5">
                          <span className="sm:hidden font-bold text-[#0066CC] truncate">
                            {catLabel}
                          </span>
                          <span className="sm:hidden" aria-hidden="true">·</span>
                          <span className="whitespace-nowrap tabular-nums">
                            {remaining} {t.featured.seatsLeft}
                          </span>
                        </div>

                        <h3 className="text-[12.5px] sm:text-[14.5px] font-extrabold text-[#0B2D48] leading-snug line-clamp-2">
                          <button
                            type="button"
                            onClick={() => onNavigate({ page: 'package-detail', slug: pkg.slug })}
                            className="text-left hover:text-[#0066CC] transition-colors cursor-pointer"
                          >
                            {pkg.title[lang]}
                          </button>
                        </h3>

                        <p className="hidden sm:block mt-1 text-xs text-slate-600 line-clamp-2">
                          {pkg.summary[lang]}
                        </p>

                        <div className="mt-auto pt-2 border-t border-slate-100 flex items-end justify-between gap-2">
                          <div className="min-w-0 tabular-nums leading-tight">
                            {pkg.discountPerPax > 0 && (
                              <span className="hidden sm:block text-[10.5px] text-slate-400 line-through leading-none mb-0.5">
                                {formatDualPrice(pkg.pricePerPax, lang, settings.usdExchangeRate || DEFAULT_USD_RATE).primary}
                              </span>
                            )}
                            <div className="flex flex-wrap items-baseline gap-x-1">
                              <span className="text-[13.5px] sm:text-base font-extrabold text-[#0066CC] whitespace-nowrap">
                                {formatDualPrice(netPrice, lang, settings.usdExchangeRate || DEFAULT_USD_RATE, pkg.priceUsdOverride).primary}
                              </span>
                              <span className="text-[10px] sm:text-[11px] text-slate-500 whitespace-nowrap">
                                {t.featured.perPax}
                              </span>
                            </div>
                            <span className="block text-[10px] sm:text-[11px] font-semibold text-slate-500 whitespace-nowrap">
                              ≈ {formatDualPrice(netPrice, lang, settings.usdExchangeRate || DEFAULT_USD_RATE, pkg.priceUsdOverride).secondary} {lang === 'id' ? 'USD' : 'IDR'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onNavigate({ page: 'package-detail', slug: pkg.slug })}
                            className="px-2.5 sm:px-3.5 py-1.5 rounded-full bg-[#0B3B73] hover:bg-[#0066CC] text-white text-[10.5px] sm:text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                          >
                            {t.featured.viewDetails}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 7. BLOG, INFO & TIPS TRAVELING */}
      <section
        id="blog"
        className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-2 sm:pt-4 pb-2 sm:pb-3"
      >
        <div className="flex flex-wrap sm:flex-nowrap items-end justify-between gap-2 mb-2.5 sm:mb-3">
          <div>
            <p className="text-[10px] font-extrabold tracking-[0.14em] text-[#FACC15]">
              {lang === 'id' ? 'BLOG & TIPS TRAVELING' : 'BLOG & TRAVEL TIPS'}
            </p>
            <h2 className="mt-0.5 text-base sm:text-xl lg:text-2xl font-extrabold text-white leading-tight drop-shadow-xs">
              {lang === 'id'
                ? 'Blog, Panduan & Tips Wisata Papua'
                : 'Papua Travel Blog, Guides & Tips'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'blog' })}
            className="inline-flex items-center gap-1 text-xs font-bold text-sky-200 hover:text-[#FACC15] cursor-pointer whitespace-nowrap transition-colors"
          >
            <span>{lang === 'id' ? 'Lihat Semua Tips' : 'View All Tips'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
          {travelTips.map((article) => (
            <article
              key={article.id}
              className="group bg-white rounded-xl overflow-hidden border border-sky-100/90 shadow-xs hover:shadow-md transition-all flex flex-row items-stretch"
            >
              <button
                type="button"
                onClick={() => onNavigate({ page: 'blog', slug: article.slug })}
                className="relative w-[86px] sm:w-[92px] lg:w-[104px] shrink-0 overflow-hidden text-left cursor-pointer"
              >
                <ResilientImage
                  src={article.imageUrl}
                  alt={article.title[lang]}
                  fallbackTheme={article.imageFallbackTheme}
                  className="w-full h-full min-h-[82px] object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </button>

              <div className="p-2 sm:p-2.5 flex-1 min-w-0 flex flex-col justify-between gap-1">
                <div>
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-500 mb-0.5 tabular-nums">
                    <span className="font-bold text-[#0066CC] truncate">
                      {article.category[lang]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-0.5 whitespace-nowrap">
                      <Clock className="w-2.5 h-2.5" />
                      {article.readTimeMin} {lang === 'id' ? 'mnt' : 'min'}
                    </span>
                  </div>

                  <h3 className="text-xs sm:text-[13px] font-extrabold text-[#0B2D48] leading-snug line-clamp-2">
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'blog', slug: article.slug })}
                      className="text-left hover:text-[#0066CC] transition-colors cursor-pointer"
                    >
                      {article.title[lang]}
                    </button>
                  </h3>

                  <p className="mt-0.5 text-[10.5px] sm:text-[11px] text-slate-600 line-clamp-1 leading-snug">
                    {article.excerpt[lang]}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'blog', slug: article.slug })}
                  className="pt-1 border-t border-slate-100 flex items-center justify-between text-[10.5px] sm:text-[11px] font-bold text-[#0066CC] hover:text-[#004A99] cursor-pointer"
                >
                  <span>{lang === 'id' ? 'Baca Tips Lengkap' : 'Read Full Guide'}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 8. FAQ SECTION — Compact, Modern with Underwater Photo Background */}
      {faqs.length > 0 && (
        <section
          id="faq"
          className="relative max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 my-4 rounded-3xl overflow-hidden shadow-sm"
        >
          {/* Underwater photo background */}
          <div className="absolute inset-0 overflow-hidden">
            <img
              src="/underwater-parallax-bg.jpg"
              alt="Underwater Coral Reef Papua background"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-[#031526]/85 backdrop-blur-[2px]" />
          </div>

          <div className="relative z-10 max-w-4xl mx-auto bg-white/95 backdrop-blur-md rounded-2xl sm:rounded-3xl border border-sky-100 shadow-lg p-4 sm:p-7">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
              <div>
                <p className="text-[10px] font-extrabold tracking-[0.14em] text-[#0066CC]">
                  FAQ
                </p>
                <h2 className="text-base sm:text-xl font-extrabold text-[#0B2D48] leading-tight">
                  {lang === 'id'
                    ? 'Pertanyaan yang Sering Diajukan'
                    : 'Frequently Asked Questions'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'faq' })}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#0066CC] hover:text-[#004A99] cursor-pointer"
              >
                <span>{lang === 'id' ? 'Semua FAQ →' : 'All FAQs →'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {faqs.slice(0, 4).map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div
                    key={faq.id}
                    className={`rounded-xl border transition-colors overflow-hidden ${
                      isOpen
                        ? 'border-sky-200 bg-[#F5FAFF]'
                        : 'border-slate-200 bg-white hover:border-sky-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      aria-expanded={isOpen}
                      className="w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <span className="text-xs font-bold text-[#0B2D48] line-clamp-1">
                        {faq.question[lang]}
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180 text-[#0066CC]' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-3.5 pb-3 pt-1 text-[11.5px] text-slate-600 leading-relaxed border-t border-sky-100">
                        {faq.answer[lang]}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 9. KONTAK SECTION — Contact Cards Only (Message Form moved to Contact Page) */}
      <section
        id="kontak"
        className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6"
      >
        <div className="bg-gradient-to-br from-white via-[#F5FAFF] to-sky-50/70 rounded-2xl border border-sky-100 shadow-sm p-4 sm:p-6 lg:p-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-extrabold tracking-[0.14em] text-[#0066CC]">
                {t.nav.contact.toUpperCase()}
              </p>
              <h2 className="text-base sm:text-xl font-extrabold text-[#0B2D48] leading-tight">
                {lang === 'id' ? 'Hubungi Tim TravelersPapua' : 'Contact TravelersPapua'}
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                {lang === 'id'
                  ? 'Hubungi kami langsung melalui kontak di bawah ini untuk konsultasi trip.'
                  : 'Reach out directly through our contact channels below.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'contact' })}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0066CC] hover:bg-[#0052A3] text-white text-xs font-bold cursor-pointer whitespace-nowrap shadow-xs"
            >
              <span>{lang === 'id' ? 'Buka Halaman Kirim Pesan' : 'Open Message Page'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <a
              href={buildWhatsAppUrl(
                settings.whatsappNumber,
                lang === 'id'
                  ? `Halo ${settings.platformName}, saya ingin bertanya tentang paket wisata Papua.`
                  : `Hello ${settings.platformName}, I would like to ask about Papua tours.`
              )}
              target="_blank"
              rel="noreferrer"
              className="p-3.5 bg-white rounded-xl border border-sky-100 hover:border-[#0066CC] hover:shadow-md transition-all flex items-center gap-3 group"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Phone className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">WhatsApp</p>
                <p className="text-xs font-extrabold text-[#0B2D48] truncate tabular-nums">{settings.whatsappNumber}</p>
              </div>
            </a>

            <a
              href={`mailto:${settings.supportEmail}`}
              className="p-3.5 bg-white rounded-xl border border-sky-100 hover:border-[#0066CC] hover:shadow-md transition-all flex items-center gap-3 group"
            >
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0066CC] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Mail className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Email Support</p>
                <p className="text-xs font-extrabold text-[#0B2D48] truncate">{settings.supportEmail}</p>
              </div>
            </a>

            <a
              href={`https://instagram.com/${settings.instagramHandle}`}
              target="_blank"
              rel="noreferrer"
              className="p-3.5 bg-white rounded-xl border border-sky-100 hover:border-[#0066CC] hover:shadow-md transition-all flex items-center gap-3 group"
            >
              <div className="w-10 h-10 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Instagram className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Instagram</p>
                <p className="text-xs font-extrabold text-[#0B2D48] truncate">@{settings.instagramHandle}</p>
              </div>
            </a>

            <div className="p-3.5 bg-white rounded-xl border border-sky-100 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  {lang === 'id' ? 'Kantor' : 'Office'}
                </p>
                <p className="text-xs font-bold text-[#0B2D48] line-clamp-1">{settings.address}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10. SYARAT & KETENTUAN / KEBIJAKAN SECTION */}
      <section
        id="syarat-ketentuan"
        className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-2 sm:pb-4"
      >
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-sky-100 shadow-sm p-5 sm:p-8 lg:p-10 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-extrabold tracking-[0.14em] text-[#0066CC]">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{lang === 'id' ? 'INFORMASI & KEBIJAKAN' : 'POLICIES & TERMS'}</span>
              </div>
              <h2 className="mt-0.5 text-lg sm:text-2xl lg:text-3xl font-extrabold text-[#0B2D48] leading-tight">
                {t.footer.terms}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onNavigate({ page: 'policies', tab: policyTab })}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#0066CC] hover:text-[#004A99] cursor-pointer whitespace-nowrap"
            >
              <span>{lang === 'id' ? 'Lihat Halaman Kebijakan' : 'View Full Policies'}</span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F5FAFF] rounded-2xl border border-sky-100 w-fit">
            {(
              [
                ['terms', t.footer.terms],
                ['privacy', t.footer.privacy],
                ['cancellation', t.footer.cancellation],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setPolicyTab(key)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  policyTab === key
                    ? 'bg-[#0066CC] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#0066CC]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="p-4 sm:p-6 bg-sky-50/60 rounded-2xl border border-sky-100 text-xs sm:text-sm text-slate-700 leading-relaxed">
            {policyTab === 'terms' && (
              <p>
                {lang === 'id'
                  ? 'Ketentuan Umum TravelersPapua: Seluruh peserta wajib menaati panduan keselamatan lokal, menjaga kelestarian alam dan terumbu karang Raja Ampat, serta memberikan informasi identitas yang valid untuk perizinan dan manifest perjalanan.'
                  : 'General Terms: All participants must follow local safety guidelines, preserve nature and coral reefs, and provide valid identity info for manifests.'}
              </p>
            )}
            {policyTab === 'privacy' && (
              <p>
                {lang === 'id'
                  ? 'Kebijakan Privasi: Data pribadi Anda (nama, email, nomor WhatsApp) dijaga kerahasiaannya dan hanya digunakan untuk keperluan operasional pemesanan, perizinan taman nasional, serta konfirmasi pembayaran.'
                  : 'Privacy Policy: Your personal data is kept confidential and used solely for booking operations and national park permits.'}
              </p>
            )}
            {policyTab === 'cancellation' && (
              <p>
                {lang === 'id'
                  ? 'Kebijakan Pembatalan & Refund: Pembatalan 14 hari sebelum keberangkatan berhak mendapatkan refund 100% (dikurangi biaya administrasi bank). Pembatalan mendadak karena kondisi cuaca ekstrem akan dijadwalkan ulang (reschedule) demi keselamatan.'
                  : 'Cancellation & Refund Policy: Cancellations 14+ days prior receive 100% refund. Weather-related cancellations will be rescheduled for safety.'}
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
