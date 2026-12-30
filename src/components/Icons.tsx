import React, { useEffect, useState } from 'react';
import { Mountain } from 'lucide-react';

export function BrandLogoMark({
  className = 'w-10 h-10',
  customLogoSrc,
  alt = 'Brand logo',
}: {
  className?: string;
  customLogoSrc?: string | null;
  alt?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [customLogoSrc]);

  if (customLogoSrc && !imgFailed) {
    return (
      <img
        src={customLogoSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${className} object-contain rounded-md shrink-0`}
      />
    );
  }

  return (
    <svg viewBox="0 0 48 40" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="tpSky" x1="0" y1="0" x2="48" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0EA5E9" />
          <stop offset="100%" stopColor="#004A99" />
        </linearGradient>
        <linearGradient id="tpWave" x1="0" y1="22" x2="48" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22D3EE" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
      </defs>
      <circle cx="34" cy="10" r="4.5" fill="#FACC15" />
      <path d="M5 27L16.5 10L25 21L30.5 14L41 27H5Z" fill="url(#tpSky)" />
      <path d="M16.5 10L20.8 16.4L16.5 15L12.5 17.5L16.5 10Z" fill="#E0F2FE" opacity="0.9" />
      <path
        d="M2 27.5C8 23.5 14 23.5 20 27C26 30.5 34 30.5 46 25C41 33 31 36 22 36C12 36 5 32.5 2 27.5Z"
        fill="url(#tpWave)"
      />
      <path
        d="M7 31C14 34 25 34.5 38 29.5"
        stroke="#FFFFFF"
        strokeWidth="1.75"
        strokeLinecap="round"
        opacity="0.85"
      />
    </svg>
  );
}

/**
 * Custom layered SVG scenic artwork for Baliem Valley (Wamena) highlands
 * and safe visual fallback for any image slot.
 */
export function WamenaScenicArt({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 600 450"
      className={`w-full h-full object-cover ${className}`}
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="Ilustrasi Lembah Baliem Wamena Papua Pegunungan dengan rumah adat Honai"
    >
      <defs>
        <linearGradient id="wmSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1D6FA5" />
          <stop offset="52%" stopColor="#66B8E0" />
          <stop offset="100%" stopColor="#E6F3E6" />
        </linearGradient>
        <linearGradient id="wmFarMtn" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2A657A" />
          <stop offset="100%" stopColor="#4F918A" />
        </linearGradient>
        <linearGradient id="wmMidMtn" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1F6A4A" />
          <stop offset="100%" stopColor="#4B9B55" />
        </linearGradient>
        <linearGradient id="wmHill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5C8C32" />
          <stop offset="100%" stopColor="#2C5220" />
        </linearGradient>
        <linearGradient id="wmThatch" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F5C76A" />
          <stop offset="60%" stopColor="#C98A3A" />
          <stop offset="100%" stopColor="#8A5722" />
        </linearGradient>
      </defs>
      <rect width="600" height="450" fill="url(#wmSky)" />
      {/* Sun glow */}
      <circle cx="465" cy="92" r="46" fill="#FEF08A" opacity="0.55" />
      <circle cx="465" cy="92" r="28" fill="#FEF9C3" opacity="0.9" />
      {/* Soft clouds */}
      <g fill="#FFFFFF" opacity="0.65">
        <ellipse cx="145" cy="84" rx="68" ry="18" />
        <ellipse cx="115" cy="76" rx="34" ry="16" />
        <ellipse cx="185" cy="79" rx="28" ry="14" />
        <ellipse cx="360" cy="118" rx="52" ry="14" />
      </g>
      {/* Distant Baliem ridges */}
      <path d="M0 245 Q110 150 225 205 T470 175 L600 225 L600 450 L0 450 Z" fill="url(#wmFarMtn)" />
      {/* Morning mist ribbon */}
      <path d="M0 250 Q180 218 360 252 T600 236 L600 285 L0 285 Z" fill="#F0FDF4" opacity="0.42" />
      {/* Mid mountain range */}
      <path d="M0 280 Q150 205 315 268 T600 235 L600 450 L0 450 Z" fill="url(#wmMidMtn)" />
      {/* Foreground terraced valley */}
      <path d="M0 328 Q175 270 365 312 T600 292 L600 450 L0 450 Z" fill="url(#wmHill)" />
      {/* Village clearing */}
      <ellipse cx="290" cy="342" rx="165" ry="26" fill="#7D6239" opacity="0.55" />
      {/* Traditional Honai Huts */}
      <g transform="translate(215, 272)">
        <rect x="20" y="34" width="60" height="32" rx="3" fill="#6F4A2B" />
        <rect x="43" y="42" width="14" height="24" rx="2" fill="#3B2314" />
        <path d="M5 38 Q50 -10 95 38 Z" fill="url(#wmThatch)" />
        <path d="M18 36 Q50 5 82 36" stroke="#784718" strokeWidth="1.5" fill="none" opacity="0.35" />
      </g>
      <g transform="translate(310, 286) scale(0.78)">
        <rect x="20" y="34" width="60" height="32" rx="3" fill="#664226" />
        <rect x="43" y="42" width="14" height="24" rx="2" fill="#341E10" />
        <path d="M5 38 Q50 -10 95 38 Z" fill="url(#wmThatch)" />
      </g>
      <g transform="translate(150, 294) scale(0.68)">
        <rect x="20" y="34" width="60" height="32" rx="3" fill="#664226" />
        <rect x="43" y="42" width="14" height="24" rx="2" fill="#341E10" />
        <path d="M5 38 Q50 -10 95 38 Z" fill="url(#wmThatch)" />
      </g>
      {/* Silhouetted tropical highland trees */}
      <g fill="#1F451A" opacity="0.9">
        <path d="M40 350 L54 292 L68 350 Z" />
        <path d="M62 355 L78 282 L94 355 Z" />
        <path d="M500 342 L518 265 L536 342 Z" />
        <path d="M530 348 L548 285 L566 348 Z" />
      </g>
      {/* Dark bottom scrim for crisp card text readability */}
      <linearGradient id="wmScrim" x1="0" y1="0.55" x2="0" y2="1">
        <stop offset="0%" stopColor="#0B2D48" stopOpacity="0" />
        <stop offset="100%" stopColor="#0B2D48" stopOpacity="0.82" />
      </linearGradient>
      <rect width="600" height="450" fill="url(#wmScrim)" />
    </svg>
  );
}

export function ResilientImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackTheme = 'ocean',
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  fallbackTheme?: 'wamena' | 'ocean' | 'forest' | 'coast';
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    if (fallbackTheme === 'wamena') {
      return <WamenaScenicArt className={className} />;
    }
    const bgMap = {
      ocean: 'from-[#0284C7] via-[#0EA5E9] to-[#0B2D48]',
      forest: 'from-[#0F766E] via-[#0E7490] to-[#0B2D48]',
      coast: 'from-[#06B6D4] via-[#0284C7] to-[#0B2D48]',
    };
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br ${bgMap[fallbackTheme]} text-white ${className}`}
        role="img"
        aria-label={alt}
      >
        <Mountain className="w-10 h-10 opacity-75 mb-2" />
        <span className="text-xs font-medium opacity-85 px-4 text-center">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
}

export function AirplaneIllustration({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 68" fill="none" className={className} aria-hidden="true">
      <path d="M2 58 Q70 50 156 19" stroke="#FFFFFF" strokeWidth="2.5" strokeDasharray="5 5" opacity="0.55" />
      <g transform="translate(88, 6) rotate(-14)">
        <path
          d="M4 22 C18 16 42 13 68 13 C78 13 86 15 89 19 C86 23 78 25 68 25 L14 27 L4 22 Z"
          fill="#FFFFFF"
        />
        <path d="M12 22 L4 8 L14 8 L24 20 Z" fill="#0066CC" />
        <path d="M36 21 L22 36 L34 36 L54 22 Z" fill="#E0F2FE" />
        <path d="M38 15 L26 2 L35 2 L50 14 Z" fill="#BAE6FD" />
        <circle cx="72" cy="17.5" r="2" fill="#0B2D48" />
        <path d="M28 19 H64" stroke="#0066CC" strokeWidth="1.8" strokeDasharray="3 3" opacity="0.65" />
      </g>
    </svg>
  );
}
