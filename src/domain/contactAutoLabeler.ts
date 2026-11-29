import { CallLogRecord, ContactRecord } from './models';
import { PhoneNumberNormalizer } from './phoneNumberNormalizer';

export type ContactAutoLabel =
  | 'Frequent Caller'
  | 'Recent Caller'
  | 'New Contact';

export interface ContactAutoLabelResult {
  primaryLabel: ContactAutoLabel;
  callCount: number;
  lastCallMillis: number | null;
  secondaryTag: 'Priority Safe' | null;
  tone: 'verified' | 'info' | 'neutral';
}

export function computeContactAutoLabel(
  contact: ContactRecord,
  callLogs: CallLogRecord[]
): ContactAutoLabelResult {
  const matchingCalls = callLogs.filter((log) =>
    PhoneNumberNormalizer.numbersMatch(log.normalizedNumber, contact.normalizedNumber)
  );
  const callCount = matchingCalls.length;
  const lastCallMillis =
    callCount > 0
      ? Math.max(...matchingCalls.map((c) => c.timestampMillis))
      : null;

  let primaryLabel: ContactAutoLabel = 'New Contact';
  let tone: ContactAutoLabelResult['tone'] = 'neutral';

  if (callCount >= 2) {
    primaryLabel = 'Frequent Caller';
    tone = 'verified';
  } else if (callCount === 1) {
    primaryLabel = 'Recent Caller';
    tone = 'info';
  }

  const descriptor = `${contact.roleOrLabel} ${contact.notes}`.toLowerCase();
  const isPriorityRole =
    contact.isWhitelisted &&
    (descriptor.includes('emergency') ||
      descriptor.includes('doctor') ||
      descriptor.includes('clinic') ||
      descriptor.includes('family'));

  return {
    primaryLabel,
    callCount,
    lastCallMillis,
    secondaryTag: isPriorityRole ? 'Priority Safe' : null,
    tone,
  };
}
