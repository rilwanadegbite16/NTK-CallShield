export enum ThemeMode {
  LIGHT = 'LIGHT',
  DARK = 'DARK',
  AMOLED = 'AMOLED',
  SYSTEM = 'SYSTEM',
}

export const THEME_MODE_LABELS: Record<ThemeMode, string> = {
  [ThemeMode.LIGHT]: 'Light',
  [ThemeMode.DARK]: 'Dark',
  [ThemeMode.AMOLED]: 'AMOLED',
  [ThemeMode.SYSTEM]: 'System',
};

export enum ProtectionPreset {
  GENTLE = 'GENTLE',
  BALANCED = 'BALANCED',
  STRICT = 'STRICT',
}

export const PROTECTION_PRESET_INFO: Record<
  ProtectionPreset,
  { title: string; badge: string | null; subtitle: string }
> = {
  [ProtectionPreset.GENTLE]: {
    title: 'Gentle',
    badge: null,
    subtitle: 'Shows Caller ID warnings; never auto-blocks calls.',
  },
  [ProtectionPreset.BALANCED]: {
    title: 'Balanced',
    badge: 'Recommended',
    subtitle: 'Auto-blocks confirmed scams & robocalls; warns on suspicious callers.',
  },
  [ProtectionPreset.STRICT]: {
    title: 'Strict',
    badge: null,
    subtitle: 'Blocks all reported spam, hidden numbers, and spoofed caller IDs.',
  },
};

export enum BlockAction {
  BLOCK_SILENTLY = 'BLOCK_SILENTLY',
  BLOCK_SHOW_MISSED = 'BLOCK_SHOW_MISSED',
  SILENCE_RINGTONE = 'SILENCE_RINGTONE',
  SEND_TO_VOICEMAIL = 'SEND_TO_VOICEMAIL',
}

export const BLOCK_ACTION_LABELS: Record<BlockAction, string> = {
  [BlockAction.BLOCK_SILENTLY]: 'Block Silently',
  [BlockAction.BLOCK_SHOW_MISSED]: 'Block & Show Missed',
  [BlockAction.SILENCE_RINGTONE]: 'Silence Ringtone',
  [BlockAction.SEND_TO_VOICEMAIL]: 'Send to Voicemail',
};

export enum RuleType {
  COUNTRY_CODE = 'COUNTRY_CODE',
  AREA_CODE = 'AREA_CODE',
  PREFIX_PATTERN = 'PREFIX_PATTERN',
  HIDDEN_PRIVATE = 'HIDDEN_PRIVATE',
  UNVERIFIED_VOIP = 'UNVERIFIED_VOIP',
}

export const RULE_TYPE_LABELS: Record<RuleType, string> = {
  [RuleType.COUNTRY_CODE]: 'Country Code',
  [RuleType.AREA_CODE]: 'Area Code',
  [RuleType.PREFIX_PATTERN]: 'Prefix Pattern',
  [RuleType.HIDDEN_PRIVATE]: 'Private / Hidden',
  [RuleType.UNVERIFIED_VOIP]: 'Unverified Internet Call',
};

export enum CarrierVerificationStatus {
  VERIFIED = 'VERIFIED',
  SPOOF_WARNING = 'SPOOF_WARNING',
  UNVERIFIED = 'UNVERIFIED',
}

export const CARRIER_VERIFICATION_INFO: Record<
  CarrierVerificationStatus,
  { plainLabel: string; technicalLabel: string; code: number }
> = {
  [CarrierVerificationStatus.VERIFIED]: {
    plainLabel: 'Carrier Verified ✓',
    technicalLabel: 'STIR/SHAKEN PASSED (A)',
    code: 1,
  },
  [CarrierVerificationStatus.SPOOF_WARNING]: {
    plainLabel: 'Spoof Warning ⚠️',
    technicalLabel: 'STIR/SHAKEN FAILED',
    code: 2,
  },
  [CarrierVerificationStatus.UNVERIFIED]: {
    plainLabel: 'Unverified Caller',
    technicalLabel: 'NOT VERIFIED',
    code: 0,
  },
};

export enum LineType {
  MOBILE = 'MOBILE',
  LANDLINE = 'LANDLINE',
  VOIP = 'VOIP',
  TOLL_FREE = 'TOLL_FREE',
  UNKNOWN = 'UNKNOWN',
}

export const LINE_TYPE_LABELS: Record<LineType, string> = {
  [LineType.MOBILE]: 'Mobile',
  [LineType.LANDLINE]: 'Landline',
  [LineType.VOIP]: 'Internet VoIP',
  [LineType.TOLL_FREE]: 'Toll-Free',
  [LineType.UNKNOWN]: 'Unknown',
};

