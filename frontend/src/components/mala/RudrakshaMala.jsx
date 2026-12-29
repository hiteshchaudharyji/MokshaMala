import { useEffect, useMemo, useRef, useState } from 'react';
import { BEADS_PER_MALA } from '../../constants/mantras';
import { getThemeMeta } from '../../constants/themes';
import {
  animateMalaCompletionWave,
  gsap,
  prefersReducedMotion,
} from '../../utils/animations';
import { formatTimerClock } from '../../utils/formatUtils';

const VIEW_SIZE = 600;
const CENTER = VIEW_SIZE / 2;
const MALA_RADIUS = 232;
const PROGRESS_RADIUS = 264;
const PROGRESS_CIRCUMFERENCE = 2 * Math.PI * PROGRESS_RADIUS;

// Leave a clean 12° gap at 12 o'clock (-90°) for the ornate Guru (Meru) bead
const START_ANGLE_DEG = -90 + 6;
const SPAN_DEG = 348;

function computeBeads() {
  return Array.from({ length: BEADS_PER_MALA }, (_, index) => {
    const t = index / (BEADS_PER_MALA - 1);
    const angleDeg = START_ANGLE_DEG + t * SPAN_DEG;
    const rad = (angleDeg * Math.PI) / 180;
    const x = CENTER + MALA_RADIUS * Math.cos(rad);
    const y = CENTER + MALA_RADIUS * Math.sin(rad);
    const beadNumber = index + 1;
    const isMilestone = beadNumber === 27 || beadNumber === 54 || beadNumber === 81;
    return { index, beadNumber, x, y, angleDeg, isMilestone };
  });
}

