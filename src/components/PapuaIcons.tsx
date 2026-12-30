import React from 'react';

/**
 * Authentic Papua Cultural & Tropical Adventure SVG Icon Pack
 * Crafted from traditional Papua heritage references:
 * - Tifa drum (Asmat & Sentani spiral carving motifs)
 * - Burung Cenderawasih (Bird of Paradise)
 * - Honai (Dani tribe round thatched highland home)
 * - Noken (UNESCO woven bark-fiber bag)
 */

export function TifaDrumDecor({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 230" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="tifaWood" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#5C3214" />
          <stop offset="35%" stopColor="#A5642B" />
          <stop offset="70%" stopColor="#7C441B" />
          <stop offset="100%" stopColor="#3B1E0A" />
        </linearGradient>
        <linearGradient id="tifaLeaf" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4ADE80" />
          <stop offset="100%" stopColor="#15803D" />
        </linearGradient>
      </defs>
      {/* Back lush palm leaves */}
      <path d="M18 118 C-4 80 12 36 48 16 C40 52 46 86 58 112 Z" fill="url(#tifaLeaf)" />
      <path d="M36 112 C28 64 56 26 98 18 C78 52 72 86 68 114 Z" fill="#22C55E" opacity="0.92" />
      <path d="M14 146 C-12 128 0 92 26 78 C22 106 28 128 42 146 Z" fill="#16A34A" />
      {/* Carved Tifa Drum body (tilted authentically) */}
      <g transform="translate(18, 66) rotate(4)">
        {/* Hourglass waist silhouette */}
        <path
          d="M12 16 C12 6 98 6 98 16 L84 82 C80 96 80 112 86 126 L102 162 L8 162 L24 126 C30 112 30 96 26 82 Z"
          fill="url(#tifaWood)"
        />
        {/* Drumhead leather membrane */}
        <ellipse cx="55" cy="16" rx="43" ry="11" fill="#F3D29C" stroke="#5C3214" strokeWidth="3" />
        <ellipse cx="55" cy="15" rx="34" ry="7" fill="#E6B975" opacity="0.7" />
        {/* Woven rattan tension rings */}
        <path d="M15 24 Q55 34 95 24" stroke="#EAB308" strokeWidth="4" fill="none" />
        <path d="M17 31 Q55 41 93 31" stroke="#3F220D" strokeWidth="2.5" fill="none" />
        {/* Sentani / Asmat spiral & diamond carvings */}
        <g stroke="#FDE68A" strokeWidth="2" opacity="0.82" fill="none">
          <path d="M24 48 L40 62 L55 46 L70 62 L86 48" />
          <circle cx="38" cy="78" r="7" />
          <circle cx="38" cy="78" r="3" />
          <circle cx="72" cy="78" r="7" />
          <circle cx="72" cy="78" r="3" />
          <path d="M30 100 Q55 92 80 100" />
          <path d="M26 114 Q55 124 84 114" />
          <path d="M20 138 L42 152 L55 134 L68 152 L90 138" />
        </g>
        {/* Terracotta carved accents */}
        <g fill="#B45309" opacity="0.55">
          <polygon points="55,54 62,64 55,74 48,64" />
          <polygon points="55,104 64,114 55,124 46,114" />
        </g>
        {/* Side carved handle */}
        <path d="M85 74 C104 72 106 108 86 112" stroke="#6B3A18" strokeWidth="7" strokeLinecap="round" fill="none" />
        <path d="M85 74 C104 72 106 108 86 112" stroke="#A5642B" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      </g>
      {/* Foreground tropical fern leaves */}
      <path d="M40 218 C64 176 112 160 156 172 C122 186 92 204 64 226 Z" fill="#16A34A" />
      <path d="M24 224 C10 184 38 154 78 156 C56 178 46 200 42 226 Z" fill="#22C55E" />
      {/* Yellow tropical hibiscus accent */}
      <g transform="translate(106, 174)">
        <circle cx="0" cy="-9" r="8" fill="#FACC15" />
        <circle cx="9" cy="-2" r="8" fill="#FDE047" />
        <circle cx="6" cy="8" r="8" fill="#FACC15" />
        <circle cx="-6" cy="8" r="8" fill="#EAB308" />
        <circle cx="-9" cy="-2" r="8" fill="#FDE047" />
        <circle cx="0" cy="1" r="4" fill="#B45309" />
      </g>
    </svg>
  );
}

