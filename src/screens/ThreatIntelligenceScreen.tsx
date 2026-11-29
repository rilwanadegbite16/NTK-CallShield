import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Clock,
  ShieldAlert,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PremiumCard } from '../components/SafetyUi';
import { ScamActivityHeatmap } from '../components/ScamActivityHeatmap';
import { CallFilter } from '../domain/models';
import {
  buildThreatIntelligenceData,
  ThreatTimeRange,
  ThreatTimeSeriesPoint,
} from '../domain/threatIntelligenceAnalytics';
import { useCallShield } from '../state/CallShieldContext';

interface ThreatIntelligenceScreenProps {
  onOpenCallsTab: (filter: CallFilter) => void;
  onOpenCheckNumber: () => void;
}

type SeriesFocus = 'all' | 'threats' | 'safe';

const TIME_RANGES: Array<{ id: ThreatTimeRange; label: string }> = [
  { id: '7D', label: '7 Days' },
  { id: '30D', label: '30 Days' },
  { id: '90D', label: '90 Days' },
];

const FilteringTooltip: React.FC<{
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string; payload?: ThreatTimeSeriesPoint }>;
}> = ({ active, payload }) => {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;

  return (
    <div className="min-w-[200px] rounded-2xl border border-[var(--shield-border)] bg-[var(--shield-surface)]/95 p-3 shadow-xl backdrop-blur-md text-xs space-y-1.5">
      <div className="flex items-center justify-between gap-3">
        <span className="font-bold text-[var(--shield-ink)]">{row.fullRangeLabel}</span>
        <span className="font-mono-tabular font-semibold text-[var(--shield-muted)]">
          Risk avg {row.avgRiskScore}
        </span>
      </div>
      <div className="space-y-1 border-t border-[var(--shield-border)] pt-1.5 font-mono-tabular">
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#C81E1E] dark:text-[#F87171]">Blocked Scams</span>
          <span className="font-bold text-[var(--shield-ink)]">{row.blocked}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#B45309] dark:text-[#F59E0B]">Silenced / Caution</span>
          <span className="font-bold text-[var(--shield-ink)]">{row.silenced}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#0B7A69] dark:text-[#2DD4BF]">Verified Safe</span>
          <span className="font-bold text-[var(--shield-ink)]">{row.verifiedSafe}</span>
        </div>
      </div>
    </div>
  );
};

const PatternTooltip: React.FC<{
  active?: boolean;
  payload?: Array<{ payload?: ThreatTimeSeriesPoint }>;
}> = ({ active, payload }) => {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;

  return (
    <div className="min-w-[210px] rounded-2xl border border-[var(--shield-border)] bg-[var(--shield-surface)]/95 p-3 shadow-xl backdrop-blur-md text-xs space-y-1.5">
      <p className="font-bold text-[var(--shield-ink)]">{row.fullRangeLabel}</p>
      <div className="space-y-1 border-t border-[var(--shield-border)] pt-1.5 font-mono-tabular">
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#C81E1E] dark:text-[#F87171]">Robocalls</span>
          <span className="font-bold text-[var(--shield-ink)]">{row.robocalls}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#D97706] dark:text-[#FBBF24]">Fake Bank</span>
          <span className="font-bold text-[var(--shield-ink)]">{row.bankImpersonation}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#0369A1] dark:text-[#38BDF8]">Intl Fraud</span>
          <span className="font-bold text-[var(--shield-ink)]">{row.intlFraud}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#0B7A69] dark:text-[#2DD4BF]">Telemarketing &amp; SMS</span>
          <span className="font-bold text-[var(--shield-ink)]">{row.telemarketingAndLinks}</span>
        </div>
      </div>
    </div>
  );
};

