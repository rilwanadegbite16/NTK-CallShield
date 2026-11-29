import test from 'node:test';
import assert from 'node:assert/strict';
import { DefaultCarrierIntelligenceProvider } from '../data/carrierIntelligenceProvider';
import { CallScreeningDecisionEngine } from './callScreeningDecisionEngine';
import {
  BlockAction,
  CallDisposition,
  CarrierVerificationStatus,
  LineType,
  ProtectionPreset,
  RuleType,
  SmsCategory,
  ThreatCategory,
} from './models';
import { computeContactAutoLabel } from './contactAutoLabeler';
import {
  removeLookupHistoryEntry,
  syncLookupHistoryFromIntel,
  upsertLookupHistory,
} from './lookupHistory';
import { OfflineDeltaUpdater } from './offlineDeltaUpdater';
import { PhoneNumberNormalizer } from './phoneNumberNormalizer';
import { buildScamHeatmapData, classifyGeoOrigin } from './scamHeatmapAnalytics';
import { ScamUrlAnalyzer } from './scamUrlAnalyzer';
import { SpamBloomFilter } from './spamBloomFilter';
import { buildThreatIntelligenceData } from './threatIntelligenceAnalytics';
import {
  buildCallerIntelligenceJsonReport,
  buildThreatReportSummary,
  formatShareableCallReportText,
  serializeCallerIntelligenceJson,
} from './threatReportExporter';

test('PhoneNumberNormalizer normalizes US, international, and hidden callers without area-code collisions', () => {
  assert.equal(PhoneNumberNormalizer.normalize('(415) 555-0199'), '+14155550199');
  assert.equal(PhoneNumberNormalizer.normalize('0801234567'), '+0801234567');
  assert.equal(PhoneNumberNormalizer.normalize('+234 700 904 2211'), '+2347009042211');
  assert.equal(PhoneNumberNormalizer.isHiddenOrPrivate('Private'), true);
  assert.equal(PhoneNumberNormalizer.isHiddenOrPrivate(''), true);
  assert.equal(PhoneNumberNormalizer.isHiddenOrPrivate('+14155550199'), false);
  assert.equal(PhoneNumberNormalizer.numbersMatch('4155550199', '+1 (415) 555-0199'), true);
  assert.equal(PhoneNumberNormalizer.numbersMatch('+14155550199', '+12125550199'), false);
});

test('DefaultCarrierIntelligenceProvider keeps unlisted numbers neutral without false scam flags', () => {
  const res = DefaultCarrierIntelligenceProvider.enrich('+13475550100', false);
  assert.ok(res);
  assert.equal(res.category, ThreatCategory.UNKNOWN);
  assert.ok(res.riskScore < 25);
});

test('SpamBloomFilter records and queries normalized numbers', () => {
  const bloom = new SpamBloomFilter();
  bloom.rebuild(['+18889042211', '+2347009042211']);
  assert.equal(bloom.itemCount, 2);
  assert.equal(bloom.mightContain('+18889042211'), true);
  assert.equal(bloom.mightContain('+2347009042211'), true);
  assert.equal(bloom.mightContain('+14155550123'), false);
});

test('ScamUrlAnalyzer flags phishing links and extracts OTPs', () => {
  const scam = ScamUrlAnalyzer.analyze(
    'FINAL NOTICE: Unpaid toll! Pay at http://paypa1-verify.xyz/login immediately.'
  );
  assert.ok(scam.riskScore >= 70);
  assert.equal(scam.severity, 'High Scam Risk');
  assert.ok(scam.extractedUrls.length >= 1);

  const otpSms = ScamUrlAnalyzer.categorizeSms(
    'Chase',
    'Your Chase verification code is 492817. Do not share.'
  );
  assert.equal(otpSms.category, SmsCategory.CODES_ALERTS);
  assert.equal(otpSms.analysis.extractedOtp, '492817');
});

test('OfflineDeltaUpdater applies regional delta additions and deletions', () => {
  const initial = new Map([
    [
      '+18005559901',
      {
        normalizedNumber: '+18005559901',
        callerName: 'Old Spam',
        riskScore: 85,
        category: ThreatCategory.ROBOCALL,
        lineType: LineType.TOLL_FREE,
        carrier: 'Test',
        region: 'North America',
      },
    ],
  ]);
  const pack = OfflineDeltaUpdater.buildRegionalDeltaPack('NA', '2026.04.1');
  assert.equal(pack.targetVersion, '2026.04.2');
  const applied = OfflineDeltaUpdater.applyDelta(initial, pack, 1000);
  assert.equal(applied.result.deletionsCount, 1);
  assert.equal(applied.result.additionsCount, 3);
  assert.equal(applied.records.has('+18005559901'), false);
  assert.equal(applied.records.has('+14159028831'), true);
});

