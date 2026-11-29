import { DeltaUpdateResult, LineType, ThreatCategory } from './models';
import { PhoneNumberNormalizer } from './phoneNumberNormalizer';

export interface SnapshotRecord {
  normalizedNumber: string;
  callerName: string;
  riskScore: number;
  category: ThreatCategory;
  lineType: LineType;
  carrier: string;
  region: string;
}

export interface DeltaPack {
  regionId: string;
  regionName: string;
  targetVersion: string;
  additions: SnapshotRecord[];
  deletions: string[];
}

export interface AppliedSnapshot {
  records: Map<string, SnapshotRecord>;
  result: DeltaUpdateResult;
}

export const OfflineDeltaUpdater = {
  applyDelta(
    currentSnapshot: Map<string, SnapshotRecord>,
    deltaPack: DeltaPack,
    nowMillis = Date.now()
  ): AppliedSnapshot {
    const mutable = new Map(currentSnapshot);
    const previousCount = mutable.size;

    let addedCount = 0;
    for (const record of deltaPack.additions) {
      const norm = PhoneNumberNormalizer.normalize(record.normalizedNumber);
      if (norm) {
        if (!mutable.has(norm)) addedCount++;
        mutable.set(norm, { ...record, normalizedNumber: norm });
      }
    }

    let deletedCount = 0;
    for (const delRaw of deltaPack.deletions) {
      const norm = PhoneNumberNormalizer.normalize(delRaw);
      if (mutable.delete(norm)) {
        deletedCount++;
      }
    }

    const result: DeltaUpdateResult = {
      regionId: deltaPack.regionId,
      regionName: deltaPack.regionName,
      previousCount,
      additionsCount: addedCount,
      deletionsCount: deletedCount,
      newCount: mutable.size,
      newVersion: deltaPack.targetVersion,
      updatedAtMillis: nowMillis,
    };

    return { records: mutable, result };
  },

  buildRegionalDeltaPack(regionId: string, currentVersion: string): DeltaPack {
    const parts = currentVersion.split('.');
    const lastPart = Number.parseInt(parts[parts.length - 1] ?? '1', 10);
    const nextPatch = (Number.isNaN(lastPart) ? 1 : lastPart) + 1;
    const prefix = parts.slice(0, -1).join('.');
    const nextVersion = `${prefix}.${nextPatch}`;

    switch (regionId) {
      case 'WA':
        return {
          regionId: 'WA',
          regionName: 'West Africa',
          targetVersion: nextVersion,
          additions: [
            {
              normalizedNumber: '+2347009042211',
              callerName: 'Fake BVN Verification Line',
              riskScore: 97,
              category: ThreatCategory.BANK_IMPERSONATION,
              lineType: LineType.VOIP,
              carrier: 'Unverified Gateway',
              region: 'West Africa',
            },
            {
              normalizedNumber: '+224620991044',
              callerName: 'Conakry Callback Fraud',
              riskScore: 95,
              category: ThreatCategory.INTERNATIONAL_FRAUD,
              lineType: LineType.MOBILE,
              carrier: 'West Africa Trunk',
              region: 'West Africa',
            },
            {
              normalizedNumber: '+23276441908',
              callerName: 'Freetown Prize Scam',
              riskScore: 93,
              category: ThreatCategory.INTERNATIONAL_FRAUD,
              lineType: LineType.MOBILE,
              carrier: 'Sierra Trunk',
              region: 'West Africa',
            },
          ],
          deletions: ['+2348010000099'],
        };
      case 'NA':
        return {
          regionId: 'NA',
          regionName: 'North America',
          targetVersion: nextVersion,
          additions: [
            {
              normalizedNumber: '+18889042211',
              callerName: 'Fake EZ-Pass Toll Center',
              riskScore: 96,
              category: ThreatCategory.DELIVERY_SCAM,
              lineType: LineType.VOIP,
              carrier: 'Bandwidth VoIP',
              region: 'North America',
            },
            {
              normalizedNumber: '+18334109920',
              callerName: 'Medicare Benefit Robocall',
              riskScore: 91,
              category: ThreatCategory.ROBOCALL,
              lineType: LineType.TOLL_FREE,
              carrier: 'Inteliquent',
              region: 'North America',
            },
            {
              normalizedNumber: '+14159028831',
              callerName: 'Spoofed Chase Fraud Desk',
              riskScore: 98,
              category: ThreatCategory.BANK_IMPERSONATION,
              lineType: LineType.VOIP,
              carrier: 'Onvoy VoIP',
              region: 'North America',
            },
          ],
          deletions: ['+18005559901'],
        };
      case 'EU':
        return {
          regionId: 'EU',
          regionName: 'Europe',
          targetVersion: nextVersion,
          additions: [
            {
              normalizedNumber: '+442079468812',
              callerName: 'HMRC Tax Refund Scam',
              riskScore: 95,
              category: ThreatCategory.BANK_IMPERSONATION,
              lineType: LineType.VOIP,
              carrier: 'Gamma Telecom',
              region: 'Europe',
            },
            {
              normalizedNumber: '+375291004488',
              callerName: 'Minsk One-Ring Callback',
              riskScore: 94,
              category: ThreatCategory.INTERNATIONAL_FRAUD,
              lineType: LineType.MOBILE,
              carrier: 'Beltelecom Trunk',
              region: 'Europe',
            },
          ],
          deletions: ['+442079460999'],
        };
      default:
        return {
          regionId: 'AS',
          regionName: 'Asia',
          targetVersion: nextVersion,
          additions: [
            {
              normalizedNumber: '+81355509182',
              callerName: 'Courier Customs Impersonator',
              riskScore: 93,
              category: ThreatCategory.DELIVERY_SCAM,
              lineType: LineType.VOIP,
              carrier: 'SIP Japan',
              region: 'Asia',
            },
            {
              normalizedNumber: '+82269501124',
              callerName: 'Crypto Exchange Spoof',
              riskScore: 96,
              category: ThreatCategory.TECH_SUPPORT_SCAM,
              lineType: LineType.VOIP,
              carrier: 'CloudSIP KR',
              region: 'Asia',
            },
          ],
          deletions: ['+81355500001'],
        };
    }
  },
};
