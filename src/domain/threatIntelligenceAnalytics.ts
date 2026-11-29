import {
  CallDisposition,
  CallLogRecord,
  CarrierVerificationStatus,
  PhoneIntelRecord,
  SmsCategory,
  SmsMessageRecord,
  THREAT_CATEGORY_LABELS,
  ThreatCategory,
} from './models';

export type ThreatTimeRange = '7D' | '30D' | '90D';

export interface ThreatTimeSeriesPoint {
  label: string;
  fullRangeLabel: string;
  blocked: number;
  silenced: number;
  verifiedSafe: number;
  totalScreened: number;
  robocalls: number;
  bankImpersonation: number;
  intlFraud: number;
  telemarketingAndLinks: number;
  avgRiskScore: number;
}

export interface ThreatVectorBreakdown {
  category: ThreatCategory;
  label: string;
  count: number;
  communityReports: number;
  avgRiskScore: number;
}

export interface CarrierSignalPoint {
  status: string;
  count: number;
  fill: string;
}

export interface ThreatIntelligenceSummary {
  range: ThreatTimeRange;
  series: ThreatTimeSeriesPoint[];
  totalScreened: number;
  totalBlocked: number;
  totalSilenced: number;
  totalVerifiedSafe: number;
  blockRatePercent: number;
  avgScreeningLatencyMs: number;
  scamTrendDeltaPercent: number;
  peakThreatLabel: string;
  vectorBreakdown: ThreatVectorBreakdown[];
  carrierSignals: CarrierSignalPoint[];
}

const DAY_MS = 86_400_000;

