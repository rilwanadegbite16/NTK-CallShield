import React, { useMemo, useState } from 'react';
import { Flame, Globe2 } from 'lucide-react';
import {
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import {
  buildScamHeatmapData,
  HEATMAP_REGION_OPTIONS,
  HEATMAP_THREAT_COLUMNS,
  HeatmapRegionFilter,
  ScamHeatmapCell,
} from '../domain/scamHeatmapAnalytics';
import { useCallShield } from '../state/CallShieldContext';
import { PremiumCard } from './SafetyUi';

function getHeatColors(intensity: number): { fill: string; stroke: string; text: string } {
  if (intensity <= 0) {
    return {
      fill: 'var(--shield-surface-low)',
      stroke: 'var(--shield-border)',
      text: 'var(--shield-muted)',
    };
  }
  if (intensity < 35) {
    return {
      fill: 'rgba(13, 148, 136, 0.22)',
      stroke: 'rgba(13, 148, 136, 0.55)',
      text: 'var(--shield-verified)',
    };
  }
  if (intensity < 65) {
    return {
      fill: 'rgba(245, 158, 11, 0.28)',
      stroke: 'rgba(217, 119, 6, 0.68)',
      text: 'var(--shield-caution)',
    };
  }
  if (intensity < 85) {
    return {
      fill: 'rgba(234, 88, 12, 0.36)',
      stroke: 'rgba(234, 88, 12, 0.78)',
      text: 'var(--shield-danger)',
    };
  }
  return {
    fill: 'rgba(220, 38, 38, 0.85)',
    stroke: '#DC2626',
    text: '#FFFFFF',
  };
}

interface CustomTileProps {
  cx?: number;
  cy?: number;
  payload?: ScamHeatmapCell;
}

const HeatmapTileShape: React.FC<CustomTileProps> = ({ cx, cy, payload }) => {
  if (typeof cx !== 'number' || typeof cy !== 'number' || !payload) return null;
  const width = 54;
  const height = 28;
  const colors = getHeatColors(payload.intensity);
  const totalCount = payload.reportedNumbersCount + payload.localCallHits;

  return (
    <g transform={`translate(${cx - width / 2}, ${cy - height / 2})`}>
      <rect
        width={width}
        height={height}
        rx={7}
        ry={7}
        fill={colors.fill}
        stroke={colors.stroke}
        strokeWidth={1}
      />
      <text
        x={width / 2}
        y={height / 2 + 4}
        textAnchor="middle"
        fill={colors.text}
        fontSize={11}
        fontWeight={700}
        fontFamily="JetBrains Mono, monospace"
      >
        {totalCount > 0 ? totalCount : '—'}
      </text>
    </g>
  );
};

interface HeatmapTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: ScamHeatmapCell }>;
}

const HeatmapTooltip: React.FC<HeatmapTooltipProps> = ({ active, payload }) => {
  const cell = payload?.[0]?.payload;
  if (!active || !cell) return null;

  return (
    <div className="max-w-[240px] rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface)] p-3 shadow-lg text-xs space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold text-[var(--shield-ink)]">{cell.yLabel}</span>
        <span className="font-mono-tabular font-bold text-[var(--shield-verified)]">
          {cell.intensity}% heat
        </span>
      </div>
      <p className="text-[var(--shield-muted)]">
        {cell.xLabel} · <span className="font-mono-tabular">{cell.prefixTag}</span>
      </p>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1 border-t border-[var(--shield-border)] pt-1.5 font-mono-tabular">
        <span className="text-[var(--shield-muted)]">Reported #:</span>
        <span className="text-right font-semibold text-[var(--shield-ink)]">
          {cell.reportedNumbersCount}
        </span>
        <span className="text-[var(--shield-muted)]">Screened Hits:</span>
        <span className="text-right font-semibold text-[var(--shield-ink)]">
          {cell.localCallHits}
        </span>
        <span className="text-[var(--shield-muted)]">Reports Vol:</span>
        <span className="text-right font-semibold text-[var(--shield-ink)]">
          {cell.communityReports.toLocaleString('en-US')}
        </span>
        <span className="text-[var(--shield-muted)]">Peak Risk:</span>
        <span className="text-right font-semibold text-[var(--shield-danger)]">
          {cell.peakRiskScore > 0 ? `${cell.peakRiskScore}/100` : '0'}
        </span>
      </div>
      {cell.topCallerExample && (
        <p className="truncate border-t border-[var(--shield-border)] pt-1 text-[11px] text-[var(--shield-muted)]">
          Top threat: <span className="font-semibold text-[var(--shield-ink)]">{cell.topCallerExample}</span>
        </p>
      )}
    </div>
  );
};