test('CallScreeningDecisionEngine respects safe list, repeat caller bypass, and blocking rules', () => {
  const engine = new CallScreeningDecisionEngine();
  const baseConfig = {
    masterProtectionEnabled: true,
    protectionPreset: ProtectionPreset.BALANCED,
    zeroTelemetryMode: true,
    blockHiddenNumbers: true,
    blockUnverifiedVoip: false,
    repeatedCallerBypassEnabled: true,
    repeatedCallerWindowMinutes: 5,
    defaultBlockAction: BlockAction.BLOCK_SHOW_MISSED,
  };

  const safeDecision = engine.evaluate({
    rawHandle: '+18889042211',
    verificationStatus: CarrierVerificationStatus.SPOOF_WARNING,
    isWhitelisted: true,
    isLocalContact: false,
    intelRecord: null,
    bloomFilterHit: true,
    customRules: [],
    recentBlockedOrSilencedTimestampsMs: [],
    config: baseConfig,
  });
  assert.equal(safeDecision.disposition, CallDisposition.ALLOWED);
  assert.equal(safeDecision.riskScore, 0);

  const repeatDecision = engine.evaluate({
    rawHandle: '+14155550188',
    verificationStatus: CarrierVerificationStatus.UNVERIFIED,
    isWhitelisted: false,
    isLocalContact: false,
    intelRecord: {
      normalizedNumber: '+14155550188',
      callerName: 'Unknown Caller',
      riskScore: 82,
      category: ThreatCategory.TELEMARKETER,
      lineType: LineType.VOIP,
      carrier: 'VoIP',
      isVerifiedBusiness: false,
      isBlacklisted: false,
    },
    bloomFilterHit: false,
    customRules: [],
    recentBlockedOrSilencedTimestampsMs: [900_000],
    nowMillis: 1_000_000,
    config: baseConfig,
  });
  assert.equal(repeatDecision.disposition, CallDisposition.BYPASSED_REPEAT);

  const customRuleDecision = engine.evaluate({
    rawHandle: '+18005551234',
    verificationStatus: CarrierVerificationStatus.UNVERIFIED,
    isWhitelisted: false,
    isLocalContact: false,
    intelRecord: null,
    bloomFilterHit: false,
    customRules: [
      {
        id: 1,
        label: 'Block 800 Toll-Free',
        ruleType: RuleType.AREA_CODE,
        pattern: '800',
        action: BlockAction.BLOCK_SILENTLY,
        enabled: true,
      },
    ],
    recentBlockedOrSilencedTimestampsMs: [],
    config: baseConfig,
  });
  assert.equal(customRuleDecision.disposition, CallDisposition.BLOCKED);
  assert.equal(customRuleDecision.responseFlags.skipCallLog, true);
});

test('buildThreatReportSummary constructs sanitized PDF report metadata and recommendations', () => {
  const summary = buildThreatReportSummary(
    {
      id: 10,
      normalizedNumber: '+18885550194',
      displayNumber: '+1 (888) 555-0194',
      callerName: 'Auto-Warranty Scam Bot',
      disposition: CallDisposition.BLOCKED,
      riskScore: 96,
      category: ThreatCategory.ROBOCALL,
      lineType: LineType.VOIP,
      carrier: 'Onvoy Spectrum VoIP',
      verificationStatus: CarrierVerificationStatus.SPOOF_WARNING,
      matchedRule: 'Offline Spam Shield',
      plainReason: 'Blocked automatically from offline list.',
      responseFlagsSummary: 'disallowCall=true',
      screeningLatencyMs: 4,
      simSlot: 1,
      timestampMillis: 1_700_000_000_000,
    },
    {
      normalizedNumber: '+18885550194',
      displayNumber: '+1 (888) 555-0194',
      callerName: 'Auto-Warranty Scam Bot',
      riskScore: 96,
      lineType: LineType.VOIP,
      carrier: 'Onvoy Spectrum VoIP',
      region: 'North America',
      verificationDefault: CarrierVerificationStatus.SPOOF_WARNING,
      category: ThreatCategory.ROBOCALL,
      communityReports: 4820,
      communityTagsCsv: 'Scam Robocall,Auto Warranty',
      simSwapRisk: 'High',
      callForwardingRisk: 'Active Forwarding',
      smsPumpingRisk: 'High',
      isVerifiedBusiness: false,
      isFinancialInstitution: false,
      isWhitelisted: false,
      isBlacklisted: true,
      updatedAtMillis: 1_700_000_000_000,
    },
    3,
    1_700_000_100_000
  );

  assert.equal(summary.riskLabel, 'High Risk');
  assert.equal(summary.filename, 'NTK-CallShield-Report-18885550194.pdf');
  assert.equal(summary.communityReports, 4820);
  assert.equal(summary.matchingCallsCount, 3);
  assert.ok(summary.statusBadges.includes('Local Blocklist'));
  assert.ok(summary.tags.includes('Scam Robocall'));
});

