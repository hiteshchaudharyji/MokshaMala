import { useEffect, useRef } from 'react';
import { getThemeMeta } from '../../constants/themes';
import { prefersReducedMotion } from '../../utils/animations';

/**
 * Ambient golden dust canvas — sparse, slow, serene, GPU-friendly.
 * Supports subtle localized radial spark bursts when a bead is counted.
 */
export default function GoldenParticles({
  enabled = true,
  theme = 'dark',
  burstSeq = 0,
  className = '',
}) {
  const canvasRef = useRef(null);
  const sparksRef = useRef([]);

  // Enqueue a gentle golden burst on bead count events
  useEffect(() => {
    if (!enabled || burstSeq === 0 || prefersReducedMotion()) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const cx = w * 0.5;
    const cy = Math.min(h * 0.44, 420);

    for (let i = 0; i < 8; i += 1) {
      const angle = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.45;
      const speed = 0.35 + Math.random() * 0.9;
      sparksRef.current.push({
        x: cx + Math.cos(angle) * 28,
        y: cy + Math.sin(angle) * 28,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.25,
        r: 1.1 + Math.random() * 1.4,
        life: 1,
        decay: 0.018 + Math.random() * 0.012,
      });
    }
  }, [burstSeq, enabled]);

  useEffect(() => {
    if (!enabled || prefersReducedMotion()) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId = null;
    let width = 0;
    let height = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    const count = Math.min(34, Math.max(16, Math.floor(width / 46)));
    const motes = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.7 + Math.random() * 1.5,
      vx: (Math.random() - 0.5) * 0.14,
      vy: -(0.08 + Math.random() * 0.18),
      phase: Math.random() * Math.PI * 2,
      baseAlpha: 0.12 + Math.random() * 0.28,
    }));

    const themeMeta = getThemeMeta(theme);
    const colorRgb = themeMeta.particleRgb;
    const warmRgb = themeMeta.warmParticleRgb;

    const draw = (time) => {
      ctx.clearRect(0, 0, width, height);

      for (const p of motes) {
        p.x += p.vx + Math.sin(time * 0.0004 + p.phase) * 0.07;
        p.y += p.vy;

        if (p.y < -12) {
          p.y = height + 12;
          p.x = Math.random() * width;
        }
        if (p.x < -12) p.x = width + 12;
        if (p.x > width + 12) p.x = -12;

        const twinkle = 0.65 + 0.35 * Math.sin(time * 0.0012 + p.phase);
        const alpha = p.baseAlpha * twinkle * (themeMeta.isDark ? 1 : 0.65);

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${colorRgb}, ${alpha.toFixed(3)})`;
        ctx.fill();
      }

      // Fade out count-burst sparks gracefully
      const alive = [];
      for (const s of sparksRef.current) {
        s.x += s.vx;
        s.y += s.vy;
        s.vx *= 0.985;
        s.vy *= 0.985;
        s.life -= s.decay;
        if (s.life > 0) {
          alive.push(s);
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * (0.6 + s.life * 0.5), 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${warmRgb}, ${(s.life * 0.72).toFixed(3)})`;
          ctx.fill();
        }
      }
      sparksRef.current = alive;

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [enabled, theme]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 h-full w-full ${className}`}
    />
  );
}
