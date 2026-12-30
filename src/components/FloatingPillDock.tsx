import React, { useEffect, useState } from 'react';
import {
  ArrowUp,
  Globe,
  LayoutDashboard,
  MessageCircle,
} from 'lucide-react';
import type { AppRoute, Language, PlatformSettings, User } from '../types';
import { buildWhatsAppUrl } from '../utils/booking';
import { scrollToTopSmooth } from '../hooks/useSmoothScroll';
import { PWAInstallButton } from './PWAComponents';

interface FloatingPillDockProps {
  route: AppRoute;
  lang: Language;
  user: User | null;
  settings: PlatformSettings;
  hasStickyBookingBar: boolean;
  onNavigate: (route: AppRoute) => void;
  onOpenAuth: () => void;
}

export function FloatingPillDock({
  route,
  lang,
  user,
  settings,
  hasStickyBookingBar,
  onNavigate,
  onOpenAuth,
}: FloatingPillDockProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 180);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const waHref = buildWhatsAppUrl(
    settings.whatsappNumber,
    lang === 'id'
      ? 'Halo TravelersPapua, saya ingin bertanya tentang perjalanan ke Papua.'
      : 'Hello TravelersPapua, I would like to ask about Papua trips.'
  );

  const isDashboard = route.page === 'dashboard';
  const mobileVisible = !hasStickyBookingBar || scrolled;

  return (
    <div
      data-floating-pill
      className={`fixed right-3 sm:right-5 z-30 flex items-center gap-1.5 rounded-full bg-[#0B2D48]/92 backdrop-blur-xl text-white border border-white/20 shadow-[0_14px_34px_rgba(6,35,59,0.28)] px-1.5 sm:px-2 py-1.5 transition-all duration-300 ${
        hasStickyBookingBar
          ? 'bottom-[120px] lg:bottom-5'
          : 'bottom-[68px] lg:bottom-5'
      } ${
        mobileVisible
          ? 'opacity-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 translate-y-3 pointer-events-none lg:opacity-100 lg:translate-y-0 lg:pointer-events-auto'
      }`}
    >
      {/* Desktop Web / Dashboard quick switcher inside the floating pill */}
      <button
        type="button"
        onClick={() =>
          isDashboard
            ? onNavigate({ page: 'home' })
            : user
            ? onNavigate({ page: 'dashboard' })
            : onOpenAuth()
        }
        className="hidden lg:inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-white/12 hover:bg-white/20 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
        aria-label={isDashboard ? 'Switch to Web' : 'Switch to Dashboard'}
      >
        {isDashboard ? (
          <>
            <Globe className="w-3.5 h-3.5 text-sky-300" />
            <span>Web</span>
          </>
        ) : (
          <>
            <LayoutDashboard className="w-3.5 h-3.5 text-[#FACC15]" />
            <span>{lang === 'id' ? 'Dashboard' : 'Dashboard'}</span>
            {user && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
          </>
        )}
      </button>

      {/* PWA Install button inside pill when browser supports it */}
      <div className="hidden sm:flex items-center">
        <PWAInstallButton lang={lang} compact className="!h-8 !py-0 !px-2.5 !bg-[#0066CC]" />
      </div>

      {/* Quick WhatsApp button on ALL devices */}
      <a
        href={waHref}
        target="_blank"
        rel="noreferrer"
        aria-label={lang === 'id' ? 'Chat WhatsApp TravelersPapua' : 'WhatsApp TravelersPapua'}
        className="inline-flex items-center justify-center gap-1.5 h-8 px-2.5 rounded-full bg-[#25D366] hover:bg-[#1FB857] text-white text-[11px] font-bold transition-colors whitespace-nowrap"
      >
        <MessageCircle className="w-3.5 h-3.5 fill-white" />
        <span className="hidden sm:inline">WA</span>
      </a>

      {/* Scroll-to-Top button appears when scrolled */}
      {scrolled && (
        <button
          type="button"
          onClick={scrollToTopSmooth}
          aria-label={lang === 'id' ? 'Kembali ke atas' : 'Back to top'}
          className="w-8 h-8 rounded-full bg-white/14 hover:bg-white/24 text-white flex items-center justify-center transition-colors cursor-pointer"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
