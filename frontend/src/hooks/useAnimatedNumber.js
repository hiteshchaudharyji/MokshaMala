import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../utils/animations';

/**
 * Smoothly tweens numeric values on mount or change using requestAnimationFrame
 * with a serene ease-out cubic curve.
 */
export function useAnimatedNumber(target, duration = 700) {
  const numericTarget = Number.isFinite(Number(target)) ? Number(target) : 0;
  const [displayValue, setDisplayValue] = useState(prefersReducedMotion() ? numericTarget : 0);
  const currentRef = useRef(prefersReducedMotion() ? numericTarget : 0);

  useEffect(() => {
    if (prefersReducedMotion() || duration <= 0) {
      currentRef.current = numericTarget;
      setDisplayValue(numericTarget);
      return undefined;
    }

    const from = currentRef.current;
    const to = numericTarget;
    if (from === to) return undefined;

    let frameId = null;
    const startTime = performance.now();

    const tick = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // easeOutQuart for calm deceleration into the exact figure
      const eased = 1 - Math.pow(1 - t, 4);
      const next = from + (to - from) * eased;
      currentRef.current = next;
      setDisplayValue(next);

      if (t < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        currentRef.current = to;
        setDisplayValue(to);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => {
      if (frameId !== null) cancelAnimationFrame(frameId);
    };
  }, [numericTarget, duration]);

  return displayValue;
}
