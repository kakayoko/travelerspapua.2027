import React, { useEffect, useRef } from 'react';
import {
  Compass,
  Globe,
  Home,
  Info,
  Mail,
  MapPin,
  Send,
  User as UserIcon,
} from 'lucide-react';
import type { AppRoute, Language, PlatformSettings, User } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { splitBrandName } from '../utils/cms';
import { BrandLogoMark } from './Icons';

interface HeaderProps {
  route: AppRoute;
  lang: Language;
  user: User | null;
  settings: PlatformSettings;
  onNavigate: (route: AppRoute) => void;
  onToggleLang: () => void;
  onOpenAuth: () => void;
}

export function Header({
  route,
  lang,
  user,
  settings,
  onNavigate,
  onToggleLang,
  onOpenAuth,
}: HeaderProps) {
  const [brandFirst, brandRest] = splitBrandName(settings.platformName);
  const t = TRANSLATIONS[lang];
  const isDashboard = route.page === 'dashboard';
  const activeMobilePillRef = useRef<HTMLButtonElement | null>(null);

  const navItems: {
    id: string;
    label: string;
    target: AppRoute;
    active: boolean;
    icon: React.ComponentType<{ className?: string }>;
    isHomeIcon?: boolean;
  }[] = [
    {
      id: 'home',
      label: t.nav.home,
      target: { page: 'home' },
      active: route.page === 'home',
      icon: Home,
      isHomeIcon: true,
    },
    {
      id: 'destinations',
      label: t.nav.destinations,
      target: { page: 'destinations' },
      active: route.page === 'destinations' || route.page === 'destination-detail',
      icon: MapPin,
    },
    {
      id: 'packages',
      label: lang === 'id' ? 'Paket Trip' : 'Trip Packages',
      target: { page: 'packages', tripType: 'all' },
      active: route.page === 'packages' || route.page === 'package-detail',
      icon: Compass,
    },
    {
      id: 'about',
      label: t.nav.about,
      target: { page: 'about' },
      active: route.page === 'about',
      icon: Info,
    },
    {
      id: 'contact',
      label: t.nav.contact,
      target: { page: 'contact' },
      active: route.page === 'contact',
      icon: Mail,
    },
  ];

  const activeTripType = route.page === 'packages' ? route.tripType : undefined;

  // Ensure active pill scrolls cleanly into view inside the compact phone/tablet floating menu bar
  useEffect(() => {
    if (activeMobilePillRef.current) {
      activeMobilePillRef.current.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [route.page, activeTripType]);

  const handleDashboardClick = () => {
    if (user) {
      onNavigate({ page: 'dashboard' });
    } else {
      onOpenAuth();
    }
  };

  return (
    <>
      {/* Static Top Header: Brand Logo + Name, Language, Portal Login (& Desktop CTA) — stays at top, does NOT follow scroll */}
      <header className="relative z-30 w-full px-2.5 sm:px-4 lg:px-6 pt-2 sm:pt-2.5 pb-1.5 bg-transparent">
        <div className="max-w-[1380px] mx-auto flex items-center justify-between gap-2 lg:gap-3">
          {/* Separated Brand Pill (Logo + Travel Name) */}
          <button
            type="button"
            onClick={() => onNavigate({ page: 'home' })}
            className="h-10 sm:h-11 lg:h-[52px] px-3 sm:px-4 lg:px-4.5 rounded-full bg-white/94 backdrop-blur-xl border border-sky-100/90 shadow-[0_8px_24px_rgba(6,45,72,0.11)] flex items-center gap-2 shrink-0 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0066CC] cursor-pointer transition-transform active:scale-[0.98]"
            aria-label={`${settings.platformName} Home`}
          >
            <BrandLogoMark
              customLogoSrc={settings.logoUrl}
              alt={settings.platformName}
              className="w-6 h-5 sm:w-7 sm:h-6 lg:w-8 lg:h-7 shrink-0"
            />
            <span className="text-[14.5px] sm:text-[16px] lg:text-[17px] font-extrabold tracking-tight text-[#0B2D48] whitespace-nowrap leading-none">
              {brandFirst}
              {brandRest && <span className="text-[#0066CC]">{brandRest}</span>}
            </span>
          </button>

          {/* Desktop Separated Action Pill */}
          <div className="hidden lg:flex items-center gap-1.5 h-[52px] px-2 rounded-full bg-white/94 backdrop-blur-xl border border-sky-100/90 shadow-[0_8px_24px_rgba(6,45,72,0.11)] shrink-0">
            <button
              type="button"
              onClick={onToggleLang}
              className="flex items-center gap-1 h-9 px-2.5 rounded-full bg-sky-50/90 hover:bg-sky-100 text-[#0B2D48] text-xs font-bold border border-sky-200/70 transition-colors cursor-pointer whitespace-nowrap"
              aria-label={lang === 'id' ? 'Switch language to English' : 'Ganti bahasa ke Indonesia'}
            >
              <Globe className="w-3.5 h-3.5 text-[#0066CC]" />
              <span>{lang.toUpperCase()}</span>
            </button>

            <button
              type="button"
              onClick={handleDashboardClick}
              className={`relative w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                isDashboard
                  ? 'bg-[#0B3B73] text-white border-[#0B3B73]'
                  : 'bg-sky-50/90 hover:bg-sky-100 text-[#0066CC] border-sky-200/70'
              }`}
              title={user ? t.nav.dashboard : t.nav.login}
              aria-label={user ? t.nav.dashboard : t.nav.login}
            >
              <UserIcon className="w-4 h-4" />
              {user && (
                <span
                  className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white"
                  aria-hidden="true"
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate({ page: 'packages', tripType: 'all' })}
              className="flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-[#0B3B73] hover:bg-[#0052A3] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5 shrink-0" />
              <span>{t.nav.bookNow}</span>
            </button>
          </div>

          {/* Phone & Tablet Separated Compact Controls Pill */}
          <div className="flex lg:hidden items-center gap-1.5 h-10 sm:h-11 px-1.5 sm:px-2 rounded-full bg-white/94 backdrop-blur-xl border border-sky-100/90 shadow-[0_8px_24px_rgba(6,45,72,0.11)] shrink-0">
            <button
              type="button"
              onClick={onToggleLang}
              className="min-w-[36px] h-7 sm:h-8 px-2 rounded-full bg-sky-50 text-[#0B2D48] text-[11px] font-extrabold border border-sky-200/80 cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap"
              aria-label={lang === 'id' ? 'Switch language to English' : 'Ganti bahasa ke Indonesia'}
            >
              <Globe className="w-3 h-3 text-[#0066CC] hidden sm:inline" />
              <span>{lang.toUpperCase()}</span>
            </button>
            <button
              type="button"
              onClick={handleDashboardClick}
              className={`relative w-7 h-7 sm:w-8 sm:h-8 rounded-full border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                isDashboard
                  ? 'bg-[#0B3B73] text-white border-[#0B3B73]'
                  : 'bg-sky-50 text-[#0066CC] border-sky-200/80'
              }`}
              title={user ? t.nav.dashboard : t.nav.login}
              aria-label={user ? t.nav.dashboard : t.nav.login}
            >
              <UserIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              {user && (
                <span
                  className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white"
                  aria-hidden="true"
                />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Sticky Floating Pill Navigation Menu — ONLY the menu follows scroll on ALL devices */}
      <div className="sticky top-0 z-40 w-full px-2.5 sm:px-4 lg:px-6 pt-1 pb-1.5 lg:pt-2.5 lg:-mt-[68px] pointer-events-none">
        <div className="max-w-[1380px] mx-auto flex justify-center min-w-0">
          {/* Desktop Floating Pill Menu */}
          <nav
            className="pointer-events-auto hidden lg:flex items-center gap-1 h-[52px] px-2 rounded-full bg-white/95 backdrop-blur-xl border border-sky-100/90 shadow-[0_10px_28px_rgba(6,45,72,0.13)] max-w-full overflow-x-auto no-scrollbar"
            aria-label={lang === 'id' ? 'Navigasi Utama' : 'Main Navigation'}
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.target)}
                aria-current={item.active ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 h-9 px-3 xl:px-3.5 rounded-full text-[12px] xl:text-[12.5px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  item.active
                    ? 'bg-[#0066CC] text-white shadow-xs'
                    : 'text-[#0B2D48]/90 hover:text-[#005BB5] hover:bg-sky-50'
                }`}
              >
                {item.isHomeIcon && (
                  <Home
                    className={`w-3.5 h-3.5 shrink-0 ${
                      item.active ? 'text-white' : 'text-[#0B3B73]'
                    }`}
                  />
                )}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          {/* Phone & Tablet Floating Pill Menu */}
          <nav
            className="pointer-events-auto inline-flex lg:hidden items-center gap-0.5 sm:gap-1 h-9 sm:h-10 max-w-full px-1 sm:px-1.5 rounded-full bg-white/95 backdrop-blur-xl border border-sky-100/90 shadow-[0_10px_26px_rgba(6,45,72,0.13)] overflow-x-auto no-scrollbar snap-x"
            aria-label={lang === 'id' ? 'Navigasi Utama' : 'Main Navigation'}
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  ref={item.active ? activeMobilePillRef : null}
                  type="button"
                  onClick={() => onNavigate(item.target)}
                  aria-current={item.active ? 'page' : undefined}
                  className={`snap-center inline-flex items-center gap-1 h-7 sm:h-8 px-2 sm:px-3 rounded-full text-[10.5px] sm:text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    item.active
                      ? 'bg-[#0066CC] text-white shadow-xs'
                      : 'text-[#0B2D48]/90 hover:text-[#005BB5] hover:bg-sky-50'
                  }`}
                >
                  <Icon
                    className={`hidden sm:block w-3.5 h-3.5 shrink-0 ${
                      item.active ? 'text-white' : 'text-[#0066CC]'
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </>
  );
}