export enum ThreatCategory {
  VERIFIED_BANK = 'VERIFIED_BANK',
  VERIFIED_BUSINESS = 'VERIFIED_BUSINESS',
  PERSONAL = 'PERSONAL',
  TELEMARKETER = 'TELEMARKETER',
  BANK_IMPERSONATION = 'BANK_IMPERSONATION',
  ROBOCALL = 'ROBOCALL',
  DELIVERY_SCAM = 'DELIVERY_SCAM',
  TECH_SUPPORT_SCAM = 'TECH_SUPPORT_SCAM',
  INTERNATIONAL_FRAUD = 'INTERNATIONAL_FRAUD',
  HARASSMENT = 'HARASSMENT',
  UNKNOWN = 'UNKNOWN',
}

export const THREAT_CATEGORY_LABELS: Record<ThreatCategory, string> = {
  [ThreatCategory.VERIFIED_BANK]: 'Verified Bank',
  [ThreatCategory.VERIFIED_BUSINESS]: 'Verified Business',
  [ThreatCategory.PERSONAL]: 'Personal',
  [ThreatCategory.TELEMARKETER]: 'Telemarketer',
  [ThreatCategory.BANK_IMPERSONATION]: 'Fake Bank Scam',
  [ThreatCategory.ROBOCALL]: 'Scam Robocall',
  [ThreatCategory.DELIVERY_SCAM]: 'Delivery Scam',
  [ThreatCategory.TECH_SUPPORT_SCAM]: 'Tech Support Scam',
  [ThreatCategory.INTERNATIONAL_FRAUD]: 'International Fraud',
  [ThreatCategory.HARASSMENT]: 'Harassment',
  [ThreatCategory.UNKNOWN]: 'Unknown Caller',
};

export enum CallDisposition {
  ALLOWED = 'ALLOWED',
  BLOCKED = 'BLOCKED',
  SILENCED = 'SILENCED',
  MISSED = 'MISSED',
  BYPASSED_REPEAT = 'BYPASSED_REPEAT',
}

export const CALL_DISPOSITION_INFO: Record<
  CallDisposition,
  { label: string; badgeLabel: string }
> = {
  [CallDisposition.ALLOWED]: { label: 'Allowed', badgeLabel: 'Safe' },
  [CallDisposition.BLOCKED]: { label: 'Blocked', badgeLabel: 'Blocked Scam' },
  [CallDisposition.SILENCED]: { label: 'Silenced', badgeLabel: 'Caution' },
  [CallDisposition.MISSED]: { label: 'Missed', badgeLabel: 'Missed' },
  [CallDisposition.BYPASSED_REPEAT]: {
    label: 'Allowed (Repeat Call)',
    badgeLabel: 'Repeat Call',
  },
};

export enum SmsCategory {
  PERSONAL = 'PERSONAL',
  CODES_ALERTS = 'CODES_ALERTS',
  PROMOS = 'PROMOS',
  BLOCKED_SCAMS = 'BLOCKED_SCAMS',
}

export const SMS_CATEGORY_LABELS: Record<SmsCategory, string> = {
  [SmsCategory.PERSONAL]: 'Personal',
  [SmsCategory.CODES_ALERTS]: 'Codes & Alerts',
  [SmsCategory.PROMOS]: 'Promos',
  [SmsCategory.BLOCKED_SCAMS]: 'Blocked Scams',
};

export enum OverlayStyle {
  COMPACT_PILL = 'COMPACT_PILL',
  RICH_CARD = 'RICH_CARD',
  ALERT_BANNER = 'ALERT_BANNER',
}

export const OVERLAY_STYLE_INFO: Record<
  OverlayStyle,
  { label: string; description: string }
> = {
  [OverlayStyle.COMPACT_PILL]: {
    label: 'Compact Pill',
    description: 'Slim badge showing caller name and safety dot',
  },
  [OverlayStyle.RICH_CARD]: {
    label: 'Rich Card',
    description: 'Full caller name, line type, and safety meter',
  },
  [OverlayStyle.ALERT_BANNER]: {
    label: 'Full Alert Banner',
    description: 'High-contrast color header for instant visibility',
  },
};

export enum CallFilter {
  ALL = 'ALL',
  BLOCKED = 'BLOCKED',
  VERIFIED = 'VERIFIED',
  MISSED = 'MISSED',
}

