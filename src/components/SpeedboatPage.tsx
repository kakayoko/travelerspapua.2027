import React, { useMemo, useRef, useState } from 'react';
import {
  Anchor,
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Compass,
  Gauge,
  MapPin,
  MessageCircle,
  Minus,
  Navigation,
  Plus,
  Share2,
  ShieldCheck,
  Users,
  Waves,
  X,
} from 'lucide-react';
import type { AppRoute, Language, PlatformSettings } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { ASSETS } from '../data/seedData';
import {
  SPEEDBOAT_EXCLUSIONS,
  SPEEDBOAT_FAQS,
  SPEEDBOAT_FLEET,
  SPEEDBOAT_INCLUSIONS,
  SPEEDBOAT_ROUTES,
  SPEEDBOAT_SAFETY_PILLARS,
  type SpeedboatUnit,
} from '../data/speedboatData';
import { buildWhatsAppUrl, formatRupiah } from '../utils/booking';
import { ResilientImage } from './Icons';

interface SpeedboatPageProps {
  lang: Language;
  settings: PlatformSettings;
  onNavigate: (route: AppRoute) => void;
}

const SPEEDBOAT_ADDONS = [
  {
    id: 'snorkel-guide',
    label: { id: 'Pemandu Snorkeling & Alat Lengkap', en: 'Snorkel Guide & Full Gear' },
    pricePerDay: 650000,
  },
  {
    id: 'drone-doc',
    label: { id: 'Dokumentasi Drone & Underwater', en: 'Drone & Underwater Documentation' },
    pricePerDay: 900000,
  },
  {
    id: 'airport-transfer',
    label: { id: 'Jemputan Bandara SOQ', en: 'SOQ Airport Transfer' },
    pricePerDay: 400000,
  },
];

