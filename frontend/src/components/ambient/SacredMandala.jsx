import { useMemo } from 'react';

/**
 * Geometric sacred lotus mandala rendered in fine hairline SVG strokes.
 * Used delicately behind the mala sanctuary and as the glowing halo on 108/108 completion.
 */
export default function SacredMandala({
  className = '',
  opacity = 0.08,
  spinning = true,
  celebrate = false,
}) {
  const outerPetals = useMemo(() => Array.from({ length: 16 }, (_, i) => i * 22.5), []);
  const innerPetals = useMemo(() => Array.from({ length: 12 }, (_, i) => i * 30), []);
  const rays = useMemo(() => Array.from({ length: 24 }, (_, i) => i * 15), []);

  return (
    <svg
      viewBox="0 0 640 640"
      fill="none"
      aria-hidden="true"
      style={{ opacity }}
      className={`pointer-events-none select-none ${
        celebrate ? 'mandala-spin-celebrate' : spinning ? 'mandala-spin-slow' : ''
      } ${className}`}
    >
      <g stroke="var(--gold)" strokeWidth="0.9">
        <circle cx="320" cy="320" r="306" strokeDasharray="3 7" />
        <circle cx="320" cy="320" r="292" strokeOpacity="0.6" />
        <circle cx="320" cy="320" r="246" strokeOpacity="0.55" />
        <circle cx="320" cy="320" r="196" strokeOpacity="0.45" />
        <circle cx="320" cy="320" r="142" strokeOpacity="0.55" />
        <circle cx="320" cy="320" r="92" strokeOpacity="0.45" />

        {rays.map((deg) => (
          <line
            key={`ray-${deg}`}
            x1="320"
            y1="28"
            x2="320"
            y2="68"
            strokeOpacity="0.4"
            transform={`rotate(${deg} 320 320)`}
          />
        ))}

        {outerPetals.map((deg) => (
          <path
            key={`op-${deg}`}
            d="M320 74 C346 118, 356 154, 320 198 C284 154, 294 118, 320 74 Z"
            strokeOpacity="0.65"
            transform={`rotate(${deg} 320 320)`}
          />
        ))}

        {innerPetals.map((deg) => (
          <path
            key={`ip-${deg}`}
            d="M320 124 C342 162, 344 196, 320 228 C296 196, 298 162, 320 124 Z"
            strokeOpacity="0.55"
            transform={`rotate(${deg} 320 320)`}
          />
        ))}

        {/* Two interlocking sacred triangles (hexagram center) */}
        <polygon
          points="320,178 443,391 197,391"
          strokeOpacity="0.42"
        />
        <polygon
          points="320,462 197,249 443,249"
          strokeOpacity="0.42"
        />
      </g>
    </svg>
  );
}