export const CALL_FILTER_LABELS: Record<CallFilter, string> = {
  [CallFilter.ALL]: 'All',
  [CallFilter.BLOCKED]: 'Blocked',
  [CallFilter.VERIFIED]: 'Verified',
  [CallFilter.MISSED]: 'Missed',
};

export interface ScreeningCallResponseFlags {
  disallowCall: boolean;
  rejectCall: boolean;
  silenceCall: boolean;
  skipCallLog: boolean;
  skipNotification: boolean;
}

export function validateScreeningFlags(flags: ScreeningCallResponseFlags): ScreeningCallResponseFlags {
  if (!flags.disallowCall) {
    if (flags.rejectCall) {
      throw new Error('OS Invariant violated: rejectCall cannot be true when disallowCall is false');
    }
    if (flags.skipCallLog) {
      throw new Error('OS Invariant violated: skipCallLog cannot be true when disallowCall is false');
    }
    if (flags.skipNotification) {
      throw new Error('OS Invariant violated: skipNotification cannot be true when disallowCall is false');
    }
  } else if (flags.silenceCall) {
    throw new Error('OS Invariant violated: silenceCall cannot be true when disallowCall is true');
  }
  return flags;
}

export function formatFlagsSummary(flags: ScreeningCallResponseFlags): string {
  return `disallowCall=${flags.disallowCall}, rejectCall=${flags.rejectCall}, silenceCall=${flags.silenceCall}, skipCallLog=${flags.skipCallLog}, skipNotification=${flags.skipNotification}`;
}

export interface ScreeningDecision {
  normalizedNumber: string;
  disposition: CallDisposition;
  responseFlags: ScreeningCallResponseFlags;
  matchedRule: string;
  plainReason: string;
  riskScore: number;
  displayName: string;
  category: ThreatCategory;
  lineType: LineType;
  carrier: string;
  verificationStatus: CarrierVerificationStatus;
  latencyMs: number;
  showFloatingOverlay: boolean;
  triggerAsyncEnrichment: boolean;
  blockedExternalNetworkQuery: boolean;
}

export interface PhoneIntelligenceReport {
  normalizedNumber: string;
  displayNumber: string;
  callerName: string;
  riskScore: number;
  lineType: LineType;
  carrier: string;
  region: string;
  verificationStatus: CarrierVerificationStatus;
  category: ThreatCategory;
  communityReports: number;
  communityTags: string[];
  simSwapRisk: string;
  callForwardingRisk: string;
  smsPumpingRisk: string;
  isVerifiedBusiness: boolean;
  isFinancialInstitution: boolean;
  isWhitelisted: boolean;
  isBlacklisted: boolean;
  sourceLabel: string;
}

export interface LookupHistoryEntry {
  normalizedNumber: string;
  displayNumber: string;
  callerName: string;
  riskScore: number;
  category: ThreatCategory;
  verificationStatus: CarrierVerificationStatus;
  lookedUpAtMillis: number;
}

export interface UrlRiskFactor {
  title: string;
  detail: string;
  weight: number;
}

export interface UrlRiskAnalysis {
  inputText: string;
  extractedUrls: string[];
  extractedOtp: string | null;
  riskScore: number;
  severity: string;
  factors: UrlRiskFactor[];
  recommendedAction: string;
}

export interface DeltaUpdateResult {
  regionId: string;
  regionName: string;
  previousCount: number;
  additionsCount: number;
  deletionsCount: number;
  newCount: number;
  newVersion: string;
  updatedAtMillis: number;
}

export interface MyCallerCard {
  displayName: string;
  roleCompany: string;
  phoneNumber: string;
  statusNote: string;
  avatarUri: string | null;
  verifiedBadge: boolean;
}

export interface SimulationScenario {
  id: string;
  title: string;
  plainDescription: string;
  phoneNumber: string;
  verificationStatus: CarrierVerificationStatus;
  simSlot: number;
  isSmsAttack?: boolean;
  smsBody?: string;
  isRepeatTest?: boolean;
}

export interface SimulationTelemetry {
  scenarioTitle: string;
  plainOutcome: string;
  timestampMillis: number;
  phase1LatencyMs: number;
  compliantUnder500Ms: boolean;
  decision: ScreeningDecision | null;
  smsAnalysis: UrlRiskAnalysis | null;
  technicalLog: string;
  showOverlayPreview: boolean;
  showAfterCallReady: boolean;
}

export interface DaySafetyMetric {
  dayLabel: string;
  blockedCount: number;
  cautionCount: number;
  safeCount: number;
}

export interface GuardianBadge {
  id: string;
  title: string;
  description: string;
  requiredPoints: number;
  unlocked: boolean;
}