test('scamHeatmapAnalytics aggregates geographic origins and threat frequencies', () => {
  const geoNa = classifyGeoOrigin('+18885550194', 'North America');
  assert.equal(geoNa.regionGroup, 'North America');
  assert.equal(geoNa.zoneLabel, 'US Toll-Free (800/888)');

  const geoWa = classifyGeoOrigin('+224620550194', 'West Africa');
  assert.equal(geoWa.regionGroup, 'West Africa');
  assert.equal(geoWa.zoneLabel, 'Guinea (+224)');

  const result = buildScamHeatmapData(
    [
      {
        normalizedNumber: '+18885550194',
        displayNumber: '+1 (888) 555-0194',
        callerName: 'Warranty Scam',
        riskScore: 96,
        lineType: LineType.VOIP,
        carrier: 'Onvoy',
        region: 'North America',
        verificationDefault: CarrierVerificationStatus.SPOOF_WARNING,
        category: ThreatCategory.ROBOCALL,
        communityReports: 4820,
        communityTagsCsv: 'Robocall',
        simSwapRisk: 'High',
        callForwardingRisk: 'None',
        smsPumpingRisk: 'Low',
        isVerifiedBusiness: false,
        isFinancialInstitution: false,
        isWhitelisted: false,
        isBlacklisted: false,
        updatedAtMillis: 1000,
      },
      {
        normalizedNumber: '+13475550176',
        displayNumber: '+1 (347) 555-0176',
        callerName: 'Fake Bank',
        riskScore: 95,
        lineType: LineType.VOIP,
        carrier: 'Peerless',
        region: 'North America',
        verificationDefault: CarrierVerificationStatus.SPOOF_WARNING,
        category: ThreatCategory.BANK_IMPERSONATION,
        communityReports: 2190,
        communityTagsCsv: 'Bank',
        simSwapRisk: 'High',
        callForwardingRisk: 'None',
        smsPumpingRisk: 'Low',
        isVerifiedBusiness: false,
        isFinancialInstitution: false,
        isWhitelisted: false,
        isBlacklisted: false,
        updatedAtMillis: 1000,
      },
    ],
    [],
    'North America'
  );

  assert.equal(result.totalReportedNumbers, 2);
  assert.equal(result.hotspotZone, 'US Toll-Free (800/888)');
  const tollFreeRobocall = result.cells.find(
    (c) => c.yLabel === 'US Toll-Free (800/888)' && c.xLabel === 'Robocall'
  );
  assert.ok(tollFreeRobocall);
  assert.equal(tollFreeRobocall.reportedNumbersCount, 1);
  assert.ok(tollFreeRobocall.intensity > 50);
});

