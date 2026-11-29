import React, { useId } from 'react';

interface LogoProps {
  size?: number;
  showBadge?: boolean;
  showSignalWaves?: boolean;
  className?: string;
}

/**
 * Sovereign NTK CallShield Crest:
 * Continuous-line, friendly, rounded geometric shield with gracefully interwoven "NTK"
 * letterforms in Brushed Champagne Gold (#C9A227 -> #E5C76B), bordered by gentle
 * concentric champagne gold & soft teal signal pulse waves.
 */
export const NtkCallShieldLogo: React.FC<LogoProps> = ({
  size = 44,
  showBadge = true,
  showSignalWaves = true,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const badgeGradId = `ntk_sovereign_badge_${uid}`;
  const goldGradId = `ntk_sovereign_gold_${uid}`;
  const waveGradId = `ntk_sovereign_wave_${uid}`;
  const shieldFillId = `ntk_sovereign_fill_${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      aria-label="NTK CallShield Sovereign Crest"
      className={className}
      style={{ flexShrink: 0 }}
    >
      <defs>
        <linearGradient
          id={badgeGradId}
          x1="12"
          y1="8"
          x2="108"
          y2="112"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#23262D" />
          <stop offset="55%" stopColor="#17191E" />
          <stop offset="100%" stopColor="#0E0F12" />
        </linearGradient>

        <linearGradient
          id={goldGradId}
          x1="24"
          y1="20"
          x2="96"
          y2="100"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#F4E29F" />
          <stop offset="45%" stopColor="#E5C76B" />
          <stop offset="100%" stopColor="#C9A227" />
        </linearGradient>

        <linearGradient
          id={waveGradId}
          x1="14"
          y1="14"
          x2="106"
          y2="106"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#E5C76B" stopOpacity="0.82" />
          <stop offset="52%" stopColor="#10B981" stopOpacity="0.58" />
          <stop offset="100%" stopColor="#C9A227" stopOpacity="0.85" />
        </linearGradient>

        <radialGradient
          id={shieldFillId}
          cx="50%"
          cy="38%"
          r="60%"
        >
          <stop offset="0%" stopColor="#2B271D" stopOpacity="0.62" />
          <stop offset="70%" stopColor="#17191E" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#101113" stopOpacity="0.98" />
        </radialGradient>
      </defs>

      {showBadge && (
        <>
          <rect x="2" y="2" width="116" height="116" rx="32" fill={`url(#${badgeGradId})`} />
          <rect
            x="3.25"
            y="3.25"
            width="113.5"
            height="113.5"
            rx="30.75"
            stroke={`url(#${goldGradId})`}
            strokeOpacity="0.34"
            strokeWidth="2"
          />
        </>
      )}

      {/* Concentric gentle champagne & teal circular sound/signal waves */}
      {showSignalWaves && (
        <g opacity="0.92">
          <circle
            cx="60"
            cy="60"
            r="49"
            stroke={`url(#${waveGradId})`}
            strokeWidth="1.6"
            strokeDasharray="62 18 46 20 56 18"
            strokeLinecap="round"
          />
          <circle
            cx="60"
            cy="60"
            r="42.5"
            stroke={`url(#${goldGradId})`}
            strokeOpacity="0.55"
            strokeWidth="1.75"
            strokeDasharray="84 16 70 18"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* Non-intimidating, smoothly rounded Sovereign Shield */}
      <path
        d="M 60 25
           C 72.5 25, 82.8 27.6, 87.2 31.8
           C 89.2 33.7, 90.2 36.2, 90.2 39.2
           L 90.2 57.5
           C 90.2 75.8, 78.2 88.2, 62.8 94.3
           C 61.0 95.0, 59.0 95.0, 57.2 94.3
           C 41.8 88.2, 29.8 75.8, 29.8 57.5
           L 29.8 39.2
           C 29.8 36.2, 30.8 33.7, 32.8 31.8
           C 37.2 27.6, 47.5 25, 60 25 Z"
        fill={`url(#${shieldFillId})`}
        stroke={`url(#${goldGradId})`}
        strokeWidth="3.2"
        strokeLinejoin="round"
      />

      {/* Subtle inner luminous hairline contour */}
      <path
        d="M 60 30.2
           C 70.6 30.2, 79.4 32.4, 83.1 35.8
           C 84.5 37.1, 85.1 38.9, 85.1 41.0
           L 85.1 57.0
           C 85.1 72.6, 75.0 83.2, 61.8 88.6
           C 60.6 89.1, 59.4 89.1, 58.2 88.6
           C 45.0 83.2, 34.9 72.6, 34.9 57.0
           L 34.9 41.0
           C 34.9 38.9, 35.5 37.1, 36.9 35.8
           C 40.6 32.4, 49.4 30.2, 60 30.2 Z"
        stroke="#10B981"
        strokeOpacity="0.28"
        strokeWidth="1.2"
        fill="none"
      />

      {/* Interwoven continuous-line rounded "NTK" monogram */}
      <g
        stroke={`url(#${goldGradId})`}
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        {/* N */}
        <path d="M 38.5 70.5 L 38.5 49.0 C 38.5 46.6, 41.2 45.8, 42.7 47.8 L 51.0 66.0 C 52.3 68.1, 54.6 67.3, 54.6 64.9 L 54.6 47.2" />
        {/* Graceful arched T */}
        <path d="M 55.2 47.2 C 59.0 46.2, 64.0 46.2, 67.8 47.2" />
        <path d="M 61.5 47.0 L 61.5 71.8" />
        {/* K vertical spine + soft curved arms */}
        <path d="M 71.2 47.2 L 71.2 70.6" />
        <path d="M 81.2 48.2 C 78.2 53.0, 75.2 56.2, 71.8 58.6 C 75.4 60.8, 78.5 64.6, 81.6 70.2" />
      </g>
    </svg>
  );
};
