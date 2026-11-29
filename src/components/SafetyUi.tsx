import React, { useState } from 'react';
import {
  Ban,
  CheckCircle2,
  HelpCircle,
  Phone,
  PhoneOff,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  CARRIER_VERIFICATION_INFO,
  CarrierVerificationStatus,
  DaySafetyMetric,
  OverlayStyle,
} from '../domain/models';
import { NtkCallShieldLogo } from './NtkCallShieldLogo';

export type RiskLevel = 'verified' | 'caution' | 'danger';

export function getRiskLevel(riskScore: number): RiskLevel {
  if (riskScore >= 70) return 'danger';
  if (riskScore >= 35) return 'caution';
  return 'verified';
}

export function getRiskColorVar(riskScore: number): string {
  const level = getRiskLevel(riskScore);
  if (level === 'danger') return 'var(--shield-danger)';
  if (level === 'caution') return 'var(--shield-caution)';
  return 'var(--shield-verified)';
}

export function getRiskBgVar(riskScore: number): string {
  const level = getRiskLevel(riskScore);
  if (level === 'danger') return 'var(--shield-danger-bg)';
  if (level === 'caution') return 'var(--shield-caution-bg)';
  return 'var(--shield-verified-bg)';
}

export const PremiumCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  style?: React.CSSProperties;
  variant?: 'default' | 'glass' | 'glass-subtle';
}> = ({ children, className = '', onClick, style, variant = 'default' }) => {
  const interactive = Boolean(onClick);
  const surfaceStyles: React.CSSProperties | undefined =
    variant === 'glass'
      ? {
          backgroundColor: 'var(--shield-glass-bg)',
          borderColor: 'var(--shield-glass-border)',
          boxShadow: 'var(--shield-glass-shadow)',
          ...style,
        }
      : variant === 'glass-subtle'
      ? {
          backgroundColor: 'var(--shield-glass-bg-subtle)',
          borderColor: 'var(--shield-glass-border)',
          boxShadow: 'var(--shield-glass-shadow)',
          ...style,
        }
      : style;

  const surfaceClass =
    variant === 'glass' || variant === 'glass-subtle'
      ? 'backdrop-blur-xl'
      : 'border-[var(--shield-border)] bg-[var(--shield-surface)] shadow-[0_6px_22px_rgba(24,24,27,0.04)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.34)]';

  return (
    <div
      onClick={onClick}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick?.();
              }
            }
          : undefined
      }
      style={surfaceStyles}
      className={`rounded-[24px] border ${surfaceClass} ${
        interactive
          ? 'cursor-pointer transition-all duration-200 hover:border-[var(--shield-gold-border)] hover:shadow-[0_14px_34px_rgba(201,162,39,0.12)] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--shield-gold)]'
          : ''
      } ${className}`}
    >
      {children}
    </div>
  );
};

