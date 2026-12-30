import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { Destination, Language } from '../types';
import { formatRupiah } from '../utils/booking';

interface PapuaMapProps {
  destinations: Destination[];
  lang: Language;
  onSelectDestination?: (slug: string) => void;
  heightClass?: string;
  focusSlug?: string;
  compact?: boolean;
}

export function PapuaMap({
  destinations,
  lang,
  onSelectDestination,
  heightClass = 'h-[320px]',
  focusSlug,
  compact = false,
}: PapuaMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [-3.2, 136.0],
      zoom: compact ? 5 : 6,
      scrollWheelZoom: false,
      zoomControl: !compact,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
      maxZoom: 16,
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, [compact]);

  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    const pinIcon = (highlighted: boolean) =>
      L.divIcon({
        className: 'custom-papua-pin',
        html: `<div style="transform: translate(-50%, -95%); filter: drop-shadow(0 3px 6px rgba(11,45,72,0.42));">
          <svg width="${highlighted ? 30 : 24}" height="${highlighted ? 36 : 30}" viewBox="0 0 28 36" fill="none">
            <path d="M14 2C7.4 2 2 7.4 2 14c0 9 12 20 12 20s12-11 12-20c0-6.6-5.4-12-12-12z"
              fill="${highlighted ? '#EF4444' : '#FACC15'}" stroke="#FFFFFF" stroke-width="2.5"/>
            <circle cx="14" cy="14" r="4.5" fill="${highlighted ? '#FFFFFF' : '#0B2D48'}"/>
          </svg>
        </div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

    destinations.forEach((dest) => {
      const isFocused = focusSlug === dest.slug;
      const marker = L.marker(dest.coordinates, {
        icon: pinIcon(isFocused),
        title: dest.name,
      });

      const popupContainer = document.createElement('div');
      popupContainer.className = 'min-w-[180px]';
      popupContainer.innerHTML = `
        <div style="font-weight:700;color:#0B2D48;font-size:14px;margin-bottom:2px;">${dest.name}</div>
        <div style="font-size:12px;color:#475569;margin-bottom:6px;">${dest.provinceName} · ${dest.tagline[lang]}</div>
        <div style="font-size:12px;font-weight:600;color:#0066CC;margin-bottom:8px;">${lang === 'id' ? 'Mulai' : 'From'} ${formatRupiah(dest.priceFrom)}</div>
      `;

      if (onSelectDestination) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = lang === 'id' ? 'Lihat Destinasi' : 'Explore Destination';
        btn.style.cssText =
          'width:100%;background:#0066CC;color:#fff;border:none;border-radius:8px;padding:6px 10px;font-size:12px;font-weight:600;cursor:pointer;';
        btn.onclick = () => onSelectDestination(dest.slug);
        popupContainer.appendChild(btn);
      }

      marker.bindPopup(popupContainer);
      marker.addTo(layer);

      if (isFocused) {
        map.setView(dest.coordinates, 8, { animate: false });
      }
    });

    if (!focusSlug && destinations.length > 1) {
      const bounds = L.latLngBounds(destinations.map((d) => d.coordinates));
      map.fitBounds(bounds, { padding: [28, 28], maxZoom: compact ? 5 : 6 });
    }
  }, [destinations, lang, focusSlug, compact, onSelectDestination]);

  return (
    <div className={`relative w-full overflow-hidden rounded-2xl bg-[#DBEAFE] ${heightClass}`}>
      <div
        ref={containerRef}
        className="w-full h-full"
        aria-label={lang === 'id' ? 'Peta interaktif destinasi Papua' : 'Interactive map of Papua destinations'}
      />
    </div>
  );
}
