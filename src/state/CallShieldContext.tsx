import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { DefaultCarrierIntelligenceProvider } from '../data/carrierIntelligenceProvider';
import {
  createInitialUserSettings,
  hashPinSync,
  seedBlockingRules,
  seedCallLogs,
  seedContacts,
  seedMissions,
  seedOfflineRegions,
  seedPhoneIntelList,
  seedPrivacyAudits,
  seedSmsMessages,
  SIMULATION_SCENARIOS,
} from '../data/seedData';
import { CallScreeningDecisionEngine } from '../domain/callScreeningDecisionEngine';
import {
  BlockAction,
  BlockingRuleRecord,
  CALL_DISPOSITION_INFO,
  CallDisposition,
  CallFilter,
  CallLogRecord,
  CarrierVerificationStatus,
  ContactRecord,
  DaySafetyMetric,
  DeltaUpdateResult,
  formatFlagsSummary,
  GuardianBadge,
  LineType,
  LookupHistoryEntry,
  MissionProgressRecord,
  MyCallerCard,
  OfflineRegionRecord,
  OverlayStyle,
  PhoneIntelligenceReport,
  PhoneIntelRecord,
  PrivacyAuditRecord,
  PROTECTION_PRESET_INFO,
  ProtectionPreset,
  RULE_TYPE_LABELS,
  RuleType,
  ScreeningDecision,
  SimulationScenario,
  SimulationTelemetry,
  SMS_CATEGORY_LABELS,
  SmsCategory,
  SmsMessageRecord,
  SnackbarEvent,
  TelecomPermissionStatus,
  ThemeMode,
  THREAT_CATEGORY_LABELS,
  ThreatCategory,
  UrlRiskAnalysis,
  UserSettings,
  WeeklySafetySummary,
} from '../domain/models';
import {
  removeLookupHistoryEntry,
  syncLookupHistoryFromIntel,
  upsertLookupHistory,
} from '../domain/lookupHistory';
import { OfflineDeltaUpdater, SnapshotRecord } from '../domain/offlineDeltaUpdater';
import { PhoneNumberNormalizer } from '../domain/phoneNumberNormalizer';
import { ScamUrlAnalyzer } from '../domain/scamUrlAnalyzer';
import { SpamBloomFilter } from '../domain/spamBloomFilter';
import { AndroidTelecomBridge } from '../native/androidTelecomBridge';

const STORAGE_KEY = 'ntk_callshield_state_v1';

interface PersistedState {
  settings: UserSettings;
  phoneIntelList: PhoneIntelRecord[];
  callLogs: CallLogRecord[];
  blockingRules: BlockingRuleRecord[];
  contacts: ContactRecord[];
  smsMessages: SmsMessageRecord[];
  offlineRegions: OfflineRegionRecord[];
  privacyAudits: PrivacyAuditRecord[];
  missions: MissionProgressRecord[];
  lookupHistory: LookupHistoryEntry[];
  permissionStatus: TelecomPermissionStatus;
  usingDemoData: boolean;
}

export interface TestLabState {
  isRunning: boolean;
  activeTelemetry: SimulationTelemetry | null;
  history: SimulationTelemetry[];
  showLiveOverlayBanner: boolean;
  activePostCallDecision: ScreeningDecision | null;
}

function defaultPermissionStatus(): TelecomPermissionStatus {
  return {
    hasCallScreeningRole: false,
    isCallScreeningRoleAvailable: true,
    hasOverlayPermission: false,
    hasNotificationsPermission: false,
    hasContactsPermission: false,
    hasCallLogPermission: false,
    hasSmsPermission: false,
    hasPhoneStatePermission: false,
  };
}

function loadInitialPersistedState(): PersistedState {
  const now = Date.now();
  const fallback: PersistedState = {
    settings: createInitialUserSettings(),
    phoneIntelList: seedPhoneIntelList(now),
    callLogs: seedCallLogs(now),
    blockingRules: seedBlockingRules(now),
    contacts: seedContacts(),
    smsMessages: seedSmsMessages(now),
    offlineRegions: seedOfflineRegions(now),
    privacyAudits: seedPrivacyAudits(now),
    missions: seedMissions(),
    lookupHistory: [],
    permissionStatus: defaultPermissionStatus(),
    usingDemoData: true,
  };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (!parsed || !parsed.settings || !Array.isArray(parsed.phoneIntelList)) {
      return fallback;
    }
    return {
      settings: { ...fallback.settings, ...parsed.settings },
      phoneIntelList: parsed.phoneIntelList.length > 0 ? parsed.phoneIntelList : fallback.phoneIntelList,
      callLogs: Array.isArray(parsed.callLogs) ? parsed.callLogs : fallback.callLogs,
      blockingRules: Array.isArray(parsed.blockingRules) ? parsed.blockingRules : fallback.blockingRules,
      contacts: Array.isArray(parsed.contacts) ? parsed.contacts : fallback.contacts,
      smsMessages: Array.isArray(parsed.smsMessages) ? parsed.smsMessages : fallback.smsMessages,
      offlineRegions:
        Array.isArray(parsed.offlineRegions) && parsed.offlineRegions.length > 0
          ? parsed.offlineRegions
          : fallback.offlineRegions,
      privacyAudits: Array.isArray(parsed.privacyAudits) ? parsed.privacyAudits : fallback.privacyAudits,
      missions:
        Array.isArray(parsed.missions) && parsed.missions.length > 0 ? parsed.missions : fallback.missions,
      lookupHistory: Array.isArray(parsed.lookupHistory) ? parsed.lookupHistory : fallback.lookupHistory,
      permissionStatus: { ...fallback.permissionStatus, ...(parsed.permissionStatus ?? {}) },
      usingDemoData: typeof parsed.usingDemoData === 'boolean' ? parsed.usingDemoData : true,
    };
  } catch {
    return fallback;
  }
}

function maskNumber(normalized: string): string {
  if (normalized === 'PRIVATE' || normalized.length < 6) return normalized;
  return `${normalized.slice(0, 5)}••••${normalized.slice(-2)}`;
}

function numbersMatch(a: string | null | undefined, b: string | null | undefined): boolean {
  return PhoneNumberNormalizer.numbersMatch(a, b);
}

function buildSevenDayBreakdown(logs: CallLogRecord[]): DaySafetyMetric[] {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const result: DaySafetyMetric[] = [];
  const now = new Date();

  for (let offset = 6; offset >= 0; offset--) {
    const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    const dayLabel = days[target.getDay()];
    const dayStart = target.getTime();
    const dayEnd = dayStart + 86_400_000;

    const dayLogs = logs.filter((l) => l.timestampMillis >= dayStart && l.timestampMillis < dayEnd);
    result.push({
      dayLabel,
      blockedCount: dayLogs.filter((l) => l.disposition === CallDisposition.BLOCKED).length,
      cautionCount: dayLogs.filter(
        (l) => l.disposition === CallDisposition.SILENCED || l.disposition === CallDisposition.MISSED
      ).length,
      safeCount: dayLogs.filter(
        (l) => l.disposition === CallDisposition.ALLOWED || l.disposition === CallDisposition.BYPASSED_REPEAT
      ).length,
    });
  }
  return result;
}

interface CallShieldContextValue {
  settings: UserSettings;
  phoneIntelList: PhoneIntelRecord[];
  callLogs: CallLogRecord[];
  blockingRules: BlockingRuleRecord[];
  contacts: ContactRecord[];
  smsMessages: SmsMessageRecord[];
  offlineRegions: OfflineRegionRecord[];
  privacyAudits: PrivacyAuditRecord[];
  missions: MissionProgressRecord[];
  permissionStatus: TelecomPermissionStatus;
  weeklySummary: WeeklySafetySummary;
  guardianBadges: GuardianBadge[];
  duplicateGroups: Record<string, ContactRecord[]>;
  simulationScenarios: SimulationScenario[];

  selectedCallFilter: CallFilter;
  selectedSimFilter: number;
  selectedCallNumberFilter: string | null;
  isSyncingDeviceData: boolean;
  lookupQuery: string;
  lookupReport: PhoneIntelligenceReport | null;
  lookupHistory: LookupHistoryEntry[];
  isLookingUpNumber: boolean;
  lookupScanStage: number;
  urlScanInput: string;
  urlScanResult: UrlRiskAnalysis | null;
  selectedSmsCategory: SmsCategory | null;
  isVisualContactGrid: boolean;
  contactSearchQuery: string;
  exportedContactsJson: string | null;
  lastDeltaResult: DeltaUpdateResult | null;
  isAppUnlocked: boolean;
  pinError: string | null;
  snackbarEvent: SnackbarEvent | null;
  testLabState: TestLabState;
  reopenOnboarding: boolean;

  clearSnackbar: () => void;
  showMessage: (msg: string) => void;
  grantPermission: (key: keyof TelecomPermissionStatus) => void;
  grantAllPermissionsForBrowser: () => void;
  refreshPermissionsAndSyncDeviceData: (showToast?: boolean) => void;

  completeOnboarding: (preset: ProtectionPreset) => void;
  exploreDemoFirst: () => void;
  reopenSetupWizard: () => void;
  closeSetupWizard: () => void;

  verifyPin: (pin: string) => void;
  unlockWithBiometric: () => void;
  togglePinLock: (enabled: boolean, customPin?: string) => void;

  setMasterProtectionEnabled: (enabled: boolean) => void;
  setProtectionPreset: (preset: ProtectionPreset) => void;

  setCallFilter: (filter: CallFilter) => void;
  setSimFilter: (sim: number) => void;
  setCallNumberFilter: (rawNumber: string | null) => void;
  clearCallNumberFilter: () => void;

  blockNumberWithUndo: (number: string, name: string) => void;
  whitelistNumberWithUndo: (number: string, name: string) => void;
  removeFromSafeOrBlockListWithUndo: (entity: PhoneIntelRecord, wasWhitelist: boolean) => void;
  deleteCallLogWithUndo: (log: CallLogRecord) => void;
  reportNumberWithUndo: (
    rawNumber: string,
    callerName: string,
    category: ThreatCategory,
    blockLocally: boolean
  ) => void;

  setBlockHiddenNumbers: (enabled: boolean) => void;
  setBlockUnverifiedVoip: (enabled: boolean) => void;
  setRepeatedCallerBypass: (enabled: boolean, windowMinutes?: number) => void;
  setDefaultBlockAction: (action: BlockAction) => void;
  addBlockingRule: (label: string, ruleType: RuleType, pattern: string, action: BlockAction) => void;
  toggleBlockingRule: (rule: BlockingRuleRecord) => void;
  deleteBlockingRuleWithUndo: (rule: BlockingRuleRecord) => void;

