import React, { useId } from 'react';

interface LogoProps {
  size?: number;
  showBadge?: boolean;
  className?: string;
}

/**
 * Official NTK CallShield vector logo:
 * Symmetrical geometric shield fused with minimalist handset & two protective signal arcs
 * in Trust Teal -> Luminous Mint on a Midnight Slate badge.
 */
export const NtkCallShieldLogo: React.FC<LogoProps> = ({
  size = 44,
  showBadge = true,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const badgeGradId = `ntk_badge_${uid}`;
  const shieldGradId = `ntk_shield_${uid}`;

  const pad = showBadge ? 17 : 8;
  const topY = pad;
  const bottomY = 100 - pad * 0.9;
  const leftX = pad;
  const rightX = 100 - pad;
  const midX = 50;
  const shoulderY = topY + (bottomY - topY) * 0.16;
  const midY = topY + (bottomY - topY) * 0.56;

  const c1x = midX + (rightX - midX) * 0.45;
  const c2x = midX - (midX - leftX) * 0.45;
  const cy = bottomY - (bottomY - midY) * 0.35;

  const shieldPath = [
    `M ${midX} ${topY}`,
    `L ${rightX} ${shoulderY}`,
    `L ${rightX} ${midY}`,
    `C ${rightX} ${cy}, ${c1x} ${bottomY - 2}, ${midX} ${bottomY}`,
    `C ${c2x} ${bottomY - 2}, ${leftX} ${cy}, ${leftX} ${midY}`,
    `L ${leftX} ${shoulderY}`,
    'Z',
  ].join(' ');

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      aria-label="NTK CallShield Logo"
      className={className}
      style={{ flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={badgeGradId} x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#15243B" />
          <stop offset="100%" stopColor="#070D19" />
        </linearGradient>
        <linearGradient
          id={shieldGradId}
          x1={leftX}
          y1={topY}
          x2={rightX}
          y2={bottomY}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#0D9488" />
          <stop offset="100%" stopColor="#2DD4BF" />
        </linearGradient>
      </defs>

      {showBadge && (
        <>
          <rect x="0" y="0" width="100" height="100" rx="28" fill={`url(#${badgeGradId})`} />
          <rect
            x="1"
            y="1"
            width="98"
            height="98"
            rx="27.5"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="2.5"
          />
        </>
      )}

      <path
        d={shieldPath}
        fill={`url(#${shieldGradId})`}
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      {/* Minimalist white handset curve */}
      <path
        d="M 40.4 62.0 A 14 14 0 0 1 43.2 40.3"
        stroke="#FFFFFF"
        strokeWidth="7"
        strokeLinecap="round"
        fill="none"
      />

      {/* Inner & outer protective signal arcs */}
      <path
        d="M 55.8 36.0 A 9 9 0 0 1 63.9 44.2"
        stroke="#FFFFFF"
        strokeWidth="3.6"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M 58.8 29.0 A 14.5 14.5 0 0 1 71.9 42.3"
        stroke="rgba(255,255,255,0.85)"
        strokeWidth="3.4"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
};
