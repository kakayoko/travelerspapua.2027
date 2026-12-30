import { useEffect, useRef } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

declare global {
  interface Window {
    __tpLenis?: Lenis | null;
  }
}

export function useLenisSmoothScroll() {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      return;
    }

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
      anchors: true,
    });

    lenisRef.current = lenis;
    window.__tpLenis = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
      window.__tpLenis = null;
    };
  }, []);

  return lenisRef;
}

export function scrollToTopImmediate() {
  if (window.__tpLenis) {
    window.__tpLenis.scrollTo(0, { immediate: true });
  } else {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
  requestAnimationFrame(() => {
    ScrollTrigger.refresh();
  });
}

export function scrollToTopSmooth() {
  if (window.__tpLenis) {
    window.__tpLenis.scrollTo(0, { duration: 0.9 });
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