  applyRegionalDeltaUpdate: (regionId: string) => void;
  setAutoUpdateWifiOnly: (enabled: boolean) => void;

  updateLookupQuery: (q: string) => void;
  runReverseLookup: (inputOverride?: string) => void;
  removeLookupHistoryItem: (normalizedNumber: string) => void;
  clearLookupHistory: () => void;
  updateUrlScanInput: (text: string) => void;
  runUrlPhishingScan: (inputOverride?: string) => void;
  setSmsCategoryFilter: (category: SmsCategory | null) => void;
  pasteAndIngestSms: (sender: string, body: string) => void;
  deleteSmsWithUndo: (sms: SmsMessageRecord) => void;

  toggleContactViewMode: () => void;
  updateContactSearch: (query: string) => void;
  saveContact: (displayName: string, rawNumber: string, roleOrLabel: string, whitelisted: boolean) => void;
  toggleContactWhitelist: (contact: ContactRecord) => void;
  mergeDuplicateGroup: (normalizedNumber: string) => void;
  mergeAllDuplicates: () => void;
  exportContactsBackup: () => void;
  restoreContactsBackup: (json: string) => void;
  updateMyCallerCard: (card: MyCallerCard) => void;

  setZeroTelemetryMode: (enabled: boolean) => void;
  setBatterySaverMode: (enabled: boolean) => void;
  submitUnlistingRequest: (rawNumber: string) => void;
  clearPrivacyAudits: () => void;
  clearDemoData: () => void;
  logAndScreenNumber: (rawNumber: string) => void;
  recordPdfExport: (rawNumber: string, callerName: string) => void;
  recordJsonReportExport: (rawNumber: string, callerName: string) => void;
  setThemeMode: (mode: ThemeMode) => void;
  setUseDynamicColor: (enabled: boolean) => void;
  updateOverlayConfig: (style?: OverlayStyle, verticalPosition?: number) => void;
  setBiometricAllowed: (allowed: boolean) => void;

  usingDemoData: boolean;
  lastBackgroundSyncMillis: number | null;

  runSimulationScenario: (scenario: SimulationScenario) => void;
  openPostCallSummary: () => void;
  dismissPostCallSummary: () => void;
}

const CallShieldContext = createContext<CallShieldContextValue | null>(null);

