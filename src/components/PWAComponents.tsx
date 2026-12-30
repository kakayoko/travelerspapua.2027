import React, { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import type { Language } from '../types';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWA';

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
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0066CC] hover:bg-[#0052A3] text-white font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap ${
          compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3.5 py-2 text-xs'
        } ${className}`}
        aria-label={lang === 'id' ? 'Install Aplikasi TravelersPapua' : 'Install TravelersPapua App'}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{lang === 'id' ? 'Install App' : 'Install App'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-1.5 rounded-full bg-sky-50 hover:bg-sky-100 border border-sky-200 text-[#0B3B73] font-bold transition-colors cursor-pointer whitespace-nowrap ${
            compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3.5 py-2 text-xs'
          } ${className}`}
        >
          <Download className="w-3.5 h-3.5 text-[#0066CC] shrink-0" />
          <span>{lang === 'id' ? 'Install iOS' : 'Install iOS'}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#06233B]/55 backdrop-blur-xs p-4">
            <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl border border-sky-100 text-[#0B2D48]">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-lg font-extrabold">
                  {lang === 'id' ? 'Pasang di iPhone / iPad' : 'Install on iPhone / iPad'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer shrink-0"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-sm text-slate-600 leading-relaxed list-decimal list-inside">
                <li>
                  {lang === 'id' ? 'Ketuk tombol ' : 'Tap the '}
                  <strong className="inline-flex items-center gap-1 text-[#0B2D48]">
                    <Share className="w-3.5 h-3.5 text-[#0066CC]" />
                    {lang === 'id' ? 'Bagikan' : 'Share'}
                  </strong>
                  {lang === 'id' ? ' di bilah bawah Safari.' : ' button in Safari.'}
                </li>
                <li>
                  {lang === 'id' ? 'Gulir lalu pilih ' : 'Scroll down and select '}
                  <strong className="text-[#0B2D48]">
                    {lang === 'id' ? 'Tambahkan ke Layar Utama' : 'Add to Home Screen'}
                  </strong>
                  .
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full py-2.5 rounded-full bg-[#0066CC] hover:bg-[#0052A3] text-white text-sm font-bold cursor-pointer"
              >
                {lang === 'id' ? 'Mengerti' : 'Got it'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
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