export default function RudrakshaMala({
  count = 0,
  status = 'idle',
  completedMalas = 0,
  elapsedMs = 0,
  mantraName = '',
  mantraScript = '',
  showTransliteration = true,
  lastCountSeq = 0,
  malaEventKey = 0,
  onCount,
  compact = false,
  theme = 'dark',
}) {
  const beads = useMemo(() => computeBeads(), []);
  const beadRefs = useRef([]);
  const activeHaloRef = useRef(null);
  const centerRippleRef = useRef(null);
  const countTextRef = useRef(null);
  const [hoveredBead, setHoveredBead] = useState(null);

  const safeCount = Math.max(0, Math.min(BEADS_PER_MALA, count));
  const percent = Math.round((safeCount / BEADS_PER_MALA) * 100);
  const dashOffset = PROGRESS_CIRCUMFERENCE * (1 - safeCount / BEADS_PER_MALA);
  const activeBeadIndex = safeCount > 0 ? safeCount - 1 : -1;
  const activeBead = activeBeadIndex >= 0 ? beads[activeBeadIndex] : null;
  const isComplete = status === 'completed_mala' || safeCount === BEADS_PER_MALA;
  const isPaused = status === 'paused';

  // Animate active bead pulse, travelling halo ring, subtle center ripple, and numeral settle
  useEffect(() => {
    if (lastCountSeq === 0 || prefersReducedMotion()) return;

    if (activeBeadIndex >= 0) {
      const node = beadRefs.current[activeBeadIndex];
      if (node) {
        gsap.fromTo(
          node,
          { scale: 1.65, transformOrigin: '50% 50%' },
          { scale: 1.28, duration: 0.42, ease: 'power3.out', overwrite: 'auto' }
        );
      }
    }

    if (centerRippleRef.current) {
      gsap.fromTo(
        centerRippleRef.current,
        { scale: 0.88, opacity: 0.55, transformOrigin: '50% 50%' },
        { scale: 1.12, opacity: 0, duration: 0.65, ease: 'power2.out', overwrite: 'auto' }
      );
    }

    if (countTextRef.current) {
      gsap.fromTo(
        countTextRef.current,
        { y: 4, opacity: 0.7 },
        { y: 0, opacity: 1, duration: 0.28, ease: 'power3.out', overwrite: 'auto' }
      );
    }
  }, [lastCountSeq, activeBeadIndex]);

  // Smoothly glide the golden halo ring onto the active bead
  useEffect(() => {
    if (!activeHaloRef.current || !activeBead) return;
    if (prefersReducedMotion()) {
      gsap.set(activeHaloRef.current, { attr: { cx: activeBead.x, cy: activeBead.y }, opacity: 1 });
      return;
    }
    gsap.to(activeHaloRef.current, {
      attr: { cx: activeBead.x, cy: activeBead.y },
      opacity: 1,
      duration: 0.34,
      ease: 'power3.out',
      overwrite: 'auto',
    });
  }, [activeBead]);

  // Trigger golden clockwise wave across all 108 beads on mala completion
  useEffect(() => {
    if (malaEventKey === 0) return;
    const elements = beadRefs.current.filter(Boolean);
    animateMalaCompletionWave(elements);
  }, [malaEventKey]);

  const handleTap = () => {
    if (isComplete) return;
    onCount?.();
  };

  const maxSizeClass = compact
    ? 'w-full max-w-[340px] sm:max-w-[430px] lg:max-w-[480px]'
    : 'w-full max-w-[360px] sm:max-w-[480px] lg:max-w-[540px]';

  // Unique SVG gradient IDs prevent collisions if mounted twice
  const idPrefix = compact ? 'hm' : 'ct';
  const themeMeta = getThemeMeta(theme);
  const isDarkTheme = themeMeta.isDark;

  return (
    <div className={`relative mx-auto aspect-square select-none ${maxSizeClass}`}>
      {/* Subtle tooltip when inspecting an individual bead */}
      {hoveredBead && (
        <div
          className="pointer-events-none absolute -top-2 left-1/2 z-20 -translate-x-1/2 rounded-full border px-3 py-1 font-mono text-[11px] tabular-nums backdrop-blur-md"
          style={{
            backgroundColor: 'var(--surface-soft)',
            borderColor: 'var(--border-gold)',
            color: 'var(--text-secondary)',
          }}
        >
          Bead {hoveredBead.beadNumber} / {BEADS_PER_MALA}
          {hoveredBead.isMilestone ? ' · Quarter mark' : ''}
        </div>
      )}

      <svg
        viewBox={`0 0 ${VIEW_SIZE} ${VIEW_SIZE}`}
        className="h-full w-full overflow-visible"
        role="img"
        aria-label={`Interactive 108-bead Rudraksha mala. Current count: ${safeCount} of 108 (${percent}%).`}
      >
        <defs>
          {/* Dark organic carved Rudraksha bead */}
          <radialGradient id={`${idPrefix}-bead-idle`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor={isDarkTheme ? '#705136' : '#9c7149'} />
            <stop offset="48%" stopColor={isDarkTheme ? '#3d2a1a' : '#6c492a'} />
            <stop offset="100%" stopColor={isDarkTheme ? '#191009' : '#3d2715'} />
          </radialGradient>

          {/* Counted bead warmed in antique bronze-gold */}
          <radialGradient id={`${idPrefix}-bead-counted`} cx="35%" cy="28%" r="72%">
            <stop offset="0%" stopColor={isDarkTheme ? '#d8b452' : '#c69b2d'} />
            <stop offset="52%" stopColor={isDarkTheme ? '#8f6c1e' : '#8e6916'} />
            <stop offset="100%" stopColor={isDarkTheme ? '#3f2d0b' : '#523c09'} />
          </radialGradient>

          {/* Active luminous antique-gold bead */}
          <radialGradient id={`${idPrefix}-bead-active`} cx="35%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#fff4c4" />
            <stop offset="45%" stopColor="#f4d675" />
            <stop offset="100%" stopColor="#b0861c" />
          </radialGradient>

          {/* Ornate Guru (Meru) bead */}
          <radialGradient id={`${idPrefix}-bead-guru`} cx="35%" cy="26%" r="74%">
            <stop offset="0%" stopColor="#fae7a2" />
            <stop offset="50%" stopColor="#c9a12d" />
            <stop offset="100%" stopColor="#5d440d" />
          </radialGradient>

          {/* Localized soft golden glow filter reserved solely for active bead & progress arc */}
          <filter id={`${idPrefix}-gold-glow`} x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="3.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id={`${idPrefix}-soft-halo`} x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="7" />
          </filter>

          <linearGradient id={`${idPrefix}-progress-grad`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={themeMeta.chartAccent} />
            <stop offset="100%" stopColor="var(--gold-warm)" />
          </linearGradient>

          {/* Subtle center medallion radial backing */}
          <radialGradient id={`${idPrefix}-medallion`} cx="50%" cy="42%" r="60%">
            <stop offset="0%" stopColor={themeMeta.medallionTop} />
            <stop offset="100%" stopColor={themeMeta.medallionBottom} />
          </radialGradient>
        </defs>

        {/* Outer calibration hairline circle */}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={278}
          fill="none"
          stroke="var(--border)"
          strokeWidth="0.75"
          strokeDasharray="2 10"
        />

        {/* Circular progress track */}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={PROGRESS_RADIUS}
          fill="none"
          stroke="var(--border-strong)"
          strokeWidth="2.5"
        />

        {/* Circular progress indicator arc starting at 12 o'clock */}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={PROGRESS_RADIUS}
          fill="none"
          stroke={`url(#${idPrefix}-progress-grad)`}
          strokeWidth={isComplete ? '4' : '3'}
          strokeLinecap="round"
          strokeDasharray={PROGRESS_CIRCUMFERENCE}
          strokeDashoffset={dashOffset}
          transform={`rotate(-90 ${CENTER} ${CENTER})`}
          filter={safeCount > 0 ? `url(#${idPrefix}-gold-glow)` : undefined}
          style={{
            transition: 'stroke-dashoffset 0.36s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />

        {/* Inner sacred thread cord supporting the 108 beads */}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={MALA_RADIUS}
          fill="none"
          stroke={isDarkTheme ? 'rgba(190, 182, 168, 0.32)' : 'rgba(110, 100, 84, 0.35)'}
          strokeWidth="1.5"
        />

        {/* Delicate inner astrolabe ring */}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={198}
          fill="none"
          stroke="var(--border)"
          strokeWidth="0.9"
        />

        {/* Quarter-mala cardinal markers inside ring */}
        {[0, 90, 180, 270].map((deg) => (
          <line
            key={`cardinal-${deg}`}
            x1={CENTER}
            y1={194}
            x2={CENTER}
            y2={202}
            stroke="var(--gold)"
            strokeOpacity="0.45"
            strokeWidth="1.2"
            transform={`rotate(${deg} ${CENTER} ${CENTER})`}
          />
        ))}

        {/* Expanding subtle golden ripple on every count */}
        <circle
          ref={centerRippleRef}
          cx={CENTER}
          cy={CENTER}
          r={164}
          fill="none"
          stroke="var(--gold-warm)"
          strokeWidth="1.6"
          opacity="0"
        />

        {/* Soft ambient halo following the active bead */}
        <circle
          ref={activeHaloRef}
          cx={activeBead ? activeBead.x : CENTER}
          cy={activeBead ? activeBead.y : CENTER - MALA_RADIUS}
          r="15"
          fill="var(--gold-warm)"
          opacity={activeBead ? 0.42 : 0}
          filter={`url(#${idPrefix}-soft-halo)`}
          style={{ pointerEvents: 'none' }}
        />

        {/* Ornate Guru (Meru) Bead at 12 o'clock */}
        <g aria-label="Guru bead (Meru)">
          {/* Delicate crown finial / knot stem */}
          <line
            x1={CENTER}
            y1={CENTER - MALA_RADIUS - 18}
            x2={CENTER}
            y2={CENTER - MALA_RADIUS - 9}
            stroke="var(--gold)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <circle
            cx={CENTER}
            cy={CENTER - MALA_RADIUS - 20}
            r="2.4"
            fill="var(--gold-warm)"
          />
          {/* Gold collar rings flanking the Guru bead */}
          <circle
            cx={CENTER}
            cy={CENTER - MALA_RADIUS}
            r="11.5"
            fill="none"
            stroke={isComplete ? 'var(--gold-warm)' : 'var(--gold)'}
            strokeOpacity={isComplete ? 0.95 : 0.45}
            strokeWidth={isComplete ? 1.6 : 1}
          />
          <circle
            cx={CENTER}
            cy={CENTER - MALA_RADIUS}
            r="8.4"
            fill={`url(#${idPrefix}-bead-guru)`}
            filter={isComplete ? `url(#${idPrefix}-gold-glow)` : undefined}
          />
        </g>

        {/* All 108 individual interactive Rudraksha beads */}
        <g>
          {beads.map((bead) => {
            const isCounted = bead.beadNumber <= safeCount;
            const isActive = bead.index === activeBeadIndex;
            const isHovered = hoveredBead?.index === bead.index;

            const fillUrl = isActive || isComplete
              ? `url(#${idPrefix}-bead-active)`
              : isCounted
                ? `url(#${idPrefix}-bead-counted)`
                : `url(#${idPrefix}-bead-idle)`;

            const baseR = bead.isMilestone ? 5.9 : 5.2;

            return (
              <g
                key={bead.beadNumber}
                onMouseEnter={() => setHoveredBead(bead)}
                onMouseLeave={() => setHoveredBead(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  handleTap();
                }}
                className="cursor-pointer"
                style={{ touchAction: 'manipulation' }}
              >
                {/* Milestone golden collar ring (beads 27, 54, 81) */}
                {bead.isMilestone && (
                  <circle
                    cx={bead.x}
                    cy={bead.y}
                    r={baseR + 2.4}
                    fill="none"
                    stroke="var(--gold)"
                    strokeOpacity={isCounted ? 0.85 : 0.35}
                    strokeWidth="0.9"
                  />
                )}

                {/* Main textured bead sphere */}
                <circle
                  ref={(el) => {
                    beadRefs.current[bead.index] = el;
                  }}
                  cx={bead.x}
                  cy={bead.y}
                  r={baseR}
                  fill={fillUrl}
                  stroke={
                    isActive
                      ? '#fff4c4'
                      : isHovered
                        ? 'var(--gold-warm)'
                        : isCounted
                          ? 'rgba(244, 214, 117, 0.38)'
                          : 'rgba(0, 0, 0, 0.45)'
                  }
                  strokeWidth={isActive ? 1.2 : isHovered ? 1 : 0.6}
                  filter={isActive || (isComplete && bead.beadNumber % 3 === 0) ? `url(#${idPrefix}-gold-glow)` : undefined}
                  style={{
                    transformOrigin: `${bead.x}px ${bead.y}px`,
                    transition: 'fill 0.25s ease, stroke 0.2s ease',
                  }}
                />

                {/* Subtle organic Rudraksha facet highlight */}
                <circle
                  cx={bead.x - 1.4}
                  cy={bead.y - 1.6}
                  r={isActive ? 1.5 : 1.05}
                  fill="#ffffff"
                  opacity={isActive ? 0.55 : isCounted ? 0.28 : 0.14}
                  pointerEvents="none"
                />

                {/* Invisible larger hit target for clean finger tapping */}
                <circle
                  cx={bead.x}
                  cy={bead.y}
                  r={8.5}
                  fill="transparent"
                />
              </g>
            );
          })}
        </g>

        {/* Central subtle sanctuary disc */}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={162}
          fill={`url(#${idPrefix}-medallion)`}
          stroke={isComplete ? 'var(--gold)' : 'var(--border-gold)'}
          strokeWidth="1"
        />
      </svg>

      {/* Interactive central counter button overlaying the medallion */}
      <button
        type="button"
        onClick={handleTap}
        disabled={isComplete}
        aria-label={
          isComplete
            ? 'Mala complete at 108 of 108'
            : `Count next bead. Currently ${safeCount} of 108.`
        }
        className="group absolute left-1/2 top-1/2 flex h-[54%] w-[54%] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full text-center outline-none transition-transform duration-150 ease-out active:scale-[0.97] disabled:cursor-default"
        style={{ touchAction: 'manipulation' }}
      >
        {/* Subtle inner hover ring */}
        <span
          className="pointer-events-none absolute inset-1.5 rounded-full border opacity-0 transition-opacity duration-200 group-hover:opacity-100"
          style={{ borderColor: 'var(--border-gold)' }}
        />

        {/* Completed malas or status label */}
        <div
          className="flex items-center gap-2 font-mono text-[11px] tracking-wide"
          style={{ color: 'var(--text-muted)' }}
        >
          {isPaused ? (
            <span style={{ color: 'var(--gold)' }}>Paused</span>
          ) : completedMalas > 0 ? (
            <span>
              Mala {completedMalas + (isComplete ? 0 : 1)}
            </span>
          ) : (
            <span>{mantraName ? mantraName.split(' ').slice(0, 3).join(' ') : 'Japa'}</span>
          )}
        </div>

        {/* Prominent central count numeral */}
        <div
          ref={countTextRef}
          className="mt-1 flex items-baseline justify-center tabular-nums"
        >
          <span
            className="font-display font-medium leading-none tracking-tight"
            style={{
              fontSize: compact ? 'clamp(3.1rem, 9vw, 4.75rem)' : 'clamp(3.5rem, 11vw, 5.5rem)',
              color: isComplete ? 'var(--gold-warm)' : 'var(--text)',
            }}
          >
            {safeCount}
          </span>
          <span
            className="ml-1.5 font-mono text-sm font-normal sm:text-base"
            style={{ color: 'var(--text-muted)' }}
          >
            / {BEADS_PER_MALA}
          </span>
        </div>

        {/* Devanagari script subtle display */}
        {showTransliteration && mantraScript && (
          <div
            className="mt-1 max-w-[82%] truncate text-xs sm:text-sm"
            style={{ color: 'var(--gold)', opacity: 0.85 }}
          >
            {mantraScript}
          </div>
        )}

        {/* Percentage + elapsed time */}
        <div
          className="mt-3 flex items-center gap-3 font-mono text-[11px] tabular-nums"
          style={{ color: 'var(--text-muted)' }}
        >
          <span>{percent}%</span>
          <span aria-hidden="true" style={{ color: 'var(--border-strong)' }}>
            |
          </span>
          <span>{formatTimerClock(elapsedMs)}</span>
        </div>

        {/* Quiet tap prompt */}
        {!isComplete && (
          <span
            className="mt-3 text-[11px] transition-colors duration-200 group-hover:text-[var(--gold)]"
            style={{ color: 'var(--text-muted)' }}
          >
            {isPaused ? 'Tap to resume' : safeCount === 0 ? 'Tap or press Space' : 'Tap to advance'}
          </span>
        )}
      </button>
    </div>
  );
}
