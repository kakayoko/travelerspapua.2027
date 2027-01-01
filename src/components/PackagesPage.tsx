import React, { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Calendar,
  MapPin,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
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
  TripType,
  User,
} from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import {
  DEFAULT_USD_RATE,
  formatDualPrice,
  getRemainingQuota,
} from '../utils/booking';
import { getCategoryLabel } from '../utils/cms';
import { ResilientImage } from './Icons';
import { PackageDetailView } from './PackageDetailView';

interface PackagesListProps {
  lang: Language;
  packages: TourPackage[];
  destinations: Destination[];
  operators: Operator[];
  categories?: TripCategory[];
  usdExchangeRate?: number;
  initialTripType?: TripType | 'all';
  initialDestinationSlug?: string;
  initialDate?: string;
  onNavigate: (route: AppRoute) => void;
}

export function PackagesListPage({
  lang,
  packages,
  destinations,
  operators,
  categories = [],
  usdExchangeRate = DEFAULT_USD_RATE,
  initialTripType = 'all',
  initialDestinationSlug = '',
  initialDate = '',
  onNavigate,
}: PackagesListProps) {
  const t = TRANSLATIONS[lang];
  const [tripType, setTripType] = useState<TripType | 'all'>(initialTripType);
  const [destinationSlug, setDestinationSlug] = useState(initialDestinationSlug);
  const [operatorId, setOperatorId] = useState('');
  const [travelDate, setTravelDate] = useState(initialDate);
  const [minGuests, setMinGuests] = useState(1);
  const [maxPrice, setMaxPrice] = useState(12000000);
  const [sortBy, setSortBy] = useState<'relevance' | 'price_asc' | 'date_asc'>('relevance');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const activeFilterCount =
    (destinationSlug ? 1 : 0) +
    (travelDate ? 1 : 0) +
    (minGuests > 1 ? 1 : 0) +
    (operatorId ? 1 : 0) +
    (sortBy !== 'relevance' ? 1 : 0);

  const handleResetFilters = () => {
    setTripType('all');
    setDestinationSlug('');
    setOperatorId('');
    setTravelDate('');
    setMinGuests(1);
    setMaxPrice(12000000);
    setSortBy('relevance');
  };

  const filtered = useMemo(() => {
    const list = packages.filter((pkg) => {
      if (!pkg.published) return false;
      if (tripType !== 'all' && pkg.tripType !== tripType) return false;
      if (destinationSlug) {
        const d = destinations.find((item) => item.id === pkg.destinationId);
        if (!d || d.slug !== destinationSlug) return false;
      }
      if (operatorId && pkg.operatorId !== Number(operatorId)) return false;
      if (pkg.pricePerPax - pkg.discountPerPax > maxPrice) return false;
      if (travelDate) {
        const hasDate = pkg.schedules.some(
          (s) => s.departureDate >= travelDate && getRemainingQuota(s) >= minGuests
        );
        if (!hasDate) return false;
      } else {
        const hasSeats = pkg.schedules.some((s) => getRemainingQuota(s) >= minGuests);
        if (!hasSeats) return false;
      }
      return true;
    });

    if (sortBy === 'price_asc') {
      return [...list].sort(
        (a, b) => a.pricePerPax - a.discountPerPax - (b.pricePerPax - b.discountPerPax)
      );
    }
    if (sortBy === 'date_asc') {
      return [...list].sort((a, b) => {
        const da = a.schedules[0]?.departureDate ?? '9999-12-31';
        const db = b.schedules[0]?.departureDate ?? '9999-12-31';
        return da.localeCompare(db);
      });
    }
    return list;
  }, [packages, destinations, tripType, destinationSlug, operatorId, travelDate, minGuests, maxPrice, sortBy]);

  const gridRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scopeEl = gridRef.current;
    if (prefersReduced || !scopeEl) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      const cards = Array.from(scopeEl.querySelectorAll<HTMLElement>('[data-catalog-card]'));
      if (!cards.length) return;

      gsap.set(cards, { y: 28, opacity: 0.01 });

      ScrollTrigger.batch(cards, {
        start: 'top 98%',
        once: true,
        onEnter: (batch) => {
          gsap.to(batch, {
            y: 0,
            opacity: 1,
            duration: 0.6,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          });
        },
      });

      requestAnimationFrame(() => ScrollTrigger.refresh());
    }, scopeEl);

    return () => ctx.revert();
  }, [filtered]);

  return (
    <div className="max-w-[1320px] mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8">
      {/* Compact Header & Trip Type Segmented Switch */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-4 mb-3 sm:mb-5">
        <div>
          <p className="text-[10px] sm:text-xs font-extrabold tracking-[0.14em] text-[#0066CC]">
            {tripType === 'all'
              ? t.featured.kicker
              : getCategoryLabel(categories, tripType, lang).toUpperCase()}
          </p>
          <h1 className="mt-0.5 sm:mt-1 text-xl sm:text-3xl lg:text-4xl font-extrabold text-[#0B2D48] leading-tight">
            {lang === 'id' ? 'Katalog Paket Perjalanan Papua' : 'Papua Tour Packages Catalog'}
          </h1>
        </div>

        {/* Segmented Trip Type filter driven live by Super Admin CMS categories */}
        <div className="inline-flex items-center p-0.5 sm:p-1 bg-white rounded-full border border-sky-100 shadow-xs shrink-0 self-start sm:self-auto overflow-x-auto max-w-full">
          {(
            [
              ['all', t.hero.allTrip],
              ...(categories.length > 0
                ? categories
                    .filter((c) => c.group === 'trip_type' && c.active)
                    .sort((a, b) => a.sortOrder - b.sortOrder)
                    .map((c) => [c.slug, c.name[lang] || c.name.id] as const)
                : ([
                    ['group_tours', 'Group Tours'],
                    ['underwater_tours', 'Underwater Tours'],
                    ['culture_tours', 'Culture Tours'],
                    ['trekking_tours', 'Trekking Tours'],
                    ['wildlife_nature_tours', 'Wildlife / Nature Tours'],
                  ] as const)),
            ] as ReadonlyArray<readonly [string, string]>
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setTripType(val)}
              className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                tripType === val
                  ? 'bg-[#0066CC] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#0B2D48]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Compact 1-Column / 1-Row Search & Filter Bar */}
      <div className="mb-4 sm:mb-6 space-y-2">
        {/* Sleek single-line bar (phone & tablet: Destination + Filter toggle pill; desktop: full inline strip) */}
        <div className="bg-white rounded-full lg:rounded-2xl border border-sky-100 shadow-xs p-1.5 lg:p-2.5 flex items-center gap-1.5 lg:grid lg:grid-cols-[1.2fr_1fr_0.65fr_1.1fr_0.9fr_auto] lg:gap-2">
          {/* Destination selector */}
          <label className="flex-1 min-w-0 flex items-center gap-1.5 pl-2.5 pr-1 h-9 rounded-full lg:rounded-xl lg:bg-slate-50/70 lg:border lg:border-slate-200/80">
            <MapPin className="w-3.5 h-3.5 text-[#0066CC] shrink-0" />
            <span className="sr-only">{t.hero.searchDestination}</span>
            <select
              value={destinationSlug}
              onChange={(e) => setDestinationSlug(e.target.value)}
              className="w-full min-w-0 bg-transparent text-xs sm:text-[13px] font-bold text-[#0B2D48] focus:outline-none truncate cursor-pointer"
            >
              <option value="">{t.hero.allPapua}</option>
              {destinations.map((d) => (
                <option key={d.id} value={d.slug}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>

          {/* Desktop inline filters */}
          <label className="hidden lg:flex items-center gap-1.5 px-2.5 h-9 rounded-xl bg-slate-50/70 border border-slate-200/80">
            <Calendar className="w-3.5 h-3.5 text-[#0066CC] shrink-0" />
            <span className="sr-only">{t.hero.searchDate}</span>
            <input
              type="date"
              value={travelDate}
              onChange={(e) => setTravelDate(e.target.value)}
              className="w-full bg-transparent text-xs font-medium text-[#0B2D48] focus:outline-none"
            />
          </label>

          <label className="hidden lg:flex items-center gap-1.5 px-2.5 h-9 rounded-xl bg-slate-50/70 border border-slate-200/80">
            <span className="text-[11px] font-bold text-slate-500 shrink-0">
              {lang === 'id' ? 'Pax' : 'Pax'}
            </span>
            <input
              type="number"
              min={1}
              max={20}
              value={minGuests}
              onChange={(e) => setMinGuests(Math.max(1, Number(e.target.value) || 1))}
              className="w-full bg-transparent text-xs font-bold text-[#0B2D48] tabular-nums focus:outline-none"
              aria-label={t.common.guests}
            />
          </label>

          <label className="hidden lg:flex items-center px-2.5 h-9 rounded-xl bg-slate-50/70 border border-slate-200/80">
            <span className="sr-only">{t.common.operator}</span>
            <select
              value={operatorId}
              onChange={(e) => setOperatorId(e.target.value)}
              className="w-full bg-transparent text-xs font-medium text-[#0B2D48] focus:outline-none truncate cursor-pointer"
            >
              <option value="">{t.common.operator}: {t.common.all}</option>
              {operators
                .filter((o) => o.status === 'approved')
                .map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
            </select>
          </label>

          <label className="hidden lg:flex items-center px-2.5 h-9 rounded-xl bg-slate-50/70 border border-slate-200/80">
            <span className="sr-only">{t.common.sortBy}</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'relevance' | 'price_asc' | 'date_asc')}
              className="w-full bg-transparent text-xs font-medium text-[#0B2D48] focus:outline-none cursor-pointer"
            >
              <option value="relevance">{t.common.relevance}</option>
              <option value="price_asc">{t.common.lowestPrice}</option>
              <option value="date_asc">{t.common.nearestDate}</option>
            </select>
          </label>

          <button
            type="button"
            onClick={handleResetFilters}
            className="hidden lg:inline-flex items-center justify-center gap-1 h-9 px-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.common.reset}</span>
          </button>

          {/* Phone & Tablet Filter Toggle Pill */}
          <button
            type="button"
            onClick={() => setFiltersOpen((prev) => !prev)}
            aria-expanded={filtersOpen}
            className={`lg:hidden inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-xs font-bold transition-colors cursor-pointer shrink-0 ${
              filtersOpen || activeFilterCount > 0
                ? 'bg-[#0066CC] text-white'
                : 'bg-sky-50 text-[#0B2D48] border border-sky-200/70'
            }`}
          >
            {filtersOpen ? (
              <X className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{filtersOpen ? (lang === 'id' ? 'Tutup' : 'Close') : 'Filter'}</span>
            {!filtersOpen && activeFilterCount > 0 && (
              <span className="min-w-[16px] h-4 px-1 rounded-full bg-[#FACC15] text-[#0B2D48] text-[10px] font-extrabold flex items-center justify-center leading-none">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Collapsible Mobile/Tablet Filter Drawer */}
        {filtersOpen && (
          <div className="lg:hidden bg-white rounded-2xl p-3 border border-sky-100 shadow-sm grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="block text-[10.5px] font-bold text-slate-500 mb-1">
                {t.hero.searchDate}
              </span>
              <input
                type="date"
                value={travelDate}
                onChange={(e) => setTravelDate(e.target.value)}
                className="w-full h-9 px-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50/50"
              />
            </label>

            <label className="block">
              <span className="block text-[10.5px] font-bold text-slate-500 mb-1">
                {t.common.guests}
              </span>
              <input
                type="number"
                min={1}
                max={20}
                value={minGuests}
                onChange={(e) => setMinGuests(Math.max(1, Number(e.target.value) || 1))}
                className="w-full h-9 px-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50/50 tabular-nums"
              />
            </label>

            <label className="block">
              <span className="block text-[10.5px] font-bold text-slate-500 mb-1">
                {t.common.operator}
              </span>
              <select
                value={operatorId}
                onChange={(e) => setOperatorId(e.target.value)}
                className="w-full h-9 px-2 rounded-xl border border-slate-200 text-xs bg-slate-50/50"
              >
                <option value="">{t.common.all}</option>
                {operators
                  .filter((o) => o.status === 'approved')
                  .map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-[10.5px] font-bold text-slate-500 mb-1">
                {t.common.sortBy}
              </span>
              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as 'relevance' | 'price_asc' | 'date_asc')
                }
                className="w-full h-9 px-2 rounded-xl border border-slate-200 text-xs bg-slate-50/50"
              >
                <option value="relevance">{t.common.relevance}</option>
                <option value="price_asc">{t.common.lowestPrice}</option>
                <option value="date_asc">{t.common.nearestDate}</option>
              </select>
            </label>

            <button
              type="button"
              onClick={handleResetFilters}
              className="col-span-2 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.common.reset}</span>
            </button>
          </div>
        )}
      </div>

      {/* Results count pill */}
      <p className="text-[11px] sm:text-xs font-semibold text-slate-500 mb-2.5 sm:mb-4">
        {lang === 'id'
          ? `Menampilkan ${filtered.length} paket perjalanan`
          : `Showing ${filtered.length} tour packages`}
      </p>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 sm:p-12 text-center border border-sky-100 text-sm text-slate-600">
          {t.common.noResults}
        </div>
      ) : (
        <div ref={gridRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-5 lg:gap-6">
          {filtered.map((pkg) => {
            const dest = destinations.find((d) => d.id === pkg.destinationId);
            const op = operators.find((o) => o.id === pkg.operatorId);
            const nextSchedule = pkg.schedules[0];
            const remaining = nextSchedule ? getRemainingQuota(nextSchedule) : 0;
            const netPrice = pkg.pricePerPax - pkg.discountPerPax;

            return (
              <article
                key={pkg.id}
                data-catalog-card
                className="bg-white rounded-xl sm:rounded-2xl overflow-hidden border border-sky-100/90 shadow-xs hover:shadow-lg transition-shadow flex flex-row sm:flex-col will-change-transform"
              >
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'package-detail', slug: pkg.slug })}
                  className="relative w-[108px] min-h-[116px] sm:w-full sm:h-48 lg:h-52 shrink-0 overflow-hidden text-left cursor-pointer"
                >
                  <ResilientImage
                    src={pkg.imageUrl}
                    alt={pkg.title[lang]}
                    fallbackTheme={pkg.imageFallbackTheme}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B2D48]/72 via-transparent to-transparent" />
                  <div className="absolute bottom-1.5 sm:bottom-3 left-2 sm:left-4 right-2 sm:right-4 flex flex-col sm:flex-row sm:items-center justify-between text-[10px] sm:text-xs font-semibold text-white leading-tight">
                    <span className="flex items-center gap-0.5 sm:gap-1 truncate">
                      <MapPin className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 text-[#FACC15]" />
                      <span className="truncate">{dest?.name ?? 'Papua'}</span>
                    </span>
                    <span className="text-sky-100 sm:text-white">
                      {pkg.durationDays}H{pkg.durationNights}M
                    </span>
                  </div>
                </button>

                <div className="p-2.5 sm:p-4 lg:p-5 flex-1 min-w-0 flex flex-col">
                  <div className="text-[10.5px] sm:text-xs text-slate-500 flex items-center gap-1.5 sm:gap-2 mb-0.5 sm:mb-1.5">
                    <span className="font-bold text-[#0066CC] truncate">
                      {getCategoryLabel(categories, pkg.tripType, lang)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums whitespace-nowrap">
                      {remaining} {t.featured.seatsLeft}
                    </span>
                  </div>

                  <h2 className="text-[12.5px] sm:text-[15px] lg:text-base font-extrabold text-[#0B2D48] leading-snug line-clamp-2">
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'package-detail', slug: pkg.slug })}
                      className="text-left hover:text-[#0066CC] cursor-pointer"
                    >
                      {pkg.title[lang]}
                    </button>
                  </h2>

                  <p className="hidden sm:block mt-2 text-xs text-slate-600 line-clamp-2 flex-1">
                    {pkg.summary[lang]}
                  </p>

                  {nextSchedule && (
                    <p className="mt-1 sm:mt-3 text-[10px] sm:text-xs text-slate-500 flex items-center gap-1 sm:gap-1.5 tabular-nums">
                      <Calendar className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#0066CC] shrink-0" />
                      <span className="truncate">
                        <span className="hidden sm:inline">
                          {lang === 'id' ? 'Jadwal terdekat:' : 'Next departure:'}{' '}
                        </span>
                        {nextSchedule.departureDate}
                      </span>
                    </p>
                  )}

                  {op && (
                    <p className="hidden sm:flex mt-1 text-xs text-slate-500 items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="truncate">{op.name}</span>
                    </p>
                  )}

                  <div className="mt-auto pt-2 sm:mt-4 sm:pt-4 border-t border-slate-100 flex items-end sm:items-center justify-between gap-2">
                    <div className="min-w-0 tabular-nums leading-tight">
                      <div className="flex flex-wrap items-baseline gap-x-1">
                        <span className="text-[13.5px] sm:text-lg font-extrabold text-[#0066CC] whitespace-nowrap">
                          {formatDualPrice(netPrice, lang, usdExchangeRate, pkg.priceUsdOverride).primary}
                        </span>
                        <span className="text-[9.5px] sm:text-xs text-slate-500 whitespace-nowrap">
                          {t.featured.perPax}
                        </span>
                      </div>
                      <span className="block text-[10px] sm:text-[11px] font-semibold text-slate-500 whitespace-nowrap">
                        ≈ {formatDualPrice(netPrice, lang, usdExchangeRate, pkg.priceUsdOverride).secondary} {lang === 'id' ? 'USD' : 'IDR'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'package-detail', slug: pkg.slug })}
                      className="px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full bg-[#0B3B73] hover:bg-[#0066CC] text-white text-[10.5px] sm:text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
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
  );
}

interface PackageDetailProps {
  lang: Language;
  pkg: TourPackage;
  destination?: Destination;
  operator?: Operator;
  allPackages?: TourPackage[];
  allDestinations?: Destination[];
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

export function PackageDetailPage({
  allPackages = [],
  allDestinations = [],
  categories = [],
  ...props
}: PackageDetailProps) {
  return (
    <PackageDetailView
      {...props}
      allPackages={allPackages}
      allDestinations={allDestinations}
      categories={categories}
    />
  );
}
