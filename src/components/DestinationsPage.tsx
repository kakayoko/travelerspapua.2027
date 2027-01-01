import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Map as MapIcon,
  LayoutGrid,
} from 'lucide-react';
import type {
  AppRoute,
  Destination,
  Language,
  Operator,
  PlatformSettings,
  TourPackage,
  TripCategory,
} from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { PAPUA_PROVINCES } from '../data/seedData';
import { formatRupiah } from '../utils/booking';
import { ResilientImage } from './Icons';
import { PapuaMap } from './PapuaMap';
import { DestinationDetailView } from './DestinationDetailView';

interface DestinationsListProps {
  lang: Language;
  destinations: Destination[];
  categories?: TripCategory[];
  initialProvinceId?: string;
  initialOpenMap?: boolean;
  onNavigate: (route: AppRoute) => void;
}

export function DestinationsListPage({
  lang,
  destinations,
  categories: cmsCategories = [],
  initialProvinceId = '',
  initialOpenMap = false,
  onNavigate,
}: DestinationsListProps) {
  const t = TRANSLATIONS[lang];
  const [provinceFilter, setProvinceFilter] = useState(initialProvinceId);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [maxPrice, setMaxPrice] = useState<number>(10000000);
  const [viewMode, setViewMode] = useState<'grid' | 'map'>(initialOpenMap ? 'map' : 'grid');

  const filtered = useMemo(() => {
    return destinations.filter((d) => {
      if (provinceFilter && d.provinceId !== provinceFilter) return false;
      if (categoryFilter && d.category !== categoryFilter) return false;
      if (d.priceFrom > maxPrice) return false;
      return true;
    });
  }, [destinations, provinceFilter, categoryFilter, maxPrice]);

  const categories =
    cmsCategories.length > 0
      ? cmsCategories
          .filter((c) => c.group === 'destination_theme' && c.active)
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((c) => ({ value: c.slug, label: c.name[lang] || c.name.id }))
      : [
          { value: 'marine', label: lang === 'id' ? 'Bahari & Diving' : 'Marine & Diving' },
          { value: 'island', label: lang === 'id' ? 'Pulau & Pantai' : 'Islands & Beaches' },
          { value: 'culture', label: lang === 'id' ? 'Budaya' : 'Culture' },
          { value: 'highland', label: lang === 'id' ? 'Pegunungan' : 'Highlands' },
          { value: 'wildlife', label: lang === 'id' ? 'Satwa & Taman Nasional' : 'Wildlife & Parks' },
        ];

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-extrabold tracking-[0.14em] text-[#0066CC]">
            {t.topDestinations.kicker}
          </p>
          <h1 className="mt-1.5 text-3xl sm:text-4xl font-extrabold text-[#0B2D48]">
            {lang === 'id' ? 'Semua Destinasi di 6 Provinsi Papua' : 'All Destinations Across 6 Papua Provinces'}
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl">
            {lang === 'id'
              ? 'Telusuri destinasi bahari, pulau tropis, budaya pegunungan, dan taman nasional dari Sorong hingga Merauke.'
              : 'Explore marine sanctuaries, tropical islands, highland culture, and national parks from Sorong to Merauke.'}
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-white rounded-full border border-sky-100 shadow-sm shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
              viewMode === 'grid' ? 'bg-[#0066CC] text-white' : 'text-slate-600 hover:text-[#0B2D48]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Kartu' : 'Cards'}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('map')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
              viewMode === 'map' ? 'bg-[#0066CC] text-white' : 'text-slate-600 hover:text-[#0B2D48]'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Peta Papua' : 'Papua Map'}</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-sky-100 shadow-sm mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
        <label className="block">
          <span className="block text-xs font-bold text-slate-600 mb-1.5">{t.common.province}</span>
          <select
            value={provinceFilter}
            onChange={(e) => setProvinceFilter(e.target.value)}
            className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm text-[#0B2D48] bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-[#0066CC]"
          >
            <option value="">{lang === 'id' ? 'Semua 6 Provinsi' : 'All 6 Provinces'}</option>
            {PAPUA_PROVINCES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="block text-xs font-bold text-slate-600 mb-1.5">{t.common.category}</span>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm text-[#0B2D48] bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-[#0066CC]"
          >
            <option value="">{t.common.all}</option>
            {categories.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="block text-xs font-bold text-slate-600 mb-1.5 tabular-nums">
            {lang === 'id' ? 'Harga Maksimal' : 'Max Starting Price'}: {formatRupiah(maxPrice)}
          </span>
          <input
            type="range"
            min={2000000}
            max={10000000}
            step={500000}
            value={maxPrice}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
            className="w-full accent-[#0066CC]"
          />
        </label>

        <button
          type="button"
          onClick={() => {
            setProvinceFilter('');
            setCategoryFilter('');
            setMaxPrice(10000000);
          }}
          className="h-10 px-4 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          {t.common.reset}
        </button>
      </div>

      {viewMode === 'map' && (
        <div className="mb-8 bg-white rounded-3xl p-4 border border-sky-100 shadow-sm">
          <PapuaMap
            destinations={filtered.length ? filtered : destinations}
            lang={lang}
            heightClass="h-[460px]"
            onSelectDestination={(slug) => onNavigate({ page: 'destination-detail', slug })}
          />
          <p className="mt-3 text-xs text-slate-500">
            {lang === 'id'
              ? 'Klik penanda biru pada peta OpenStreetMap untuk melihat ringkasan provinsi dan membuka detail destinasi.'
              : 'Click any blue pin on the OpenStreetMap layer to inspect province details and jump to the destination.'}
          </p>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-sky-100 text-slate-600">
          {t.common.noResults}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filtered.map((dest) => (
            <button
              key={dest.id}
              type="button"
              onClick={() => onNavigate({ page: 'destination-detail', slug: dest.slug })}
              className="group bg-white rounded-2xl overflow-hidden border border-sky-100 shadow-sm hover:shadow-lg transition-all text-left flex flex-col cursor-pointer"
            >
              <div className="relative h-48 overflow-hidden">
                <ResilientImage
                  src={dest.imageUrl}
                  alt={dest.name}
                  fallbackTheme={dest.imageFallbackTheme}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#06233B]/75 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 text-white">
                  <p className="text-[11px] font-medium text-sky-100">{dest.provinceName}</p>
                  <h2 className="text-lg font-extrabold leading-tight">{dest.name}</h2>
                </div>
              </div>
              <div className="p-4 flex-1 flex flex-col">
                <p className="text-xs font-semibold text-[#0066CC] mb-1">{dest.tagline[lang]}</p>
                <p className="text-xs text-slate-600 line-clamp-2 flex-1">{dest.description[lang]}</p>
                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="font-bold text-[#0B2D48] tabular-nums">
                    {lang === 'id' ? 'Mulai' : 'From'} {formatRupiah(dest.priceFrom)}
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#0066CC] group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

interface DestinationDetailProps {
  lang: Language;
  destination: Destination;
  relatedPackages: TourPackage[];
  allDestinations?: Destination[];
  operators?: Operator[];
  categories?: TripCategory[];
  settings: PlatformSettings;
  onNavigate: (route: AppRoute) => void;
}

export function DestinationDetailPage({
  allDestinations = [],
  operators = [],
  categories = [],
  ...props
}: DestinationDetailProps) {
  return (
    <DestinationDetailView
      {...props}
      allDestinations={allDestinations}
      operators={operators}
      categories={categories}
    />
  );
}