test('computeContactAutoLabel assigns Frequent Caller, Recent Caller, New Contact, and Priority Safe tags', () => {
  const baseLogs = [
    {
      id: 1,
      normalizedNumber: '+14155550134',
      displayNumber: '+1 (415) 555-0134',
      callerName: 'Elena Vance',
      disposition: CallDisposition.ALLOWED,
      riskScore: 0,
      category: ThreatCategory.SAFE_CONTACT,
      lineType: LineType.MOBILE,
      carrier: 'T-Mobile',
      verificationStatus: CarrierVerificationStatus.VERIFIED_A,
      matchedRule: 'Local Safe List',
      plainReason: 'Trusted contact.',
      responseFlagsSummary: 'allow',
      screeningLatencyMs: 2,
      simSlot: 1,
      timestampMillis: 1_700_000_000_000,
    },
    {
      id: 2,
      normalizedNumber: '4155550134',
      displayNumber: '(415) 555-0134',
      callerName: 'Elena Vance',
      disposition: CallDisposition.ALLOWED,
      riskScore: 0,
      category: ThreatCategory.SAFE_CONTACT,
      lineType: LineType.MOBILE,
      carrier: 'T-Mobile',
      verificationStatus: CarrierVerificationStatus.VERIFIED_A,
      matchedRule: 'Local Safe List',
      plainReason: 'Trusted contact.',
      responseFlagsSummary: 'allow',
      screeningLatencyMs: 2,
      simSlot: 1,
      timestampMillis: 1_700_000_500_000,
    },
    {
      id: 3,
      normalizedNumber: '+14155550171',
      displayNumber: '+1 (415) 555-0171',
      callerName: 'Marcus Chen',
      disposition: CallDisposition.ALLOWED,
      riskScore: 0,
      category: ThreatCategory.SAFE_CONTACT,
      lineType: LineType.MOBILE,
      carrier: 'Verizon',
      verificationStatus: CarrierVerificationStatus.VERIFIED_A,
      matchedRule: 'Local Safe List',
      plainReason: 'Trusted contact.',
      responseFlagsSummary: 'allow',
      screeningLatencyMs: 2,
      simSlot: 1,
      timestampMillis: 1_700_000_200_000,
    },
  ];

  const frequent = computeContactAutoLabel(
    {
      id: 1,
      displayName: 'Elena Vance',
      normalizedNumber: '+14155550134',
      displayNumber: '+1 (415) 555-0134',
      roleOrLabel: 'Family · Sister',
      avatarColorHex: '#0F766E',
      isWhitelisted: true,
      notes: 'Emergency contact',
    },
    baseLogs
  );
  assert.equal(frequent.primaryLabel, 'Frequent Caller');
  assert.equal(frequent.callCount, 2);
  assert.equal(frequent.secondaryTag, 'Priority Safe');

  const recent = computeContactAutoLabel(
    {
      id: 2,
      displayName: 'Marcus Chen',
      normalizedNumber: '+14155550171',
      displayNumber: '+1 (415) 555-0171',
      roleOrLabel: 'Design Partner',
      avatarColorHex: '#1D4ED8',
      isWhitelisted: true,
      notes: '',
    },
    baseLogs
  );
  assert.equal(recent.primaryLabel, 'Recent Caller');
  assert.equal(recent.callCount, 1);
  assert.equal(recent.secondaryTag, null);

  const fresh = computeContactAutoLabel(
    {
      id: 3,
      displayName: 'Alex Rivera',
      normalizedNumber: '+14155550199',
      displayNumber: '+1 (415) 555-0199',
      roleOrLabel: 'Neighbor',
      avatarColorHex: '#047857',
      isWhitelisted: false,
      notes: '',
    },
    baseLogs
  );
  assert.equal(fresh.primaryLabel, 'New Contact');
  assert.equal(fresh.callCount, 0);
});

test('formatShareableCallReportText builds plain-text share summary for OS share dialog', () => {
  const summary = buildThreatReportSummary(
    {
      id: 22,
      normalizedNumber: '+18885550194',
      displayNumber: '+1 (888) 555-0194',
      callerName: 'Auto-Warranty Scam Bot',
      disposition: CallDisposition.BLOCKED,
      riskScore: 96,
      category: ThreatCategory.ROBOCALL,
      lineType: LineType.VOIP,
      carrier: 'Onvoy VoIP',
      verificationStatus: CarrierVerificationStatus.SPOOF_WARNING,
      matchedRule: 'Offline Spam Shield',
      plainReason: 'Blocked automatically from offline spam list.',
      responseFlagsSummary: 'disallowCall=true',
      screeningLatencyMs: 3,
      simSlot: 1,
      timestampMillis: 1_700_000_000_000,
    },
    null,
    1,
    1_700_000_100_000
  );

  const text = formatShareableCallReportText(summary);
  assert.ok(text.includes('NTK CallShield Report — Auto-Warranty Scam Bot'));
  assert.ok(text.includes('+1 (888) 555-0194'));
  assert.ok(text.includes('96/100 (High Risk)'));
  assert.ok(text.includes('Blocked automatically from offline spam list.'));
});

