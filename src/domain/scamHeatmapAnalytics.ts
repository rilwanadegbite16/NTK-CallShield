import {
  CallDisposition,
  CallLogRecord,
  PhoneIntelRecord,
  ThreatCategory,
} from './models';
import { PhoneNumberNormalizer } from './phoneNumberNormalizer';

export type HeatmapRegionFilter =
  | 'North America'
  | 'West Africa'
  | 'Europe'
  | 'Asia'
  | 'All Regions';

export const HEATMAP_REGION_OPTIONS: HeatmapRegionFilter[] = [
  'North America',
  'West Africa',
  'Europe',
  'Asia',
  'All Regions',
];

export const HEATMAP_THREAT_COLUMNS = [
  'Robocall',
  'Bank Spoof',
  'Telemarketer',
  'Fraud & Phishing',
] as const;

export type HeatmapThreatColumn = (typeof HEATMAP_THREAT_COLUMNS)[number];

export interface GeoOriginClassification {
  regionGroup: Exclude<HeatmapRegionFilter, 'All Regions'>;
  zoneLabel: string;
  prefixTag: string;
}

export interface ScamHeatmapCell {
  xIndex: number;
  yIndex: number;
  xLabel: HeatmapThreatColumn;
  yLabel: string;
  regionGroup: Exclude<HeatmapRegionFilter, 'All Regions'>;
  prefixTag: string;
  reportedNumbersCount: number;
  localCallHits: number;
  communityReports: number;
  peakRiskScore: number;
  intensity: number;
  topCallerExample: string | null;
}

export interface ScamHeatmapSummaryItem {
  region: Exclude<HeatmapRegionFilter, 'All Regions'>;
  reportedCount: number;
  localHits: number;
  peakRisk: number;
}

export interface ScamHeatmapResult {
  regionFilter: HeatmapRegionFilter;
  xLabels: readonly HeatmapThreatColumn[];
  yLabels: string[];
  cells: ScamHeatmapCell[];
  totalReportedNumbers: number;
  totalLocalHits: number;
  totalCommunityReports: number;
  hotspotZone: string | null;
  hotspotThreat: HeatmapThreatColumn | null;
  regionSummary: ScamHeatmapSummaryItem[];
}

const US_EAST_AREAS = new Set(['347', '646', '917', '212', '202', '617', '305', '404']);
const US_WEST_AREAS = new Set(['415', '510', '408', '213', '310', '650', '702', '602']);
const US_CENTRAL_AREAS = new Set(['312', '469', '512', '507']);
const US_TOLL_FREE_AREAS = new Set(['800', '888', '877', '866', '855', '844']);

