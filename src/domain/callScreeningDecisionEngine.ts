import {
  BlockAction,
  CallDisposition,
  CarrierVerificationStatus,
  LineType,
  ProtectionPreset,
  RuleType,
  ScreeningCallResponseFlags,
  ScreeningDecision,
  ThreatCategory,
  validateScreeningFlags,
} from './models';
import { PhoneNumberNormalizer } from './phoneNumberNormalizer';

export interface RuleSpec {
  id: number;
  label: string;
  ruleType: RuleType;
  pattern: string;
  action: BlockAction;
  enabled: boolean;
}

export interface LocalIntelSpec {
  normalizedNumber: string;
  callerName: string;
  riskScore: number;
  category: ThreatCategory;
  lineType: LineType;
  carrier: string;
  isVerifiedBusiness: boolean;
  isBlacklisted: boolean;
}

export interface ScreeningConfig {
  masterProtectionEnabled: boolean;
  protectionPreset: ProtectionPreset;
  zeroTelemetryMode: boolean;
  blockHiddenNumbers: boolean;
  blockUnverifiedVoip: boolean;
  repeatedCallerBypassEnabled: boolean;
  repeatedCallerWindowMinutes: number;
  defaultBlockAction: BlockAction;
}

export interface ScreeningInput {
  rawHandle: string | null | undefined;
  verificationStatus: CarrierVerificationStatus;
  isWhitelisted: boolean;
  isLocalContact: boolean;
  localContactName?: string | null;
  intelRecord: LocalIntelSpec | null;
  bloomFilterHit: boolean;
  customRules: RuleSpec[];
  recentBlockedOrSilencedTimestampsMs: number[];
  nowMillis?: number;
  config: ScreeningConfig;
}

function allowFlags(silence: boolean): ScreeningCallResponseFlags {
  return validateScreeningFlags({
    disallowCall: false,
    rejectCall: false,
    silenceCall: silence,
    skipCallLog: false,
    skipNotification: false,
  });
}

function flagsForAction(action: BlockAction): ScreeningCallResponseFlags {
  switch (action) {
    case BlockAction.BLOCK_SILENTLY:
      return validateScreeningFlags({
        disallowCall: true,
        rejectCall: true,
        silenceCall: false,
        skipCallLog: true,
        skipNotification: true,
      });
    case BlockAction.BLOCK_SHOW_MISSED:
      return validateScreeningFlags({
        disallowCall: true,
        rejectCall: true,
        silenceCall: false,
        skipCallLog: false,
        skipNotification: false,
      });
    case BlockAction.SILENCE_RINGTONE:
      return validateScreeningFlags({
        disallowCall: false,
        rejectCall: false,
        silenceCall: true,
        skipCallLog: false,
        skipNotification: false,
      });
    case BlockAction.SEND_TO_VOICEMAIL:
      return validateScreeningFlags({
        disallowCall: true,
        rejectCall: false,
        silenceCall: false,
        skipCallLog: false,
        skipNotification: true,
      });
  }
}

function dispositionForFlags(
  flags: ScreeningCallResponseFlags,
  action: BlockAction
): CallDisposition {
  if (flags.disallowCall && action === BlockAction.BLOCK_SHOW_MISSED) {
    return CallDisposition.MISSED;
  }
  if (flags.disallowCall) {
    return CallDisposition.BLOCKED;
  }
  return CallDisposition.SILENCED;
}

