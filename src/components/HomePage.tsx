import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  Clock,
  MapPin,
} from 'lucide-react';
import type {
  AppRoute,
  Article,
  Destination,
  Language,
  Operator,
  PlatformSettings,
  TourPackage,
} from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { ASSETS } from '../data/seedData';
import { formatRupiah, getRemainingQuota } from '../utils/booking';
import { AirplaneIllustration, ResilientImage } from './Icons';
import {
  BackpackCompassDecor,
  CenderawasihIcon,
  HonaiIcon,
  NokenIcon,
  TravelCompassDecor,
  TifaDrumDecor,
  TifaMiniIcon,
  TrustCommunityBadge,
  TrustExperienceBadge,
  TrustShieldBadge,
  TrustSupportBadge,
} from './PapuaIcons';
import { PapuaMap } from './PapuaMap';

interface HomePageProps {
  lang: Language;
  destinations: Destination[];
  packages: TourPackage[];
  operators: Operator[];
  articles: Article[];
  settings: PlatformSettings;
  onNavigate: (route: AppRoute) => void;
}

export function HomePage({
  lang,
  destinations,
  packages,
  operators,
  articles,
  settings,
  onNavigate,
}: HomePageProps) {
  const t = TRANSLATIONS[lang];
  const heroImageSrc = settings.heroImageUrl || ASSETS.heroRajaAmpat;
  const heroCopy = {
    kicker: settings.heroContent?.kicker?.[lang] || t.hero.kicker,
    titleTop: settings.heroContent?.titleTop?.[lang] || t.hero.titleTop,
    titleHighlight: settings.heroContent?.titleHighlight?.[lang] || t.hero.titleHighlight,
    subtitle: settings.heroContent?.subtitle?.[lang] || t.hero.subtitle,
    scriptAccent: settings.heroContent?.scriptAccent?.[lang] || t.hero.scriptAccent,
  };

  const compactDestinations = destinations.slice(0, 8);
  const featuredPackages = packages.filter((p) => p.published && p.featured).slice(0, 3);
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
      const gridEl = scopeEl.querySelector<HTMLElement>('[data-trips-grid]');
      const cardEls = scopeEl.querySelectorAll<HTMLElement>('[data-trip-card]');
      const parallaxEls = scopeEl.querySelectorAll<HTMLElement>('[data-trip-parallax]');

      if (headerEl) {
        gsap.fromTo(
          headerEl,
          { y: 20, opacity: 0.01 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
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

      if (gridEl && cardEls.length) {
        gsap.fromTo(
          cardEls,
          { y: 34, opacity: 0.01, scale: 0.97 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.72,
            stagger: 0.12,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: gridEl,
              start: 'top 90%',
              once: true,
            },
          }
        );
      }

      if (parallaxEls.length) {
        gsap.to(parallaxEls, {
          yPercent: -6,
          ease: 'none',
          scrollTrigger: {
            trigger: scopeEl,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.8,
          },
        });
      }
    }, scopeEl);

    return () => ctx.revert();
  }, [featuredPackages.length]);

  const trustItems = [
    { icon: TrustShieldBadge, title: t.trust.safe.title, sub: t.trust.safe.sub },
    { icon: TrustSupportBadge, title: t.trust.support.title, sub: t.trust.support.sub },
    { icon: TrustCommunityBadge, title: t.trust.community.title, sub: t.trust.community.sub },
    { icon: TrustExperienceBadge, title: t.trust.experience.title, sub: t.trust.experience.sub },
  ];

  const papuaIcons = [
    {
      icon: TifaMiniIcon,
      name: 'Tifa',
      desc:
        lang === 'id'
          ? 'Alat musik pukul tradisional berukir motif Sentani & Asmat.'
          : 'Carved wooden drum with Sentani & Asmat heritage motifs.',
      targetSlug: 'jayapura',
    },
    {
      icon: HonaiIcon,
      name: 'Honai',
      desc:
        lang === 'id'
          ? 'Rumah adat beratap jerami hangat khas Suku Dani di Wamena.'
          : 'Iconic conical thatched highland home of the Dani tribe.',
      targetSlug: 'wamena',
    },
    {
      icon: CenderawasihIcon,
      name: 'Cenderawasih',
      desc:
        lang === 'id'
          ? 'Burung surga endemik Papua simbol keindahan & kehormatan.'
          : 'Endemic Bird of Paradise symbolizing Papua’s natural beauty.',
      targetSlug: 'raja-ampat',
    },
    {
      icon: NokenIcon,
      name: 'Noken',
      desc:
        lang === 'id'
          ? 'Tas anyaman kulit kayu warisan budaya takbenda UNESCO.'
          : 'UNESCO-recognized traditional handwoven bark-fiber bag.',
      targetSlug: 'wamena',
    },
  ];

  return (
    <div className="w-full overflow-x-clip">
      {/* 1. HERO SECTION */}
      <section className="relative min-h-[420px] sm:min-h-[470px] lg:min-h-[520px] flex flex-col justify-between overflow-x-clip">
        {/* Background Raja Ampat aerial */}
        <div className="absolute inset-0 overflow-hidden">
          <img
            src={heroImageSrc}
            alt="Aerial view of Raja Ampat Piaynemo islands and turquoise lagoon in Papua"
            className="w-full h-full object-cover object-center scale-[1.01]"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#04366B]/76 via-[#085296]/34 to-[#0B2D48]/14" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#F5FAFF] via-[#E0F2FE]/12 to-[#042B55]/18" />
        </div>

        {/* Animated explorer compass rose travel icon */}
        <div className="hidden sm:block absolute top-10 left-4 lg:left-6 w-14 h-14 lg:w-[72px] lg:h-[72px] pointer-events-none animate-float-slow z-10 drop-shadow-md">
          <TravelCompassDecor className="w-full h-full" />
        </div>

        {/* Authentic Papua Carved Tifa Drum + tropical foliage (Left edge matching mockup) */}
        <div className="hidden md:block absolute bottom-2 lg:bottom-3 -left-4 lg:left-0 w-28 lg:w-40 pointer-events-none z-20 drop-shadow-2xl">
          <TifaDrumDecor />
        </div>

        {/* Backpack + Straw Hat + Vintage Brass Compass (Right edge matching mockup) */}
        <div className="hidden md:block absolute bottom-3 lg:bottom-4 right-0 lg:right-2 w-36 lg:w-48 pointer-events-none z-20 drop-shadow-2xl">
          <BackpackCompassDecor />
        </div>

        {/* Subtle animated airplane soaring in upper-right sky */}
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

        {/* Main Hero Content */}
        <div className="relative z-20 max-w-[1220px] w-full mx-auto px-4 sm:px-8 lg:px-14 pt-5 sm:pt-14 lg:pt-16 pb-6 sm:pb-8">
          <div className="max-w-2xl md:pl-12 lg:pl-16">
            <div className="flex items-center gap-3 text-white/95 mb-2.5">
              <span className="text-[11px] sm:text-xs font-extrabold tracking-[0.22em]">
                {heroCopy.kicker}
              </span>
              <span className="h-px w-14 sm:w-20 bg-white/75" aria-hidden="true" />
            </div>

            <h1
              className="font-extrabold tracking-tight leading-[1.03] drop-shadow-md"
              style={{ fontSize: 'clamp(2.25rem, 6vw, 4.5rem)', textWrap: 'balance' }}
            >
              <span className="block text-white">{heroCopy.titleTop}</span>
              <span className="block text-[#FACC15]">{heroCopy.titleHighlight}</span>
            </h1>

            <p className="mt-3 sm:mt-4 text-sm sm:text-base lg:text-lg text-white/95 font-medium leading-relaxed max-w-md drop-shadow">
              {heroCopy.subtitle}
            </p>
          </div>
        </div>

        {/* Soft rolling tropical clouds SVG edge */}
        <div className="relative z-20 h-16 sm:h-20 lg:h-24 pointer-events-none">
          <svg
            viewBox="0 0 1440 120"
            className="absolute inset-x-0 bottom-0 w-full h-16 sm:h-20 lg:h-24 pointer-events-none"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M0,78 C90,26 175,30 250,62 C335,20 450,24 540,58 C655,14 785,22 890,56 C995,20 1125,28 1225,62 C1310,28 1390,34 1440,68 L1440,120 L0,120 Z"
              fill="#FFFFFF"
              opacity="0.72"
            />
            <path
              d="M0,92 C120,58 240,68 370,92 C510,56 670,70 810,94 C950,62 1120,66 1270,92 C1360,72 1410,74 1440,86 L1440,120 L0,120 Z"
              fill="#F5FAFF"
            />
          </svg>
        </div>
      </section>

      {/* 2. TOP DESTINATIONS IN PAPUA — Compact Small Boxes Grid */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-9 pb-5">
        <div className="flex flex-wrap items-end justify-between gap-2.5 mb-3.5">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-[11px] font-extrabold tracking-[0.14em] text-[#0066CC]">
                {t.topDestinations.kicker}
              </p>
              <span className="h-px w-10 bg-sky-200" aria-hidden="true" />
            </div>
            <h2 className="mt-0.5 text-xl sm:text-2xl font-extrabold text-[#0B2D48] leading-tight">
              {t.topDestinations.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigate({ page: 'destinations' })}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[34px] rounded-full border border-[#0066CC]/45 bg-white text-[#005BB5] hover:bg-[#0066CC] hover:text-white text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>{t.topDestinations.cta}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
          {compactDestinations.map((dest) => {
            const openTripCount = packages.filter(
              (p) => p.published && p.destinationId === dest.id && p.tripType === 'open_trip'
            ).length;
            return (
              <button
                key={dest.id}
                type="button"
                onClick={() => onNavigate({ page: 'destination-detail', slug: dest.slug })}
                className="group relative h-[96px] sm:h-[108px] rounded-xl overflow-hidden text-left shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0066CC]"
                aria-label={`${dest.name} — ${openTripCount} Open Trip`}
              >
                <ResilientImage
                  src={dest.imageUrl}
                  alt={dest.name}
                  fallbackTheme={dest.imageFallbackTheme}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#06233B]/90 via-[#06233B]/28 to-[#06233B]/15" />
                {openTripCount > 0 && (
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#FACC15] text-[#0B2D48] text-[9.5px] sm:text-[10px] font-extrabold leading-none shadow-xs">
                    {openTripCount} Open Trip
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

      {/* 3. EXPLORE ALL REGIONS OF PAPUA (MAP WITH YELLOW PINS) + TRUST STRIP */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
          {/* Interactive Papua Map Card */}
          <div className="lg:col-span-6 bg-white rounded-3xl p-4 sm:p-5 shadow-[0_12px_32px_rgba(11,45,72,0.07)] border border-sky-100 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
            <div className="sm:col-span-7 relative">
              <PapuaMap
                destinations={destinations}
                lang={lang}
                heightClass="h-[220px]"
                compact
                onSelectDestination={(slug) =>
                  onNavigate({ page: 'destination-detail', slug })
                }
              />
            </div>
            <div className="sm:col-span-5">
              <p className="text-[11px] font-extrabold tracking-[0.14em] text-[#0066CC]">
                {t.mapSection.kicker}
              </p>
              <h2 className="mt-1.5 text-2xl font-extrabold text-[#0B2D48] leading-tight">
                {t.mapSection.title}
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                {t.mapSection.subtitle}
              </p>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'destinations', openMap: true })}
                className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] rounded-full bg-[#0066CC] hover:bg-[#0052A3] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{t.mapSection.cta}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 4-Column Trust Pillars Card — compact 2x2 horizontal on phone, 4-col centered on desktop */}
          <div className="lg:col-span-6 bg-white rounded-2xl sm:rounded-3xl p-3 sm:p-6 shadow-[0_12px_32px_rgba(11,45,72,0.07)] border border-sky-100 flex items-center">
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
        </div>
      </section>

      {/* 4. AUTHENTIC PAPUA CULTURAL ICONS BAND — compact 2x2 boxes on mobile */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-10 pb-2 sm:pb-4">
        <div className="bg-gradient-to-r from-[#EFF8FF] via-white to-[#EFF8FF] rounded-2xl sm:rounded-3xl p-3.5 sm:p-7 border border-sky-100">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2 mb-3 sm:mb-5">
            <div>
              <p className="text-[10px] sm:text-[11px] font-extrabold tracking-[0.16em] text-[#0066CC]">
                {lang === 'id' ? 'WARISAN & IKON PAPUA' : 'PAPUA HERITAGE ICONS'}
              </p>
              <h2 className="text-base sm:text-2xl font-extrabold text-[#0B2D48] leading-tight">
                {lang === 'id'
                  ? 'Kenali Simbol Budaya & Alam Tanah Papua'
                  : 'Discover Iconic Symbols of Papua'}
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
            {papuaIcons.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => onNavigate({ page: 'destination-detail', slug: item.targetSlug })}
                  className="bg-white rounded-xl sm:rounded-2xl p-2.5 sm:p-4 border border-sky-100/90 hover:border-[#0066CC]/40 hover:shadow-md transition-all text-left flex flex-col sm:flex-row items-start sm:items-center gap-1.5 sm:gap-3.5 cursor-pointer"
                >
                  <span className="w-9 h-9 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-sky-50 flex items-center justify-center shrink-0">
                    <Icon className="w-6 h-6 sm:w-10 sm:h-10" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-xs sm:text-sm font-extrabold text-[#0B2D48] leading-tight">
                      {item.name}
                    </h3>
                    <p className="text-[10.5px] sm:text-xs text-slate-600 leading-snug mt-0.5 line-clamp-2 sm:line-clamp-none">
                      {item.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. FEATURED PACKAGES — sleek horizontal compact cards on mobile */}
      <section
        ref={tripsSectionRef}
        className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-10 lg:pt-12 pb-4 sm:pb-8"
      >
        <div
          data-trips-header
          className="flex flex-wrap sm:flex-nowrap items-end justify-between gap-2 sm:gap-4 mb-3.5 sm:mb-7"
        >
          <div>
            <p className="text-[10px] sm:text-xs font-extrabold tracking-[0.14em] text-[#0066CC]">
              {t.featured.kicker}
            </p>
            <h2 className="mt-0.5 sm:mt-1.5 text-lg sm:text-3xl font-extrabold text-[#0B2D48] leading-tight">
              {t.featured.title}
            </h2>
            <p className="hidden sm:block mt-1 text-sm text-slate-600">{t.featured.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'packages', tripType: 'all' })}
            className="inline-flex items-center gap-1 sm:gap-2 text-xs sm:text-sm font-bold text-[#0066CC] hover:text-[#004A99] cursor-pointer whitespace-nowrap"
          >
            <span>{t.featured.viewAll}</span>
            <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>

        <div
          data-trips-grid
          className="grid grid-cols-1 md:grid-cols-3 gap-2.5 sm:gap-4 md:gap-6"
        >
          {featuredPackages.map((pkg) => {
            const dest = destinations.find((d) => d.id === pkg.destinationId);
            const op = operators.find((o) => o.id === pkg.operatorId);
            const nextSchedule = pkg.schedules[0];
            const remaining = nextSchedule ? getRemainingQuota(nextSchedule) : 0;
            const netPrice = pkg.pricePerPax - pkg.discountPerPax;

            return (
              <article
                key={pkg.id}
                data-trip-card
                className="bg-white rounded-xl sm:rounded-2xl overflow-hidden border border-sky-100/90 shadow-sm hover:shadow-lg transition-shadow flex flex-row md:flex-col will-change-transform"
              >
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'package-detail', slug: pkg.slug })}
                  className="relative w-[108px] sm:w-[140px] md:w-full min-h-[112px] md:h-52 shrink-0 overflow-hidden text-left cursor-pointer"
                >
                  <div data-trip-parallax className="w-full h-[112%] -mt-[4%]">
                    <ResilientImage
                      src={pkg.imageUrl}
                      alt={pkg.title[lang]}
                      fallbackTheme={pkg.imageFallbackTheme}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B2D48]/65 via-transparent to-transparent" />
                  <div className="absolute bottom-1.5 sm:bottom-2 md:bottom-3 left-2 md:left-4 right-2 md:right-4 flex flex-col md:flex-row md:items-center justify-between text-white text-[10px] md:text-xs font-semibold leading-tight">
                    <span className="truncate">{dest?.name ?? 'Papua'}</span>
                    <span className="text-sky-100 md:text-white">
                      {pkg.durationDays}H{pkg.durationNights}M
                    </span>
                  </div>
                </button>

                <div className="p-2.5 sm:p-3.5 md:p-5 flex-1 min-w-0 flex flex-col">
                  <div className="text-[10.5px] md:text-xs text-slate-500 flex items-center gap-1.5 md:gap-2 mb-1">
                    <span className="font-semibold text-[#0066CC] truncate">
                      {pkg.tripType === 'open_trip' ? t.nav.openTrip : t.nav.privateTrip}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="whitespace-nowrap">
                      {remaining} {t.featured.seatsLeft}
                    </span>
                  </div>

                  <h3 className="text-[12.5px] sm:text-sm md:text-base font-extrabold text-[#0B2D48] leading-snug line-clamp-2">
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'package-detail', slug: pkg.slug })}
                      className="text-left hover:text-[#0066CC] transition-colors cursor-pointer"
                    >
                      {pkg.title[lang]}
                    </button>
                  </h3>

                  <p className="hidden md:block mt-2 text-xs text-slate-600 line-clamp-2 flex-1">
                    {pkg.summary[lang]}
                  </p>

                  {op && (
                    <p className="hidden md:block mt-3 text-xs text-slate-500">
                      {op.name} {op.verified ? `· ${t.operatorsSection.verified}` : ''}
                    </p>
                  )}

                  <div className="mt-auto pt-2 md:mt-4 md:pt-4 border-t border-slate-100 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <span
                        className={`hidden md:block text-[11px] tabular-nums ${
                          pkg.discountPerPax > 0
                            ? 'text-slate-400 line-through'
                            : 'text-transparent select-none'
                        }`}
                        aria-hidden={pkg.discountPerPax === 0}
                      >
                        {pkg.discountPerPax > 0 ? formatRupiah(pkg.pricePerPax) : 'Rp 0'}
                      </span>
                      <span className="block md:inline text-[13.5px] sm:text-base md:text-lg font-extrabold text-[#0066CC] tabular-nums leading-tight whitespace-nowrap">
                        {formatRupiah(netPrice)}
                      </span>
                      <span className="block md:inline text-[10px] md:text-xs text-slate-500 md:ml-1 whitespace-nowrap">
                        {t.featured.perPax}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'package-detail', slug: pkg.slug })}
                      className="px-2.5 sm:px-3.5 md:px-4 py-1.5 md:py-2 min-h-[28px] md:min-h-[38px] rounded-full bg-[#0B3B73] hover:bg-[#0066CC] text-white text-[10.5px] md:text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {t.featured.viewDetails}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 6. HOW IT WORKS — compact horizontal steps on mobile */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-8 lg:py-10">
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-10 border border-sky-100/90 shadow-sm">
          <div className="max-w-xl mb-3.5 sm:mb-7">
            <p className="text-[10px] sm:text-xs font-extrabold tracking-[0.14em] text-[#0066CC]">
              {t.howItWorks.kicker}
            </p>
            <h2 className="mt-0.5 sm:mt-1.5 text-lg sm:text-3xl font-extrabold text-[#0B2D48] leading-tight">
              {t.howItWorks.title}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-7">
            {t.howItWorks.steps.map((step) => (
              <div key={step.num} className="relative flex items-start gap-3 md:block">
                <span className="w-8 h-8 md:w-auto md:h-auto rounded-lg md:rounded-none bg-sky-50 md:bg-transparent flex items-center justify-center md:justify-start shrink-0 text-sm md:text-4xl font-extrabold text-[#0066CC] md:text-sky-200 tabular-nums font-mono">
                  {step.num}
                </span>
                <div className="min-w-0">
                  <h3 className="md:mt-2 text-[13px] sm:text-lg font-extrabold text-[#0B2D48] leading-tight">
                    {step.title}
                  </h3>
                  <p className="mt-0.5 md:mt-2 text-[11.5px] sm:text-sm text-slate-600 leading-snug sm:leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. INFO & TIPS TRAVELING — sleek horizontal compact cards on mobile */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-3 sm:pt-4 pb-1 sm:pb-2">
        <div className="flex flex-wrap sm:flex-nowrap items-end justify-between gap-2 sm:gap-3 mb-3 sm:mb-4">
          <div>
            <p className="text-[10px] sm:text-[11px] font-extrabold tracking-[0.14em] text-[#0066CC]">
              {lang === 'id' ? 'INFO & TIPS TRAVELING' : 'TRAVEL INFO & TIPS'}
            </p>
            <h2 className="mt-0.5 text-lg sm:text-2xl lg:text-3xl font-extrabold text-[#0B2D48] leading-tight">
              {lang === 'id'
                ? 'Panduan & Tips Wisata Tanah Papua'
                : 'Essential Papua Travel Guides & Tips'}
            </h2>
            <p className="hidden sm:block mt-0.5 text-xs sm:text-sm text-slate-600">
              {lang === 'id'
                ? 'Persiapan terbaik sebelum menjelajahi laut, gunung, dan budaya Papua.'
                : 'Smart preparation before exploring Papua’s seas, highlands, and culture.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'blog' })}
            className="inline-flex items-center gap-1 sm:gap-1.5 text-xs sm:text-sm font-bold text-[#0066CC] hover:text-[#004A99] cursor-pointer whitespace-nowrap"
          >
            <span>{lang === 'id' ? 'Lihat Semua Tips' : 'View All Tips'}</span>
            <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4">
          {travelTips.map((article) => (
            <article
              key={article.id}
              className="group bg-white rounded-xl sm:rounded-2xl overflow-hidden border border-sky-100/90 shadow-sm hover:shadow-md transition-all flex flex-row sm:flex-col"
            >
              <button
                type="button"
                onClick={() => onNavigate({ page: 'blog', slug: article.slug })}
                className="relative w-[104px] sm:w-full min-h-[100px] sm:h-40 shrink-0 overflow-hidden text-left cursor-pointer"
              >
                <ResilientImage
                  src={article.imageUrl}
                  alt={article.title[lang]}
                  fallbackTheme={article.imageFallbackTheme}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="hidden sm:inline-block absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-white/95 text-[#005BB5] text-[10.5px] font-bold shadow-xs">
                  {article.category[lang]}
                </span>
              </button>

              <div className="p-2.5 sm:p-4 flex-1 min-w-0 flex flex-col">
                <div className="flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-[11px] text-slate-500 mb-1 sm:mb-1.5 tabular-nums">
                  <span className="sm:hidden font-bold text-[#0066CC] truncate">
                    {article.category[lang]}
                  </span>
                  <span className="sm:hidden" aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-0.5 sm:gap-1 whitespace-nowrap">
                    <Clock className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                    {article.readTimeMin} {lang === 'id' ? 'mnt' : 'min'}
                  </span>
                  <span className="hidden sm:inline" aria-hidden="true">·</span>
                  <span className="hidden sm:inline">{article.publishedAt}</span>
                </div>

                <h3 className="text-[12.5px] sm:text-[15px] font-extrabold text-[#0B2D48] leading-snug line-clamp-2">
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'blog', slug: article.slug })}
                    className="text-left hover:text-[#0066CC] transition-colors cursor-pointer"
                  >
                    {article.title[lang]}
                  </button>
                </h3>

                <p className="mt-0.5 sm:mt-1.5 text-[11px] sm:text-xs text-slate-600 line-clamp-1 sm:line-clamp-2 leading-snug sm:leading-relaxed flex-1">
                  {article.excerpt[lang]}
                </p>

                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'blog', slug: article.slug })}
                  className="mt-1.5 sm:mt-3 pt-1.5 sm:pt-2.5 border-t border-slate-100 self-stretch flex items-center justify-between text-[11px] sm:text-xs font-bold text-[#0066CC] hover:text-[#004A99] cursor-pointer"
                >
                  <span>{lang === 'id' ? 'Baca Tips Lengkap' : 'Read Full Guide'}</span>
                  <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