export function classifyGeoOrigin(
  normalizedNumber: string,
  declaredRegion?: string
): GeoOriginClassification {
  const num = normalizedNumber || '';

  if (num.startsWith('+224')) {
    return { regionGroup: 'West Africa', zoneLabel: 'Guinea (+224)', prefixTag: '+224' };
  }
  if (num.startsWith('+232')) {
    return { regionGroup: 'West Africa', zoneLabel: 'Sierra Leone (+232)', prefixTag: '+232' };
  }
  if (num.startsWith('+234')) {
    return { regionGroup: 'West Africa', zoneLabel: 'Nigeria (+234)', prefixTag: '+234' };
  }
  if (num.startsWith('+375')) {
    return { regionGroup: 'Europe', zoneLabel: 'Belarus (+375)', prefixTag: '+375' };
  }
  if (num.startsWith('+44')) {
    return { regionGroup: 'Europe', zoneLabel: 'United Kingdom (+44)', prefixTag: '+44' };
  }
  if (num.startsWith('+372')) {
    return { regionGroup: 'Europe', zoneLabel: 'Estonia (+372)', prefixTag: '+372' };
  }
  if (num.startsWith('+91')) {
    return { regionGroup: 'Asia', zoneLabel: 'India (+91)', prefixTag: '+91' };
  }
  if (num.startsWith('+81')) {
    return { regionGroup: 'Asia', zoneLabel: 'Japan (+81)', prefixTag: '+81' };
  }

  if (num.startsWith('+1')) {
    const area = PhoneNumberNormalizer.extractUsAreaCode(num);
    if (US_TOLL_FREE_AREAS.has(area)) {
      return {
        regionGroup: 'North America',
        zoneLabel: 'US Toll-Free (800/888)',
        prefixTag: `+1 (${area})`,
      };
    }
    if (US_EAST_AREAS.has(area)) {
      return {
        regionGroup: 'North America',
        zoneLabel: 'US East & Metro',
        prefixTag: `+1 (${area})`,
      };
    }
    if (US_WEST_AREAS.has(area)) {
      return {
        regionGroup: 'North America',
        zoneLabel: 'US West & Pacific',
        prefixTag: `+1 (${area})`,
      };
    }
    if (US_CENTRAL_AREAS.has(area)) {
      return {
        regionGroup: 'North America',
        zoneLabel: 'US Central & South',
        prefixTag: `+1 (${area})`,
      };
    }
    return {
      regionGroup: 'North America',
      zoneLabel: 'North America Other',
      prefixTag: area ? `+1 (${area})` : '+1',
    };
  }

  const lower = (declaredRegion || '').toLowerCase();
  if (lower.includes('west africa')) {
    return { regionGroup: 'West Africa', zoneLabel: 'West Africa Other', prefixTag: 'WA' };
  }
  if (lower.includes('europe')) {
    return { regionGroup: 'Europe', zoneLabel: 'Europe Other', prefixTag: 'EU' };
  }
  if (lower.includes('asia')) {
    return { regionGroup: 'Asia', zoneLabel: 'Asia Other', prefixTag: 'AS' };
  }
  return {
    regionGroup: 'North America',
    zoneLabel: 'Local User Reports',
    prefixTag: PhoneNumberNormalizer.extractCountryCode(num) || 'Local',
  };
}

export function mapCategoryToThreatColumn(category: ThreatCategory): HeatmapThreatColumn | null {
  switch (category) {
    case ThreatCategory.ROBOCALL:
    case ThreatCategory.HARASSMENT:
      return 'Robocall';
    case ThreatCategory.BANK_IMPERSONATION:
      return 'Bank Spoof';
    case ThreatCategory.TELEMARKETER:
      return 'Telemarketer';
    case ThreatCategory.DELIVERY_SCAM:
    case ThreatCategory.TECH_SUPPORT_SCAM:
    case ThreatCategory.INTERNATIONAL_FRAUD:
      return 'Fraud & Phishing';
    case ThreatCategory.UNKNOWN:
      return 'Fraud & Phishing';
    default:
      return null;
  }
}

const ZONES_BY_REGION: Record<Exclude<HeatmapRegionFilter, 'All Regions'>, string[]> = {
  'North America': [
    'US Toll-Free (800/888)',
    'US East & Metro',
    'US West & Pacific',
    'US Central & South',
    'Local User Reports',
  ],
  'West Africa': ['Nigeria (+234)', 'Guinea (+224)', 'Sierra Leone (+232)'],
  Europe: ['Belarus (+375)', 'United Kingdom (+44)'],
  Asia: ['India (+91)', 'Japan (+81)'],
};

