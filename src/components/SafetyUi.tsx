import React, { useState } from 'react';
import {
  CheckCircle2,
  HelpCircle,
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
      : 'border-[var(--shield-border)] bg-[var(--shield-surface)] shadow-[0_6px_24px_rgba(20,26,36,0.045)] dark:shadow-[0_6px_24px_rgba(0,0,0,0.28)]';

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
          ? 'cursor-pointer transition-all duration-200 hover:border-[var(--shield-verified)]/55 hover:shadow-[0_14px_34px_rgba(11,122,105,0.11)] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--shield-verified)]'
          : ''
      } ${className}`}
    >
      {children}
    </div>
  );
};

export const StatusPillBadge: React.FC<{
  text: string;
  tone?: 'verified' | 'caution' | 'danger' | 'info' | 'neutral';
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
        className="inline-flex items-center gap-1 rounded-full border border-[var(--shield-border)] bg-[var(--shield-surface-low)] px-2 py-0.5 text-[11px] font-semibold text-[var(--shield-verified)] hover:border-[var(--shield-verified)] whitespace-nowrap shrink-0"
      >
        <HelpCircle className="h-3.5 w-3.5" />
        <span>?</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[var(--shield-border)] bg-[var(--shield-surface)] p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <h3 className="text-lg font-bold text-[var(--shield-ink)]">{title}</h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full p-1 text-[var(--shield-muted)] hover:bg-[var(--shield-surface-low)]"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mb-5 text-sm leading-relaxed text-[var(--shield-muted)]">{explanation}</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-full rounded-xl bg-[#0D9488] py-3 text-sm font-semibold text-white hover:bg-[#0F766E] whitespace-nowrap"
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
      className="border-[var(--shield-verified)]/45 p-5 space-y-4"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="flex items-center gap-4">
        {/* Animated Pulse Radar Orb */}
        <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
          <span
            className="absolute inset-0 rounded-full bg-[#0D9488]/25 animate-ping"
            style={{ animationDuration: '1.4s' }}
          />
          <span className="absolute inset-1 rounded-full border border-[#0D9488]/40 bg-[var(--shield-verified-bg)] animate-pulse" />
          <div className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[#0D9488] text-white shadow-md">
            <Search className="h-4.5 w-4.5" />
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--shield-verified)]">
              Scan Progress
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

      {/* Animated Progress Bar */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--shield-surface-high)]">
        <div
          className="h-full rounded-full bg-[#0D9488] transition-all duration-300 ease-out animate-pulse"
          style={{ width: `${activeStage.pct}%` }}
        />
      </div>

      {/* Stage Dots */}
      <div className="grid grid-cols-3 gap-2 pt-0.5 text-[11px] font-medium">
        {['Format & Safe List', 'Threat Index', 'Risk Signals'].map((stepLabel, idx) => {
          const done = idx <= clampedStage;
          return (
            <div key={stepLabel} className="flex items-center gap-1.5 min-w-0">
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  done
                    ? 'bg-[var(--shield-verified)] animate-pulse'
                    : 'bg-[var(--shield-border)]'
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
        <span
          className="font-mono-tabular text-2xl font-bold leading-none"
          style={{ color }}
        >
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
              <div key={`${m.dayLabel}-${idx}`} className="flex h-full flex-col items-center justify-end gap-0.5">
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
          <span key={`lbl-${m.dayLabel}-${idx}`} className="text-[11px] font-medium text-[var(--shield-muted)]">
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
}> = ({
  callerName,
  phoneNumber,
  riskScore,
  categoryLabel,
  carrierAndLine,
  verificationStatus,
  style,
  onDismiss,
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
        className="flex items-center gap-2.5 rounded-full border bg-[var(--shield-surface)] px-3.5 py-2.5 shadow-lg"
        style={{ borderColor: accent }}
      >
        <StatusIcon className="h-5 w-5 shrink-0" style={{ color: accent }} />
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-[var(--shield-ink)]">
          {callerName}
        </span>
        <StatusPillBadge text={verificationInfo.plainLabel} tone={tone} />
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close"
            className="rounded-full p-1 text-[var(--shield-muted)] hover:bg-[var(--shield-surface-low)]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className="flex overflow-hidden rounded-[20px] border shadow-lg"
      style={{
        backgroundColor: isBanner ? accent : 'var(--shield-surface)',
        borderColor: isBanner ? 'rgba(255,255,255,0.35)' : accent,
      }}
    >
      <div
        className="w-1.5 shrink-0"
        style={{ backgroundColor: isBanner ? 'rgba(255,255,255,0.7)' : accent }}
      />
      <div className="flex-1 p-3.5 space-y-2.5">
        <div className="flex items-center gap-2.5">
          <NtkCallShieldLogo size={38} showBadge />
          <div className="min-w-0 flex-1">
            <p
              className="text-[10px] font-bold tracking-[0.08em] uppercase"
              style={{ color: isBanner ? 'rgba(255,255,255,0.9)' : accent }}
            >
              NTK CALLSHIELD
            </p>
            <p
              className={`truncate text-base font-bold ${
                isBanner ? 'text-white' : 'text-[var(--shield-ink)]'
              }`}
            >
              {callerName}
            </p>
          </div>
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Close"
              className={`flex h-8 w-8 items-center justify-center rounded-full ${
                isBanner
                  ? 'bg-white/20 text-white hover:bg-white/30'
                  : 'bg-[var(--shield-surface-low)] text-[var(--shield-muted)] hover:bg-[var(--shield-surface-high)]'
              }`}
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div>
          <p
            className={`font-mono-tabular text-sm font-medium ${
              isBanner ? 'text-white' : 'text-[var(--shield-ink)]'
            }`}
          >
            {phoneNumber}
          </p>
          <p
            className={`text-xs ${
              isBanner ? 'text-white/85' : 'text-[var(--shield-muted)]'
            }`}
          >
            {carrierAndLine}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {isBanner ? (
            <>
              <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2.5 py-0.5 text-xs font-semibold text-white">
                <CheckCircle2 className="h-3 w-3" />
                {verificationInfo.plainLabel}
              </span>
              <span className="inline-flex items-center rounded-full bg-black/20 px-2.5 py-0.5 text-xs font-semibold text-white">
                {categoryLabel}
              </span>
            </>
          ) : (
            <>
              <StatusPillBadge text={verificationInfo.plainLabel} tone={tone} />
              <StatusPillBadge text={categoryLabel} tone="neutral" />
            </>
          )}
        </div>
      </div>
    </div>
  );
};
