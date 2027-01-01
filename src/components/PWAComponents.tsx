import React, { useEffect, useRef, useState } from 'react';
import { Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import type { Language } from '../types';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWA';
import { BrandLogoMark } from './Icons';

interface PWAInstallGuideModalProps {
  lang: Language;
  isIOS: boolean;
  onClose: () => void;
}

function PWAInstallGuideModal({ lang, isIOS, onClose }: PWAInstallGuideModalProps) {
  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#06233B]/55 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={lang === 'id' ? 'Panduan Instal Aplikasi' : 'App Install Guide'}
        className="w-full max-w-xs rounded-2xl bg-white p-5 shadow-2xl border border-sky-100 text-[#0B2D48]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-sky-50 border border-sky-100 flex items-center justify-center p-1 shrink-0">
              <BrandLogoMark className="w-full h-full" alt="TravelersPapua" />
            </div>
            <h3 className="text-sm font-extrabold">
              {lang === 'id' ? 'Instal Aplikasi Web' : 'Install Web App'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer shrink-0"
            aria-label={lang === 'id' ? 'Tutup' : 'Close'}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {isIOS ? (
          <ol className="mt-3 space-y-2 text-xs text-slate-600 leading-relaxed list-decimal list-inside">
            <li>
              {lang === 'id' ? 'Ketuk tombol ' : 'Tap '}
              <strong className="inline-flex items-center gap-1 text-[#0B2D48]">
                <Share className="w-3 h-3 text-[#0066CC]" />
                {lang === 'id' ? 'Bagikan' : 'Share'}
              </strong>
              {lang === 'id' ? ' di Safari.' : ' in Safari.'}
            </li>
            <li>
              {lang === 'id' ? 'Pilih ' : 'Select '}
              <strong className="text-[#0B2D48]">
                {lang === 'id' ? 'Tambahkan ke Layar Utama' : 'Add to Home Screen'}
              </strong>
              .
            </li>
          </ol>
        ) : (
          <ol className="mt-3 space-y-2 text-xs text-slate-600 leading-relaxed list-decimal list-inside">
            <li>
              {lang === 'id'
                ? 'Buka menu titik tiga (⋮) di browser Chrome / Edge.'
                : 'Open the browser menu (⋮) in Chrome / Edge.'}
            </li>
            <li>
              {lang === 'id' ? 'Pilih ' : 'Select '}
              <strong className="text-[#0B2D48]">
                {lang === 'id' ? 'Instal aplikasi / Tambahkan ke layar utama' : 'Install app / Add to Home Screen'}
              </strong>
              .
            </li>
          </ol>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full h-9 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#0B2D48] text-xs font-extrabold cursor-pointer transition-colors"
        >
          {lang === 'id' ? 'Mengerti' : 'Got it'}
        </button>
      </div>
    </div>
  );
}

interface PWAInstallButtonProps {
  lang: Language;
  compact?: boolean;
  className?: string;
}

export function PWAInstallButton({
  lang,
  compact = false,
  className = '',
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) return;
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center justify-center gap-1.5 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#0B2D48] font-extrabold shadow-xs transition-colors cursor-pointer whitespace-nowrap ${
          compact ? 'h-7 px-3 text-[11px]' : 'h-8 px-3.5 text-xs'
        } ${className}`}
        aria-label={lang === 'id' ? 'Instal Aplikasi Web' : 'Install Web App'}
      >
        <Download className="w-3 h-3 shrink-0" />
        <span>{lang === 'id' ? 'Instal Aplikasi' : 'Install App'}</span>
      </button>

      {showGuide && (
        <PWAInstallGuideModal lang={lang} isIOS={isIOS} onClose={() => setShowGuide(false)} />
      )}
    </>
  );
}

export function PWAInstallAutoPopup({
  lang,
  delayMs = 10000,
  durationMs = 3000,
}: {
  lang: Language;
  delayMs?: number;
  durationMs?: number;
}) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [visible, setVisible] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const boxRef = useRef<HTMLDivElement | null>(null);

  // Show small popup 10 seconds after opening the website
  useEffect(() => {
    if (isInstalled) return;
    const showTimer = window.setTimeout(() => {
      setVisible(true);
    }, delayMs);
    return () => window.clearTimeout(showTimer);
  }, [isInstalled, delayMs]);

  // Auto-hide after 3 seconds and hide immediately on outside click
  useEffect(() => {
    if (!visible) return;
    const hideTimer = window.setTimeout(() => {
      setVisible(false);
    }, durationMs);

    const handleOutside = (event: MouseEvent | TouchEvent) => {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) {
        setVisible(false);
      }
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);

    return () => {
      window.clearTimeout(hideTimer);
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [visible, durationMs]);

  const handleInstall = async () => {
    setVisible(false);
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      {visible && !isInstalled && (
        <div
          ref={boxRef}
          role="dialog"
          aria-live="polite"
          data-pwa-auto-popup
          aria-label={lang === 'id' ? 'Instal aplikasi web' : 'Install web app'}
          className="fixed bottom-[122px] lg:bottom-20 right-3 sm:right-5 z-[60] w-[248px] rounded-2xl bg-white border border-sky-100 shadow-[0_14px_36px_rgba(6,45,72,0.22)] p-3 text-[#0B2D48]"
        >
          <div className="flex items-start gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center p-1 shrink-0">
              <BrandLogoMark className="w-full h-full" alt="TravelersPapua" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-1">
                <p className="text-xs font-extrabold leading-tight flex items-center gap-1">
                  <Smartphone className="w-3 h-3 text-[#0066CC] shrink-0" />
                  <span>{lang === 'id' ? 'Instal Aplikasi' : 'Install App'}</span>
                </p>
                <button
                  type="button"
                  onClick={() => setVisible(false)}
                  aria-label={lang === 'id' ? 'Tutup' : 'Close'}
                  className="w-5 h-5 -mt-0.5 -mr-0.5 rounded-full hover:bg-slate-100 text-slate-400 flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
              <p className="mt-0.5 text-[10.5px] text-slate-500 leading-snug">
                {lang === 'id'
                  ? 'Pasang web ini agar lebih cepat diakses.'
                  : 'Install for faster access.'}
              </p>
              <button
                type="button"
                onClick={handleInstall}
                className="mt-2 inline-flex items-center gap-1 h-7 px-3 rounded-full bg-[#FACC15] hover:bg-[#EAB308] text-[#0B2D48] text-[11px] font-extrabold cursor-pointer transition-colors"
              >
                <Download className="w-3 h-3 shrink-0" />
                <span>{lang === 'id' ? 'Instal Sekarang' : 'Install Now'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {showGuide && (
        <PWAInstallGuideModal lang={lang} isIOS={isIOS} onClose={() => setShowGuide(false)} />
      )}
    </>
  );
}

export function OfflineIndicator({ lang }: { lang: Language }) {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-[76px] lg:bottom-5 left-3 sm:left-5 z-50 flex items-center gap-2 rounded-full bg-amber-500 text-white px-4 py-2 text-xs font-bold shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>
        {lang === 'id'
          ? 'Mode Offline — Menggunakan data tersimpan.'
          : 'Offline Mode — Showing cached data.'}
      </span>
    </div>
  );
}
