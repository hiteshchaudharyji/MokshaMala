import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export const EASE_SACRED = 'power3.out';
export const EASE_BREATHE = 'sine.inOut';
export const EASE_SETTLE = 'power2.out';

/**
 * Check user preference for reduced motion
 */
export function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Gently reveal elements on mount with calm vertical drift and subtle stagger.
 */
export function animateEntrance(targets, options = {}) {
  if (!targets || prefersReducedMotion()) return null;
  const { y = 18, duration = 0.72, stagger = 0.06, delay = 0 } = options;

  return gsap.fromTo(
    targets,
    { opacity: 0, y },
    {
      opacity: 1,
      y: 0,
      duration,
      stagger,
      delay,
      ease: EASE_SACRED,
      clearProps: 'transform',
    }
  );
}

/**
 * Scroll-triggered calm section reveal scoped to a container context.
 */
export function registerScrollReveals(container) {
  if (!container || prefersReducedMotion()) return;
  const items = container.querySelectorAll('[data-reveal]');
  items.forEach((el) => {
    const delay = Number(el.getAttribute('data-reveal-delay') || 0);
    gsap.fromTo(
      el,
      { opacity: 0, y: 24 },
      {
        opacity: 1,
        y: 0,
        duration: 0.78,
        delay,
        ease: EASE_SACRED,
        clearProps: 'transform',
        scrollTrigger: {
          trigger: el,
          start: 'top 86%',
          once: true,
        },
      }
    );
  });
}

/**
 * Smooth golden wave propagating clockwise through all 108 beads on mala completion.
 */
export function animateMalaCompletionWave(beadElements) {
  if (!beadElements || beadElements.length === 0 || prefersReducedMotion()) return null;

  const tl = gsap.timeline();
  tl.fromTo(
    beadElements,
    { scale: 1, transformOrigin: '50% 50%' },
    {
      scale: 1.55,
      duration: 0.28,
      ease: 'sine.out',
      stagger: {
        amount: 1.15,
        from: 'start',
      },
    }
  ).to(
    beadElements,
    {
      scale: 1,
      duration: 0.55,
      ease: EASE_SETTLE,
      stagger: {
        amount: 1.0,
        from: 'start',
      },
    },
    0.26
  );

  return tl;
}

export { gsap, ScrollTrigger };