export const StatusPillBadge: React.FC<{
  text: string;
  tone?: 'verified' | 'caution' | 'danger' | 'info' | 'neutral' | 'gold';
  className?: string;
}> = ({ text, tone = 'verified', className = '' }) => {
  const palette: Record<typeof tone, { color: string; bg: string; border: string }> = {
    verified: {
      color: 'var(--shield-verified)',
      bg: 'var(--shield-verified-bg)',
      border: 'color-mix(in srgb, var(--shield-verified) 28%, transparent)',
    },
    caution: {
      color: 'var(--shield-caution)',
      bg: 'var(--shield-caution-bg)',
      border: 'color-mix(in srgb, var(--shield-caution) 28%, transparent)',
    },
    danger: {
      color: 'var(--shield-danger)',
      bg: 'var(--shield-danger-bg)',
      border: 'color-mix(in srgb, var(--shield-danger) 28%, transparent)',
    },
    info: {
      color: 'var(--shield-info)',
      bg: 'var(--shield-info-bg)',
      border: 'color-mix(in srgb, var(--shield-info) 28%, transparent)',
    },
    gold: {
      color: 'var(--shield-gold)',
      bg: 'var(--shield-gold-bg)',
      border: 'var(--shield-gold-border)',
    },
    neutral: {
      color: 'var(--shield-muted)',
      bg: 'var(--shield-surface-low)',
      border: 'var(--shield-border)',
    },
  };
  const p = palette[tone];

  return (
    <span
      style={{ color: p.color, backgroundColor: p.bg, borderColor: p.border }}
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap shrink-0 ${className}`}
    >
      {text}
    </span>
  );
};

export const InfoExplainChip: React.FC<{
  title: string;
  explanation: string;
}> = ({ title, explanation }) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        aria-label={`Explain ${title}`}
        className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[var(--shield-border)] bg-[var(--shield-surface-low)] text-[var(--shield-gold)] hover:border-[var(--shield-gold)] transition-colors shrink-0"
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-4 backdrop-blur-[3px]"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-[var(--shield-gold-border)] bg-[var(--shield-surface)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <h3 className="font-display text-lg font-bold text-[var(--shield-ink)]">{title}</h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--shield-muted)] hover:bg-[var(--shield-surface-low)]"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mb-5 text-sm leading-relaxed text-[var(--shield-muted)]">{explanation}</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="btn-champagne min-h-[48px] w-full rounded-2xl py-3 text-sm font-bold whitespace-nowrap"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const ShimmerLookupSkeleton: React.FC = () => (
  <PremiumCard className="p-5 animate-pulse">
    <div className="space-y-3">
      <div className="h-5 w-32 rounded-full bg-[var(--shield-surface-high)]" />
      <div className="h-7 w-2/3 rounded-lg bg-[var(--shield-surface-high)]" />
      <div className="h-20 w-full rounded-xl bg-[var(--shield-surface-high)]" />
    </div>
  </PremiumCard>
);

const SCAN_STAGES = [
  { label: 'Normalizing E.164 & checking Safe List...', pct: 32 },
  { label: 'Scanning Bloom Filter & Offline Threat Index...', pct: 68 },
  { label: 'Evaluating carrier & fraud risk signals...', pct: 94 },
];

export const ScanProgressIndicator: React.FC<{ query: string; stage?: number }> = ({
  query,
  stage = 0,
}) => {
  const clampedStage = Math.max(0, Math.min(SCAN_STAGES.length - 1, stage));
  const activeStage = SCAN_STAGES[clampedStage];

  return (
    <PremiumCard
      className="border-[var(--shield-gold-border)] p-5 space-y-4"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="flex items-center gap-4">
        <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
          <span
            className="absolute inset-0 rounded-full bg-[#E5C76B]/20 animate-ping"
            style={{ animationDuration: '1.4s' }}
          />
          <span className="absolute inset-1 rounded-full border border-[var(--shield-gold-border)] bg-[var(--shield-gold-bg)] animate-pulse" />
          <div className="btn-champagne relative flex h-10 w-10 items-center justify-center rounded-full shadow-md">
            <Search className="h-4.5 w-4.5" />
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold tracking-wider text-[var(--shield-gold)]">
              Checking Number Safety
            </span>
            <span className="font-mono-tabular text-xs font-semibold text-[var(--shield-muted)]">
              {activeStage.pct}%
            </span>
          </div>
          <p className="truncate font-mono-tabular text-sm font-bold text-[var(--shield-ink)]">
            {query || 'Analyzing number...'}
          </p>
          <p className="text-xs text-[var(--shield-muted)]">{activeStage.label}</p>
        </div>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--shield-surface-high)]">
        <div
          className="h-full rounded-full transition-all duration-300 ease-out"
          style={{
            width: `${activeStage.pct}%`,
            background: 'linear-gradient(90deg, #C9A227 0%, #E5C76B 60%, #10B981 100%)',
          }}
        />
      </div>

      <div className="grid grid-cols-3 gap-2 pt-0.5 text-[11px] font-medium">
        {['Format & Safe List', 'Threat Index', 'Risk Signals'].map((stepLabel, idx) => {
          const done = idx <= clampedStage;
          return (
            <div key={stepLabel} className="flex items-center gap-1.5 min-w-0">
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  done ? 'bg-[var(--shield-gold)]' : 'bg-[var(--shield-border)]'
                }`}
              />
              <span
                className={`truncate ${
                  done ? 'text-[var(--shield-ink)] font-semibold' : 'text-[var(--shield-muted)]'
                }`}
              >
                {stepLabel}
              </span>
            </div>
          );
        })}
      </div>
    </PremiumCard>
  );
};