export class CallScreeningDecisionEngine {
  evaluate(input: ScreeningInput): ScreeningDecision {
    const startMs = performance.now();
    const nowMillis = input.nowMillis ?? Date.now();
    const isHidden = PhoneNumberNormalizer.isHiddenOrPrivate(input.rawHandle);
    const normalized = isHidden
      ? 'PRIVATE'
      : PhoneNumberNormalizer.normalize(input.rawHandle);

    const record = input.intelRecord;
    const displayName =
      input.localContactName ||
      record?.callerName ||
      (isHidden
        ? 'Private / Hidden Caller'
        : PhoneNumberNormalizer.formatForDisplay(normalized));
    const lineType = record?.lineType ?? LineType.UNKNOWN;
    const carrier =
      record?.carrier ?? (isHidden ? 'Hidden Caller ID' : 'Unknown Carrier');
    const category =
      input.isLocalContact || input.isWhitelisted
        ? ThreatCategory.PERSONAL
        : record
        ? record.category
        : ThreatCategory.UNKNOWN;

    let baseRiskScore = 20;
    if (input.isLocalContact || input.isWhitelisted) {
      baseRiskScore = 0;
    } else if (record) {
      baseRiskScore = record.riskScore;
    } else if (input.verificationStatus === CarrierVerificationStatus.SPOOF_WARNING) {
      baseRiskScore = 78;
    } else if (input.bloomFilterHit) {
      baseRiskScore = 86;
    } else if (isHidden) {
      baseRiskScore = 65;
    }

    const buildDecision = (
      disposition: CallDisposition,
      flags: ScreeningCallResponseFlags,
      matchedRule: string,
      plainReason: string,
      riskScore = baseRiskScore,
      showOverlay = !flags.disallowCall,
      asyncEnrich = !flags.disallowCall && !isHidden
    ): ScreeningDecision => {
      const elapsedMs = Math.max(1, Math.round(performance.now() - startMs));
      return {
        normalizedNumber: normalized,
        disposition,
        responseFlags: flags,
        matchedRule,
        plainReason,
        riskScore: Math.max(0, Math.min(100, riskScore)),
        displayName,
        category,
        lineType,
        carrier,
        verificationStatus: input.verificationStatus,
        latencyMs: elapsedMs,
        showFloatingOverlay: showOverlay,
        triggerAsyncEnrichment: asyncEnrich,
        blockedExternalNetworkQuery: input.config.zeroTelemetryMode && asyncEnrich,
      };
    };

    // 0. Master Protection toggle paused
    if (!input.config.masterProtectionEnabled) {
      return buildDecision(
        CallDisposition.ALLOWED,
        allowFlags(false),
        'Master Shield Paused',
        'Protection is paused, so this call rang through normally.',
        baseRiskScore,
        false,
        false
      );
    }

    // 1. Strict On-Device Safe List & Local Contacts precedence
    if (input.isWhitelisted) {
      return buildDecision(
        CallDisposition.ALLOWED,
        allowFlags(false),
        'On-Device Safe List',
        'In your Safe List — always rings through.',
        0,
        true,
        false
      );
    }
    if (input.isLocalContact) {
      return buildDecision(
        CallDisposition.ALLOWED,
        allowFlags(false),
        'Saved Contact Match',
        'Saved in your contacts — protected from blocking.',
        0,
        true,
        false
      );
    }

    // 2. Emergency Repeat Caller Bypass check
    const clampedMinutes = Math.max(3, Math.min(15, input.config.repeatedCallerWindowMinutes));
    const windowMs = clampedMinutes * 60_000;
    const hasRecentAttempt =
      input.config.repeatedCallerBypassEnabled &&
      !isHidden &&
      input.recentBlockedOrSilencedTimestampsMs.some((ts) => {
        const delta = nowMillis - ts;
        return delta >= 0 && delta <= windowMs;
      });

    // 3. Explicit Personal Block List
    if (record?.isBlacklisted) {
      const flags = flagsForAction(input.config.defaultBlockAction);
      const disp = dispositionForFlags(flags, input.config.defaultBlockAction);
      return buildDecision(
        disp,
        flags,
        'Personal Block List',
        'You previously blocked this number.',
        Math.max(baseRiskScore, 95),
        !flags.disallowCall,
        false
      );
    }

    // 4. Verified Bank / Business with Carrier Verification
    if (
      record?.isVerifiedBusiness &&
      input.verificationStatus === CarrierVerificationStatus.VERIFIED
    ) {
      return buildDecision(
        CallDisposition.ALLOWED,
        allowFlags(false),
        'Carrier Verified Business',
        'Carrier Verified ✓ trusted organization.',
        Math.min(baseRiskScore, 5),
        true,
        true
      );
    }

    // 5. Repeat Caller Bypass takes effect before automatic blocks
    if (hasRecentAttempt && baseRiskScore < 95) {
      return buildDecision(
        CallDisposition.BYPASSED_REPEAT,
        allowFlags(false),
        `Emergency Repeat Caller Bypass (${clampedMinutes}m)`,
        `Caller tried twice within ${clampedMinutes} minutes, so NTK CallShield let it ring.`,
        baseRiskScore,
        true,
        true
      );
    }

    const isGentle = input.config.protectionPreset === ProtectionPreset.GENTLE;

    // 6. Hidden / Private / Unknown Numbers
    if (
      isHidden &&
      (input.config.blockHiddenNumbers ||
        input.config.protectionPreset === ProtectionPreset.STRICT)
    ) {
      if (isGentle) {
        return buildDecision(
          CallDisposition.ALLOWED,
          allowFlags(false),
          'Gentle Mode · Hidden Caller Warning',
          'Caller hid their number. Gentle mode warned instead of blocking.',
          baseRiskScore,
          true,
          false
        );
      }
      const flags = flagsForAction(input.config.defaultBlockAction);
      return buildDecision(
        dispositionForFlags(flags, input.config.defaultBlockAction),
        flags,
        'Hidden / Private Number Rule',
        'Blocked because caller hid their phone number.',
        baseRiskScore,
        !flags.disallowCall,
        false
      );
    }

    // 7. Custom User Rules
    for (const rule of input.customRules) {
      if (!rule.enabled) continue;
      let matched = false;
      switch (rule.ruleType) {
        case RuleType.COUNTRY_CODE: {
          const cc = PhoneNumberNormalizer.extractCountryCode(normalized);
          const target = rule.pattern.trim().startsWith('+')
            ? rule.pattern.trim()
            : `+${rule.pattern.trim()}`;
          matched = cc.length > 0 && cc.toLowerCase() === target.toLowerCase();
          break;
        }
        case RuleType.AREA_CODE: {
          const ac = PhoneNumberNormalizer.extractUsAreaCode(normalized);
          const digits = rule.pattern.replace(/\D/g, '');
          matched = ac.length > 0 && ac === digits;
          break;
        }
        case RuleType.PREFIX_PATTERN:
          matched = PhoneNumberNormalizer.matchesPattern(normalized, rule.pattern);
          break;
        case RuleType.HIDDEN_PRIVATE:
          matched = isHidden;
          break;
        case RuleType.UNVERIFIED_VOIP:
          matched =
            lineType === LineType.VOIP &&
            input.verificationStatus !== CarrierVerificationStatus.VERIFIED;
          break;
      }

      if (matched) {
        if (isGentle) {
          return buildDecision(
            CallDisposition.ALLOWED,
            allowFlags(false),
            `Gentle Mode · Matched '${rule.label}'`,
            `Matched your '${rule.label}' rule. Gentle mode shows a warning only.`,
            baseRiskScore,
            true,
            true
          );
        }
        const flags = flagsForAction(rule.action);
        return buildDecision(
          dispositionForFlags(flags, rule.action),
          flags,
          `Custom Rule: ${rule.label} (${rule.pattern})`,
          `Matched your custom rule '${rule.label}'.`,
          baseRiskScore,
          !flags.disallowCall,
          !flags.disallowCall
        );
      }
    }

    // 8. Global Unverified Internet (VoIP) toggle
    if (
      input.config.blockUnverifiedVoip &&
      lineType === LineType.VOIP &&
      input.verificationStatus !== CarrierVerificationStatus.VERIFIED &&
      !isGentle
    ) {
      const flags = flagsForAction(BlockAction.SILENCE_RINGTONE);
      return buildDecision(
        CallDisposition.SILENCED,
        flags,
        'Unverified Internet Call Shield',
        'Silenced unverified Internet (VoIP) call.',
        baseRiskScore,
        true,
        true
      );
    }

    // 9. Carrier Spoof Warning (STIR/SHAKEN FAILED)
    if (input.verificationStatus === CarrierVerificationStatus.SPOOF_WARNING) {
      switch (input.config.protectionPreset) {
        case ProtectionPreset.STRICT: {
          const flags = flagsForAction(input.config.defaultBlockAction);
          return buildDecision(
            dispositionForFlags(flags, input.config.defaultBlockAction),
            flags,
            'Strict Mode · Spoof Warning Blocked',
            'Caller ID failed carrier verification (possible spoofed number).',
            Math.max(baseRiskScore, 88),
            !flags.disallowCall,
            !flags.disallowCall
          );
        }
        case ProtectionPreset.BALANCED:
          return buildDecision(
            CallDisposition.SILENCED,
            allowFlags(true),
            'Balanced Mode · Spoof Warning Silenced',
            'Spoof Warning ⚠️ — silenced ringtone and flagged on screen.',
            Math.max(baseRiskScore, 78),
            true,
            true
          );
        case ProtectionPreset.GENTLE:
          return buildDecision(
            CallDisposition.ALLOWED,
            allowFlags(false),
            'Gentle Mode · Spoof Warning',
            'Spoof Warning ⚠️ — caller ID could not be verified by carrier.',
            Math.max(baseRiskScore, 75),
            true,
            true
          );
      }
    }

    // 10. Offline Spam Database + Bloom Filter thresholds
    const blockThreshold =
      input.config.protectionPreset === ProtectionPreset.GENTLE
        ? Number.MAX_SAFE_INTEGER
        : input.config.protectionPreset === ProtectionPreset.BALANCED
        ? 80
        : 50;

    if (
      baseRiskScore >= blockThreshold ||
      (input.bloomFilterHit && !isGentle && baseRiskScore >= 75)
    ) {
      const flags = flagsForAction(input.config.defaultBlockAction);
      const sourceLabel = input.bloomFilterHit
        ? 'Offline Spam Shield + Bloom Index'
        : 'Offline Threat Index';
      return buildDecision(
        dispositionForFlags(flags, input.config.defaultBlockAction),
        flags,
        `${sourceLabel} (${baseRiskScore}/100)`,
        'Matched known scam & robocall protection list.',
        baseRiskScore,
        !flags.disallowCall,
        !flags.disallowCall
      );
    }

    const reason =
      baseRiskScore >= 45
        ? 'Unverified caller with moderate spam reports — showing Caution badge.'
        : record?.isVerifiedBusiness
        ? 'Recognized organization.'
        : 'No spam signals found.';

    return buildDecision(
      CallDisposition.ALLOWED,
      allowFlags(false),
      baseRiskScore >= 45
        ? `Phase-2 Caller ID Warning (${baseRiskScore}/100)`
        : 'Clean Signal · Allowed',
      reason,
      baseRiskScore,
      true,
      true
    );
  }
}