test('buildThreatIntelligenceData generates 7D, 30D, and 90D time-series and vector breakdowns', () => {
  const now = 1_700_000_000_000;
  const sampleLogs = [
    {
      id: 1,
      normalizedNumber: '+18885550194',
      displayNumber: '+1 (888) 555-0194',
      callerName: 'Warranty Scam',
      disposition: CallDisposition.BLOCKED,
      riskScore: 95,
      category: ThreatCategory.ROBOCALL,
      lineType: LineType.VOIP,
      carrier: 'Onvoy VoIP',
      verificationStatus: CarrierVerificationStatus.SPOOF_WARNING,
      matchedRule: 'Offline Spam Shield',
      plainReason: 'Blocked robocall.',
      responseFlagsSummary: 'disallowCall=true',
      screeningLatencyMs: 4,
      simSlot: 1,
      timestampMillis: now - 3_600_000,
    },
    {
      id: 2,
      normalizedNumber: '+18009359935',
      displayNumber: '+1 (800) 935-9935',
      callerName: 'Chase Bank',
      disposition: CallDisposition.ALLOWED,
      riskScore: 2,
      category: ThreatCategory.VERIFIED_BANK,
      lineType: LineType.TOLL_FREE,
      carrier: 'Verizon Business',
      verificationStatus: CarrierVerificationStatus.VERIFIED,
      matchedRule: 'Carrier Verified',
      plainReason: 'Verified bank.',
      responseFlagsSummary: 'allow',
      screeningLatencyMs: 2,
      simSlot: 1,
      timestampMillis: now - 7_200_000,
    },
  ];
  const sampleIntel = [
    {
      normalizedNumber: '+18885550194',
      displayNumber: '+1 (888) 555-0194',
      callerName: 'Warranty Scam',
      riskScore: 95,
      lineType: LineType.VOIP,
      carrier: 'Onvoy VoIP',
      region: 'North America',
      verificationDefault: CarrierVerificationStatus.SPOOF_WARNING,
      category: ThreatCategory.ROBOCALL,
      communityReports: 4820,
      communityTagsCsv: 'Robocall',
      simSwapRisk: 'High',
      callForwardingRisk: 'Active',
      smsPumpingRisk: 'High',
      isVerifiedBusiness: false,
      isFinancialInstitution: false,
      isWhitelisted: false,
      isBlacklisted: false,
      updatedAtMillis: now,
    },
    {
      normalizedNumber: '+13475550176',
      displayNumber: '+1 (347) 555-0176',
      callerName: 'Fake Bank',
      riskScore: 92,
      lineType: LineType.VOIP,
      carrier: 'Peerless',
      region: 'North America',
      verificationDefault: CarrierVerificationStatus.SPOOF_WARNING,
      category: ThreatCategory.BANK_IMPERSONATION,
      communityReports: 2100,
      communityTagsCsv: 'Fake Bank',
      simSwapRisk: 'High',
      callForwardingRisk: 'None',
      smsPumpingRisk: 'Low',
      isVerifiedBusiness: false,
      isFinancialInstitution: false,
      isWhitelisted: false,
      isBlacklisted: false,
      updatedAtMillis: now,
    },
  ];

  const r7 = buildThreatIntelligenceData(sampleLogs, sampleIntel, [], '7D', now);
  assert.equal(r7.series.length, 7);
  assert.equal(r7.avgScreeningLatencyMs, 3);
  assert.equal(r7.peakThreatLabel, 'Scam Robocall');

  const r30 = buildThreatIntelligenceData(sampleLogs, sampleIntel, [], '30D', now);
  assert.equal(r30.series.length, 10);
  assert.equal(
    r30.totalScreened,
    r30.totalBlocked + r30.totalSilenced + r30.totalVerifiedSafe
  );

  const r90 = buildThreatIntelligenceData(sampleLogs, sampleIntel, [], '90D', now);
  assert.equal(r90.series.length, 12);
  assert.ok(r90.carrierSignals.some((c) => c.status === 'Spoof Warning' && c.count >= 3));
});