export function BackpackCompassDecor({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 210 210" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="bpBlue" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>
        <linearGradient id="compassGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="50%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
      </defs>
      {/* Background palm fronds */}
      <path d="M138 186 C150 132 178 106 208 104 C188 134 176 164 166 196 Z" fill="#16A34A" />
      <path d="M114 196 C132 152 168 142 204 156 C174 168 152 184 134 202 Z" fill="#22C55E" />
      {/* Vintage brass compass floating upper right */}
      <g transform="translate(132, 16) rotate(12)">
        <circle cx="32" cy="36" r="30" fill="url(#compassGold)" stroke="#78350F" strokeWidth="2" />
        <circle cx="32" cy="36" r="24" fill="#FFFBEB" stroke="#B45309" strokeWidth="1.5" />
        <circle cx="32" cy="6" r="5" stroke="#D97706" strokeWidth="3" fill="none" />
        <path d="M32 16 L37 36 L32 56 L27 36 Z" fill="#0B2D48" />
        <path d="M32 16 L37 36 L32 36 L27 36 Z" fill="#DC2626" />
        <circle cx="32" cy="36" r="3" fill="#FACC15" />
        <text x="29" y="21" fontSize="6" fontWeight="bold" fill="#78350F">N</text>
      </g>
      {/* Adventurer blue backpack */}
      <g transform="translate(26, 78) rotate(-8)">
        <rect x="12" y="22" width="92" height="106" rx="22" fill="url(#bpBlue)" stroke="#172554" strokeWidth="2.5" />
        {/* Front pocket */}
        <rect x="26" y="70" width="64" height="44" rx="12" fill="#1D4ED8" stroke="#1E3A8A" strokeWidth="2" />
        {/* Leather straps */}
        <rect x="34" y="22" width="11" height="84" rx="4" fill="#B45309" />
        <rect x="71" y="22" width="11" height="84" rx="4" fill="#B45309" />
        <rect x="32" y="64" width="15" height="9" rx="2" fill="#FACC15" />
        <rect x="69" y="64" width="15" height="9" rx="2" fill="#FACC15" />
        {/* Patch emblem */}
        <circle cx="58" cy="96" r="9" fill="#FACC15" opacity="0.95" />
        <path d="M52 99 L58 91 L64 99 Z" fill="#0B2D48" />
      </g>
      {/* Woven straw sun hat tilted on top of backpack */}
      <g transform="translate(24, 48) rotate(10)">
        <ellipse cx="52" cy="38" rx="48" ry="13" fill="#F5D08A" stroke="#B45309" strokeWidth="2" />
        <path d="M22 36 C24 10 80 10 82 36 Z" fill="#FDE68A" stroke="#B45309" strokeWidth="2" />
        <path d="M22 30 Q52 38 82 30" stroke="#78350F" strokeWidth="6" fill="none" />
      </g>
    </svg>
  );
}

