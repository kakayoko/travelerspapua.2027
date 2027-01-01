import React, { useEffect, useRef } from 'react';

/**
 * Slightly dark, GPU-accelerated underwater parallax background.
 * Uses fixed positioning + rAF translate3d so parallax stays smooth
 * on both desktop and mobile (iOS Safari / Android Chrome).
 */
export function UnderwaterParallaxBg() {
  const layerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = layerRef.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;

    const updateParallax = () => {
      rafId = 0;
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const progress = Math.min(1, Math.max(0, scrollY / maxScroll));
      // Subtle vertical travel across the overscanned image (-4% to +4%)
      const offsetPx = (progress - 0.5) * -90;
      el.style.transform = `translate3d(0, ${offsetPx.toFixed(1)}px, 0) scale(1.16)`;
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateParallax);
      }
    };

    updateParallax();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <div
      data-underwater-parallax
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden bg-[#031526] pointer-events-none select-none"
    >
      <div
        ref={layerRef}
        className="w-full h-full will-change-transform"
        style={{ transform: 'translate3d(0, 45px, 0) scale(1.16)' }}
      >
        <img
          src="/underwater-parallax-bg.jpg"
          alt=""
          className="w-full h-full object-cover object-center opacity-90"
        />
      </div>

      {/* Slightly dark ocean atmospheric scrim so content stays crisp and never too bright */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#041E35]/48 via-[#05233D]/44 to-[#021221]/66" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(14,116,144,0.18),transparent_62%)]" />
    </div>
  );
}