export function buildScamHeatmapData(
  phoneIntelList: PhoneIntelRecord[],
  callLogs: CallLogRecord[],
  regionFilter: HeatmapRegionFilter = 'North America'
): ScamHeatmapResult {
  const spamIntel = phoneIntelList.filter(
    (rec) => !rec.isWhitelisted && (rec.isBlacklisted || rec.riskScore >= 40)
  );
  const spamLogs = callLogs.filter(
    (log) =>
      log.disposition === CallDisposition.BLOCKED ||
      log.disposition === CallDisposition.SILENCED ||
      log.riskScore >= 40
  );

  // Build region summary across all 4 macro regions
  const regionOrder: Array<Exclude<HeatmapRegionFilter, 'All Regions'>> = [
    'North America',
    'West Africa',
    'Europe',
    'Asia',
  ];
  const summaryMap = new Map<
    Exclude<HeatmapRegionFilter, 'All Regions'>,
    { reportedCount: number; localHits: number; peakRisk: number }
  >();
  for (const r of regionOrder) {
    summaryMap.set(r, { reportedCount: 0, localHits: 0, peakRisk: 0 });
  }

  for (const rec of spamIntel) {
    const geo = classifyGeoOrigin(rec.normalizedNumber, rec.region);
    const cur = summaryMap.get(geo.regionGroup)!;
    cur.reportedCount += 1;
    cur.peakRisk = Math.max(cur.peakRisk, rec.riskScore);
  }
  for (const log of spamLogs) {
    const geo = classifyGeoOrigin(log.normalizedNumber);
    const cur = summaryMap.get(geo.regionGroup)!;
    cur.localHits += 1;
    cur.peakRisk = Math.max(cur.peakRisk, log.riskScore);
  }

  const regionSummary: ScamHeatmapSummaryItem[] = regionOrder.map((region) => ({
    region,
    ...summaryMap.get(region)!,
  }));

  // Determine active Y-axis geographical origin zones
  const yLabels =
    regionFilter === 'All Regions'
      ? [
          'US Toll-Free (800/888)',
          'US East & Metro',
          'US West & Pacific',
          'US Central & South',
          'Nigeria (+234)',
          'Guinea (+224)',
          'Belarus (+375)',
          'India (+91)',
        ]
      : [...ZONES_BY_REGION[regionFilter]];

  // Ensure any custom user-reported origin zone inside the filter appears
  const ensureZone = (zone: string, group: Exclude<HeatmapRegionFilter, 'All Regions'>) => {
    if (
      (regionFilter === 'All Regions' || regionFilter === group) &&
      !yLabels.includes(zone)
    ) {
      yLabels.push(zone);
    }
  };

  for (const rec of spamIntel) {
    const geo = classifyGeoOrigin(rec.normalizedNumber, rec.region);
    ensureZone(geo.zoneLabel, geo.regionGroup);
  }

  // Initialize matrix accumulator
  type Bucket = {
    regionGroup: Exclude<HeatmapRegionFilter, 'All Regions'>;
    prefixes: Set<string>;
    reportedNumbersCount: number;
    localCallHits: number;
    communityReports: number;
    peakRiskScore: number;
    topCallerExample: string | null;
    topExampleScore: number;
  };

  const buckets = new Map<string, Bucket>();
  const keyFor = (y: number, x: number) => `${y}:${x}`;

  yLabels.forEach((zoneLabel, yIdx) => {
    const inferredRegion: Exclude<HeatmapRegionFilter, 'All Regions'> =
      regionFilter !== 'All Regions'
        ? regionFilter
        : zoneLabel.includes('(+234)') || zoneLabel.includes('(+224)') || zoneLabel.includes('(+232)')
        ? 'West Africa'
        : zoneLabel.includes('(+375)') || zoneLabel.includes('(+44)')
        ? 'Europe'
        : zoneLabel.includes('(+91)') || zoneLabel.includes('(+81)')
        ? 'Asia'
        : 'North America';

    HEATMAP_THREAT_COLUMNS.forEach((_, xIdx) => {
      buckets.set(keyFor(yIdx, xIdx), {
        regionGroup: inferredRegion,
        prefixes: new Set<string>(),
        reportedNumbersCount: 0,
        localCallHits: 0,
        communityReports: 0,
        peakRiskScore: 0,
        topCallerExample: null,
        topExampleScore: -1,
      });
    });
  });

  for (const rec of spamIntel) {
    const geo = classifyGeoOrigin(rec.normalizedNumber, rec.region);
    if (regionFilter !== 'All Regions' && geo.regionGroup !== regionFilter) continue;
    const col = mapCategoryToThreatColumn(rec.category);
    if (!col) continue;
    const yIdx = yLabels.indexOf(geo.zoneLabel);
    const xIdx = HEATMAP_THREAT_COLUMNS.indexOf(col);
    if (yIdx < 0 || xIdx < 0) continue;

    const bucket = buckets.get(keyFor(yIdx, xIdx))!;
    bucket.prefixes.add(geo.prefixTag);
    bucket.reportedNumbersCount += 1;
    bucket.communityReports += rec.communityReports;
    bucket.peakRiskScore = Math.max(bucket.peakRiskScore, rec.riskScore);
    if (rec.riskScore > bucket.topExampleScore) {
      bucket.topExampleScore = rec.riskScore;
      bucket.topCallerExample = rec.callerName;
    }
  }

  for (const log of spamLogs) {
    const geo = classifyGeoOrigin(log.normalizedNumber);
    if (regionFilter !== 'All Regions' && geo.regionGroup !== regionFilter) continue;
    const col = mapCategoryToThreatColumn(log.category);
    if (!col) continue;
    const yIdx = yLabels.indexOf(geo.zoneLabel);
    const xIdx = HEATMAP_THREAT_COLUMNS.indexOf(col);
    if (yIdx < 0 || xIdx < 0) continue;

    const bucket = buckets.get(keyFor(yIdx, xIdx))!;
    bucket.prefixes.add(geo.prefixTag);
    bucket.localCallHits += 1;
    bucket.peakRiskScore = Math.max(bucket.peakRiskScore, log.riskScore);
    if (!bucket.topCallerExample) {
      bucket.topCallerExample = log.callerName;
    }
  }

  const cells: ScamHeatmapCell[] = [];
  let totalReportedNumbers = 0;
  let totalLocalHits = 0;
  let totalCommunityReports = 0;
  let hotspotZone: string | null = null;
  let hotspotThreat: HeatmapThreatColumn | null = null;
  let maxIntensity = 0;

  yLabels.forEach((zoneLabel, yIdx) => {
    HEATMAP_THREAT_COLUMNS.forEach((colLabel, xIdx) => {
      const bucket = buckets.get(keyFor(yIdx, xIdx))!;
      const totalHits = bucket.reportedNumbersCount + bucket.localCallHits;
      const intensity =
        totalHits === 0
          ? 0
          : Math.min(
              100,
              Math.round(
                bucket.reportedNumbersCount * 22 +
                  bucket.localCallHits * 20 +
                  Math.min(35, bucket.communityReports / 180) +
                  (bucket.peakRiskScore >= 90 ? 12 : 0)
              )
            );

      totalReportedNumbers += bucket.reportedNumbersCount;
      totalLocalHits += bucket.localCallHits;
      totalCommunityReports += bucket.communityReports;

      if (intensity > maxIntensity) {
        maxIntensity = intensity;
        hotspotZone = zoneLabel;
        hotspotThreat = colLabel;
      }

      cells.push({
        xIndex: xIdx,
        yIndex: yIdx,
        xLabel: colLabel,
        yLabel: zoneLabel,
        regionGroup: bucket.regionGroup,
        prefixTag:
          bucket.prefixes.size > 0 ? Array.from(bucket.prefixes).slice(0, 3).join(', ') : 'No hits',
        reportedNumbersCount: bucket.reportedNumbersCount,
        localCallHits: bucket.localCallHits,
        communityReports: bucket.communityReports,
        peakRiskScore: bucket.peakRiskScore,
        intensity,
        topCallerExample: bucket.topCallerExample,
      });
    });
  });

  return {
    regionFilter,
    xLabels: HEATMAP_THREAT_COLUMNS,
    yLabels,
    cells,
    totalReportedNumbers,
    totalLocalHits,
    totalCommunityReports,
    hotspotZone,
    hotspotThreat,
    regionSummary,
  };
}