export function TravelCompassDecor({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
      {/* Subtle rotating dashed flight/route ring */}
      <g className="animate-spin-slow" style={{ transformOrigin: '40px 40px' }}>
        <circle
          cx="40"
          cy="40"
          r="34"
          stroke="#FFFFFF"
          strokeWidth="1.5"
          strokeDasharray="4 5"
          strokeOpacity="0.65"
        />
        <circle cx="40" cy="6" r="2.6" fill="#FACC15" />
        <circle cx="74" cy="40" r="1.8" fill="#FFFFFF" opacity="0.85" />
      </g>

      {/* Clean crisp compass bezel (no bubble look) */}
      <circle cx="40" cy="40" r="24" fill="#04366B" fillOpacity="0.5" stroke="#FDE68A" strokeWidth="2.2" />
      <circle cx="40" cy="40" r="19" stroke="#FFFFFF" strokeWidth="0.9" strokeOpacity="0.35" />

      {/* Cardinal compass ticks */}
      <text x="40" y="25.5" textAnchor="middle" fill="#FACC15" fontSize="6.5" fontWeight="800" fontFamily="sans-serif">N</text>
      <path d="M40 57 L40 59.5 M20.5 40 L23 40 M57 40 L59.5 40" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" opacity="0.75" />

      {/* Secondary star points */}
      <path d="M40 31 L43 37 L49 40 L43 43 L40 49 L37 43 L31 40 L37 37 Z" fill="#FFFFFF" fillOpacity="0.25" />

      {/* Smoothly swaying dual-tone compass needle */}
      <g className="animate-needle-sway" style={{ transformOrigin: '40px 40px' }}>
        <path d="M40 27 L44.2 40 L40 38.5 L35.8 40 Z" fill="#EF4444" />
        <path d="M40 53 L44.2 40 L40 41.5 L35.8 40 Z" fill="#FFFFFF" />
        <circle cx="40" cy="40" r="3" fill="#FACC15" stroke="#0B2D48" strokeWidth="1.2" />
      </g>
    </svg>
  );
}

/* ---- Authentic Papua Heritage Icons ---- */

export function CenderawasihIcon({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      {/* Flowing golden tail plumes */}
      <path d="M24 26 C18 35 12 42 5 44 C10 38 14 31 18 25" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M26 27 C22 37 18 43 13 45 C16 39 19 32 21 26" stroke="#FACC15" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M28 26 C32 36 37 41 43 43 C38 37 33 31 29 25" stroke="#EA580C" strokeWidth="2" strokeLinecap="round" />
      {/* Raised wings */}
      <path d="M20 22 C11 16 6 9 11 5 C15 11 20 15 24 18" fill="#9A3412" />
      <path d="M26 21 C34 15 39 8 36 4 C32 10 27 14 23 18" fill="#B45309" />
      {/* Body */}
      <ellipse cx="24" cy="23" rx="6.5" ry="9" fill="#92400E" />
      {/* Emerald throat */}
      <path d="M21 17 Q24 21 27 17 Q27 13 24 13 Q21 13 21 17 Z" fill="#059669" />
      {/* Golden crown head */}
      <circle cx="24" cy="11.5" r="4.2" fill="#FACC15" />
      <circle cx="25.5" cy="11" r="0.9" fill="#0B2D48" />
      <path d="M27.8 11.5 L32 12.2 L27.8 13.1 Z" fill="#0284C7" />
    </svg>
  );
}

export function HonaiIcon({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      {/* Ground shadow */}
      <ellipse cx="24" cy="40" rx="18" ry="3.5" fill="#CBD5E1" opacity="0.6" />
      {/* Round wooden walls */}
      <rect x="11" y="25" width="26" height="15" rx="3" fill="#92400E" />
      <path d="M16 25 V40 M21 25 V40 M27 25 V40 M32 25 V40" stroke="#78350F" strokeWidth="1.2" opacity="0.5" />
      {/* Low arched doorway */}
      <path d="M20.5 40 V31 A3.5 3.5 0 0 1 27.5 31 V40 Z" fill="#451A03" />
      {/* Conical thatched dome roof */}
      <path d="M4 27 Q24 1 44 27 Z" fill="#D97706" />
      <path d="M8 26 Q24 5 40 26 Z" fill="#F59E0B" opacity="0.7" />
      <path d="M14 25 Q24 12 34 25" stroke="#92400E" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.45" />
      <circle cx="24" cy="8.5" r="2" fill="#78350F" />
    </svg>
  );
}

