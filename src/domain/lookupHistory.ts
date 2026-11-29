import {
  LookupHistoryEntry,
  PhoneIntelligenceReport,
  ThreatCategory,
} from './models';
import { PhoneNumberNormalizer } from './phoneNumberNormalizer';

export const MAX_LOOKUP_HISTORY = 12;

export function upsertLookupHistory(
  history: LookupHistoryEntry[],
  report: PhoneIntelligenceReport,
  nowMillis = Date.now(),
  maxItems = MAX_LOOKUP_HISTORY
): LookupHistoryEntry[] {
  const entry: LookupHistoryEntry = {
    normalizedNumber: report.normalizedNumber,
    displayNumber: report.displayNumber,
    callerName: report.callerName,
    riskScore: report.riskScore,
    category: report.category,
    verificationStatus: report.verificationStatus,
    lookedUpAtMillis: nowMillis,
  };

  const deduplicated = history.filter(
    (item) => !PhoneNumberNormalizer.numbersMatch(item.normalizedNumber, report.normalizedNumber)
  );

  return [entry, ...deduplicated].slice(0, Math.max(1, maxItems));
}

export function removeLookupHistoryEntry(
  history: LookupHistoryEntry[],
  normalizedNumber: string
): LookupHistoryEntry[] {
  return history.filter(
    (item) => !PhoneNumberNormalizer.numbersMatch(item.normalizedNumber, normalizedNumber)
  );
}

export function syncLookupHistoryFromIntel(
  history: LookupHistoryEntry[],
  normalizedNumber: string,
  updates: {
    callerName?: string;
    riskScore?: number;
    category?: ThreatCategory;
  }
): LookupHistoryEntry[] {
  return history.map((item) => {
    if (!PhoneNumberNormalizer.numbersMatch(item.normalizedNumber, normalizedNumber)) {
      return item;
    }
    return {
      ...item,
      callerName: updates.callerName ?? item.callerName,
      riskScore: updates.riskScore ?? item.riskScore,
      category: updates.category ?? item.category,
    };
  });
}