export const CallShieldProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [store, setStore] = useState<PersistedState>(() => loadInitialPersistedState());
  const storeRef = useRef(store);
  storeRef.current = store;

  const [selectedCallFilter, setSelectedCallFilter] = useState<CallFilter>(CallFilter.ALL);
  const [selectedSimFilter, setSelectedSimFilter] = useState<number>(0);
  const [selectedCallNumberFilter, setSelectedCallNumberFilter] = useState<string | null>(null);
  const [isSyncingDeviceData, setIsSyncingDeviceData] = useState(false);

  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupReport, setLookupReport] = useState<PhoneIntelligenceReport | null>(null);
  const [isLookingUpNumber, setIsLookingUpNumber] = useState(false);
  const [lookupScanStage, setLookupScanStage] = useState(0);
  const lookupTimersRef = useRef<number[]>([]);

  const [urlScanInput, setUrlScanInput] = useState('');
  const [urlScanResult, setUrlScanResult] = useState<UrlRiskAnalysis | null>(null);
  const [selectedSmsCategory, setSelectedSmsCategory] = useState<SmsCategory | null>(null);

  const [isVisualContactGrid, setIsVisualContactGrid] = useState(false);
  const [contactSearchQuery, setContactSearchQuery] = useState('');
  const [exportedContactsJson, setExportedContactsJson] = useState<string | null>(null);
  const [lastDeltaResult, setLastDeltaResult] = useState<DeltaUpdateResult | null>(null);

  const [isAppUnlocked, setIsAppUnlocked] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [snackbarEvent, setSnackbarEvent] = useState<SnackbarEvent | null>(null);
  const [reopenOnboarding, setReopenOnboarding] = useState(false);
  const [lastBackgroundSyncMillis, setLastBackgroundSyncMillis] = useState<number | null>(() => Date.now());

  const [testLabState, setTestLabState] = useState<TestLabState>({
    isRunning: false,
    activeTelemetry: null,
    history: [],
    showLiveOverlayBanner: false,
    activePostCallDecision: null,
  });

  const decisionEngine = useMemo(() => new CallScreeningDecisionEngine(), []);
  const bloomFilter = useMemo(() => {
    const bf = new SpamBloomFilter();
    const highRiskNumbers = store.phoneIntelList
      .filter((r) => !r.isWhitelisted && (r.isBlacklisted || r.riskScore >= 65))
      .map((r) => r.normalizedNumber);
    bf.rebuild(highRiskNumbers);
    return bf;
  }, [store.phoneIntelList]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore quota errors in private browsing
    }
  }, [store]);

  // Sync native Android OS permission state on startup when installed as an Android app
  useEffect(() => {
    if (!AndroidTelecomBridge.isNativeAndroid()) return;
    void AndroidTelecomBridge.getPermissionStatus().then((nativeStatus) => {
      if (!nativeStatus) return;
      setStore((prev) => ({
        ...prev,
        permissionStatus: { ...prev.permissionStatus, ...nativeStatus },
      }));
    });
  }, []);

  // Push active blocked numbers & master shield state into native Android SharedPreferences for CallScreeningService
  useEffect(() => {
    if (!AndroidTelecomBridge.isNativeAndroid()) return;
    const blockedNumbers = store.phoneIntelList
      .filter((r) => !r.isWhitelisted && (r.isBlacklisted || r.riskScore >= 75))
      .map((r) => r.normalizedNumber);
    void AndroidTelecomBridge.syncBlocklistToNative(
      blockedNumbers,
      store.settings.masterProtectionEnabled
    );
  }, [store.phoneIntelList, store.settings.masterProtectionEnabled]);

  // Apply Theme classes on <html>
  useEffect(() => {
    const root = document.documentElement;
    const mql = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const mode = store.settings.themeMode;
      const isDark =
        mode === ThemeMode.DARK ||
        mode === ThemeMode.AMOLED ||
        (mode === ThemeMode.SYSTEM && mql.matches);
      root.classList.toggle('dark', isDark);
      root.classList.toggle('amoled', mode === ThemeMode.AMOLED);
    };

    applyTheme();
    mql.addEventListener('change', applyTheme);
    return () => mql.removeEventListener('change', applyTheme);
  }, [store.settings.themeMode]);

  // Apply Battery Saver animation-suppression class & reduced background sync cadence
  useEffect(() => {
    document.documentElement.classList.toggle('battery-saver', store.settings.batterySaverMode);
  }, [store.settings.batterySaverMode]);

  useEffect(() => {
    const intervalMinutes = store.settings.batterySaverMode
      ? 60
      : Math.max(15, store.settings.backgroundSyncIntervalMinutes || 15);
    const intervalMs = intervalMinutes * 60_000;
    const id = window.setInterval(() => {
      setLastBackgroundSyncMillis(Date.now());
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [store.settings.batterySaverMode, store.settings.backgroundSyncIntervalMinutes]);

  const showMessage = useCallback((message: string, undoLabel?: string, onUndo?: () => void) => {
    setSnackbarEvent({
      id: Date.now() + Math.floor(Math.random() * 10000),
      message,
      undoLabel,
      onUndo,
    });
  }, []);

  const clearSnackbar = useCallback(() => setSnackbarEvent(null), []);

  const appendAudit = (
    audits: PrivacyAuditRecord[],
    eventType: string,
    detail: string,
    leftDevice: boolean
  ): PrivacyAuditRecord[] => {
    const nextId = (audits[0]?.id ?? audits.length) + Date.now() % 10000 + 1;
    const entry: PrivacyAuditRecord = {
      id: nextId,
      eventType,
      detail,
      leftDevice,
      timestampMillis: Date.now(),
    };
    return [entry, ...audits].slice(0, 60);
  };

  const progressMission = (
    missions: MissionProgressRecord[],
    settings: UserSettings,
    missionId: string,
    step = 1
  ): { missions: MissionProgressRecord[]; settings: UserSettings } => {
    let addedPoints = 0;
    const nextMissions = missions.map((m) => {
      if (m.missionId !== missionId || m.completed) return m;
      const updated = Math.min(m.currentProgress + step, m.targetProgress);
      const completed = updated >= m.targetProgress;
      addedPoints = completed ? m.rewardPoints : 15;
      return { ...m, currentProgress: updated, completed };
    });
    return {
      missions: nextMissions,
      settings: addedPoints > 0 ? { ...settings, guardianPoints: settings.guardianPoints + addedPoints } : settings,
    };
  };

  const buildReverseLookupReport = useCallback(
    (rawInput: string, current: PersistedState): { report: PhoneIntelligenceReport; audit?: PrivacyAuditRecord } => {
      const normalized = PhoneNumberNormalizer.normalize(rawInput);
      const display = PhoneNumberNormalizer.formatForDisplay(normalized);
      const localContact = current.contacts.find((c) => numbersMatch(c.normalizedNumber, normalized));
      const entity = current.phoneIntelList.find((p) => p.normalizedNumber === normalized);

      if (entity) {
        return {
          report: {
            normalizedNumber: entity.normalizedNumber,
            displayNumber: entity.displayNumber,
            callerName: localContact?.displayName ?? entity.callerName,
            riskScore: localContact?.isWhitelisted || entity.isWhitelisted ? 0 : entity.riskScore,
            lineType: entity.lineType,
            carrier: entity.carrier,
            region: entity.region,
            verificationStatus: entity.verificationDefault,
            category: entity.category,
            communityReports: entity.communityReports,
            communityTags: entity.communityTagsCsv
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean),
            simSwapRisk: entity.simSwapRisk,
            callForwardingRisk: entity.callForwardingRisk,
            smsPumpingRisk: entity.smsPumpingRisk,
            isVerifiedBusiness: entity.isVerifiedBusiness,
            isFinancialInstitution: entity.isFinancialInstitution,
            isWhitelisted: entity.isWhitelisted || Boolean(localContact?.isWhitelisted),
            isBlacklisted: entity.isBlacklisted,
            sourceLabel: 'Offline Protection Database',
          },
          audit: {
            id: Date.now(),
            eventType: 'NUMBER LOOKUP',
            detail: `Checked ${maskNumber(normalized)} using your offline protection database.`,
            leftDevice: false,
            timestampMillis: Date.now(),
          },
        };
      }

      if (localContact) {
        return {
          report: {
            normalizedNumber: normalized,
            displayNumber: display,
            callerName: localContact.displayName,
            riskScore: 0,
            lineType: LineType.MOBILE,
            carrier: 'Your Contacts',
            region: 'On Your Phone',
            verificationStatus: CarrierVerificationStatus.VERIFIED,
            category: ThreatCategory.PERSONAL,
            communityReports: 0,
            communityTags: ['Saved Contact', 'Safe List'],
            simSwapRisk: 'Low',
            callForwardingRisk: 'None',
            smsPumpingRisk: 'Low',
            isVerifiedBusiness: false,
            isFinancialInstitution: false,
            isWhitelisted: localContact.isWhitelisted,
            isBlacklisted: false,
            sourceLabel: 'On-Device Contacts',
          },
        };
      }

      const remote = DefaultCarrierIntelligenceProvider.enrich(normalized, current.settings.zeroTelemetryMode);
      if (remote) {
        return {
          report: {
            normalizedNumber: normalized,
            displayNumber: display,
            callerName: remote.callerName,
            riskScore: remote.riskScore,
            lineType: remote.lineType,
            carrier: remote.carrier,
            region: PhoneNumberNormalizer.extractCountryCode(normalized) || 'Unknown',
            verificationStatus: remote.verificationStatus,
            category: remote.category,
            communityReports: 0,
            communityTags: ['Smart Cloud', remote.lineType],
            simSwapRisk: remote.simSwapRisk,
            callForwardingRisk: remote.callForwardingRisk,
            smsPumpingRisk: remote.smsPumpingRisk,
            isVerifiedBusiness: false,
            isFinancialInstitution: false,
            isWhitelisted: false,
            isBlacklisted: false,
            sourceLabel: remote.providerName,
          },
          audit: {
            id: Date.now(),
            eventType: 'SMART CLOUD LOOKUP',
            detail: `Checked ${maskNumber(normalized)} via ${remote.providerName}.`,
            leftDevice: true,
            timestampMillis: Date.now(),
          },
        };
      }

      const area = PhoneNumberNormalizer.extractUsAreaCode(normalized);
      const isTollFree = ['800', '888', '877', '866', '855', '844'].includes(area);
      return {
        report: {
          normalizedNumber: normalized,
          displayNumber: display,
          callerName: 'Unlisted Caller',
          riskScore: 24,
          lineType: isTollFree ? LineType.TOLL_FREE : LineType.UNKNOWN,
          carrier: 'Unknown (Works Without Internet)',
          region: PhoneNumberNormalizer.extractCountryCode(normalized) || 'International',
          verificationStatus: CarrierVerificationStatus.UNVERIFIED,
          category: ThreatCategory.UNKNOWN,
          communityReports: 0,
          communityTags: ['No Local Reports', 'Private Offline'],
          simSwapRisk: 'Not Checked Offline',
          callForwardingRisk: 'Not Checked Offline',
          smsPumpingRisk: 'Low',
          isVerifiedBusiness: false,
          isFinancialInstitution: false,
          isWhitelisted: false,
          isBlacklisted: false,
          sourceLabel: 'On-Device Check (Offline Mode)',
        },
        audit: {
          id: Date.now(),
          eventType: 'OFFLINE LOOKUP',
          detail: `No local spam reports for ${maskNumber(normalized)}. Private Offline Mode blocked cloud query.`,
          leftDevice: false,
          timestampMillis: Date.now(),
        },
      };
    },
    []
  );

  // Computed properties
  const weeklySummary: WeeklySafetySummary = useMemo(() => {
    const blocked = store.callLogs.filter((l) => l.disposition === CallDisposition.BLOCKED).length;
    const silenced = store.callLogs.filter((l) => l.disposition === CallDisposition.SILENCED).length;
    return {
      callsChecked: store.callLogs.length,
      scamsStopped: blocked,
      badLinksCaught: store.settings.urlsNeutralizedCount,
      timeSavedMinutes: blocked * 3 + silenced * 2,
      dailyBreakdown: buildSevenDayBreakdown(store.callLogs),
    };
  }, [store.callLogs, store.settings.urlsNeutralizedCount]);

  const guardianBadges: GuardianBadge[] = useMemo(() => {
    const pts = store.settings.guardianPoints;
    return [
      { id: 'b1', title: 'Calm Watcher', description: 'Reach 100 Guardian Points', requiredPoints: 100, unlocked: pts >= 100 },
      { id: 'b2', title: 'Scam Stopper', description: 'Reach 250 Guardian Points', requiredPoints: 250, unlocked: pts >= 250 },
      { id: 'b3', title: 'Trusted Sentinel', description: 'Reach 450 Guardian Points', requiredPoints: 450, unlocked: pts >= 450 },
      { id: 'b4', title: 'Shield Champion', description: 'Reach 700 Guardian Points', requiredPoints: 700, unlocked: pts >= 700 },
    ];
  }, [store.settings.guardianPoints]);

  const duplicateGroups: Record<string, ContactRecord[]> = useMemo(() => {
    const map: Record<string, ContactRecord[]> = {};
    for (const c of store.contacts) {
      if (!map[c.normalizedNumber]) map[c.normalizedNumber] = [];
      map[c.normalizedNumber].push(c);
    }
    const dups: Record<string, ContactRecord[]> = {};
    for (const [k, list] of Object.entries(map)) {
      if (list.length > 1) dups[k] = list;
    }
    return dups;
  }, [store.contacts]);

  // Permissions & Sync
  const grantPermission = useCallback(
    (key: keyof TelecomPermissionStatus) => {
      if (AndroidTelecomBridge.isNativeAndroid()) {
        void AndroidTelecomBridge.requestPermission(key).then((granted) => {
          if (granted === null) {
            setStore((prev) => ({
              ...prev,
              permissionStatus: { ...prev.permissionStatus, [key]: true },
            }));
            return;
          }
          setStore((prev) => ({
            ...prev,
            permissionStatus: { ...prev.permissionStatus, [key]: granted },
          }));
          showMessage(
            granted
              ? 'Android permission granted'
              : 'Enable this permission in Android Settings to activate screening'
          );
        });
        return;
      }

      setStore((prev) => ({
        ...prev,
        permissionStatus: { ...prev.permissionStatus, [key]: true },
      }));
      showMessage('Permission enabled for this browser profile');
    },
    [showMessage]
  );

  const grantAllPermissionsForBrowser = useCallback(() => {
    setStore((prev) => ({
      ...prev,
      permissionStatus: {
        hasCallScreeningRole: true,
        isCallScreeningRoleAvailable: true,
        hasOverlayPermission: true,
        hasNotificationsPermission: true,
        hasContactsPermission: true,
        hasCallLogPermission: true,
        hasSmsPermission: true,
        hasPhoneStatePermission: true,
      },
    }));
    showMessage('All local protection permissions enabled');
  }, [showMessage]);

  const refreshPermissionsAndSyncDeviceData = useCallback(
    (showToast = false) => {
      setIsSyncingDeviceData(true);
      window.setTimeout(() => {
        setIsSyncingDeviceData(false);
        if (showToast) {
          const cur = storeRef.current;
          showMessage(
            `Synced ${cur.contacts.length} contacts · ${cur.callLogs.length} calls · ${cur.smsMessages.length} messages`
          );
        }
      }, 220);
    },
    [showMessage]
  );

  // Onboarding
  const completeOnboarding = useCallback(
    (preset: ProtectionPreset) => {
      setStore((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          protectionPreset: preset,
          masterProtectionEnabled: true,
          onboardingCompleted: true,
        },
      }));
      setReopenOnboarding(false);
      showMessage(`NTK CallShield is ready (${PROTECTION_PRESET_INFO[preset].title})`);
    },
    [showMessage]
  );

  const exploreDemoFirst = useCallback(() => {
    setStore((prev) => ({
      ...prev,
      settings: { ...prev.settings, onboardingCompleted: true },
    }));
    setReopenOnboarding(false);
  }, []);

  const reopenSetupWizard = useCallback(() => setReopenOnboarding(true), []);
  const closeSetupWizard = useCallback(() => setReopenOnboarding(false), []);

  // PIN Lock
  const verifyPin = useCallback((pin: string) => {
    if (hashPinSync(pin) === storeRef.current.settings.pinHash) {
      setIsAppUnlocked(true);
      setPinError(null);
    } else {
      setPinError('Incorrect 4-digit PIN. Please try again.');
    }
  }, []);

  const unlockWithBiometric = useCallback(() => {
    setIsAppUnlocked(true);
    setPinError(null);
  }, []);

  const togglePinLock = useCallback(
    (enabled: boolean, customPin?: string) => {
      setStore((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          pinLockEnabled: enabled,
          pinHash: customPin ? hashPinSync(customPin) : prev.settings.pinHash,
        },
      }));
      if (enabled) {
        setIsAppUnlocked(true);
        showMessage(customPin ? 'PIN updated & App Lock turned on' : 'App Lock turned on (PIN: 1234)');
      } else {
        showMessage('App Lock turned off');
      }
    },
    [showMessage]
  );

  // Master Shield & Presets
  const setMasterProtectionEnabled = useCallback(
    (enabled: boolean) => {
      setStore((prev) => ({
        ...prev,
        settings: { ...prev.settings, masterProtectionEnabled: enabled },
      }));
      showMessage(enabled ? 'NTK CallShield is active' : 'Protection paused');
    },
    [showMessage]
  );

  const setProtectionPreset = useCallback(
    (preset: ProtectionPreset) => {
      setStore((prev) => ({
        ...prev,
        settings: { ...prev.settings, protectionPreset: preset },
      }));
      showMessage(`Protection set to ${PROTECTION_PRESET_INFO[preset].title}`);
    },
    [showMessage]
  );

  // Call Filters & Number Actions
  const setCallNumberFilter = useCallback((rawNumber: string | null) => {
    if (!rawNumber) {
      setSelectedCallNumberFilter(null);
      return;
    }
    const normalized = PhoneNumberNormalizer.isHiddenOrPrivate(rawNumber)
      ? 'PRIVATE'
      : PhoneNumberNormalizer.normalize(rawNumber);
    if (!normalized) {
      setSelectedCallNumberFilter(null);
      return;
    }
    setSelectedCallNumberFilter(normalized);
    setSelectedCallFilter(CallFilter.ALL);
    setSelectedSimFilter(0);
  }, []);

  const clearCallNumberFilter = useCallback(() => setSelectedCallNumberFilter(null), []);

  const restoreIntelSnapshot = useCallback(
    (normalized: string, previous: PhoneIntelRecord | undefined) => {
      setStore((prev) => {
        const nextList = previous
          ? prev.phoneIntelList.some((i) => i.normalizedNumber === normalized)
            ? prev.phoneIntelList.map((i) => (i.normalizedNumber === normalized ? previous : i))
            : [previous, ...prev.phoneIntelList]
          : prev.phoneIntelList.filter((i) => i.normalizedNumber !== normalized);
        const nextContacts = previous
          ? prev.contacts.map((c) =>
              numbersMatch(c.normalizedNumber, normalized)
                ? { ...c, isWhitelisted: previous.isWhitelisted }
                : c
            )
          : prev.contacts;
        const nextLookupHistory = previous
          ? syncLookupHistoryFromIntel(prev.lookupHistory, normalized, {
              callerName: previous.callerName,
              riskScore: previous.isWhitelisted ? 0 : previous.riskScore,
              category: previous.category,
            })
          : prev.lookupHistory;
        const nextState = {
          ...prev,
          phoneIntelList: nextList,
          contacts: nextContacts,
          lookupHistory: nextLookupHistory,
        };
        if (lookupQuery && PhoneNumberNormalizer.normalize(lookupQuery) === normalized) {
          setLookupReport(buildReverseLookupReport(normalized, nextState).report);
        }
        return nextState;
      });
    },
    [buildReverseLookupReport, lookupQuery]
  );

  const blockNumberWithUndo = useCallback(
    (number: string, name: string) => {
      const normalized = PhoneNumberNormalizer.normalize(number);
      if (!normalized) return;
      const previous = storeRef.current.phoneIntelList.find((i) => i.normalizedNumber === normalized);

      setStore((prev) => {
        const existing = prev.phoneIntelList.find((i) => i.normalizedNumber === normalized);
        const updatedRecord: PhoneIntelRecord = existing
          ? {
              ...existing,
              isBlacklisted: true,
              isWhitelisted: false,
              riskScore: Math.max(existing.riskScore, 95),
            }
          : {
              normalizedNumber: normalized,
              displayNumber: PhoneNumberNormalizer.formatForDisplay(normalized),
              callerName: name.trim() || 'Blocked Number',
              riskScore: 96,
              lineType: LineType.UNKNOWN,
              carrier: 'Personal Block List',
              region: 'Local',
              verificationDefault: CarrierVerificationStatus.UNVERIFIED,
              category: ThreatCategory.ROBOCALL,
              communityReports: 1,
              communityTagsCsv: 'Blocked',
              simSwapRisk: 'Unknown',
              callForwardingRisk: 'Unknown',
              smsPumpingRisk: 'Low',
              isVerifiedBusiness: false,
              isFinancialInstitution: false,
              isWhitelisted: false,
              isBlacklisted: true,
              updatedAtMillis: Date.now(),
            };
        const nextList = existing
          ? prev.phoneIntelList.map((i) => (i.normalizedNumber === normalized ? updatedRecord : i))
          : [updatedRecord, ...prev.phoneIntelList];
        const nextContacts = prev.contacts.map((c) =>
          numbersMatch(c.normalizedNumber, normalized) ? { ...c, isWhitelisted: false } : c
        );
        const nextLookupHistory = syncLookupHistoryFromIntel(prev.lookupHistory, normalized, {
          callerName: updatedRecord.callerName,
          riskScore: updatedRecord.riskScore,
          category: updatedRecord.category,
        });
        const nextState = {
          ...prev,
          phoneIntelList: nextList,
          contacts: nextContacts,
          lookupHistory: nextLookupHistory,
        };
        setLookupReport((cur) =>
          cur?.normalizedNumber === normalized ? buildReverseLookupReport(normalized, nextState).report : cur
        );
        return nextState;
      });

      showMessage(`Blocked ${PhoneNumberNormalizer.formatForDisplay(normalized)}`, 'Undo', () =>
        restoreIntelSnapshot(normalized, previous)
      );
    },
    [buildReverseLookupReport, restoreIntelSnapshot, showMessage]
  );

  const whitelistNumberWithUndo = useCallback(
    (number: string, name: string) => {
      const normalized = PhoneNumberNormalizer.normalize(number);
      if (!normalized) return;
      const previous = storeRef.current.phoneIntelList.find((i) => i.normalizedNumber === normalized);

      setStore((prev) => {
        const existing = prev.phoneIntelList.find((i) => i.normalizedNumber === normalized);
        const updatedRecord: PhoneIntelRecord = existing
          ? {
              ...existing,
              isWhitelisted: true,
              isBlacklisted: false,
              riskScore: 0,
            }
          : {
              normalizedNumber: normalized,
              displayNumber: PhoneNumberNormalizer.formatForDisplay(normalized),
              callerName: name.trim() || 'Trusted Caller',
              riskScore: 0,
              lineType: LineType.MOBILE,
              carrier: 'On-Device Safe List',
              region: 'On Your Phone',
              verificationDefault: CarrierVerificationStatus.VERIFIED,
              category: ThreatCategory.PERSONAL,
              communityReports: 0,
              communityTagsCsv: 'Safe List',
              simSwapRisk: 'Low',
              callForwardingRisk: 'None',
              smsPumpingRisk: 'Low',
              isVerifiedBusiness: false,
              isFinancialInstitution: false,
              isWhitelisted: true,
              isBlacklisted: false,
              updatedAtMillis: Date.now(),
            };
        const nextList = existing
          ? prev.phoneIntelList.map((i) => (i.normalizedNumber === normalized ? updatedRecord : i))
          : [updatedRecord, ...prev.phoneIntelList];
        const nextContacts = prev.contacts.map((c) =>
          numbersMatch(c.normalizedNumber, normalized) ? { ...c, isWhitelisted: true } : c
        );
        const nextLookupHistory = syncLookupHistoryFromIntel(prev.lookupHistory, normalized, {
          callerName: updatedRecord.callerName,
          riskScore: 0,
          category: updatedRecord.category,
        });
        const nextState = {
          ...prev,
          phoneIntelList: nextList,
          contacts: nextContacts,
          lookupHistory: nextLookupHistory,
        };
        setLookupReport((cur) =>
          cur?.normalizedNumber === normalized ? buildReverseLookupReport(normalized, nextState).report : cur
        );
        return nextState;
      });

      showMessage(`Added ${PhoneNumberNormalizer.formatForDisplay(normalized)} to Safe List`, 'Undo', () =>
        restoreIntelSnapshot(normalized, previous)
      );
    },
    [buildReverseLookupReport, restoreIntelSnapshot, showMessage]
  );

  const removeFromSafeOrBlockListWithUndo = useCallback(
    (entity: PhoneIntelRecord, wasWhitelist: boolean) => {
      const previous = entity;
      setStore((prev) => {
        const nextList = prev.phoneIntelList.map((i) =>
          i.normalizedNumber === entity.normalizedNumber
            ? {
                ...i,
                isWhitelisted: wasWhitelist ? false : i.isWhitelisted,
                isBlacklisted: wasWhitelist ? i.isBlacklisted : false,
              }
            : i
        );
        return { ...prev, phoneIntelList: nextList };
      });
      showMessage(`Removed ${entity.callerName}`, 'Undo', () =>
        restoreIntelSnapshot(entity.normalizedNumber, previous)
      );
    },
    [restoreIntelSnapshot, showMessage]
  );

  const deleteCallLogWithUndo = useCallback(
    (log: CallLogRecord) => {
      setStore((prev) => ({
        ...prev,
        callLogs: prev.callLogs.filter((l) => l.id !== log.id),
      }));
      showMessage('Removed call from history', 'Undo', () => {
        setStore((prev) => ({
          ...prev,
          callLogs: [log, ...prev.callLogs].sort((a, b) => b.timestampMillis - a.timestampMillis),
        }));
      });
    },
    [showMessage]
  );

  const reportNumberWithUndo = useCallback(
    (rawNumber: string, callerName: string, category: ThreatCategory, blockLocally: boolean) => {
      const normalized = PhoneNumberNormalizer.normalize(rawNumber);
      if (!normalized) return;
      const previous = storeRef.current.phoneIntelList.find((i) => i.normalizedNumber === normalized);
      const isSafe =
        category === ThreatCategory.VERIFIED_BUSINESS ||
        category === ThreatCategory.VERIFIED_BANK ||
        category === ThreatCategory.PERSONAL;

      setStore((prev) => {
        const existing = prev.phoneIntelList.find((i) => i.normalizedNumber === normalized);
        const newRisk = isSafe ? 5 : Math.max(existing?.riskScore ?? 0, 88);
        const tags = Array.from(
          new Set([
            ...(existing?.communityTagsCsv
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean) ?? []),
            THREAT_CATEGORY_LABELS[category],
          ])
        ).join(',');

        const updated: PhoneIntelRecord = {
          normalizedNumber: normalized,
          displayNumber: PhoneNumberNormalizer.formatForDisplay(normalized),
          callerName: callerName.trim() || existing?.callerName || THREAT_CATEGORY_LABELS[category],
          riskScore: newRisk,
          lineType: existing?.lineType ?? LineType.VOIP,
          carrier: existing?.carrier ?? 'Community Reported',
          region: existing?.region ?? 'User Reported',
          verificationDefault:
            existing?.verificationDefault ??
            (isSafe ? CarrierVerificationStatus.VERIFIED : CarrierVerificationStatus.UNVERIFIED),
          category,
          communityReports: (existing?.communityReports ?? 0) + 1,
          communityTagsCsv: tags,
          simSwapRisk: existing?.simSwapRisk ?? (isSafe ? 'Low' : 'Moderate'),
          callForwardingRisk: existing?.callForwardingRisk ?? 'Unknown',
          smsPumpingRisk: existing?.smsPumpingRisk ?? 'Low',
          isVerifiedBusiness: isSafe,
          isFinancialInstitution: existing?.isFinancialInstitution ?? category === ThreatCategory.VERIFIED_BANK,
          isBlacklisted: isSafe ? false : blockLocally,
          isWhitelisted: isSafe,
          updatedAtMillis: Date.now(),
        };

        const nextList = existing
          ? prev.phoneIntelList.map((i) => (i.normalizedNumber === normalized ? updated : i))
          : [updated, ...prev.phoneIntelList];
        const nextCallLogs = prev.callLogs.map((l) =>
          numbersMatch(l.normalizedNumber, normalized)
            ? {
                ...l,
                callerName: updated.callerName,
                category,
                riskScore: newRisk,
                disposition: !isSafe && blockLocally ? CallDisposition.BLOCKED : l.disposition,
                plainReason:
                  !isSafe && blockLocally
                    ? `Reported as ${THREAT_CATEGORY_LABELS[category]} and saved to local blocklist.`
                    : `Reported as ${THREAT_CATEGORY_LABELS[category]}.`,
              }
            : l
        );
        const nextAudits = appendAudit(
          prev.privacyAudits,
          'REPORTED NUMBER',
          `Categorized ${maskNumber(normalized)} as ${THREAT_CATEGORY_LABELS[category]}${
            !isSafe && blockLocally ? ' (saved to local blocklist)' : ''
          }.`,
          false
        );
        const progressed = progressMission(prev.missions, prev.settings, 'mission_report_spam');
        const nextLookupHistory = syncLookupHistoryFromIntel(prev.lookupHistory, normalized, {
          callerName: updated.callerName,
          riskScore: newRisk,
          category,
        });
        const nextState: PersistedState = {
          ...prev,
          phoneIntelList: nextList,
          callLogs: nextCallLogs,
          privacyAudits: nextAudits,
          missions: progressed.missions,
          settings: progressed.settings,
          lookupHistory: nextLookupHistory,
        };
        setLookupReport((cur) =>
          cur?.normalizedNumber === normalized ? buildReverseLookupReport(normalized, nextState).report : cur
        );
        return nextState;
      });

      showMessage(
        !isSafe && blockLocally
          ? `Reported as ${THREAT_CATEGORY_LABELS[category]} & saved to blocklist`
          : `Reported as ${THREAT_CATEGORY_LABELS[category]}`,
        'Undo',
        () => restoreIntelSnapshot(normalized, previous)
      );
    },
    [buildReverseLookupReport, restoreIntelSnapshot, showMessage]
  );

  // Rules & Guards
  const setBlockHiddenNumbers = useCallback((enabled: boolean) => {
    setStore((prev) => ({ ...prev, settings: { ...prev.settings, blockHiddenNumbers: enabled } }));
  }, []);

  const setBlockUnverifiedVoip = useCallback((enabled: boolean) => {
    setStore((prev) => ({ ...prev, settings: { ...prev.settings, blockUnverifiedVoip: enabled } }));
  }, []);

  const setRepeatedCallerBypass = useCallback((enabled: boolean, windowMinutes?: number) => {
    setStore((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        repeatedCallerBypassEnabled: enabled,
        repeatedCallerWindowMinutes: windowMinutes ?? prev.settings.repeatedCallerWindowMinutes,
      },
    }));
  }, []);

  const setDefaultBlockAction = useCallback((action: BlockAction) => {
    setStore((prev) => ({ ...prev, settings: { ...prev.settings, defaultBlockAction: action } }));
  }, []);

  const addBlockingRule = useCallback(
    (label: string, ruleType: RuleType, pattern: string, action: BlockAction) => {
      if (!pattern.trim() && ruleType !== RuleType.HIDDEN_PRIVATE && ruleType !== RuleType.UNVERIFIED_VOIP) {
        showMessage('Please enter a country code, area code, or number pattern');
        return;
      }
      const effectivePattern =
        ruleType === RuleType.HIDDEN_PRIVATE
          ? 'PRIVATE'
          : ruleType === RuleType.UNVERIFIED_VOIP
          ? 'VOIP-UNVERIFIED'
          : pattern.trim();
      const ruleName = label.trim() || `${RULE_TYPE_LABELS[ruleType]} Rule`;
      const newRule: BlockingRuleRecord = {
        id: Date.now(),
        label: ruleName,
        ruleType,
        pattern: effectivePattern,
        action,
        enabled: true,
        createdAtMillis: Date.now(),
      };
      setStore((prev) => ({
        ...prev,
        blockingRules: [newRule, ...prev.blockingRules],
      }));
      showMessage(`Added rule: ${label.trim() || effectivePattern}`);
    },
    [showMessage]
  );

  const toggleBlockingRule = useCallback((rule: BlockingRuleRecord) => {
    setStore((prev) => ({
      ...prev,
      blockingRules: prev.blockingRules.map((r) => (r.id === rule.id ? { ...r, enabled: !r.enabled } : r)),
    }));
  }, []);

  const deleteBlockingRuleWithUndo = useCallback(
    (rule: BlockingRuleRecord) => {
      setStore((prev) => ({
        ...prev,
        blockingRules: prev.blockingRules.filter((r) => r.id !== rule.id),
      }));
      showMessage(`Deleted rule '${rule.label}'`, 'Undo', () => {
        setStore((prev) => ({ ...prev, blockingRules: [rule, ...prev.blockingRules] }));
      });
    },
    [showMessage]
  );

  // Offline DB
  const applyRegionalDeltaUpdate = useCallback(
    (regionId: string) => {
      const current = storeRef.current;
      const region = current.offlineRegions.find((r) => r.regionId === regionId);
      if (!region) return;

      const currentMap = new Map<string, SnapshotRecord>();
      for (const item of current.phoneIntelList) {
        if (item.region.toLowerCase() === region.regionName.toLowerCase()) {
          currentMap.set(item.normalizedNumber, {
            normalizedNumber: item.normalizedNumber,
            callerName: item.callerName,
            riskScore: item.riskScore,
            category: item.category,
            lineType: item.lineType,
            carrier: item.carrier,
            region: item.region,
          });
        }
      }

      const pack = OfflineDeltaUpdater.buildRegionalDeltaPack(regionId, region.version);
      const applied = OfflineDeltaUpdater.applyDelta(currentMap, pack);

      const newEntryCount = Math.max(
        1,
        region.entryCount + applied.result.additionsCount - applied.result.deletionsCount
      );
      const result: DeltaUpdateResult = {
        ...applied.result,
        previousCount: region.entryCount,
        newCount: newEntryCount,
      };
      setLastDeltaResult(result);

      setStore((prev) => {
        const deletions = new Set(pack.deletions.map((d) => PhoneNumberNormalizer.normalize(d)));
        let nextList = prev.phoneIntelList.filter((i) => !deletions.has(i.normalizedNumber));
        for (const added of pack.additions) {
          const norm = PhoneNumberNormalizer.normalize(added.normalizedNumber);
          const rec: PhoneIntelRecord = {
            normalizedNumber: norm,
            displayNumber: PhoneNumberNormalizer.formatForDisplay(norm),
            callerName: added.callerName,
            riskScore: added.riskScore,
            lineType: added.lineType,
            carrier: added.carrier,
            region: added.region,
            verificationDefault: CarrierVerificationStatus.SPOOF_WARNING,
            category: added.category,
            communityReports: 950,
            communityTagsCsv: `Offline Update,${THREAT_CATEGORY_LABELS[added.category]}`,
            simSwapRisk: 'Elevated',
            callForwardingRisk: 'Active Forwarding',
            smsPumpingRisk: 'Moderate',
            isVerifiedBusiness: false,
            isFinancialInstitution: false,
            isWhitelisted: false,
            isBlacklisted: false,
            updatedAtMillis: Date.now(),
          };
          const idx = nextList.findIndex((i) => i.normalizedNumber === norm);
          if (idx >= 0) nextList[idx] = rec;
          else nextList = [rec, ...nextList];
        }

        const nextRegions = prev.offlineRegions.map((r) =>
          r.regionId === regionId
            ? {
                ...r,
                version: result.newVersion,
                entryCount: newEntryCount,
                lastSyncedMillis: result.updatedAtMillis,
                isDownloaded: true,
              }
            : r
        );
        const nextAudits = appendAudit(
          prev.privacyAudits,
          'OFFLINE SHIELD UPDATE',
          `${region.regionName} updated to v${result.newVersion} (+${result.additionsCount} added, -${result.deletionsCount} removed).`,
          false
        );
        const progressed = progressMission(prev.missions, prev.settings, 'mission_delta_sync');
        return {
          ...prev,
          phoneIntelList: nextList,
          offlineRegions: nextRegions,
          privacyAudits: nextAudits,
          missions: progressed.missions,
          settings: progressed.settings,
        };
      });

      showMessage(
        `${result.regionName} updated (+${result.additionsCount} added, -${result.deletionsCount} removed)`
      );
    },
    [showMessage]
  );

  const setAutoUpdateWifiOnly = useCallback((enabled: boolean) => {
    setStore((prev) => ({ ...prev, settings: { ...prev.settings, autoUpdateWifiOnly: enabled } }));
  }, []);

  // Check Hub
  const runReverseLookup = useCallback(
    (inputOverride?: string) => {
      const target = (inputOverride ?? lookupQuery).trim();
      if (!target) return;
      lookupTimersRef.current.forEach((id) => window.clearTimeout(id));
      lookupTimersRef.current = [];
      setLookupQuery(target);
      setIsLookingUpNumber(true);
      setLookupScanStage(0);

      const batterySaver = storeRef.current.settings.batterySaverMode;
      const t1 = window.setTimeout(() => setLookupScanStage(1), batterySaver ? 40 : 220);
      const t2 = window.setTimeout(() => setLookupScanStage(2), batterySaver ? 80 : 460);
      const t3 = window.setTimeout(() => {
        const { report, audit } = buildReverseLookupReport(target, storeRef.current);
        setLookupReport(report);
        setStore((prev) => ({
          ...prev,
          lookupHistory: upsertLookupHistory(prev.lookupHistory, report, Date.now()),
          privacyAudits: audit
            ? appendAudit(prev.privacyAudits, audit.eventType, audit.detail, audit.leftDevice)
            : prev.privacyAudits,
        }));
        setIsLookingUpNumber(false);
        setLookupScanStage(0);
      }, batterySaver ? 120 : 740);
      lookupTimersRef.current = [t1, t2, t3];
    },
    [buildReverseLookupReport, lookupQuery]
  );

  const removeLookupHistoryItem = useCallback((normalizedNumber: string) => {
    setStore((prev) => ({
      ...prev,
      lookupHistory: removeLookupHistoryEntry(prev.lookupHistory, normalizedNumber),
    }));
  }, []);

  const clearLookupHistory = useCallback(() => {
    const previousHistory = storeRef.current.lookupHistory;
    if (previousHistory.length === 0) return;
    setStore((prev) => ({
      ...prev,
      lookupHistory: [],
    }));
    showMessage('Cleared recent lookup history', 'Undo', () => {
      setStore((prev) => ({
        ...prev,
        lookupHistory: previousHistory,
      }));
    });
  }, [showMessage]);

  const runUrlPhishingScan = useCallback(
    (inputOverride?: string) => {
      const target = (inputOverride ?? urlScanInput).trim();
      if (!target) return;
      setUrlScanInput(target);
      const analysis = ScamUrlAnalyzer.analyze(target);
      setUrlScanResult(analysis);
      setStore((prev) => {
        const progressed = progressMission(prev.missions, prev.settings, 'mission_scan_url');
        const nextUrlsCount =
          analysis.riskScore >= 40
            ? progressed.settings.urlsNeutralizedCount + 1
            : progressed.settings.urlsNeutralizedCount;
        return {
          ...prev,
          missions: progressed.missions,
          settings: { ...progressed.settings, urlsNeutralizedCount: nextUrlsCount },
        };
      });
    },
    [urlScanInput]
  );

  const pasteAndIngestSms = useCallback(
    (sender: string, body: string) => {
      if (!body.trim()) return;
      const { category, analysis } = ScamUrlAnalyzer.categorizeSms(sender, body);
      const ingested: SmsMessageRecord = {
        id: Date.now(),
        sender: sender.trim() || 'Unknown Sender',
        body: body.trim(),
        category,
        riskScore: analysis.riskScore,
        extractedOtp: analysis.extractedOtp,
        extractedUrl: analysis.extractedUrls[0] ?? null,
        riskSummary: analysis.severity,
        timestampMillis: Date.now(),
      };
      setUrlScanResult(analysis);
      setStore((prev) => {
        const progressed = progressMission(prev.missions, prev.settings, 'mission_scan_url');
        const nextUrlsCount =
          analysis.riskScore >= 40
            ? progressed.settings.urlsNeutralizedCount + 1
            : progressed.settings.urlsNeutralizedCount;
        return {
          ...prev,
          smsMessages: [ingested, ...prev.smsMessages],
          missions: progressed.missions,
          settings: { ...progressed.settings, urlsNeutralizedCount: nextUrlsCount },
        };
      });
      showMessage(`Sorted into ${SMS_CATEGORY_LABELS[category]}`);
    },
    [showMessage]
  );

  const deleteSmsWithUndo = useCallback(
    (sms: SmsMessageRecord) => {
      setStore((prev) => ({
        ...prev,
        smsMessages: prev.smsMessages.filter((m) => m.id !== sms.id),
      }));
      showMessage(`Deleted message from ${sms.sender}`, 'Undo', () => {
        setStore((prev) => ({
          ...prev,
          smsMessages: [sms, ...prev.smsMessages].sort((a, b) => b.timestampMillis - a.timestampMillis),
        }));
      });
    },
    [showMessage]
  );

  // Contacts
  const toggleContactViewMode = useCallback(() => setIsVisualContactGrid((v) => !v), []);

  const saveContact = useCallback(
    (displayName: string, rawNumber: string, roleOrLabel: string, whitelisted: boolean) => {
      const normalized = PhoneNumberNormalizer.normalize(rawNumber);
      if (!normalized) return;
      const palette = ['#0EA5A4', '#6366F1', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6'];
      let hash = 0;
      for (let i = 0; i < displayName.length; i++) hash = (hash * 31 + displayName.charCodeAt(i)) | 0;
      const color = palette[Math.abs(hash) % palette.length];
      const newContact: ContactRecord = {
        id: Date.now(),
        displayName: displayName.trim() || normalized,
        normalizedNumber: normalized,
        displayNumber: PhoneNumberNormalizer.formatForDisplay(normalized),
        roleOrLabel: roleOrLabel.trim() || 'Saved Contact',
        avatarColorHex: color,
        avatarUri: null,
        isWhitelisted: whitelisted,
        isFavorite: false,
        notes: 'user_added',
      };
      setStore((prev) => ({ ...prev, contacts: [...prev.contacts, newContact] }));
      showMessage(`Saved ${newContact.displayName} to your contacts`);
    },
    [showMessage]
  );

  const toggleContactWhitelist = useCallback(
    (contact: ContactRecord) => {
      setStore((prev) => ({
        ...prev,
        contacts: prev.contacts.map((c) =>
          c.id === contact.id ? { ...c, isWhitelisted: !c.isWhitelisted } : c
        ),
      }));
      showMessage(
        !contact.isWhitelisted
          ? `${contact.displayName} added to Safe List`
          : `${contact.displayName} removed from Safe List`
      );
    },
    [showMessage]
  );

  const mergeDuplicateGroup = useCallback(
    (normalizedNumber: string) => {
      let mergedCount = 0;
      setStore((prev) => {
        const group = prev.contacts.filter((c) => c.normalizedNumber === normalizedNumber);
        if (group.length <= 1) return prev;
        const sorted = [...group].sort(
          (a, b) => (b.isFavorite ? 10 : 0) + b.notes.length - ((a.isFavorite ? 10 : 0) + a.notes.length)
        );
        const primary = sorted[0];
        const mergedNotes = Array.from(new Set(group.map((g) => g.notes).filter(Boolean))).join(' · ');
        const updatedPrimary: ContactRecord = {
          ...primary,
          notes: mergedNotes,
          isFavorite: group.some((g) => g.isFavorite),
          isWhitelisted: group.some((g) => g.isWhitelisted),
        };
        const dupIds = new Set(group.filter((g) => g.id !== primary.id).map((g) => g.id));
        mergedCount = dupIds.size;
        return {
          ...prev,
          contacts: prev.contacts
            .filter((c) => !dupIds.has(c.id))
            .map((c) => (c.id === primary.id ? updatedPrimary : c)),
        };
      });
      showMessage(`Merged ${Math.max(1, mergedCount)} duplicate entry`);
    },
    [showMessage]
  );

  const mergeAllDuplicates = useCallback(() => {
    const groups = duplicateGroups;
    const keys = Object.keys(groups);
    if (keys.length === 0) {
      showMessage('Your contacts are already clean');
      return;
    }
    let totalMerged = 0;
    setStore((prev) => {
      const byNorm = new Map<string, ContactRecord[]>();
      for (const c of prev.contacts) {
        const list = byNorm.get(c.normalizedNumber) ?? [];
        list.push(c);
        byNorm.set(c.normalizedNumber, list);
      }
      const nextContacts: ContactRecord[] = [];
      for (const group of byNorm.values()) {
        if (group.length <= 1) {
          nextContacts.push(...group);
        } else {
          const sorted = [...group].sort(
            (a, b) => (b.isFavorite ? 10 : 0) + b.notes.length - ((a.isFavorite ? 10 : 0) + a.notes.length)
          );
          const primary = sorted[0];
          const mergedNotes = Array.from(new Set(group.map((g) => g.notes).filter(Boolean))).join(' · ');
          nextContacts.push({
            ...primary,
            notes: mergedNotes,
            isFavorite: group.some((g) => g.isFavorite),
            isWhitelisted: group.some((g) => g.isWhitelisted),
          });
          totalMerged += group.length - 1;
        }
      }
      return { ...prev, contacts: nextContacts };
    });
    showMessage(`Merged ${totalMerged || keys.length} duplicate contacts`);
  }, [duplicateGroups, showMessage]);

  const exportContactsBackup = useCallback(() => {
    const payload = {
      app: 'NTK CallShield',
      schemaVersion: 1,
      exportedAt: Date.now(),
      contacts: storeRef.current.contacts.map((c) => ({
        displayName: c.displayName,
        normalizedNumber: c.normalizedNumber,
        displayNumber: c.displayNumber,
        roleOrLabel: c.roleOrLabel,
        avatarColorHex: c.avatarColorHex,
        isWhitelisted: c.isWhitelisted,
        isFavorite: c.isFavorite,
        notes: c.notes,
      })),
    };
    setExportedContactsJson(JSON.stringify(payload, null, 2));
    showMessage('Contacts backup ready');
  }, [showMessage]);

  const restoreContactsBackup = useCallback(
    (json: string) => {
      try {
        const parsed = JSON.parse(json) as { contacts?: Array<Record<string, unknown>> };
        if (!parsed || !Array.isArray(parsed.contacts)) {
          showMessage('Could not read backup JSON');
          return;
        }
        let restored = 0;
        setStore((prev) => {
          const existingNumbers = new Set(prev.contacts.map((c) => c.normalizedNumber));
          const added: ContactRecord[] = [];
          parsed.contacts!.forEach((obj, idx) => {
            const norm = PhoneNumberNormalizer.normalize(String(obj.normalizedNumber ?? ''));
            if (norm && !existingNumbers.has(norm)) {
              existingNumbers.add(norm);
              restored++;
              added.push({
                id: Date.now() + idx,
                displayName: String(obj.displayName ?? norm),
                normalizedNumber: norm,
                displayNumber: String(obj.displayNumber ?? PhoneNumberNormalizer.formatForDisplay(norm)),
                roleOrLabel: String(obj.roleOrLabel ?? 'Restored Contact'),
                avatarColorHex: String(obj.avatarColorHex ?? '#0EA5A4'),
                avatarUri: null,
                isWhitelisted: Boolean(obj.isWhitelisted ?? true),
                isFavorite: Boolean(obj.isFavorite ?? false),
                notes: String(obj.notes ?? ''),
              });
            }
          });
          return { ...prev, contacts: [...prev.contacts, ...added] };
        });
        showMessage(`Restored ${restored} contacts`);
      } catch {
        showMessage('Could not read backup JSON');
      }
    },
    [showMessage]
  );

  const updateMyCallerCard = useCallback(
    (card: MyCallerCard) => {
      setStore((prev) => ({
        ...prev,
        settings: { ...prev.settings, myCallerCard: card },
      }));
      showMessage('Updated My NTK Caller Card');
    },
    [showMessage]
  );

  // Privacy, Theme & Overlay
  const setZeroTelemetryMode = useCallback(
    (enabled: boolean) => {
      setStore((prev) => {
        const nextAudits = appendAudit(
          prev.privacyAudits,
          'PRIVACY SETTING',
          enabled
            ? 'Private Offline-Only Mode turned ON. Zero network lookups.'
            : 'Smart Cloud + Offline Mode turned ON for unlisted callers.',
          false
        );
        const progressed = enabled
          ? progressMission(prev.missions, prev.settings, 'mission_zero_telemetry')
          : { missions: prev.missions, settings: prev.settings };
        return {
          ...prev,
          privacyAudits: nextAudits,
          missions: progressed.missions,
          settings: { ...progressed.settings, zeroTelemetryMode: enabled },
        };
      });
      showMessage(enabled ? 'Private Offline Mode is ON' : 'Smart Cloud + Offline Mode is ON');
    },
    [showMessage]
  );

  const submitUnlistingRequest = useCallback(
    (rawNumber: string) => {
      const norm = PhoneNumberNormalizer.normalize(rawNumber);
      if (!norm) {
        showMessage('Enter a valid phone number');
        return;
      }
      setStore((prev) => ({
        ...prev,
        settings: { ...prev.settings, unlistedNumber: norm, unlistedSubmitted: true },
        privacyAudits: appendAudit(
          prev.privacyAudits,
          'NUMBER UNLISTED',
          `Recorded public directory removal for ${PhoneNumberNormalizer.formatForDisplay(norm)}.`,
          false
        ),
      }));
      showMessage('Your number is marked for unlisting');
    },
    [showMessage]
  );

  const clearPrivacyAudits = useCallback(() => {
    setStore((prev) => ({ ...prev, privacyAudits: [] }));
    showMessage('Cleared privacy activity log');
  }, [showMessage]);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setStore((prev) => ({ ...prev, settings: { ...prev.settings, themeMode: mode } }));
  }, []);

  const setUseDynamicColor = useCallback((enabled: boolean) => {
    setStore((prev) => ({ ...prev, settings: { ...prev.settings, useDynamicColor: enabled } }));
  }, []);

  const updateOverlayConfig = useCallback((style?: OverlayStyle, verticalPosition?: number) => {
    setStore((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        overlayStyle: style ?? prev.settings.overlayStyle,
        overlayVerticalPosition: verticalPosition ?? prev.settings.overlayVerticalPosition,
      },
    }));
  }, []);

  const setBiometricAllowed = useCallback((allowed: boolean) => {
    setStore((prev) => ({ ...prev, settings: { ...prev.settings, biometricAllowed: allowed } }));
  }, []);

  const setBatterySaverMode = useCallback(
    (enabled: boolean) => {
      const nextInterval = enabled ? 60 : 15;
      setStore((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          batterySaverMode: enabled,
          backgroundSyncIntervalMinutes: nextInterval,
        },
        privacyAudits: appendAudit(
          prev.privacyAudits,
          'BATTERY SAVER',
          enabled
            ? 'Battery Saver turned ON: background sync reduced to every 60m and non-essential animations disabled.'
            : 'Battery Saver turned OFF: standard 15m background sync and full animations restored.',
          false
        ),
      }));
      showMessage(
        enabled
          ? 'Battery Saver ON · Sync every 60m & animations reduced'
          : 'Battery Saver OFF · Standard 15m sync'
      );
    },
    [showMessage]
  );

  const clearDemoData = useCallback(() => {
    setStore((prev) => ({
      ...prev,
      callLogs: [],
      smsMessages: [],
      usingDemoData: false,
      privacyAudits: appendAudit(
        prev.privacyAudits,
        'DEMO DATA CLEARED',
        'Cleared pre-loaded sample call logs and sample SMS inbox entries.',
        false
      ),
    }));
    showMessage('Sample demo calls and SMS cleared');
  }, [showMessage]);

  const logAndScreenNumber = useCallback(
    (rawNumber: string) => {
      const trimmed = rawNumber.trim();
      if (!trimmed) {
        showMessage('Enter a phone number to screen');
        return;
      }
      const current = storeRef.current;
      const res = screenIncomingCallInternal(
        current,
        trimmed,
        CarrierVerificationStatus.UNVERIFIED,
        1
      );
      setStore((prev) => ({
        ...prev,
        callLogs: [res.logEntry, ...prev.callLogs].slice(0, 160),
        privacyAudits: [res.audit, ...prev.privacyAudits].slice(0, 60),
      }));
      showMessage(
        `Screened ${res.logEntry.displayNumber} -> ${CALL_DISPOSITION_INFO[res.decision.disposition].badgeLabel}`
      );
    },
    [showMessage]
  );

  const recordPdfExport = useCallback((rawNumber: string, callerName: string) => {
    const norm = PhoneNumberNormalizer.isHiddenOrPrivate(rawNumber)
      ? 'PRIVATE'
      : PhoneNumberNormalizer.normalize(rawNumber);
    setStore((prev) => ({
      ...prev,
      privacyAudits: appendAudit(
        prev.privacyAudits,
        'PDF REPORT EXPORTED',
        `Generated local PDF threat report for ${callerName} (${maskNumber(norm)}).`,
        false
      ),
    }));
  }, []);

  const recordJsonReportExport = useCallback((rawNumber: string, callerName: string) => {
    const norm = PhoneNumberNormalizer.isHiddenOrPrivate(rawNumber)
      ? 'PRIVATE'
      : PhoneNumberNormalizer.normalize(rawNumber);
    setStore((prev) => ({
      ...prev,
      privacyAudits: appendAudit(
        prev.privacyAudits,
        'JSON REPORT EXPORTED',
        `Generated local JSON Caller Intelligence summary for ${callerName} (${maskNumber(norm)}).`,
        false
      ),
    }));
  }, []);

  // Test Lab Simulator
  const screenIncomingCallInternal = (
    current: PersistedState,
    rawHandle: string,
    verificationStatus: CarrierVerificationStatus,
    simSlot: number,
    overrideConfig?: Partial<UserSettings>,
    extraRecentBlocked?: number[]
  ): { decision: ScreeningDecision; logEntry: CallLogRecord; audit: PrivacyAuditRecord } => {
    const effectiveSettings = { ...current.settings, ...overrideConfig };
    const isHidden = PhoneNumberNormalizer.isHiddenOrPrivate(rawHandle);
    const normalized = isHidden ? 'PRIVATE' : PhoneNumberNormalizer.normalize(rawHandle);
    const localContact = isHidden
      ? undefined
      : current.contacts.find((c) => numbersMatch(c.normalizedNumber, normalized));
    const intel = isHidden
      ? undefined
      : current.phoneIntelList.find((p) => p.normalizedNumber === normalized);

    const recentBlocked = isHidden
      ? []
      : [
          ...(extraRecentBlocked ?? []),
          ...current.callLogs
            .filter(
              (l) =>
                l.normalizedNumber === normalized &&
                (l.disposition === CallDisposition.BLOCKED || l.disposition === CallDisposition.SILENCED)
            )
            .map((l) => l.timestampMillis),
        ];

    const bloomHit = !isHidden && bloomFilter.mightContain(normalized);

    let decision = decisionEngine.evaluate({
      rawHandle,
      verificationStatus,
      isWhitelisted: Boolean(localContact?.isWhitelisted || intel?.isWhitelisted),
      isLocalContact: Boolean(localContact),
      localContactName: localContact?.displayName ?? null,
      intelRecord: intel
        ? {
            normalizedNumber: intel.normalizedNumber,
            callerName: intel.callerName,
            riskScore: intel.riskScore,
            category: intel.category,
            lineType: intel.lineType,
            carrier: intel.carrier,
            isVerifiedBusiness: intel.isVerifiedBusiness,
            isBlacklisted: intel.isBlacklisted,
          }
        : null,
      bloomFilterHit: bloomHit,
      customRules: current.blockingRules
        .filter((r) => r.enabled)
        .map((r) => ({
          id: r.id,
          label: r.label,
          ruleType: r.ruleType,
          pattern: r.pattern,
          action: r.action,
          enabled: r.enabled,
        })),
      recentBlockedOrSilencedTimestampsMs: recentBlocked,
      config: {
        masterProtectionEnabled: effectiveSettings.masterProtectionEnabled,
        protectionPreset: effectiveSettings.protectionPreset,
        zeroTelemetryMode: effectiveSettings.zeroTelemetryMode,
        blockHiddenNumbers: effectiveSettings.blockHiddenNumbers,
        blockUnverifiedVoip: effectiveSettings.blockUnverifiedVoip,
        repeatedCallerBypassEnabled: effectiveSettings.repeatedCallerBypassEnabled,
        repeatedCallerWindowMinutes: effectiveSettings.repeatedCallerWindowMinutes,
        defaultBlockAction: effectiveSettings.defaultBlockAction,
      },
    });

    let audit: PrivacyAuditRecord;
    if (decision.triggerAsyncEnrichment && !intel && !isHidden) {
      const enriched = DefaultCarrierIntelligenceProvider.enrich(normalized, effectiveSettings.zeroTelemetryMode);
      if (enriched) {
        decision = {
          ...decision,
          displayName: enriched.callerName,
          lineType: enriched.lineType,
          carrier: enriched.carrier,
          riskScore: enriched.riskScore,
          category: enriched.category,
          blockedExternalNetworkQuery: false,
        };
        audit = {
          id: Date.now(),
          eventType: 'SMART CLOUD CHECK',
          detail: `Looked up ${maskNumber(normalized)} via ${DefaultCarrierIntelligenceProvider.providerLabel}.`,
          leftDevice: true,
          timestampMillis: Date.now(),
        };
      } else {
        audit = {
          id: Date.now(),
          eventType: 'ON-DEVICE CALL CHECK',
          detail: `Private Offline Mode kept ${maskNumber(normalized)} on your phone (${decision.latencyMs}ms).`,
          leftDevice: false,
          timestampMillis: Date.now(),
        };
      }
    } else {
      audit = {
        id: Date.now(),
        eventType: 'ON-DEVICE CALL CHECK',
        detail: `Checked ${maskNumber(normalized)} locally in ${decision.latencyMs}ms -> ${
          CALL_DISPOSITION_INFO[decision.disposition].badgeLabel
        }.`,
        leftDevice: false,
        timestampMillis: Date.now(),
      };
    }

    const logEntry: CallLogRecord = {
      id: Date.now() + Math.floor(Math.random() * 10000),
      normalizedNumber: decision.normalizedNumber,
      displayNumber: PhoneNumberNormalizer.formatForDisplay(decision.normalizedNumber),
      callerName: decision.displayName,
      disposition: decision.disposition,
      riskScore: decision.riskScore,
      category: decision.category,
      lineType: decision.lineType,
      carrier: decision.carrier,
      verificationStatus: decision.verificationStatus,
      matchedRule: decision.matchedRule,
      plainReason: decision.plainReason,
      responseFlagsSummary: formatFlagsSummary(decision.responseFlags),
      screeningLatencyMs: decision.latencyMs,
      simSlot,
      timestampMillis: Date.now(),
    };

    return { decision, logEntry, audit };
  };

  const runSimulationScenario = useCallback(
    (scenario: SimulationScenario) => {
      setTestLabState((prev) => ({ ...prev, isRunning: true }));
      const current = storeRef.current;

      if (scenario.isSmsAttack) {
        const startMs = performance.now();
        const body = scenario.smsBody ?? '';
        const { category, analysis } = ScamUrlAnalyzer.categorizeSms(scenario.phoneNumber, body);
        const smsId = Date.now();
        const ingested: SmsMessageRecord = {
          id: smsId,
          sender: scenario.phoneNumber,
          body,
          category,
          riskScore: analysis.riskScore,
          extractedOtp: analysis.extractedOtp,
          extractedUrl: analysis.extractedUrls[0] ?? null,
          riskSummary: analysis.severity,
          timestampMillis: Date.now(),
        };
        const elapsed = Math.max(1, Math.round(performance.now() - startMs));

        setStore((prev) => {
          const p1 = progressMission(prev.missions, prev.settings, 'mission_scan_url');
          const p2 = progressMission(p1.missions, p1.settings, 'mission_test_lab');
          const nextUrls =
            analysis.riskScore >= 40 ? p2.settings.urlsNeutralizedCount + 1 : p2.settings.urlsNeutralizedCount;
          return {
            ...prev,
            smsMessages: [ingested, ...prev.smsMessages],
            missions: p2.missions,
            settings: { ...p2.settings, urlsNeutralizedCount: nextUrls },
          };
        });

        const telemetry: SimulationTelemetry = {
          scenarioTitle: scenario.title,
          plainOutcome: `Caught a fake bank text! Moved to Blocked Scams with Risk ${analysis.riskScore}/100.`,
          timestampMillis: Date.now(),
          phase1LatencyMs: elapsed,
          compliantUnder500Ms: elapsed < 500,
          decision: null,
          smsAnalysis: analysis,
          technicalLog: `SMS #${smsId} -> ${SMS_CATEGORY_LABELS[category]} · Score ${analysis.riskScore}/100 · URL: ${
            analysis.extractedUrls[0] ?? 'None'
          }`,
          showOverlayPreview: false,
          showAfterCallReady: false,
        };

        setTestLabState((prev) => ({
          isRunning: false,
          activeTelemetry: telemetry,
          history: [telemetry, ...prev.history].slice(0, 12),
          showLiveOverlayBanner: false,
          activePostCallDecision: null,
        }));
        showMessage(`Fake phishing text caught (${analysis.riskScore}/100)`);
        return;
      }

      let decision: ScreeningDecision;
      const newLogs: CallLogRecord[] = [];
      const newAudits: PrivacyAuditRecord[] = [];

      if (scenario.isRepeatTest) {
        const override: Partial<UserSettings> = {
          masterProtectionEnabled: true,
          protectionPreset:
            current.settings.protectionPreset === ProtectionPreset.GENTLE
              ? ProtectionPreset.STRICT
              : current.settings.protectionPreset,
        };
        const first = screenIncomingCallInternal(
          current,
          scenario.phoneNumber,
          CarrierVerificationStatus.SPOOF_WARNING,
          scenario.simSlot,
          override
        );
        const second = screenIncomingCallInternal(
          current,
          scenario.phoneNumber,
          scenario.verificationStatus,
          scenario.simSlot,
          override,
          [first.logEntry.timestampMillis]
        );
        newLogs.push({ ...second.logEntry, id: first.logEntry.id + 1 }, first.logEntry);
        newAudits.push(second.audit, first.audit);
        decision = {
          ...second.decision,
          matchedRule: `Call #1 ${CALL_DISPOSITION_INFO[first.decision.disposition].badgeLabel} -> Call #2 ${second.decision.matchedRule}`,
        };
      } else {
        const res = screenIncomingCallInternal(
          current,
          scenario.phoneNumber,
          scenario.verificationStatus,
          scenario.simSlot
        );
        decision = res.decision;
        newLogs.push(res.logEntry);
        newAudits.push(res.audit);
      }

      setStore((prev) => {
        const progressed = progressMission(prev.missions, prev.settings, 'mission_test_lab');
        return {
          ...prev,
          callLogs: [...newLogs, ...prev.callLogs].slice(0, 160),
          privacyAudits: [...newAudits, ...prev.privacyAudits].slice(0, 60),
          missions: progressed.missions,
          settings: progressed.settings,
        };
      });

      const techLog = [
        `Phase-1 Latency: ${decision.latencyMs}ms (<500ms SLA ${decision.latencyMs < 500 ? 'PASS' : 'WARN'})`,
        `CallResponse Flags: ${formatFlagsSummary(decision.responseFlags)}`,
        `Matched Rule: ${decision.matchedRule}`,
        `Network Egress: ${
          decision.blockedExternalNetworkQuery
            ? 'Blocked by Private Offline Mode (0 bytes sent)'
            : 'On-device / Allowed'
        }`,
      ].join('\n');

      const telemetry: SimulationTelemetry = {
        scenarioTitle: scenario.title,
        plainOutcome: `${CALL_DISPOSITION_INFO[decision.disposition].badgeLabel}: ${decision.plainReason}`,
        timestampMillis: Date.now(),
        phase1LatencyMs: decision.latencyMs,
        compliantUnder500Ms: decision.latencyMs < 500,
        decision,
        smsAnalysis: null,
        technicalLog: techLog,
        showOverlayPreview: decision.showFloatingOverlay,
        showAfterCallReady: true,
      };

      setTestLabState((prev) => ({
        isRunning: false,
        activeTelemetry: telemetry,
        history: [telemetry, ...prev.history].slice(0, 12),
        showLiveOverlayBanner: decision.showFloatingOverlay,
        activePostCallDecision: null,
      }));
      showMessage(`${scenario.title}: ${CALL_DISPOSITION_INFO[decision.disposition].badgeLabel}`);
    },
    [bloomFilter, decisionEngine, showMessage]
  );

  const openPostCallSummary = useCallback(() => {
    setTestLabState((prev) => {
      const dec = prev.activeTelemetry?.decision ?? null;
      if (!dec) return prev;
      return {
        ...prev,
        showLiveOverlayBanner: false,
        activePostCallDecision: dec,
      };
    });
  }, []);

  const dismissPostCallSummary = useCallback(() => {
    setTestLabState((prev) => ({ ...prev, activePostCallDecision: null }));
  }, []);

  const value: CallShieldContextValue = {
    settings: store.settings,
    phoneIntelList: store.phoneIntelList,
    callLogs: store.callLogs,
    blockingRules: store.blockingRules,
    contacts: store.contacts,
    smsMessages: store.smsMessages,
    offlineRegions: store.offlineRegions,
    privacyAudits: store.privacyAudits,
    missions: store.missions,
    permissionStatus: store.permissionStatus,
    weeklySummary,
    guardianBadges,
    duplicateGroups,
    simulationScenarios: SIMULATION_SCENARIOS,

    selectedCallFilter,
    selectedSimFilter,
    selectedCallNumberFilter,
    isSyncingDeviceData,
    lookupQuery,
    lookupReport,
    lookupHistory: store.lookupHistory,
    isLookingUpNumber,
    lookupScanStage,
    urlScanInput,
    urlScanResult,
    selectedSmsCategory,
    isVisualContactGrid,
    contactSearchQuery,
    exportedContactsJson,
    lastDeltaResult,
    isAppUnlocked,
    pinError,
    snackbarEvent,
    testLabState,
    reopenOnboarding,

    clearSnackbar,
    showMessage,
    grantPermission,
    grantAllPermissionsForBrowser,
    refreshPermissionsAndSyncDeviceData,
    completeOnboarding,
    exploreDemoFirst,
    reopenSetupWizard,
    closeSetupWizard,
    verifyPin,
    unlockWithBiometric,
    togglePinLock,
    setMasterProtectionEnabled,
    setProtectionPreset,
    setCallFilter: setSelectedCallFilter,
    setSimFilter: setSelectedSimFilter,
    setCallNumberFilter,
    clearCallNumberFilter,
    blockNumberWithUndo,
    whitelistNumberWithUndo,
    removeFromSafeOrBlockListWithUndo,
    deleteCallLogWithUndo,
    reportNumberWithUndo,
    setBlockHiddenNumbers,
    setBlockUnverifiedVoip,
    setRepeatedCallerBypass,
    setDefaultBlockAction,
    addBlockingRule,
    toggleBlockingRule,
    deleteBlockingRuleWithUndo,
    applyRegionalDeltaUpdate,
    setAutoUpdateWifiOnly,
    updateLookupQuery: setLookupQuery,
    runReverseLookup,
    removeLookupHistoryItem,
    clearLookupHistory,
    updateUrlScanInput: setUrlScanInput,
    runUrlPhishingScan,
    setSmsCategoryFilter: setSelectedSmsCategory,
    pasteAndIngestSms,
    deleteSmsWithUndo,
    toggleContactViewMode,
    updateContactSearch: setContactSearchQuery,
    saveContact,
    toggleContactWhitelist,
    mergeDuplicateGroup,
    mergeAllDuplicates,
    exportContactsBackup,
    restoreContactsBackup,
    updateMyCallerCard,
    setZeroTelemetryMode,
    setBatterySaverMode,
    submitUnlistingRequest,
    clearPrivacyAudits,
    clearDemoData,
    logAndScreenNumber,
    recordPdfExport,
    recordJsonReportExport,
    setThemeMode,
    setUseDynamicColor,
    updateOverlayConfig,
    setBiometricAllowed,
    usingDemoData: store.usingDemoData,
    lastBackgroundSyncMillis,
    runSimulationScenario,
    openPostCallSummary,
    dismissPostCallSummary,
  };

  return <CallShieldContext.Provider value={value}>{children}</CallShieldContext.Provider>;
};

export function useCallShield(): CallShieldContextValue {
  const ctx = useContext(CallShieldContext);
  if (!ctx) {
    throw new Error('useCallShield must be used inside CallShieldProvider');
  }
  return ctx;
}