export function NokenIcon({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      {/* Long traditional head-strap */}
      <path d="M14 20 C12 6 36 6 34 20" stroke="#92400E" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      {/* Woven pouch body */}
      <path d="M11 20 Q24 17 37 20 L40 33 C40 40 33 43 24 43 C15 43 8 40 8 33 Z" fill="#D97706" />
      {/* Authentic colored horizontal weave bands */}
      <path d="M10 26 Q24 29 38 26" stroke="#DC2626" strokeWidth="2.5" fill="none" />
      <path d="M9 32 Q24 35 39 32" stroke="#FACC15" strokeWidth="2.5" fill="none" />
      <path d="M11 38 Q24 40 37 38" stroke="#0B2D48" strokeWidth="2.2" fill="none" />
      {/* Woven crosshatch texture */}
      <path d="M16 20 L20 42 M24 19 L24 43 M32 20 L28 42" stroke="#78350F" strokeWidth="1.2" opacity="0.45" />
    </svg>
  );
}

export function TifaMiniIcon({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <g transform="rotate(-12 24 24)">
        <path d="M13 8 C13 5 35 5 35 8 L30 22 C29 25 29 28 31 31 L35 41 H13 L17 31 C19 28 19 25 18 22 Z" fill="#92400E" />
        <ellipse cx="24" cy="8" rx="11" ry="3.2" fill="#FDE68A" stroke="#78350F" strokeWidth="1.6" />
        <path d="M14 11 Q24 15 34 11" stroke="#FACC15" strokeWidth="2" fill="none" />
        <path d="M16 36 L20 39 L24 35 L28 39 L32 36" stroke="#FDE68A" strokeWidth="1.5" fill="none" />
        <path d="M30 20 C35 20 35 28 30 29" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      </g>
    </svg>
  );
}

/* ---- Colorful Quick Service Strip Icons (matching attached PNG) ---- */

export function OpenTripColorIcon({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
      <ellipse cx="22" cy="34" rx="16" ry="5" fill="#38BDF8" />
      <ellipse cx="22" cy="32" rx="11" ry="4" fill="#FDE047" />
      <path d="M21 31 Q20 20 25 14" stroke="#92400E" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M24 14 C16 9 10 13 8 18 C14 16 19 16 24 15 Z" fill="#16A34A" />
      <path d="M24 14 C27 7 35 8 38 14 C33 13 28 14 24 15 Z" fill="#22C55E" />
      <path d="M24 14 C18 7 14 6 10 9 C15 10 20 11 24 14 Z" fill="#4ADE80" />
      <circle cx="34" cy="9" r="3.5" fill="#FACC15" />
    </svg>
  );
}

export function PrivateTripColorIcon({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
      <path d="M16 13 V9 C16 7 28 7 28 9 V13" stroke="#78350F" strokeWidth="3" strokeLinecap="round" fill="none" />
      <rect x="8" y="13" width="28" height="23" rx="5" fill="#F59E0B" />
      <rect x="10" y="15" width="24" height="19" rx="3.5" fill="#FACC15" />
      <rect x="14" y="13" width="3.5" height="23" fill="#B45309" opacity="0.7" />
      <rect x="26.5" y="13" width="3.5" height="23" fill="#B45309" opacity="0.7" />
      <circle cx="22" cy="24.5" r="3" fill="#0B2D48" />
    </svg>
  );
}

export function SpeedboatColorIcon({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
      <path d="M5 33 Q14 29 22 33 T39 33" stroke="#0EA5E9" strokeWidth="2.8" strokeLinecap="round" fill="none" />
      <path d="M14 22 L17 15 H28 L32 22 Z" fill="#FFFFFF" stroke="#0B2D48" strokeWidth="1.4" />
      <rect x="19" y="17" width="8" height="3.5" rx="1" fill="#38BDF8" />
      <path d="M6 22 H37 L33 30 H10 Z" fill="#0284C7" />
      <path d="M7.5 25 H35.5 L34.5 27.5 H8.5 Z" fill="#DC2626" />
    </svg>
  );
}