export const ScamActivityHeatmap: React.FC<{ variant?: 'default' | 'glass' }> = ({
  variant = 'glass',
}) => {
  const { phoneIntelList, callLogs, settings } = useCallShield();
  const [regionFilter, setRegionFilter] = useState<HeatmapRegionFilter>('North America');

  const heatmap = useMemo(
    () => buildScamHeatmapData(phoneIntelList, callLogs, regionFilter),
    [phoneIntelList, callLogs, regionFilter]
  );

  const chartHeight = Math.max(210, heatmap.yLabels.length * 44 + 48);

  return (
    <PremiumCard variant={variant} className="p-4 sm:p-5 space-y-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Globe2 className="h-4.5 w-4.5 text-[var(--shield-verified)] shrink-0" />
            <h2 className="text-lg font-bold text-[var(--shield-ink)]">Scam Activity Heatmap</h2>
          </div>
          <p className="text-xs text-[var(--shield-muted)]">
            Frequency and geographical origin of reported spam numbers in your region
          </p>
        </div>
        {heatmap.hotspotZone && (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--shield-danger)] whitespace-nowrap">
            <Flame className="h-3.5 w-3.5" />
            <span>Hotspot: {heatmap.hotspotZone}</span>
          </span>
        )}
      </div>

      {/* Interactive Region Filter */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[var(--shield-surface-low)] p-1">
        {HEATMAP_REGION_OPTIONS.map((region) => {
          const active = regionFilter === region;
          return (
            <button
              key={region}
              type="button"
              onClick={() => setRegionFilter(region)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[var(--shield-surface)] text-[var(--shield-verified)] shadow-xs border border-[var(--shield-border)]'
                  : 'text-[var(--shield-muted)] hover:text-[var(--shield-ink)]'
              }`}
            >
              {region === 'North America' ? 'Your Region (NA)' : region}
            </button>
          );
        })}
      </div>

      {/* Unboxed Summary Strip */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--shield-muted)] font-mono-tabular">
        <span>
          <strong className="text-[var(--shield-ink)]">{heatmap.totalReportedNumbers}</strong>{' '}
          reported numbers
        </span>
        <span aria-hidden="true">·</span>
        <span>
          <strong className="text-[var(--shield-ink)]">{heatmap.totalLocalHits}</strong> screened
          hits
        </span>
        <span aria-hidden="true">·</span>
        <span>
          <strong className="text-[var(--shield-ink)]">
            {heatmap.totalCommunityReports.toLocaleString('en-US')}
          </strong>{' '}
          community reports
        </span>
      </div>

      {/* Recharts Heatmap Matrix */}
      {heatmap.cells.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--shield-border)] py-8 text-center text-xs text-[var(--shield-muted)]">
          No scam activity recorded for this region.
        </div>
      ) : (
        <div className="w-full" style={{ height: chartHeight }}>
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 10, right: 16, bottom: 16, left: 6 }}>
              <XAxis
                type="number"
                dataKey="xIndex"
                domain={[-0.5, HEATMAP_THREAT_COLUMNS.length - 0.5]}
                ticks={[0, 1, 2, 3]}
                tickFormatter={(val: number) => HEATMAP_THREAT_COLUMNS[val] ?? ''}
                interval={0}
                axisLine={{ stroke: 'var(--shield-border)' }}
                tickLine={false}
                tick={{ fill: 'var(--shield-muted)', fontSize: 11, fontWeight: 600 }}
              />
              <YAxis
                type="number"
                dataKey="yIndex"
                domain={[-0.5, heatmap.yLabels.length - 0.5]}
                ticks={heatmap.yLabels.map((_, idx) => idx)}
                tickFormatter={(val: number) => heatmap.yLabels[val] ?? ''}
                interval={0}
                reversed
                width={132}
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--shield-ink)', fontSize: 11, fontWeight: 500 }}
              />
              <ZAxis type="number" dataKey="intensity" range={[200, 500]} />
              <Tooltip
                cursor={false}
                content={<HeatmapTooltip />}
                wrapperStyle={{ zIndex: 30, outline: 'none' }}
              />
              <Scatter
                data={heatmap.cells}
                shape={<HeatmapTileShape />}
                isAnimationActive={!settings.batterySaverMode}
              />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Heat Intensity Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--shield-border)] pt-2.5 text-[11px] text-[var(--shield-muted)]">
        <span>Cell values show reported + screened spam count</span>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-xs border border-[var(--shield-border)] bg-[var(--shield-surface-low)]" />
            None
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#0D9488]/30 border border-[#0D9488]/60" />
            Low
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#F59E0B]/35 border border-[#D97706]/70" />
            Elevated
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#DC2626]" />
            Hotspot
          </span>
        </div>
      </div>
    </PremiumCard>
  );
};