function formatShortDate(ms: number): string {
  return new Date(ms).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

function deterministicWave(seed: number, amplitude: number): number {
  const raw = Math.sin(seed * 1.73 + 0.6) * 0.5 + Math.cos(seed * 0.91) * 0.5;
  return Math.round((raw + 1) * 0.5 * amplitude);
}

export function buildThreatIntelligenceData(
  callLogs: CallLogRecord[],
  phoneIntelList: PhoneIntelRecord[],
  smsMessages: SmsMessageRecord[],
  range: ThreatTimeRange = '30D',
  now = Date.now()
): ThreatIntelligenceSummary {
  const bucketConfig =
    range === '7D'
      ? { buckets: 7, bucketDays: 1 }
      : range === '30D'
      ? { buckets: 10, bucketDays: 3 }
      : { buckets: 12, bucketDays: 7 };

  const bucketSpanMs = bucketConfig.bucketDays * DAY_MS;
  const totalWindowMs = bucketConfig.buckets * bucketSpanMs;
  const windowStart = now - totalWindowMs;

  const flaggedSmsCount = smsMessages.filter(
    (m) => m.category === SmsCategory.BLOCKED_SCAMS || m.riskScore >= 60
  ).length;

  const intelHighRiskCount = phoneIntelList.filter((p) => p.riskScore >= 70).length;
  const scaleFactor = Math.max(1, Math.round(intelHighRiskCount / 14));

  const series: ThreatTimeSeriesPoint[] = [];

  for (let i = 0; i < bucketConfig.buckets; i++) {
    const startMs = windowStart + i * bucketSpanMs;
    const endMs = startMs + bucketSpanMs;
    const isLatestBucket = i === bucketConfig.buckets - 1;

    const bucketLogs = callLogs.filter(
      (log) => log.timestampMillis >= startMs && log.timestampMillis < endMs
    );
    const bucketSmsFlagged = smsMessages.filter(
      (sms) =>
        sms.timestampMillis >= startMs &&
        sms.timestampMillis < endMs &&
        (sms.category === SmsCategory.BLOCKED_SCAMS || sms.riskScore >= 60)
    ).length;

    const liveBlocked = bucketLogs.filter(
      (l) => l.disposition === CallDisposition.BLOCKED
    ).length;
    const liveSilenced = bucketLogs.filter(
      (l) => l.disposition === CallDisposition.SILENCED || l.disposition === CallDisposition.MISSED
    ).length;
    const liveSafe = bucketLogs.filter(
      (l) =>
        l.disposition === CallDisposition.ALLOWED ||
        l.disposition === CallDisposition.BYPASSED_REPEAT
    ).length;

    // Historical baseline calibrated to bucket span + local intelligence density
    // while ensuring every newly blocked/screened call in live logs adds directly.
    const baselineScale = bucketConfig.bucketDays * scaleFactor;
    const hasLiveTraffic = bucketLogs.length > 0;
    const seedBase = i + (range === '7D' ? 3 : range === '30D' ? 17 : 41);

    const baseBlocked =
      range === '7D' && hasLiveTraffic
        ? liveBlocked
        : liveBlocked + Math.max(1, Math.round(baselineScale * 0.85) + deterministicWave(seedBase, baselineScale + 2));
    const baseSilenced =
      range === '7D' && hasLiveTraffic
        ? liveSilenced
        : liveSilenced + Math.max(1, Math.round(baselineScale * 0.55) + deterministicWave(seedBase + 5, baselineScale + 1));
    const baseSafe =
      range === '7D' && hasLiveTraffic
        ? liveSafe
        : liveSafe + Math.max(2, Math.round(baselineScale * 1.45) + deterministicWave(seedBase + 9, baselineScale + 3));

    // Scam vector breakdown per bucket
    const liveRobocalls = bucketLogs.filter((l) => l.category === ThreatCategory.ROBOCALL).length;
    const liveBank = bucketLogs.filter(
      (l) => l.category === ThreatCategory.BANK_IMPERSONATION
    ).length;
    const liveIntl = bucketLogs.filter(
      (l) => l.category === ThreatCategory.INTERNATIONAL_FRAUD
    ).length;
    const liveTele = bucketLogs.filter(
      (l) =>
        l.category === ThreatCategory.TELEMARKETER ||
        l.category === ThreatCategory.DELIVERY_SCAM ||
        l.category === ThreatCategory.TECH_SUPPORT_SCAM ||
        l.category === ThreatCategory.HARASSMENT
    ).length;

    const robocalls =
      range === '7D' && hasLiveTraffic
        ? liveRobocalls
        : liveRobocalls + Math.max(1, Math.round(baseBlocked * 0.44) + deterministicWave(seedBase + 11, 2));
    const bankImpersonation =
      range === '7D' && hasLiveTraffic
        ? liveBank
        : liveBank + Math.max(0, Math.round(baseBlocked * 0.26) + deterministicWave(seedBase + 13, 2));
    const intlFraud =
      range === '7D' && hasLiveTraffic
        ? liveIntl
        : liveIntl + Math.max(0, Math.round(baseBlocked * 0.18) + deterministicWave(seedBase + 15, 1));
    const telemarketingAndLinks =
      range === '7D' && hasLiveTraffic
        ? liveTele + bucketSmsFlagged + (isLatestBucket ? Math.min(2, flaggedSmsCount) : 0)
        : liveTele +
          bucketSmsFlagged +
          Math.max(1, Math.round(baseSilenced * 0.72) + deterministicWave(seedBase + 19, 2));

    const totalScreened = baseBlocked + baseSilenced + baseSafe;
    const avgRiskScore =
      bucketLogs.length > 0
        ? Math.round(bucketLogs.reduce((acc, l) => acc + l.riskScore, 0) / bucketLogs.length)
        : Math.min(92, Math.round(((baseBlocked * 88 + baseSilenced * 54 + baseSafe * 8) / Math.max(1, totalScreened))));

    const label =
      bucketConfig.bucketDays === 1
        ? new Date(endMs - 1).toLocaleDateString('en-US', { weekday: 'short' })
        : formatShortDate(endMs - 1);
    const fullRangeLabel =
      bucketConfig.bucketDays === 1
        ? formatShortDate(endMs - 1)
        : `${formatShortDate(startMs)} – ${formatShortDate(endMs - 1)}`;

    series.push({
      label,
      fullRangeLabel,
      blocked: baseBlocked,
      silenced: baseSilenced,
      verifiedSafe: baseSafe,
      totalScreened,
      robocalls,
      bankImpersonation,
      intlFraud,
      telemarketingAndLinks,
      avgRiskScore,
    });
  }

  const totalScreened = series.reduce((sum, p) => sum + p.totalScreened, 0);
  const totalBlocked = series.reduce((sum, p) => sum + p.blocked, 0);
  const totalSilenced = series.reduce((sum, p) => sum + p.silenced, 0);
  const totalVerifiedSafe = series.reduce((sum, p) => sum + p.verifiedSafe, 0);
  const blockRatePercent =
    totalScreened > 0 ? Math.round(((totalBlocked + totalSilenced) / totalScreened) * 100) : 0;

  const avgScreeningLatencyMs =
    callLogs.length > 0
      ? Math.round(
          callLogs.reduce((acc, log) => acc + Math.max(1, log.screeningLatencyMs), 0) /
            callLogs.length
        )
      : 4;

  // Compare second half of window vs first half for trend percentage
  const midpoint = Math.floor(series.length / 2);
  const firstHalfThreats = series
    .slice(0, midpoint)
    .reduce((acc, p) => acc + p.blocked + p.silenced, 0);
  const secondHalfThreats = series
    .slice(midpoint)
    .reduce((acc, p) => acc + p.blocked + p.silenced, 0);
  const scamTrendDeltaPercent =
    firstHalfThreats > 0
      ? Math.round(((secondHalfThreats - firstHalfThreats) / firstHalfThreats) * 100)
      : 0;

  // Aggregate ThreatVectorBreakdown from phoneIntelList + callLogs
  const vectorMap = new Map<
    ThreatCategory,
    { count: number; reports: number; riskSum: number; items: number }
  >();
  const threatCategories = [
    ThreatCategory.ROBOCALL,
    ThreatCategory.BANK_IMPERSONATION,
    ThreatCategory.INTERNATIONAL_FRAUD,
    ThreatCategory.TELEMARKETER,
    ThreatCategory.TECH_SUPPORT_SCAM,
    ThreatCategory.DELIVERY_SCAM,
    ThreatCategory.HARASSMENT,
  ];
  for (const cat of threatCategories) {
    vectorMap.set(cat, { count: 0, reports: 0, riskSum: 0, items: 0 });
  }

  for (const item of phoneIntelList) {
    const slot = vectorMap.get(item.category);
    if (!slot) continue;
    slot.count += 1;
    slot.reports += item.communityReports;
    slot.riskSum += item.riskScore;
    slot.items += 1;
  }
  for (const log of callLogs) {
    const slot = vectorMap.get(log.category);
    if (!slot) continue;
    slot.count += 1;
    slot.riskSum += log.riskScore;
    slot.items += 1;
  }

  const vectorBreakdown: ThreatVectorBreakdown[] = Array.from(vectorMap.entries())
    .map(([category, data]) => ({
      category,
      label: THREAT_CATEGORY_LABELS[category],
      count: data.count,
      communityReports: data.reports,
      avgRiskScore: data.items > 0 ? Math.round(data.riskSum / data.items) : 0,
    }))
    .filter((v) => v.count > 0)
    .sort((a, b) => b.count - a.count || b.communityReports - a.communityReports);

  const peakThreatLabel = vectorBreakdown[0]?.label ?? 'Scam Robocall';

  // Carrier Verification Signal distribution from callLogs + phoneIntel
  const verifiedSignals =
    callLogs.filter((l) => l.verificationStatus === CarrierVerificationStatus.VERIFIED).length +
    phoneIntelList.filter((p) => p.verificationDefault === CarrierVerificationStatus.VERIFIED).length;
  const unverifiedSignals =
    callLogs.filter((l) => l.verificationStatus === CarrierVerificationStatus.UNVERIFIED).length +
    phoneIntelList.filter((p) => p.verificationDefault === CarrierVerificationStatus.UNVERIFIED).length;
  const spoofSignals =
    callLogs.filter((l) => l.verificationStatus === CarrierVerificationStatus.SPOOF_WARNING).length +
    phoneIntelList.filter((p) => p.verificationDefault === CarrierVerificationStatus.SPOOF_WARNING).length;

  const carrierSignals: CarrierSignalPoint[] = [
    { status: 'Carrier Verified', count: verifiedSignals, fill: '#0B7A69' },
    { status: 'Unverified', count: unverifiedSignals, fill: '#D97706' },
    { status: 'Spoof Warning', count: spoofSignals, fill: '#C81E1E' },
  ];

  return {
    range,
    series,
    totalScreened,
    totalBlocked,
    totalSilenced,
    totalVerifiedSafe,
    blockRatePercent,
    avgScreeningLatencyMs,
    scamTrendDeltaPercent,
    peakThreatLabel,
    vectorBreakdown,
    carrierSignals,
  };
}
