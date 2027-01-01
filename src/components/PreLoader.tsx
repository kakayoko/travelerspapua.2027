import React, { useEffect, useState } from 'react';
import { Compass } from 'lucide-react';

export function PreLoader() {
  const [loading, setLoading] = useState(true);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const timer1 = setTimeout(() => {
      setFading(true);
    }, 900);

    const timer2 = setTimeout(() => {
      setLoading(false);
    }, 1300);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, []);

  if (!loading) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#031526] text-white transition-opacity duration-400 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="relative flex flex-col items-center space-y-4">
        {/* Pulsing glow background */}
        <div className="absolute -inset-6 rounded-full bg-[#0066CC]/20 blur-xl animate-pulse" />

        {/* Animated compass / logo icon */}
        <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-[#0066CC] to-[#004A99] flex items-center justify-center shadow-lg border border-sky-400/30 animate-bounce">
          <Compass className="w-8 h-8 text-[#FACC15] animate-spin-slow" />
        </div>

        <div className="text-center space-y-1">
          <h2 className="text-lg font-extrabold tracking-wider text-white">
            Travelers<span className="text-[#FACC15]">Papua</span>
          </h2>
          <p className="text-[11px] text-sky-200/80 font-medium tracking-widest uppercase">
            Jelajahi Jejak Tersembunyi Papua
          </p>
        </div>

        {/* Loading progress bar */}
        <div className="w-36 h-1.5 rounded-full bg-slate-800 overflow-hidden mt-2">
          <div className="h-full bg-gradient-to-r from-[#0066CC] to-[#FACC15] animate-[shimmer_1.2s_infinite]" />
        </div>
      </div>
    </div>
  );
}