export interface PhoneIntelRecord {
  normalizedNumber: string;
  displayNumber: string;
  callerName: string;
  riskScore: number;
  lineType: LineType;
  carrier: string;
  region: string;
  verificationDefault: CarrierVerificationStatus;
  category: ThreatCategory;
  communityReports: number;
  communityTagsCsv: string;
  simSwapRisk: string;
  callForwardingRisk: string;
  smsPumpingRisk: string;
  isVerifiedBusiness: boolean;
  isFinancialInstitution: boolean;
  isWhitelisted: boolean;
  isBlacklisted: boolean;
  updatedAtMillis: number;
}

export interface CallLogRecord {
  id: number;
  normalizedNumber: string;
  displayNumber: string;
  callerName: string;
  disposition: CallDisposition;
  riskScore: number;
  category: ThreatCategory;
  lineType: LineType;
  carrier: string;
  verificationStatus: CarrierVerificationStatus;
  matchedRule: string;
  plainReason: string;
  responseFlagsSummary: string;
  screeningLatencyMs: number;
  simSlot: number;
  timestampMillis: number;
}

export interface BlockingRuleRecord {
  id: number;
  label: string;
  ruleType: RuleType;
  pattern: string;
  action: BlockAction;
  enabled: boolean;
  createdAtMillis: number;
}

export interface ContactRecord {
  id: number;
  displayName: string;
  normalizedNumber: string;
  displayNumber: string;
  roleOrLabel: string;
  avatarColorHex: string;
  avatarUri: string | null;
  isWhitelisted: boolean;
  isFavorite: boolean;
  notes: string;
}

export interface SmsMessageRecord {
  id: number;
  sender: string;
  body: string;
  category: SmsCategory;
  riskScore: number;
  extractedOtp: string | null;
  extractedUrl: string | null;
  riskSummary: string;
  timestampMillis: number;
}

export interface OfflineRegionRecord {
  regionId: string;
  regionName: string;
  coverageDescription: string;
  version: string;
  entryCount: number;
  sizeMb: number;
  lastSyncedMillis: number;
  isDownloaded: boolean;
}

export interface PrivacyAuditRecord {
  id: number;
  eventType: string;
  detail: string;
  leftDevice: boolean;
  timestampMillis: number;
}

export interface MissionProgressRecord {
  missionId: string;
  title: string;
  description: string;
  currentProgress: number;
  targetProgress: number;
  rewardPoints: number;
  completed: boolean;
}

export interface TelecomPermissionStatus {
  hasCallScreeningRole: boolean;
  isCallScreeningRoleAvailable: boolean;
  hasOverlayPermission: boolean;
  hasNotificationsPermission: boolean;
  hasContactsPermission: boolean;
  hasCallLogPermission: boolean;
  hasSmsPermission: boolean;
  hasPhoneStatePermission: boolean;
}

export function getReadinessScorePercent(status: TelecomPermissionStatus): number {
  let score = 20;
  if (status.hasCallScreeningRole) score += 30;
  if (status.hasContactsPermission) score += 15;
  if (status.hasCallLogPermission) score += 15;
  if (status.hasOverlayPermission) score += 10;
  if (status.hasNotificationsPermission) score += 10;
  return Math.min(score, 100);
}

export interface UserSettings {
  masterProtectionEnabled: boolean;
  protectionPreset: ProtectionPreset;
  zeroTelemetryMode: boolean;
  autoUpdateWifiOnly: boolean;
  blockHiddenNumbers: boolean;
  blockUnverifiedVoip: boolean;
  repeatedCallerBypassEnabled: boolean;
  repeatedCallerWindowMinutes: number;
  defaultBlockAction: BlockAction;
  themeMode: ThemeMode;
  useDynamicColor: boolean;
  overlayStyle: OverlayStyle;
  overlayVerticalPosition: number;
  pinLockEnabled: boolean;
  pinHash: string;
  biometricAllowed: boolean;
  myCallerCard: MyCallerCard;
  unlistedNumber: string;
  unlistedSubmitted: boolean;
  guardianPoints: number;
  urlsNeutralizedCount: number;
  onboardingCompleted: boolean;
  batterySaverMode: boolean;
  backgroundSyncIntervalMinutes: number;
}

export interface WeeklySafetySummary {
  callsChecked: number;
  scamsStopped: number;
  badLinksCaught: number;
  timeSavedMinutes: number;
  dailyBreakdown: DaySafetyMetric[];
}

export interface SnackbarEvent {
  id: number;
  message: string;
  undoLabel?: string;
  onUndo?: () => void;
}