test('buildCallerIntelligenceJsonReport generates structured, valid summary JSON for local export', () => {
  const report = {
    normalizedNumber: '+18885550194',
    displayNumber: '+1 (888) 555-0194',
    callerName: 'Auto-Warranty Scam Bot',
    riskScore: 96,
    lineType: LineType.VOIP,
    carrier: 'Onvoy Spectrum VoIP',
    region: 'North America',
    verificationStatus: CarrierVerificationStatus.SPOOF_WARNING,
    category: ThreatCategory.ROBOCALL,
    communityReports: 4820,
    communityTags: ['Scam Robocall', 'Auto Warranty'],
    simSwapRisk: 'High',
    callForwardingRisk: 'Active Forwarding',
    smsPumpingRisk: 'High',
    isVerifiedBusiness: false,
    isFinancialInstitution: false,
    isWhitelisted: false,
    isBlacklisted: true,
    sourceLabel: 'Offline Protection Database',
  };

  const payload = buildCallerIntelligenceJsonReport(report, 1_700_000_000_000);
  assert.equal(payload.app, 'NTK CallShield');
  assert.equal(payload.reportType, 'CallerIntelligenceSummary');
  assert.equal(payload.filename, 'NTK-CallShield-Caller-18885550194.json');
  assert.equal(payload.caller.riskLevel, 'High Risk');
  assert.equal(payload.caller.riskScore, 96);
  assert.equal(payload.caller.category, 'Scam Robocall');
  assert.equal(payload.networkIntelligence.lineType, 'Internet VoIP');
  assert.equal(payload.networkIntelligence.communityReports, 4820);
  assert.deepEqual(payload.networkIntelligence.communityTags, ['Scam Robocall', 'Auto Warranty']);

  const json = serializeCallerIntelligenceJson(payload);
  const parsed = JSON.parse(json);
  assert.equal(parsed.caller.normalizedNumber, '+18885550194');
  assert.equal(parsed.networkIntelligence.sourceLabel, 'Offline Protection Database');
});

test('lookupHistory helpers deduplicate, cap, remove, and sync persisted number lookups', () => {
  const baseReport = {
    normalizedNumber: '+18009359935',
    displayNumber: '+1 (800) 935-9935',
    callerName: 'Chase Bank',
    riskScore: 2,
    lineType: LineType.TOLL_FREE,
    carrier: 'Verizon Business',
    region: 'North America',
    verificationStatus: CarrierVerificationStatus.VERIFIED,
    category: ThreatCategory.VERIFIED_BANK,
    communityReports: 0,
    communityTags: ['Verified Bank'],
    simSwapRisk: 'Low',
    callForwardingRisk: 'None',
    smsPumpingRisk: 'Low',
    isVerifiedBusiness: true,
    isFinancialInstitution: true,
    isWhitelisted: false,
    isBlacklisted: false,
    sourceLabel: 'Offline Protection Database',
  };
  const scamReport = {
    ...baseReport,
    normalizedNumber: '+18885550194',
    displayNumber: '+1 (888) 555-0194',
    callerName: 'Auto-Warranty Scam Bot',
    riskScore: 96,
    category: ThreatCategory.ROBOCALL,
    verificationStatus: CarrierVerificationStatus.SPOOF_WARNING,
  };

  let history = upsertLookupHistory([], baseReport, 1000, 2);
  history = upsertLookupHistory(history, scamReport, 2000, 2);
  assert.equal(history.length, 2);
  assert.equal(history[0].normalizedNumber, '+18885550194');
  assert.equal(history[1].normalizedNumber, '+18009359935');

  // Re-looking up Chase Bank moves it to top without creating a duplicate
  history = upsertLookupHistory(history, baseReport, 3000, 2);
  assert.equal(history.length, 2);
  assert.equal(history[0].normalizedNumber, '+18009359935');
  assert.equal(history[0].lookedUpAtMillis, 3000);

  // Adding a third item enforces maxItems=2
  const thirdReport = {
    ...baseReport,
    normalizedNumber: '+14155550182',
    displayNumber: '+1 (415) 555-0182',
    callerName: 'VoIP Solar',
    riskScore: 62,
  };
  history = upsertLookupHistory(history, thirdReport, 4000, 2);
  assert.equal(history.length, 2);
  assert.equal(history[0].normalizedNumber, '+14155550182');
  assert.equal(history[1].normalizedNumber, '+18009359935');

  // Syncing intel updates risk score and label in persisted history
  history = syncLookupHistoryFromIntel(history, '+14155550182', {
    callerName: 'Blocked Solar Bot',
    riskScore: 98,
    category: ThreatCategory.ROBOCALL,
  });
  assert.equal(history[0].callerName, 'Blocked Solar Bot');
  assert.equal(history[0].riskScore, 98);

  // Removing an item drops it cleanly
  history = removeLookupHistoryEntry(history, '+14155550182');
  assert.equal(history.length, 1);
  assert.equal(history[0].normalizedNumber, '+18009359935');
});