export function AccommodationColorIcon({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
      <rect x="5" y="14" width="4" height="20" rx="1.5" fill="#0B2D48" />
      <rect x="35" y="21" width="4" height="13" rx="1.5" fill="#0B2D48" />
      <rect x="9" y="24" width="26" height="7" rx="2" fill="#0284C7" />
      <rect x="11" y="19" width="8" height="5" rx="2" fill="#93C5FD" />
      <rect x="20" y="20" width="14" height="5" rx="2" fill="#38BDF8" />
      <rect x="5" y="28" width="34" height="4" rx="1.5" fill="#1E40AF" />
    </svg>
  );
}

export function DestinationColorIcon({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
      <ellipse cx="22" cy="36" rx="10" ry="3" fill="#CBD5E1" opacity="0.65" />
      <path
        d="M22 6 C14.8 6 9 11.8 9 19 C9 28 22 36 22 36 C22 36 35 28 35 19 C35 11.8 29.2 6 22 6 Z"
        fill="#EF4444"
      />
      <circle cx="22" cy="18.5" r="5.5" fill="#FFFFFF" />
      <circle cx="22" cy="18.5" r="2.3" fill="#F43F5E" />
    </svg>
  );
}

/* ---- Vibrant Trust Icons (matching attached PNG) ---- */

export function TrustShieldBadge({ className = 'w-12 h-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path
        d="M24 5 L40 11 V23 C40 33 32.8 40.5 24 43.5 C15.2 40.5 8 33 8 23 V11 Z"
        fill="#10B981"
      />
      <path
        d="M24 9 L36 13.5 V22.5 C36 30.2 30.5 36.2 24 38.8 V9 Z"
        fill="#34D399"
        opacity="0.4"
      />
      <path d="M16.5 24 L21.8 29.2 L32 18.5" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function TrustSupportBadge({ className = 'w-12 h-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path d="M11 25 C11 16 17 10 24 10 C31 10 37 16 37 25" stroke="#0284C7" strokeWidth="4.5" strokeLinecap="round" fill="none" />
      <rect x="7" y="23" width="8" height="12" rx="4" fill="#38BDF8" stroke="#0284C7" strokeWidth="1.5" />
      <rect x="33" y="23" width="8" height="12" rx="4" fill="#38BDF8" stroke="#0284C7" strokeWidth="1.5" />
      <path d="M37 33 C37 38 32 40 25 40" stroke="#0284C7" strokeWidth="3" strokeLinecap="round" fill="none" />
      <rect x="20" y="37.5" width="8" height="5" rx="2.5" fill="#0B2D48" />
    </svg>
  );
}

export function TrustCommunityBadge({ className = 'w-12 h-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <circle cx="13" cy="19" r="5" fill="#38BDF8" />
      <path d="M5 36 C5 29 9 26 13 26 C17 26 21 29 21 36 Z" fill="#38BDF8" />
      <circle cx="35" cy="19" r="5" fill="#38BDF8" />
      <path d="M27 36 C27 29 31 26 35 26 C39 26 43 29 43 36 Z" fill="#38BDF8" />
      <circle cx="24" cy="15" r="6" fill="#0284C7" />
      <path d="M13 38 C13 28.5 18 24 24 24 C30 24 35 28.5 35 38 Z" fill="#0284C7" />
    </svg>
  );
}

export function TrustExperienceBadge({ className = 'w-12 h-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path d="M18 29 L13 43 L24 38 L35 43 L30 29 Z" fill="#D97706" />
      <circle cx="24" cy="20" r="13" fill="#FACC15" stroke="#F59E0B" strokeWidth="2.5" />
      <path
        d="M24 11.5 L26.6 17 L32.5 17.6 L28 21.6 L29.3 27.5 L24 24.4 L18.7 27.5 L20 21.6 L15.5 17.6 L21.4 17 Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}