export const SafetyMeterGauge: React.FC<{
  score: number;
  label: string;
  size?: number;
}> = ({ score, label, size = 104 }) => {
  const clamped = Math.max(0, Math.min(100, score));
  const color = getRiskColorVar(clamped);
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const arcFraction = 240 / 360;
  const arcLength = circumference * arcFraction;
  const filledLength = arcLength * (clamped / 100);

  return (
    <div
      className="relative flex flex-col items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <g transform="rotate(150 50 50)">
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="var(--shield-surface-high)"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${circumference}`}
          />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={`${filledLength} ${circumference}`}
            style={{ transition: 'stroke-dasharray 320ms ease-out' }}
          />
        </g>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pt-1">
        <span className="font-mono-tabular text-2xl font-bold leading-none" style={{ color }}>
          {clamped}
        </span>
        <span className="mt-1 text-[11px] font-medium text-[var(--shield-muted)]">{label}</span>
      </div>
    </div>
  );
};

export const SevenDaySafetyChart: React.FC<{ metrics: DaySafetyMetric[] }> = ({ metrics }) => {
  const maxVal = Math.max(
    3,
    ...metrics.map((m) => m.blockedCount + m.cautionCount + m.safeCount)
  );

  return (
    <div className="w-full">
      <div className="mb-3 flex flex-wrap items-center gap-4 text-xs font-medium text-[var(--shield-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[var(--shield-danger)]" />
          Blocked
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[var(--shield-caution)]" />
          Caution
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[var(--shield-verified)]" />
          Safe
        </span>
      </div>

      <div className="relative h-28 w-full border-b border-[var(--shield-border)]">
        <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-[var(--shield-border)]/70" />
        <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-[var(--shield-border)]/70" />

        <div className="relative z-10 grid h-full grid-cols-7 items-end gap-2 px-1 pb-1">
          {metrics.map((m, idx) => {
            const total = m.blockedCount + m.cautionCount + m.safeCount;
            return (
              <div
                key={`${m.dayLabel}-${idx}`}
                className="flex h-full flex-col items-center justify-end gap-0.5"
              >
                {total === 0 ? (
                  <div className="h-1 w-5 rounded-full bg-[var(--shield-border)]" />
                ) : (
                  <div className="flex w-5 flex-col-reverse gap-0.5">
                    {m.safeCount > 0 && (
                      <div
                        className="w-full rounded-[4px] bg-[var(--shield-verified)]"
                        style={{ height: `${Math.max(5, (m.safeCount / maxVal) * 92)}px` }}
                        title={`Safe: ${m.safeCount}`}
                      />
                    )}
                    {m.cautionCount > 0 && (
                      <div
                        className="w-full rounded-[4px] bg-[var(--shield-caution)]"
                        style={{ height: `${Math.max(5, (m.cautionCount / maxVal) * 92)}px` }}
                        title={`Caution: ${m.cautionCount}`}
                      />
                    )}
                    {m.blockedCount > 0 && (
                      <div
                        className="w-full rounded-[4px] bg-[var(--shield-danger)]"
                        style={{ height: `${Math.max(5, (m.blockedCount / maxVal) * 92)}px` }}
                        title={`Blocked: ${m.blockedCount}`}
                      />
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-1.5 grid grid-cols-7 gap-2 px-1 text-center">
        {metrics.map((m, idx) => (
          <span
            key={`lbl-${m.dayLabel}-${idx}`}
            className="text-[11px] font-medium text-[var(--shield-muted)]"
          >
            {m.dayLabel}
          </span>
        ))}
      </div>
    </div>
  );
};

export const NtkFloatingCallerIdPreviewCard: React.FC<{
  callerName: string;
  phoneNumber: string;
  riskScore: number;
  categoryLabel: string;
  carrierAndLine: string;
  verificationStatus: CarrierVerificationStatus;
  style: OverlayStyle;
  onDismiss?: () => void;
  onDecline?: () => void;
  onAnswer?: () => void;
  onBlockAndReport?: () => void;
}> = ({
  callerName,
  phoneNumber,
  riskScore,
  categoryLabel,
  carrierAndLine,
  verificationStatus,
  style,
  onDismiss,
  onDecline,
  onAnswer,
  onBlockAndReport,
}) => {
  const tone = getRiskLevel(riskScore);
  const accent = getRiskColorVar(riskScore);
  const verificationInfo = CARRIER_VERIFICATION_INFO[verificationStatus];
  const isBanner = style === OverlayStyle.ALERT_BANNER;

  const StatusIcon =
    riskScore >= 70 ? ShieldAlert : riskScore >= 35 ? Shield : ShieldCheck;

  if (style === OverlayStyle.COMPACT_PILL) {
    return (
      <div
        className="flex items-center gap-2.5 rounded-full border bg-[#1A1C20] px-4 py-2.5 text-[#F5F5F4] shadow-xl"
        style={{
          borderColor:
            tone === 'danger'
              ? 'rgba(220, 38, 38, 0.72)'
              : tone === 'caution'
              ? 'rgba(217, 119, 6, 0.72)'
              : 'rgba(229, 199, 107, 0.65)',
        }}
      >
        <StatusIcon className="h-5 w-5 shrink-0" style={{ color: accent }} />
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-[#F5F5F4]">
          {callerName}
        </span>
        <span className="text-xs font-semibold whitespace-nowrap shrink-0" style={{ color: accent }}>
          {verificationInfo.plainLabel}
        </span>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close caller preview"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#A19E95] hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    );
  }

  const cardBorder =
    tone === 'danger'
      ? 'rgba(220, 38, 38, 0.75)'
      : tone === 'caution'
      ? 'rgba(217, 119, 6, 0.75)'
      : 'rgba(229, 199, 107, 0.72)';

  const cardBg = isBanner
    ? tone === 'danger'
      ? 'linear-gradient(155deg, #4B1418 0%, #261215 60%, #151214 100%)'
      : tone === 'caution'
      ? 'linear-gradient(155deg, #422B0D 0%, #241A10 60%, #151412 100%)'
      : 'linear-gradient(155deg, #12362C 0%, #162220 55%, #121417 100%)'
    : 'linear-gradient(155deg, #2A2C33 0%, #1B1D22 52%, #131418 100%)';

  const hasCallActions = Boolean(onDecline || onAnswer || onBlockAndReport);

  return (
    <div
      className="relative overflow-hidden rounded-[26px] border p-5 text-[#F5F5F4] shadow-[0_24px_56px_-12px_rgba(0,0,0,0.65)]"
      style={{
        background: cardBg,
        borderColor: cardBorder,
      }}
    >
      {/* Subtle top brushed champagne sheen */}
      <div
        className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full"
        style={{
          background:
            tone === 'danger'
              ? 'radial-gradient(circle, rgba(220,38,38,0.22) 0%, transparent 70%)'
              : 'radial-gradient(circle, rgba(229,199,107,0.2) 0%, transparent 70%)',
        }}
      />

      <div className="relative z-10 space-y-4">
        {/* Top bar: verification status + dismiss */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <NtkCallShieldLogo size={28} showBadge={false} showSignalWaves={false} />
            <span className="text-[11px] font-bold tracking-[0.12em] text-[#E5C76B]">
              NTK CALLSHIELD
            </span>
          </div>
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Close caller preview"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/8 text-[#D6D3CB] hover:bg-white/15 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Sovereign centered caller identity matching Phone 3 */}
        <div className="flex flex-col items-center text-center space-y-1.5 pt-1">
          <div
            className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.06em]"
            style={{ color: tone === 'verified' ? '#10B981' : tone === 'caution' ? '#F59E0B' : '#F87171' }}
          >
            <StatusIcon className="h-4 w-4" />
            <span>{verificationInfo.plainLabel}</span>
          </div>

          <p className="font-display text-2xl font-bold tracking-tight text-white">
            {callerName}
          </p>

          <p className="font-mono-tabular text-sm font-medium text-[#D6D3CB]">{phoneNumber}</p>

          {/* Clean unboxed metadata row */}
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 pt-1 text-xs text-[#A19E95]">
            <span className="font-medium text-[#E5C76B]">{categoryLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{carrierAndLine}</span>
          </div>

          <div className="inline-flex items-center gap-1.5 pt-1 text-[11px] font-medium text-[#A19E95]">
            <CheckCircle2
              className="h-3.5 w-3.5"
              style={{ color: tone === 'verified' ? '#10B981' : tone === 'caution' ? '#F59E0B' : '#F87171' }}
            />
            <span>
              {tone === 'verified'
                ? 'Verified by carrier network'
                : tone === 'caution'
                ? 'Unverified or possible spoof — use caution'
                : 'Flagged high-risk scam number'}
            </span>
          </div>
        </div>

        {/* Live Call Actions (Decline / Answer / Block & Report) */}
        {hasCallActions && (
          <div className="space-y-2.5 pt-2">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onDecline ?? onDismiss}
                className="flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#DC2626] px-4 text-sm font-semibold text-white hover:bg-[#B91C1C] transition-colors whitespace-nowrap"
              >
                <PhoneOff className="h-4 w-4" />
                <span>Decline</span>
              </button>
              <button
                type="button"
                onClick={onAnswer ?? onDismiss}
                className="flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#10B981] px-4 text-sm font-semibold text-[#0B1410] hover:bg-[#059669] hover:text-white transition-colors whitespace-nowrap"
              >
                <Phone className="h-4 w-4" />
                <span>Answer</span>
              </button>
            </div>
            {onBlockAndReport && (
              <button
                type="button"
                onClick={onBlockAndReport}
                className="btn-champagne flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full px-4 text-sm font-bold whitespace-nowrap"
              >
                <Ban className="h-4 w-4" />
                <span>Block &amp; Report</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
