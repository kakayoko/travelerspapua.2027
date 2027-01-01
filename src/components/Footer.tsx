import React from 'react';
import { ArrowRight, Instagram, Mail, MapPin, MessageCircle } from 'lucide-react';
import type { AppRoute, Language, PlatformSettings } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { ASSETS } from '../data/seedData';
import { buildWhatsAppUrl } from '../utils/booking';
import { splitBrandName } from '../utils/cms';
import { BrandLogoMark } from './Icons';
import { PWAInstallButton } from './PWAComponents';

interface FooterProps {
  lang: Language;
  settings: PlatformSettings;
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ lang, settings, onNavigate }: FooterProps) {
  const t = TRANSLATIONS[lang];
  const [brandFirst, brandRest] = splitBrandName(settings.platformName);
  const footerImg = settings.footerImageUrl || ASSETS.footerGazebo;
  const ctaScript = settings.ctaBanner?.script?.[lang] || t.ctaBanner.script;
  const ctaSub = settings.ctaBanner?.sub?.[lang] || t.ctaBanner.sub;
  const waHref = buildWhatsAppUrl(
    settings.whatsappNumber,
    lang === 'id'
      ? `Halo ${settings.platformName}, saya ingin bertanya tentang paket wisata Papua.`
      : `Hello ${settings.platformName}, I would like to ask about Papua tour packages.`
  );
  const igHref = `https://instagram.com/${settings.instagramHandle}`;

  const navLinks: Array<{ label: string; action: () => void }> = [
    { label: t.nav.destinations, action: () => onNavigate({ page: 'destinations' }) },
    { label: 'Group Tours', action: () => onNavigate({ page: 'packages', tripType: 'group_tours' }) },
    { label: 'Underwater Tours', action: () => onNavigate({ page: 'packages', tripType: 'underwater_tours' }) },
    { label: 'Culture Tours', action: () => onNavigate({ page: 'packages', tripType: 'culture_tours' }) },
    { label: 'Trekking Tours', action: () => onNavigate({ page: 'packages', tripType: 'trekking_tours' }) },
    { label: 'Wildlife / Nature', action: () => onNavigate({ page: 'packages', tripType: 'wildlife_nature_tours' }) },
    { label: t.nav.about, action: () => onNavigate({ page: 'about' }) },
    { label: t.nav.blog, action: () => onNavigate({ page: 'blog' }) },
    { label: t.footer.faq, action: () => onNavigate({ page: 'faq' }) },
    { label: t.nav.contact, action: () => onNavigate({ page: 'contact' }) },
    { label: t.footer.terms, action: () => onNavigate({ page: 'policies', tab: 'terms' }) },
  ];

  return (
    <footer className="mt-10 overflow-x-clip">
      {/* Slim modern curved ocean wave CTA banner */}
      <div className="relative bg-gradient-to-r from-[#043C6E] via-[#0066B3] to-[#007CC7] text-white overflow-hidden">
        <img
          src={footerImg}
          alt="Overwater wooden jetty and gazebo in Raja Ampat Papua"
          referrerPolicy="no-referrer"
          className="hidden md:block absolute right-0 top-0 h-full w-[48%] object-cover object-center opacity-80"
        />
        <div
          className="hidden md:block absolute inset-0 bg-gradient-to-r from-[#043C6E] via-[#005BA3]/95 via-[50%] to-transparent"
          aria-hidden="true"
        />
        <svg
          viewBox="0 0 1440 48"
          className="relative z-10 w-full h-5 sm:h-7 block -mb-px text-[#021221]/65"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0,20 C240,52 480,-6 720,22 C960,48 1200,2 1440,28 L1440,0 L0,0 Z"
            fill="currentColor"
          />
        </svg>

        <div className="relative z-10 max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 lg:py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-left">
            <p className="font-script text-3xl sm:text-4xl font-bold leading-none text-white drop-shadow">
              {ctaScript}
            </p>
            <p className="mt-1 text-xs sm:text-sm font-medium text-sky-100">
              {ctaSub}
            </p>
          </div>

          <a
            href={waHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2.5 px-4 py-2 min-h-[44px] rounded-full bg-[#00796B] hover:bg-[#00695C] border border-white/25 text-white shadow-lg transition-transform hover:-translate-y-0.5 cursor-pointer sm:mr-auto sm:ml-10 lg:ml-16"
          >
            <span className="w-7 h-7 rounded-full bg-[#25D366] flex items-center justify-center shrink-0">
              <MessageCircle className="w-4 h-4 text-white fill-white" />
            </span>
            <span className="text-left leading-tight">
              <span className="block text-[10px] font-semibold text-emerald-100">
                {t.ctaBanner.buttonLabel}
              </span>
              <span className="block text-xs sm:text-[13px] font-extrabold tabular-nums whitespace-nowrap">
                {settings.whatsappNumber}
              </span>
            </span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </a>

          <div className="hidden md:flex items-center gap-1.5" aria-hidden="true">
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
            <span className="w-1.5 h-1.5 rounded-full bg-white/50" />
            <span className="w-1.5 h-1.5 rounded-full bg-white/50" />
          </div>
        </div>
      </div>

      {/* Compact modern dark footer */}
      <div className="bg-[#072035] text-sky-100/90 pt-5 pb-20 lg:pb-4">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 space-y-3.5">
          {/* Row 1: Brand + concise single-line wrapped navigation */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 border-b border-white/10">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'home' })}
              className="flex items-center gap-2 text-left cursor-pointer self-start"
            >
              <BrandLogoMark
                variant="light"
                alt={settings.platformName}
                className="w-8 h-8 shrink-0"
              />
              <span className="text-base font-extrabold text-white tracking-tight">
                {brandFirst}
                {brandRest && <span className="text-sky-300">{brandRest}</span>}
              </span>
            </button>

            <nav
              aria-label={lang === 'id' ? 'Navigasi footer' : 'Footer navigation'}
              className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-sky-200/85"
            >
              {navLinks.map((link) => (
                <button
                  key={link.label}
                  type="button"
                  onClick={link.action}
                  className="hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  {link.label}
                </button>
              ))}
            </nav>
          </div>

          {/* Row 2: Compact contact strip */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[11.5px] sm:text-xs text-sky-100/85">
            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors tabular-nums"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#25D366] shrink-0" />
              <span>{settings.whatsappNumber}</span>
            </a>

            <a
              href={`mailto:${settings.supportEmail}`}
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors break-all"
            >
              <Mail className="w-3.5 h-3.5 text-sky-300 shrink-0" />
              <span>{settings.supportEmail}</span>
            </a>

            <a
              href={igHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
            >
              <Instagram className="w-3.5 h-3.5 text-pink-300 shrink-0" />
              <span>@{settings.instagramHandle}</span>
            </a>

            <span className="inline-flex items-start sm:items-center gap-1.5 text-sky-200/80">
              <MapPin className="w-3.5 h-3.5 text-[#FACC15] shrink-0 mt-0.5 sm:mt-0" />
              <span>{settings.address}</span>
            </span>
          </div>

          {/* Row 3: Minimal copyright + small yellow Install App button */}
          <div className="pt-2.5 border-t border-white/8 flex flex-wrap items-center gap-x-4 gap-y-2 pr-24 text-[11px] text-sky-200/60">
            <p>
              &copy; {new Date().getFullYear()} {settings.platformName}. {t.footer.rights}
            </p>
            <PWAInstallButton lang={lang} compact />
          </div>
        </div>
      </div>
    </footer>
  );
}
