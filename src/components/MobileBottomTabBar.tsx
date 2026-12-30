import React from 'react';
import {
  Anchor,
  Compass,
  Home,
  LayoutDashboard,
  MapPin,
} from 'lucide-react';
import type { AppRoute, Language, User } from '../types';

interface MobileBottomTabBarProps {
  route: AppRoute;
  lang: Language;
  user: User | null;
  onNavigate: (route: AppRoute) => void;
  onOpenAuth: () => void;
}

export function MobileBottomTabBar({
  route,
  lang,
  user,
  onNavigate,
  onOpenAuth,
}: MobileBottomTabBarProps) {
  const tabs: {
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    active: boolean;
    badgeDot?: boolean;
    onClick: () => void;
  }[] = [
    {
      id: 'home',
      label: lang === 'id' ? 'Beranda' : 'Home',
      icon: Home,
      active: route.page === 'home',
      onClick: () => onNavigate({ page: 'home' }),
    },
    {
      id: 'trips',
      label: lang === 'id' ? 'Trip' : 'Trips',
      icon: Compass,
      active: route.page === 'packages' || route.page === 'package-detail',
      onClick: () => onNavigate({ page: 'packages', tripType: 'all' }),
    },
    {
      id: 'destinations',
      label: lang === 'id' ? 'Destinasi' : 'Explore',
      icon: MapPin,
      active: route.page === 'destinations' || route.page === 'destination-detail',
      onClick: () => onNavigate({ page: 'destinations' }),
    },
    {
      id: 'speedboat',
      label: 'Speedboat',
      icon: Anchor,
      active: route.page === 'speedboat',
      onClick: () => onNavigate({ page: 'speedboat' }),
    },
    {
      id: 'dashboard',
      label: lang === 'id' ? 'Dashboard' : 'Dashboard',
      icon: LayoutDashboard,
      active: route.page === 'dashboard',
      badgeDot: !!user,
      onClick: () => (user ? onNavigate({ page: 'dashboard' }) : onOpenAuth()),
    },
  ];

  return (
    <nav
      aria-label={lang === 'id' ? 'Navigasi Bawah' : 'Bottom Navigation'}
      className="lg:hidden fixed inset-x-0 bottom-0 z-40 bg-white/95 backdrop-blur-xl border-t border-sky-100 shadow-[0_-8px_24px_rgba(6,45,72,0.10)]"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="max-w-2xl mx-auto grid grid-cols-5 h-[58px] px-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={tab.onClick}
              aria-current={tab.active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors cursor-pointer min-w-0 ${
                tab.active
                  ? 'text-[#0066CC]'
                  : 'text-slate-500 hover:text-[#0B2D48]'
              }`}
            >
              <span
                className={`relative w-10 h-6 rounded-full flex items-center justify-center transition-colors ${
                  tab.active ? 'bg-sky-100 text-[#0066CC]' : 'bg-transparent'
                }`}
              >
                <Icon className="w-[18px] h-[18px]" />
                {tab.badgeDot && (
                  <span
                    className="absolute top-0.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white"
                    aria-hidden="true"
                  />
                )}
              </span>
              <span
                className={`text-[10px] leading-none truncate max-w-full px-0.5 ${
                  tab.active ? 'font-extrabold' : 'font-semibold'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