export const ThreatIntelligenceScreen: React.FC<ThreatIntelligenceScreenProps> = ({
  onOpenCallsTab,
  onOpenCheckNumber,
}) => {
  const { callLogs, phoneIntelList, smsMessages, settings } = useCallShield();
  const [timeRange, setTimeRange] = useState<ThreatTimeRange>('30D');
  const [seriesFocus, setSeriesFocus] = useState<SeriesFocus>('all');
  const [visibleVectors, setVisibleVectors] = useState<{
    robocalls: boolean;
    bankImpersonation: boolean;
    intlFraud: boolean;
    telemarketingAndLinks: boolean;
  }>({
    robocalls: true,
    bankImpersonation: true,
    intlFraud: true,
    telemarketingAndLinks: true,
  });

  const analytics = useMemo(
    () => buildThreatIntelligenceData(callLogs, phoneIntelList, smsMessages, timeRange),
    [callLogs, phoneIntelList, smsMessages, timeRange]
  );

  const animateCharts = !settings.batterySaverMode;
  const trendUp = analytics.scamTrendDeltaPercent > 0;

  return (
    <div className="space-y-5 pb-10">
      {/* Header + Timeframe Controls */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
        <div className="space-y-0.5">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--shield-ink)]">
            Threat Intelligence
          </h1>
          <p className="text-xs sm:text-sm text-[var(--shield-muted)]">
            Long-term trends in call filtering, scam patterns, and carrier verification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Time window"
            className="inline-flex items-center gap-1 rounded-2xl border border-[var(--shield-border)] bg-[var(--shield-surface-low)] p-1"
          >
            {TIME_RANGES.map((opt) => {
              const active = timeRange === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTimeRange(opt.id)}
                  className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#0B7A69] text-white shadow-xs'
                      : 'text-[var(--shield-muted)] hover:text-[var(--shield-ink)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* 4-Column Glassmorphic Summary Metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <PremiumCard
          variant="glass"
          onClick={() => onOpenCallsTab(CallFilter.ALL)}
          className="p-4 space-y-1.5"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--shield-muted)]">
            <span>Calls Screened</span>
            <Activity className="h-4 w-4 text-[var(--shield-verified)]" />
          </div>
          <p className="font-mono-tabular text-2xl font-bold text-[var(--shield-ink)]">
            {analytics.totalScreened}
          </p>
          <p className="text-xs text-[var(--shield-muted)]">
            <span className="font-semibold text-[var(--shield-verified)]">
              {analytics.totalVerifiedSafe} verified safe
            </span>{' '}
            · {timeRange} window
          </p>
        </PremiumCard>

        <PremiumCard
          variant="glass"
          onClick={() => onOpenCallsTab(CallFilter.BLOCKED)}
          className="p-4 space-y-1.5"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--shield-muted)]">
            <span>Scams Blocked</span>
            <ShieldAlert className="h-4 w-4 text-[var(--shield-danger)]" />
          </div>
          <p className="font-mono-tabular text-2xl font-bold text-[var(--shield-danger)]">
            {analytics.totalBlocked}
          </p>
          <p className="flex items-center gap-1 text-xs text-[var(--shield-muted)]">
            {trendUp ? (
              <TrendingUp className="h-3.5 w-3.5 text-[var(--shield-danger)]" />
            ) : (
              <TrendingDown className="h-3.5 w-3.5 text-[var(--shield-verified)]" />
            )}
            <span>
              {analytics.scamTrendDeltaPercent >= 0 ? '+' : ''}
              {analytics.scamTrendDeltaPercent}% vs prior half · {analytics.blockRatePercent}% filtered
            </span>
          </p>
        </PremiumCard>

        <PremiumCard variant="glass" onClick={onOpenCheckNumber} className="p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--shield-muted)]">
            <span>Top Scam Vector</span>
            <ArrowUpRight className="h-4 w-4 text-[var(--shield-caution)]" />
          </div>
          <p className="truncate text-lg font-bold text-[var(--shield-ink)]">
            {analytics.peakThreatLabel}
          </p>
          <p className="text-xs text-[var(--shield-muted)]">
            Highest threat concentration · Tap to check
          </p>
        </PremiumCard>

        <PremiumCard variant="glass" className="p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--shield-muted)]">
            <span>On-Device Speed</span>
            <Clock className="h-4 w-4 text-[var(--shield-info)]" />
          </div>
          <p className="font-mono-tabular text-2xl font-bold text-[var(--shield-ink)]">
            {analytics.avgScreeningLatencyMs} ms
          </p>
          <p className="text-xs text-[var(--shield-muted)]">
            Avg screening decision · Zero cloud delay
          </p>
        </PremiumCard>
      </section>

      {/* Primary Time-Series: Call Filtering Activity */}
      <PremiumCard variant="glass" className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="font-display text-lg font-bold text-[var(--shield-ink)]">
              Call Filtering Activity Over Time
            </h2>
            <p className="text-xs text-[var(--shield-muted)]">
              Hover or tap points to compare blocked scams, silenced unknowns, and verified safe calls.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', 'All Traffic'],
                ['threats', 'Threats Only'],
                ['safe', 'Safe vs Blocked'],
              ] as Array<[SeriesFocus, string]>
            ).map(([mode, label]) => {
              const active = seriesFocus === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setSeriesFocus(mode)}
                  className={`min-h-[34px] rounded-xl border px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[var(--shield-verified)] bg-[var(--shield-verified-bg)] text-[var(--shield-verified)]'
                      : 'border-[var(--shield-border)] bg-[var(--shield-surface-low)] text-[var(--shield-muted)] hover:text-[var(--shield-ink)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={analytics.series}
              margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
            >
              <defs>
                <linearGradient id="gradSafe" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0B7A69" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#0B7A69" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="gradBlocked" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#DC2626" stopOpacity={0.36} />
                  <stop offset="95%" stopColor="#DC2626" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="gradSilenced" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#D97706" stopOpacity={0.32} />
                  <stop offset="95%" stopColor="#D97706" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--shield-border)" vertical={false} />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--shield-muted)', fontSize: 11 }}
              />
              <YAxis
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--shield-muted)', fontSize: 11 }}
              />
              <Tooltip content={<FilteringTooltip />} />
              {(seriesFocus === 'all' || seriesFocus === 'safe') && (
                <Area
                  type="monotone"
                  dataKey="verifiedSafe"
                  name="Verified Safe"
                  stroke="#0B7A69"
                  strokeWidth={2.5}
                  fill="url(#gradSafe)"
                  isAnimationActive={animateCharts}
                />
              )}
              {(seriesFocus === 'all' || seriesFocus === 'threats') && (
                <Area
                  type="monotone"
                  dataKey="silenced"
                  name="Silenced / Caution"
                  stroke="#D97706"
                  strokeWidth={2}
                  fill="url(#gradSilenced)"
                  isAnimationActive={animateCharts}
                />
              )}
              <Area
                type="monotone"
                dataKey="blocked"
                name="Blocked Scams"
                stroke="#DC2626"
                strokeWidth={2.5}
                fill="url(#gradBlocked)"
                isAnimationActive={animateCharts}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--shield-border)] pt-3 text-xs text-[var(--shield-muted)]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" />
              Blocked Scams
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" />
              Silenced / Caution
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#0B7A69]" />
              Verified Safe
            </span>
          </div>
          <button
            type="button"
            onClick={() => onOpenCallsTab(CallFilter.BLOCKED)}
            className="font-semibold text-[var(--shield-verified)] hover:underline whitespace-nowrap"
          >
            Inspect Blocked Call Log →
          </button>
        </div>
      </PremiumCard>

      {/* Secondary Time-Series: Scam Activity Pattern Evolution */}
      <PremiumCard variant="glass" className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="font-display text-lg font-bold text-[var(--shield-ink)]">
              Scam Pattern Trends by Threat Type
            </h2>
            <p className="text-xs text-[var(--shield-muted)]">
              Toggle categories below to isolate robocalls, bank spoofing, international traps, or phishing links.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['robocalls', 'Robocalls', '#DC2626'],
                ['bankImpersonation', 'Fake Bank', '#D97706'],
                ['intlFraud', 'Intl Fraud', '#0369A1'],
                ['telemarketingAndLinks', 'Telemarketing & SMS', '#0B7A69'],
              ] as const
            ).map(([key, label, dotColor]) => {
              const enabled = visibleVectors[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() =>
                    setVisibleVectors((prev) => ({ ...prev, [key]: !prev[key] }))
                  }
                  className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                    enabled
                      ? 'border-[var(--shield-border)] bg-[var(--shield-surface)] text-[var(--shield-ink)] shadow-2xs'
                      : 'border-[var(--shield-border)] bg-[var(--shield-surface-low)] text-[var(--shield-muted)] opacity-60'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: dotColor }}
                  />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={analytics.series}
              margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--shield-border)" vertical={false} />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--shield-muted)', fontSize: 11 }}
              />
              <YAxis
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--shield-muted)', fontSize: 11 }}
              />
              <Tooltip content={<PatternTooltip />} />
              {visibleVectors.robocalls && (
                <Line
                  type="monotone"
                  dataKey="robocalls"
                  stroke="#DC2626"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                  isAnimationActive={animateCharts}
                />
              )}
              {visibleVectors.bankImpersonation && (
                <Line
                  type="monotone"
                  dataKey="bankImpersonation"
                  stroke="#D97706"
                  strokeWidth={2.2}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                  isAnimationActive={animateCharts}
                />
              )}
              {visibleVectors.intlFraud && (
                <Line
                  type="monotone"
                  dataKey="intlFraud"
                  stroke="#0369A1"
                  strokeWidth={2.2}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                  isAnimationActive={animateCharts}
                />
              )}
              {visibleVectors.telemarketingAndLinks && (
                <Line
                  type="monotone"
                  dataKey="telemarketingAndLinks"
                  stroke="#0B7A69"
                  strokeWidth={2.2}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                  isAnimationActive={animateCharts}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </PremiumCard>

      {/* 2-Column Category Breakdown & Carrier Verification Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <PremiumCard variant="glass" className="lg:col-span-7 p-4 sm:p-5 space-y-3.5">
          <div className="space-y-0.5">
            <h2 className="font-display text-lg font-bold text-[var(--shield-ink)]">
              Known Threat Vectors in Your Index
            </h2>
            <p className="text-xs text-[var(--shield-muted)]">
              Number of tracked lines and average risk score by scam category
            </p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.vectorBreakdown.slice(0, 6)}
                layout="vertical"
                margin={{ top: 4, right: 18, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--shield-border)" horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--shield-muted)', fontSize: 11 }}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={136}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--shield-ink)', fontSize: 11, fontWeight: 600 }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    const row = payload?.[0]?.payload as
                      | { label: string; count: number; avgRiskScore: number; communityReports: number }
                      | undefined;
                    if (!active || !row) return null;
                    return (
                      <div className="rounded-2xl border border-[var(--shield-border)] bg-[var(--shield-surface)]/95 p-3 shadow-xl backdrop-blur-md text-xs space-y-1">
                        <p className="font-bold text-[var(--shield-ink)]">{row.label}</p>
                        <p className="font-mono-tabular text-[var(--shield-muted)]">
                          <strong className="text-[var(--shield-ink)]">{row.count}</strong> tracked lines · avg risk{' '}
                          <strong className="text-[var(--shield-danger)]">{row.avgRiskScore}/100</strong>
                        </p>
                        <p className="font-mono-tabular text-[var(--shield-muted)]">
                          {row.communityReports.toLocaleString('en-US')} community reports
                        </p>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="count"
                  radius={[0, 8, 8, 0]}
                  barSize={20}
                  isAnimationActive={animateCharts}
                >
                  {analytics.vectorBreakdown.slice(0, 6).map((entry) => (
                    <Cell
                      key={entry.category}
                      fill={
                        entry.avgRiskScore >= 80
                          ? '#DC2626'
                          : entry.avgRiskScore >= 50
                          ? '#D97706'
                          : '#0B7A69'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </PremiumCard>

        <PremiumCard variant="glass" className="lg:col-span-5 p-4 sm:p-5 space-y-3.5">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-0.5">
              <h2 className="font-display text-lg font-bold text-[var(--shield-ink)]">
                Carrier Trust Breakdown
              </h2>
              <p className="text-xs text-[var(--shield-muted)]">
                STIR/SHAKEN caller ID verification signals
              </p>
            </div>
            <ShieldCheck className="h-5 w-5 shrink-0 text-[var(--shield-verified)]" />
          </div>

          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.carrierSignals}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--shield-border)" vertical={false} />
                <XAxis
                  dataKey="status"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--shield-muted)', fontSize: 11 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--shield-muted)', fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--shield-surface)',
                    borderColor: 'var(--shield-border)',
                    borderRadius: 14,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" radius={[10, 10, 0, 0]} barSize={38} isAnimationActive={animateCharts}>
                  {analytics.carrierSignals.map((entry) => (
                    <Cell key={entry.status} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <p className="rounded-2xl bg-[var(--shield-surface-low)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--shield-muted)]">
            <strong className="text-[var(--shield-ink)]">Why this matters:</strong> Callers with a{' '}
            <strong className="text-[var(--shield-danger)]">Spoof Warning</strong> failed carrier
            authentication and are automatically prioritized for blocking.
          </p>
        </PremiumCard>
      </div>

      {/* Integrated Regional Heatmap */}
      <ScamActivityHeatmap variant="glass" />
    </div>
  );
};