export function SpeedboatPage({ lang, settings, onNavigate }: SpeedboatPageProps) {
  const t = TRANSLATIONS[lang];
  const bookingRef = useRef<HTMLElement | null>(null);

  const [categoryFilter, setCategoryFilter] = useState<'all' | SpeedboatUnit['category']>('all');
  const [selectedBoatId, setSelectedBoatId] = useState<string>(SPEEDBOAT_FLEET[0].id);
  const [selectedRouteId, setSelectedRouteId] = useState<string>(SPEEDBOAT_ROUTES[0].id);
  const [days, setDays] = useState<number>(1);
  const [passengers, setPassengers] = useState<number>(4);
  const [departureDate, setDepartureDate] = useState<string>('2027-01-20');
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [expandedBoatId, setExpandedBoatId] = useState<string | null>(SPEEDBOAT_FLEET[0].id);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [shareCopied, setShareCopied] = useState(false);

  const selectedBoat =
    SPEEDBOAT_FLEET.find((b) => b.id === selectedBoatId) ?? SPEEDBOAT_FLEET[0];
  const selectedRoute =
    SPEEDBOAT_ROUTES.find((r) => r.id === selectedRouteId) ?? SPEEDBOAT_ROUTES[0];

  const filteredFleet = useMemo(() => {
    if (categoryFilter === 'all') return SPEEDBOAT_FLEET;
    return SPEEDBOAT_FLEET.filter((b) => b.category === categoryFilter);
  }, [categoryFilter]);

  const addonsTotal = selectedAddons.reduce((sum, id) => {
    const found = SPEEDBOAT_ADDONS.find((a) => a.id === id);
    return sum + (found ? found.pricePerDay * days : 0);
  }, 0);
  const boatSubtotal = selectedBoat.pricePerDay * days;
  const estimatedTotal = boatSubtotal + addonsTotal;

  const toggleAddon = (id: string) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectBoat = (boat: SpeedboatUnit) => {
    setSelectedBoatId(boat.id);
    setPassengers((p) => Math.min(boat.capacityMax, Math.max(boat.capacityMin, p)));
    bookingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleShare = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 2200);
  };

  const addonNames = selectedAddons
    .map((id) => SPEEDBOAT_ADDONS.find((a) => a.id === id)?.label[lang])
    .filter(Boolean)
    .join(', ');

  const waMessage =
    lang === 'id'
      ? `Halo TravelersPapua, saya ingin pesan / cek ketersediaan Speedboat:\n- Armada: ${selectedBoat.name.id}\n- Rute: ${selectedRoute.from} → ${selectedRoute.to}\n- Tanggal: ${departureDate}\n- Durasi: ${days} hari\n- Penumpang: ${passengers} orang${addonNames ? `\n- Tambahan: ${addonNames}` : ''}\n- Estimasi: ${formatRupiah(estimatedTotal)}`
      : `Hello TravelersPapua, I would like to book / check Speedboat availability:\n- Boat: ${selectedBoat.name.en}\n- Route: ${selectedRoute.from} → ${selectedRoute.to}\n- Date: ${departureDate}\n- Duration: ${days} day(s)\n- Guests: ${passengers}${addonNames ? `\n- Add-ons: ${addonNames}` : ''}\n- Estimate: ${formatRupiah(estimatedTotal)}`;

  const waBookingUrl = buildWhatsAppUrl(settings.whatsappNumber, waMessage);

  return (
    <div className="max-w-[1320px] mx-auto px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-24 lg:pb-12">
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
        <span className="font-bold text-[#0B2D48]">
          {lang === 'id' ? 'Sewa Speedboat Papua' : 'Papua Speedboat Charter'}
        </span>
      </nav>

      {/* 2. Hero Banner */}
      <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden shadow-lg min-h-[290px] sm:min-h-[380px] lg:min-h-[410px] flex flex-col justify-between">
        <div className="absolute inset-0">
          <img
            src={ASSETS.heroRajaAmpat}
            alt="Speedboat route across turquoise Raja Ampat islands in Papua"
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#042442]/92 via-[#042442]/42 to-[#042442]/20" />
        </div>

        <div className="relative z-10 flex justify-end p-3 sm:p-5">
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 h-8 px-3 sm:h-9 rounded-full bg-white/95 text-[#0B2D48] hover:bg-white text-xs font-bold shadow-md cursor-pointer"
          >
            {shareCopied ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Share2 className="w-3.5 h-3.5" />
            )}
            <span>
              {shareCopied
                ? lang === 'id'
                  ? 'Tersalin'
                  : 'Copied'
                : lang === 'id'
                ? 'Bagikan'
                : 'Share'}
            </span>
          </button>
        </div>

        <div className="relative z-10 p-4 sm:p-7 lg:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-6">
          <div className="max-w-2xl text-white">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="px-2.5 py-1 rounded-full bg-[#FACC15] text-[#0B2D48] text-[10px] sm:text-[11px] font-extrabold tracking-wide uppercase">
                {lang === 'id' ? 'SEWA & CHARTER PRIVAT' : 'PRIVATE MARINE CHARTER'}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white/90 text-[#0B2D48] text-[10px] sm:text-[11px] font-bold uppercase">
                {lang === 'id' ? 'MESIN GANDA / TRIPLE' : 'TWIN & TRIPLE ENGINE'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl lg:text-[42px] font-extrabold leading-[1.1] drop-shadow-sm">
              {lang === 'id'
                ? 'Speedboat Charter & Transfer Pulau Papua'
                : 'Papua Speedboat Charter & Island Transfer'}
            </h1>
            <p className="mt-2 text-xs sm:text-sm lg:text-base text-sky-100 max-w-xl leading-relaxed">
              {lang === 'id'
                ? 'Armada speedboat cepat, bersih, dan aman bersama nahkoda lokal berpengalaman untuk rute Sorong, Raja Ampat, Biak, dan Nabire.'
                : 'Fast, maintained private speedboats led by native Papuan skippers across Sorong, Raja Ampat, Biak, and Nabire.'}
            </p>
          </div>

          <div className="flex flex-col items-stretch sm:items-end gap-2 w-full lg:w-[260px] shrink-0">
            <button
              type="button"
              onClick={() =>
                bookingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="text-left bg-gradient-to-r from-[#FACC15] to-[#F59E0B] text-[#0B2D48] rounded-2xl px-4 py-2.5 shadow-lg hover:brightness-105 transition cursor-pointer"
            >
              <span className="block text-[9.5px] font-extrabold tracking-[0.14em] uppercase opacity-80">
                {lang === 'id' ? 'TARIF MULAI DARI' : 'CHARTER FROM'}
              </span>
              <div className="flex items-baseline gap-1 tabular-nums">
                <span className="text-lg sm:text-2xl font-extrabold leading-tight">
                  {formatRupiah(5200000)}
                </span>
                <span className="text-[11px] font-bold opacity-85">
                  / {lang === 'id' ? 'hari' : 'day'}
                </span>
              </div>
            </button>

            <div className="hidden sm:flex flex-col gap-1.5 w-full">
              <div className="bg-[#0B2D48]/55 backdrop-blur-md border border-white/25 rounded-xl px-3 py-1.5 text-white flex items-center gap-2">
                <Anchor className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
                <span className="text-[11px] font-bold">4 Pilihan Armada (150–250 HP)</span>
              </div>
              <div className="bg-[#0B2D48]/55 backdrop-blur-md border border-white/25 rounded-xl px-3 py-1.5 text-white flex items-center gap-2">
                <Users className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                <span className="text-[11px] font-bold">
                  {lang === 'id' ? 'Kapasitas 2 – 16 Penumpang' : 'Capacity 2 – 16 Guests'}
                </span>
              </div>
              <div className="bg-[#0B2D48]/55 backdrop-blur-md border border-white/25 rounded-xl px-3 py-1.5 text-white flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span className="text-[11px] font-bold">
                  {lang === 'id' ? 'Life Jacket, GPS & Radio VHF' : 'Life Jackets, GPS & VHF Radio'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Quick Specs Strip (6 items) */}
      <div className="mt-4 bg-white rounded-2xl border border-sky-100 shadow-xs p-3 sm:p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-2 lg:divide-x divide-sky-100">
        {[
          {
            icon: Anchor,
            label: lang === 'id' ? 'ARMADA' : 'FLEET',
            val: lang === 'id' ? '4 Kelas Speedboat' : '4 Boat Classes',
          },
          {
            icon: Gauge,
            label: lang === 'id' ? 'KECEPATAN' : 'SPEED',
            val: '22 – 40 knots',
          },
          {
            icon: Users,
            label: lang === 'id' ? 'KAPASITAS' : 'CAPACITY',
            val: lang === 'id' ? '2 – 16 org' : '2 – 16 pax',
          },
          {
            icon: ShieldCheck,
            label: lang === 'id' ? 'KESELAMATAN' : 'SAFETY',
            val: 'SNI, GPS & VHF',
          },
          {
            icon: Waves,
            label: lang === 'id' ? 'AREA RUTE' : 'AREA',
            val: 'Sorong – Nabire',
          },
          {
            icon: Navigation,
            label: lang === 'id' ? 'JEMPUTAN' : 'PICKUP',
            val: lang === 'id' ? 'Dermaga & Bandara' : 'Pier & Airport',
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

      {/* 4. Main Content + Sticky Estimator Sidebar */}
      <div className="mt-5 sm:mt-7 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-7 items-start">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-5 sm:space-y-6">
          {/* Fleet Cards */}
          <section className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-sky-100 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-4">
              <div>
                <p className="text-[10px] font-extrabold tracking-[0.14em] text-[#0066CC] uppercase">
                  {lang === 'id' ? 'SPESIFIKASI ARMADA' : 'OUR FLEET'}
                </p>
                <h2 className="mt-0.5 text-lg sm:text-2xl font-extrabold text-[#0B2D48]">
                  {lang === 'id' ? 'Pilihan Speedboat Papua' : 'Available Papua Speedboats'}
                </h2>
              </div>

              <div className="flex flex-wrap gap-1 p-1 rounded-full bg-sky-50 border border-sky-100">
                {(
                  [
                    ['all', lang === 'id' ? 'Semua' : 'All'],
                    ['express', 'Express'],
                    ['long_range', 'Wayag/Misool'],
                    ['family', lang === 'id' ? 'Keluarga' : 'Family'],
                    ['vip', 'VIP'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setCategoryFilter(val)}
                    className={`px-2.5 sm:px-3 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      categoryFilter === val
                        ? 'bg-[#0066CC] text-white shadow-xs'
                        : 'text-[#0B2D48] hover:text-[#0066CC]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {filteredFleet.map((boat) => {
                const isSelected = boat.id === selectedBoatId;
                const isExpanded = expandedBoatId === boat.id;
                return (
                  <article
                    key={boat.id}
                    className={`rounded-2xl overflow-hidden border transition-all ${
                      isSelected
                        ? 'border-[#0066CC] ring-2 ring-[#0066CC]/15 bg-sky-50/20'
                        : 'border-sky-100 bg-white hover:border-[#0066CC]/40'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row">
                      <div className="relative w-full sm:w-[210px] h-[165px] sm:h-auto shrink-0 overflow-hidden">
                        <ResilientImage
                          src={boat.imageUrl}
                          alt={boat.name[lang]}
                          fallbackTheme={boat.fallbackTheme}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#06233B]/75 via-transparent to-transparent" />
                        <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#FACC15] text-[#0B2D48] text-[10px] font-extrabold tracking-wide uppercase">
                          {boat.badge[lang]}
                        </span>
                        <span className="absolute bottom-2.5 left-3 text-[11px] font-bold text-white flex items-center gap-1">
                          <Gauge className="w-3.5 h-3.5 text-[#FACC15]" />
                          {boat.cruiseSpeedKnots}
                        </span>
                      </div>

                      <div className="p-4 flex-1 min-w-0 flex flex-col justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-base sm:text-lg font-extrabold text-[#0B2D48]">
                              {boat.name[lang]}
                            </h3>
                            <span className="text-[11px] font-bold text-[#0066CC] bg-sky-50 px-2.5 py-0.5 rounded-full">
                              {boat.engineSpec}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                            {boat.description[lang]}
                          </p>

                          <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                            <div className="bg-slate-50 rounded-lg px-2.5 py-1.5">
                              <span className="block text-slate-400 font-semibold">
                                {lang === 'id' ? 'Kapasitas' : 'Capacity'}
                              </span>
                              <strong className="text-[#0B2D48]">
                                {boat.capacityMin}–{boat.capacityMax} pax
                              </strong>
                            </div>
                            <div className="bg-slate-50 rounded-lg px-2.5 py-1.5">
                              <span className="block text-slate-400 font-semibold">
                                {lang === 'id' ? 'Panjang' : 'Length'}
                              </span>
                              <strong className="text-[#0B2D48]">{boat.lengthMeters}</strong>
                            </div>
                            <div className="bg-slate-50 rounded-lg px-2.5 py-1.5">
                              <span className="block text-slate-400 font-semibold">
                                {lang === 'id' ? 'Kru' : 'Crew'}
                              </span>
                              <strong className="text-[#0B2D48]">
                                {boat.crewCount} {lang === 'id' ? 'orang' : 'crew'}
                              </strong>
                            </div>
                            <div className="bg-slate-50 rounded-lg px-2.5 py-1.5">
                              <span className="block text-slate-400 font-semibold">
                                {lang === 'id' ? 'BBM' : 'Fuel'}
                              </span>
                              <strong className="text-emerald-700 truncate block">
                                {lang === 'id' ? 'Transparan' : 'Clear Est.'}
                              </strong>
                            </div>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
                          <div>
                            <span className="text-lg font-extrabold text-[#0066CC] tabular-nums">
                              {formatRupiah(boat.pricePerDay)}
                            </span>
                            <span className="text-xs text-slate-500 ml-1">
                              / {lang === 'id' ? 'hari' : 'day'}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedBoatId(isExpanded ? null : boat.id)
                              }
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-sky-200 text-xs font-bold text-[#0B2D48] hover:bg-sky-50 cursor-pointer"
                            >
                              <span>{lang === 'id' ? 'Detail Spec' : 'Specs'}</span>
                              <ChevronDown
                                className={`w-3.5 h-3.5 transition-transform ${
                                  isExpanded ? 'rotate-180' : ''
                                }`}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSelectBoat(boat)}
                              className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-[#0066CC] hover:bg-[#0052A3] text-white text-xs font-bold shadow-xs cursor-pointer whitespace-nowrap"
                            >
                              <span>
                                {isSelected
                                  ? lang === 'id'
                                    ? 'Dipilih'
                                    : 'Selected'
                                  : lang === 'id'
                                  ? 'Pilih Armada'
                                  : 'Select Boat'}
                              </span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="px-4 sm:px-5 py-4 bg-sky-50/50 border-t border-sky-100 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                        <div>
                          <p className="font-extrabold text-[#0B2D48] mb-2">
                            {lang === 'id' ? 'Fasilitas Onboard' : 'Onboard Features'}
                          </p>
                          <ul className="space-y-1.5 text-slate-700">
                            {boat.features.map((f, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <Check className="w-3.5 h-3.5 text-[#0066CC] shrink-0 mt-0.5" />
                                <span>{f[lang]}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="font-extrabold text-[#0B2D48] mb-2">
                            {lang === 'id' ? 'Perlengkapan Keselamatan' : 'Safety Equipment'}
                          </p>
                          <ul className="space-y-1.5 text-slate-700">
                            {boat.safetyGear.map((g, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                <span>{g[lang]}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div className="sm:col-span-2 pt-2 border-t border-sky-100 flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[#0B2D48]">
                            {lang === 'id' ? 'Rute Ideal:' : 'Best Routes:'}
                          </span>
                          {boat.popularRoutes.map((route) => (
                            <span
                              key={route}
                              className="px-2.5 py-0.5 rounded-full bg-white border border-sky-200 text-[#0B3B73] font-semibold"
                            >
                              {route}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>

          {/* Popular Marine Routes */}
          <section className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-sky-100 shadow-xs">
            <div className="mb-4">
              <p className="text-[10px] font-extrabold tracking-[0.14em] text-[#0066CC] uppercase">
                {lang === 'id' ? 'ESTIMASI JARAK & WAKTU' : 'ROUTES & TRAVEL TIMES'}
              </p>
              <h2 className="mt-0.5 text-lg sm:text-2xl font-extrabold text-[#0B2D48]">
                {lang === 'id' ? 'Rute Speedboat Populer di Papua' : 'Popular Papua Marine Routes'}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SPEEDBOAT_ROUTES.map((route) => {
                const active = route.id === selectedRouteId;
                return (
                  <button
                    key={route.id}
                    type="button"
                    onClick={() => setSelectedRouteId(route.id)}
                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'border-[#0066CC] bg-sky-50/70'
                        : 'border-sky-100 bg-slate-50/40 hover:border-[#0066CC]/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-extrabold text-[#0B2D48] flex items-center gap-1.5 flex-wrap">
                          <MapPin className="w-3.5 h-3.5 text-[#0066CC] shrink-0" />
                          <span>{route.from}</span>
                          <span className="text-slate-400">→</span>
                          <span>{route.to}</span>
                        </p>
                        <p className="mt-1 text-[11px] text-slate-600 leading-snug">
                          {route.highlights[lang]}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1 font-bold text-[#0B3B73]">
                        <Clock className="w-3 h-3 text-[#0066CC]" />
                        {route.duration[lang]} · {route.distanceNm}
                      </span>
                      <span className="font-extrabold text-[#0066CC] tabular-nums">
                        {formatRupiah(route.priceFrom)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Safety Standards */}
          <section className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-sky-100 shadow-xs">
            <p className="text-[10px] font-extrabold tracking-[0.14em] text-[#0066CC] uppercase">
              {lang === 'id' ? 'PROTOKOL LAUT' : 'SAFETY FIRST'}
            </p>
            <h2 className="mt-0.5 text-lg sm:text-2xl font-extrabold text-[#0B2D48] mb-4">
              {lang === 'id'
                ? 'Standar Keselamatan Pelayaran'
                : 'Marine Safety Standards'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SPEEDBOAT_SAFETY_PILLARS.map((pillar, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 p-3.5 rounded-2xl bg-emerald-50/45 border border-emerald-100"
                >
                  <span className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4.5 h-4.5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-xs sm:text-sm font-extrabold text-[#0B2D48]">
                      {pillar.title[lang]}
                    </h3>
                    <p className="mt-0.5 text-[11.5px] sm:text-xs text-slate-600 leading-relaxed">
                      {pillar.desc[lang]}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Inclusions & Exclusions */}
          <section className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-sky-100 shadow-xs">
            <h2 className="text-lg sm:text-2xl font-extrabold text-[#0B2D48] mb-4">
              {lang === 'id' ? 'Sudah Termasuk & Tidak Termasuk' : "What's Included & Excluded"}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-emerald-50/50 border border-emerald-100 p-4">
                <h3 className="text-sm font-extrabold text-emerald-800 mb-3 flex items-center gap-1.5">
                  <Check className="w-4 h-4" />
                  {lang === 'id' ? 'Termasuk' : 'Included'}
                </h3>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
                  {SPEEDBOAT_INCLUSIONS.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{item[lang]}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl bg-rose-50/50 border border-rose-100 p-4">
                <h3 className="text-sm font-extrabold text-rose-800 mb-3 flex items-center gap-1.5">
                  <X className="w-4 h-4" />
                  {lang === 'id' ? 'Tidak Termasuk' : 'Not Included'}
                </h3>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
                  {SPEEDBOAT_EXCLUSIONS.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <X className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                      <span>{item[lang]}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* FAQ Accordion */}
          <section className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-sky-100 shadow-xs">
            <h2 className="text-lg sm:text-2xl font-extrabold text-[#0B2D48] mb-3.5">
              {lang === 'id' ? 'Pertanyaan Umum Sewa Speedboat' : 'Speedboat Charter FAQ'}
            </h2>
            <div className="space-y-2">
              {SPEEDBOAT_FAQS.map((faq, idx) => {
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
        </div>

        {/* RIGHT STICKY ESTIMATOR & BOOKING PANEL */}
        <aside ref={bookingRef} className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-20 scroll-mt-20">
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-sky-100 shadow-lg space-y-4">
            <div className="pb-3 border-b border-slate-100">
              <p className="text-[10px] font-extrabold tracking-[0.14em] text-[#0066CC] uppercase">
                {lang === 'id' ? 'KALKULATOR CHARTER' : 'CHARTER ESTIMATOR'}
              </p>
              <h2 className="mt-0.5 text-lg sm:text-xl font-extrabold text-[#0B2D48]">
                {lang === 'id' ? 'Pesan Speedboat Privat' : 'Book Private Speedboat'}
              </h2>
            </div>

            <label className="block">
              <span className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'id' ? 'Pilih Armada' : 'Select Speedboat'}
              </span>
              <select
                value={selectedBoatId}
                onChange={(e) => {
                  const next = SPEEDBOAT_FLEET.find((b) => b.id === e.target.value);
                  setSelectedBoatId(e.target.value);
                  if (next) {
                    setPassengers((p) =>
                      Math.min(next.capacityMax, Math.max(next.capacityMin, p))
                    );
                  }
                }}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs sm:text-sm bg-slate-50/50"
              >
                {SPEEDBOAT_FLEET.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name[lang]}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'id' ? 'Rute Utama' : 'Primary Route'}
              </span>
              <select
                value={selectedRouteId}
                onChange={(e) => setSelectedRouteId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs sm:text-sm bg-slate-50/50"
              >
                {SPEEDBOAT_ROUTES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.from} → {r.to}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'id' ? 'Tanggal Keberangkatan' : 'Departure Date'}
              </span>
              <div className="relative">
                <Calendar className="w-4 h-4 text-[#0066CC] absolute left-3 top-3 pointer-events-none" />
                <input
                  type="date"
                  value={departureDate}
                  onChange={(e) => setDepartureDate(e.target.value)}
                  className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-xs sm:text-sm bg-slate-50/50"
                />
              </div>
            </label>

            {/* Duration & Passengers steppers */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-2.5 rounded-xl bg-sky-50/60 border border-sky-100">
                <span className="block text-[10.5px] font-bold text-slate-600 mb-1.5">
                  {lang === 'id' ? 'Durasi (Hari)' : 'Duration (Days)'}
                </span>
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setDays((d) => Math.max(1, d - 1))}
                    className="w-7 h-7 rounded-full bg-white border border-sky-200 flex items-center justify-center cursor-pointer"
                    aria-label="Decrease days"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="text-sm font-extrabold text-[#0B2D48] tabular-nums">
                    {days}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDays((d) => Math.min(7, d + 1))}
                    className="w-7 h-7 rounded-full bg-[#0066CC] text-white flex items-center justify-center cursor-pointer"
                    aria-label="Increase days"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-sky-50/60 border border-sky-100">
                <span className="block text-[10.5px] font-bold text-slate-600 mb-1.5">
                  {lang === 'id' ? 'Penumpang' : 'Guests'} (≤{selectedBoat.capacityMax})
                </span>
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() =>
                      setPassengers((p) => Math.max(selectedBoat.capacityMin, p - 1))
                    }
                    className="w-7 h-7 rounded-full bg-white border border-sky-200 flex items-center justify-center cursor-pointer"
                    aria-label="Decrease guests"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="text-sm font-extrabold text-[#0B2D48] tabular-nums">
                    {passengers}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPassengers((p) => Math.min(selectedBoat.capacityMax, p + 1))
                    }
                    className="w-7 h-7 rounded-full bg-[#0066CC] text-white flex items-center justify-center cursor-pointer"
                    aria-label="Increase guests"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>

            {/* Optional Add-ons */}
            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-slate-700">
                {lang === 'id' ? 'Layanan Tambahan' : 'Optional Add-ons'}
              </span>
              {SPEEDBOAT_ADDONS.map((addon) => {
                const checked = selectedAddons.includes(addon.id);
                return (
                  <label
                    key={addon.id}
                    className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                      checked
                        ? 'border-[#0066CC] bg-sky-50/70'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAddon(addon.id)}
                        className="accent-[#0066CC]"
                      />
                      <span className="font-semibold text-[#0B2D48] truncate">
                        {addon.label[lang]}
                      </span>
                    </span>
                    <span className="text-[#0066CC] font-bold tabular-nums whitespace-nowrap">
                      +{formatRupiah(addon.pricePerDay)}
                    </span>
                  </label>
                );
              })}
            </div>

            {/* Price Summary */}
            <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs sm:text-sm tabular-nums">
              <div className="flex justify-between text-slate-600">
                <span>
                  {lang === 'id' ? 'Sewa speedboat' : 'Boat charter'} ({days}x)
                </span>
                <span>{formatRupiah(boatSubtotal)}</span>
              </div>
              {addonsTotal > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>{lang === 'id' ? 'Tambahan' : 'Add-ons'}</span>
                  <span>{formatRupiah(addonsTotal)}</span>
                </div>
              )}
              <div className="pt-2 border-t border-slate-100 flex justify-between text-base font-extrabold text-[#0B2D48]">
                <span>{lang === 'id' ? 'Estimasi Total' : 'Estimated Total'}</span>
                <span className="text-[#0066CC]">{formatRupiah(estimatedTotal)}</span>
              </div>
            </div>

            <a
              href={waBookingUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full py-3 rounded-full bg-[#00796B] hover:bg-[#00695C] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>
                {lang === 'id' ? 'Pesan Speedboat via WhatsApp' : 'Book via WhatsApp'}
              </span>
            </a>

            <button
              type="button"
              onClick={() =>
                onNavigate({ page: 'packages', tripType: 'open_trip', destinationSlug: 'raja-ampat' })
              }
              className="w-full py-2.5 rounded-full bg-sky-50 hover:bg-sky-100 text-[#0B3B73] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>
                {lang === 'id' ? 'Lihat Paket Open Trip Laut' : 'Browse Marine Open Trips'}
              </span>
            </button>
          </div>
        </aside>
      </div>

      {/* 5. Mobile Sticky Bottom CTA Bar */}
      <div
        className="lg:hidden fixed inset-x-0 z-30 bg-white/97 backdrop-blur-md border-t border-sky-100 shadow-[0_-6px_18px_rgba(6,50,92,0.10)] px-3.5 py-2 flex items-center justify-between gap-3"
        style={{ bottom: 'calc(58px + env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="min-w-0">
          <span className="block text-[9.5px] font-semibold text-slate-500 leading-none">
            {days} {lang === 'id' ? 'hari' : 'day'} · {passengers} pax
          </span>
          <span className="block text-sm font-extrabold text-[#0066CC] tabular-nums leading-tight mt-0.5">
            {formatRupiah(estimatedTotal)}
          </span>
        </div>
        <button
          type="button"
          onClick={() =>
            bookingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }
          className="px-4 py-2 rounded-full bg-[#0066CC] hover:bg-[#0052A3] text-white text-xs font-extrabold shadow-sm cursor-pointer whitespace-nowrap shrink-0"
        >
          {lang === 'id' ? 'Pesan Speedboat' : 'Book Boat'}
        </button>
      </div>
    </div>
  );
}
