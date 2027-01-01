import React from 'react';
import { MessageCircle } from 'lucide-react';
import type { Language, PlatformSettings } from '../types';
import { buildWhatsAppUrl } from '../utils/booking';

interface FloatingPillDockProps {
  lang: Language;
  settings: PlatformSettings;
  hasStickyBookingBar: boolean;
}

export function FloatingPillDock({
  lang,
  settings,
  hasStickyBookingBar,
}: FloatingPillDockProps) {
  const waHref = buildWhatsAppUrl(
    settings.whatsappNumber,
    lang === 'id'
      ? `Halo ${settings.platformName}, saya ingin bertanya tentang perjalanan ke Papua.`
      : `Hello ${settings.platformName}, I would like to ask about Papua trips.`
  );

  return (
    <div
      data-floating-pill
      className={`fixed right-3 sm:right-5 z-30 transition-all duration-300 ${
        hasStickyBookingBar
          ? 'bottom-[120px] lg:bottom-5'
          : 'bottom-[70px] lg:bottom-5'
      }`}
    >
      <a
        href={waHref}
        target="_blank"
        rel="noreferrer"
        aria-label={
          lang === 'id'
            ? `Chat WhatsApp ${settings.platformName}`
            : `WhatsApp ${settings.platformName}`
        }
        className="inline-flex items-center justify-center gap-1.5 h-10 sm:h-11 px-3.5 sm:px-4 rounded-full bg-[#25D366] hover:bg-[#1FB857] text-white text-xs sm:text-[13px] font-extrabold shadow-[0_10px_28px_rgba(37,211,102,0.38)] hover:-translate-y-0.5 transition-all whitespace-nowrap"
      >
        <MessageCircle className="w-4 h-4 sm:w-[18px] sm:h-[18px] fill-white shrink-0" />
        <span>WA</span>
      </a>
    </div>
  );
}
