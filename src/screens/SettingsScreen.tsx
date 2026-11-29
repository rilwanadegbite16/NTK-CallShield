import React, { useState } from 'react';
import {
  BatteryCharging,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  CloudOff,
  Database,
  Fingerprint,
  Flame,
  FlaskConical,
  Layers,
  ListChecks,
  Lock,
  Palette,
  Plus,
  Repeat,
  Shield,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { InfoExplainChip, PremiumCard, StatusPillBadge } from '../components/SafetyUi';
import { ScamActivityHeatmap } from '../components/ScamActivityHeatmap';
import {
  BLOCK_ACTION_LABELS,
  BlockAction,
  getReadinessScorePercent,
  OVERLAY_STYLE_INFO,
  RULE_TYPE_LABELS,
  RuleType,
  THEME_MODE_LABELS,
  ThemeMode,
} from '../domain/models';
import { useCallShield } from '../state/CallShieldContext';

interface SettingsScreenProps {
  onOpenSetupWizard: () => void;
  onOpenOfflineDb: () => void;
  onOpenSafeBlockLists: () => void;
  onOpenPrivacyCenter: () => void;
  onOpenOverlayCustomizer: () => void;
  onOpenMissions: () => void;
  onOpenTestLab: () => void;
  expandAdvancedRules?: boolean;
}

const SwitchToggle: React.FC<{
  checked: boolean;
  onChange: (val: boolean) => void;
  ariaLabel: string;
}> = ({ checked, onChange, ariaLabel }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
      checked ? 'bg-[#10B981]' : 'bg-[var(--shield-surface-high)] border border-[var(--shield-border)]'
    }`}
  >
    <span
      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
        checked ? 'translate-x-6' : 'translate-x-1'
      }`}
    />
  </button>
);

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  onOpenSetupWizard,
  onOpenOfflineDb,
  onOpenSafeBlockLists,
  onOpenPrivacyCenter,
  onOpenOverlayCustomizer,
  onOpenMissions,
  onOpenTestLab,
  expandAdvancedRules = false,
}) => {
  const {
    settings,
    blockingRules,
    offlineRegions,
    permissionStatus,
    usingDemoData,
    setThemeMode,
    setBatterySaverMode,
    togglePinLock,
    setBiometricAllowed,
    setZeroTelemetryMode,
    setBlockHiddenNumbers,
    setBlockUnverifiedVoip,
    setRepeatedCallerBypass,
    setDefaultBlockAction,
    addBlockingRule,
    toggleBlockingRule,
    deleteBlockingRuleWithUndo,
    clearDemoData,
  } = useCallShield();

  const [advancedRulesExpanded, setAdvancedRulesExpanded] = useState(expandAdvancedRules);
  const [heatmapExpanded, setHeatmapExpanded] = useState(false);
  const [showAddRuleSheet, setShowAddRuleSheet] = useState(false);
  const [showChangePinDialog, setShowChangePinDialog] = useState(false);
  const [newPin, setNewPin] = useState('');

  const [ruleLabel, setRuleLabel] = useState('');
  const [ruleType, setRuleType] = useState<RuleType>(RuleType.PREFIX_PATTERN);
  const [rulePattern, setRulePattern] = useState('+234-700-*');
  const [ruleAction, setRuleAction] = useState<BlockAction>(BlockAction.BLOCK_SILENTLY);

  const readiness = getReadinessScorePercent(permissionStatus);
  const themeChoices: ThemeMode[] = [ThemeMode.SYSTEM, ThemeMode.LIGHT, ThemeMode.DARK];

  return (
    <div className="space-y-4 pb-10">
      <header className="pt-1">
        <h1 className="text-xl font-bold text-[var(--shield-ink)]">Settings</h1>
        <p className="text-xs font-medium text-[var(--shield-verified)]">
          Ad-Free · Everything Unlocked
        </p>
      </header>

      <h2 className="text-sm font-bold text-[var(--shield-ink)]">Quick Preferences</h2>

      {/* Appearance Card */}
      <PremiumCard className="p-4 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl bg-[var(--shield-verified-bg)] text-[var(--shield-verified)]">
            <Palette className="h-4.5 w-4.5" />
          </div>
          <div>
            <p className="text-sm font-bold text-[var(--shield-ink)]">Appearance Theme</p>
            <p className="text-xs text-[var(--shield-muted)]">
              Warm Matte Dark by default, or switch to Warm Ivory Light / True Black.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface-low)] p-1">
          {themeChoices.map((mode) => {
            const isSelected =
              mode === ThemeMode.DARK
                ? settings.themeMode === ThemeMode.DARK || settings.themeMode === ThemeMode.AMOLED
                : settings.themeMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => setThemeMode(mode)}
                className={`min-h-[38px] rounded-lg py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  isSelected
                    ? 'border border-[var(--shield-gold-border)] bg-[var(--shield-gold-bg)] text-[var(--shield-gold)]'
                    : 'text-[var(--shield-muted)] hover:text-[var(--shield-ink)]'
                }`}
              >
                {THEME_MODE_LABELS[mode]}
              </button>
            );
          })}
        </div>

        <div className="border-t border-[var(--shield-border)] pt-3 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-[var(--shield-ink)]">True Black (AMOLED)</p>
            <p className="text-xs text-[var(--shield-muted)]">Pure black surfaces in dark mode</p>
          </div>
          <SwitchToggle
            checked={settings.themeMode === ThemeMode.AMOLED}
            onChange={(enabled) => setThemeMode(enabled ? ThemeMode.AMOLED : ThemeMode.DARK)}
            ariaLabel="True Black AMOLED"
          />
        </div>
      </PremiumCard>

      {/* Battery Saver Mode Card */}
      <PremiumCard
        className={`p-4 ${
          settings.batterySaverMode
            ? 'border-[var(--shield-verified)]/60 bg-[var(--shield-verified-bg)]/45'
            : ''
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <div className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl bg-[var(--shield-verified-bg)] text-[var(--shield-verified)]">
              <BatteryCharging className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-sm font-bold text-[var(--shield-ink)]">
                  Battery Saver Mode
                </span>
                <InfoExplainChip
                  title="Battery Saver Mode"
                  explanation="Reduces background sync checks from every 15 minutes to every 60 minutes and disables non-essential UI animations to conserve battery life."
                />
              </div>
              <p className="text-xs text-[var(--shield-muted)]">
                {settings.batterySaverMode
                  ? `Sync reduced to every ${settings.backgroundSyncIntervalMinutes}m · Animations disabled`
                  : `Standard ${settings.backgroundSyncIntervalMinutes}m background sync · Animations on`}
              </p>
            </div>
          </div>
          <SwitchToggle
            checked={settings.batterySaverMode}
            onChange={setBatterySaverMode}
            ariaLabel="Battery Saver Mode"
          />
        </div>
      </PremiumCard>

      {/* Caller ID Popup Style */}
      <SettingsRowCard
        icon={<Layers className="h-5 w-5" />}
        title="Caller ID Popup Style"
        subtitle={`${OVERLAY_STYLE_INFO[settings.overlayStyle].label} · Position ${Math.round(
          settings.overlayVerticalPosition * 100
        )}%`}
        tone="caution"
        onClick={onOpenOverlayCustomizer}
      />

      {/* App Lock Card */}
      <PremiumCard className="p-4 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl bg-[var(--shield-danger-bg)] text-[var(--shield-danger)]">
            <Lock className="h-4.5 w-4.5" />
          </div>
          <p className="text-sm font-bold text-[var(--shield-ink)]">App Lock</p>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-[var(--shield-ink)]">4-Digit PIN Protection</p>
            <p className="text-xs text-[var(--shield-muted)]">Lock app with PIN (default 1234)</p>
          </div>
          <SwitchToggle
            checked={settings.pinLockEnabled}
            onChange={(val) => togglePinLock(val)}
            ariaLabel="4-Digit PIN Protection"
          />
        </div>

        <div className="border-t border-[var(--shield-border)] pt-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Fingerprint className="h-4.5 w-4.5 text-[var(--shield-verified)]" />
            <span className="text-sm font-medium text-[var(--shield-ink)]">
              Quick Biometric Unlock
            </span>
          </div>
          <SwitchToggle
            checked={settings.biometricAllowed}
            onChange={setBiometricAllowed}
            ariaLabel="Quick Biometric Unlock"
          />
        </div>

        <div className="border-t border-[var(--shield-border)] pt-2">
          <button
            type="button"
            onClick={() => setShowChangePinDialog(true)}
            className="text-xs font-semibold text-[var(--shield-verified)] hover:underline"
          >
            Change 4-Digit PIN
          </button>
        </div>
      </PremiumCard>

      <h2 className="pt-1 text-sm font-bold text-[var(--shield-ink)]">Privacy &amp; Offline Shield</h2>

      {/* Private Offline-Only Mode */}
      <PremiumCard
        className={`p-4 ${
          settings.zeroTelemetryMode
            ? 'border-[var(--shield-verified)]/60 bg-[var(--shield-verified-bg)]/70'
            : ''
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <CloudOff className="h-5 w-5 shrink-0 text-[var(--shield-verified)]" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-sm font-bold text-[var(--shield-ink)]">
                  Private Offline-Only Mode
                </span>
                <InfoExplainChip
                  title="Private Offline-Only Mode"
                  explanation="When turned on, every call check happens strictly on your phone using your offline scam list. Zero phone numbers or lookups leave your device."
                />
              </div>
              <p className="text-xs text-[var(--shield-muted)]">
                {settings.zeroTelemetryMode
                  ? 'Zero internet traffic · Contacts stay on phone'
                  : 'Smart Cloud + Offline checks enabled'}
              </p>
            </div>
          </div>
          <SwitchToggle
            checked={settings.zeroTelemetryMode}
            onChange={setZeroTelemetryMode}
            ariaLabel="Private Offline-Only Mode"
          />
        </div>
      </PremiumCard>

      <SettingsRowCard
        icon={<Database className="h-5 w-5" />}
        title="Works Without Internet (Offline Lists)"
        subtitle={`${offlineRegions.filter((r) => r.isDownloaded).length}/${
          offlineRegions.length
        } regions ready · Global & local spam lists`}
        tone="verified"
        badge="Offline DB"
        onClick={onOpenOfflineDb}
      />

      <SettingsRowCard
        icon={<ListChecks className="h-5 w-5" />}
        title="Safe List & Block List"
        subtitle="Trusted callers ring through; blocked numbers stay silent"
        tone="info"
        onClick={onOpenSafeBlockLists}
      />

      <SettingsRowCard
        icon={<ShieldAlert className="h-5 w-5" />}
        title="Privacy Center & Unlist My Number"
        subtitle="Contacts never uploaded · Activity log & directory opt-out"
        tone="verified"
        badge="Private"
        onClick={onOpenPrivacyCenter}
      />

      <SettingsRowCard
        icon={<Shield className="h-5 w-5" />}
        title="Phone Permissions & Setup Wizard"
        subtitle={`Caller ID role, Floating Card & Alerts (${readiness}% ready)`}
        tone="caution"
        badge={permissionStatus.hasCallScreeningRole ? 'Ready' : 'Setup'}
        onClick={onOpenSetupWizard}
      />

      {usingDemoData && (
        <PremiumCard className="p-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[var(--shield-ink)]">Sample Demo Data Active</p>
              <p className="text-xs text-[var(--shield-muted)]">
                Pre-loaded sample calls &amp; SMS for browser preview. Clear to keep only your checks.
              </p>
            </div>
            <button
              type="button"
              onClick={clearDemoData}
              className="rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface-low)] px-3 py-1.5 text-xs font-semibold text-[var(--shield-danger)] hover:border-[var(--shield-danger)] whitespace-nowrap shrink-0"
            >
              Clear Demo Data
            </button>
          </div>
        </PremiumCard>
      )}

      {/* Expandable Advanced Rules Drawer */}
      <PremiumCard className="p-4 space-y-3">
        <button
          type="button"
          onClick={() => setAdvancedRulesExpanded((v) => !v)}
          className="flex w-full items-center justify-between gap-3 text-left"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-xl bg-[var(--shield-caution-bg)] text-[var(--shield-caution)]">
              <SlidersHorizontal className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[var(--shield-ink)]">Advanced Rules</p>
              <p className="text-xs text-[var(--shield-muted)]">
                {blockingRules.filter((r) => r.enabled).length} active custom rules · Repeat caller
                bypass
              </p>
            </div>
          </div>
          {advancedRulesExpanded ? (
            <ChevronUp className="h-5 w-5 text-[var(--shield-muted)]" />
          ) : (
            <ChevronDown className="h-5 w-5 text-[var(--shield-muted)]" />
          )}
        </button>

        {advancedRulesExpanded && (
          <div className="border-t border-[var(--shield-border)] pt-3 space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-sm font-medium text-[var(--shield-ink)]">
                  Block Private / Hidden Numbers
                </span>
                <InfoExplainChip
                  title="Private / Hidden Numbers"
                  explanation="Stops callers who hide their phone number ('Unknown' or 'Private'). You can turn this off if you expect calls from hospitals or clinics that withhold caller ID."
                />
              </div>
              <SwitchToggle
                checked={settings.blockHiddenNumbers}
                onChange={setBlockHiddenNumbers}
                ariaLabel="Block Private or Hidden Numbers"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-sm font-medium text-[var(--shield-ink)]">
                  Silence Unverified Internet (VoIP) Calls
                </span>
                <InfoExplainChip
                  title="Unverified Internet Calls"
                  explanation="Many automated scam dialers place cheap internet (VoIP) calls without carrier verification. Turning this on silences those calls so you can review them calmly."
                />
              </div>
              <SwitchToggle
                checked={settings.blockUnverifiedVoip}
                onChange={setBlockUnverifiedVoip}
                ariaLabel="Silence Unverified VoIP Calls"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <Repeat className="h-4 w-4 text-[var(--shield-verified)]" />
                <span className="text-sm font-medium text-[var(--shield-ink)]">
                  Emergency Repeat Caller Bypass
                </span>
                <InfoExplainChip
                  title="Emergency Repeat Caller Bypass"
                  explanation={`If an unknown person calls twice within ${settings.repeatedCallerWindowMinutes} minutes, NTK CallShield lets the second call ring through automatically. This helps urgent callbacks reach you.`}
                />
              </div>
              <SwitchToggle
                checked={settings.repeatedCallerBypassEnabled}
                onChange={(val) => setRepeatedCallerBypass(val)}
                ariaLabel="Emergency Repeat Caller Bypass"
              />
            </div>

            {settings.repeatedCallerBypassEnabled && (
              <div className="rounded-xl bg-[var(--shield-surface-low)] p-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-[var(--shield-muted)]">Repeat window</span>
                  <span className="font-mono-tabular text-[var(--shield-verified)]">
                    {settings.repeatedCallerWindowMinutes} minutes
                  </span>
                </div>
                <input
                  type="range"
                  min={3}
                  max={15}
                  step={1}
                  value={settings.repeatedCallerWindowMinutes}
                  onChange={(e) => setRepeatedCallerBypass(true, Number(e.target.value))}
                  className="w-full accent-[#C9A227]"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <p className="text-xs font-bold text-[var(--shield-ink)]">
                Default Action When Blocking
              </p>
              <div className="flex flex-wrap gap-1.5">
                {Object.values(BlockAction).map((act) => {
                  const selected = settings.defaultBlockAction === act;
                  return (
                    <button
                      key={act}
                      type="button"
                      onClick={() => setDefaultBlockAction(act)}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold whitespace-nowrap ${
                        selected
                          ? 'border-[var(--shield-verified)] bg-[var(--shield-verified-bg)] text-[var(--shield-verified)]'
                          : 'border-[var(--shield-border)] bg-[var(--shield-surface-low)] text-[var(--shield-muted)]'
                      }`}
                    >
                      {BLOCK_ACTION_LABELS[act]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-[var(--shield-ink)]">
                Custom Country, Area &amp; Prefix Rules
              </p>
              {blockingRules.map((rule) => (
                <div
                  key={rule.id}
                  className="flex items-center gap-2 rounded-2xl bg-[var(--shield-surface-low)] p-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-[var(--shield-ink)]">
                      {rule.label}
                    </p>
                    <p className="truncate font-mono-tabular text-xs font-medium text-[var(--shield-verified)]">
                      {rule.pattern} · {BLOCK_ACTION_LABELS[rule.action]}
                    </p>
                  </div>
                  <SwitchToggle
                    checked={rule.enabled}
                    onChange={() => toggleBlockingRule(rule)}
                    ariaLabel={`Toggle ${rule.label}`}
                  />
                  <button
                    type="button"
                    onClick={() => deleteBlockingRuleWithUndo(rule)}
                    aria-label={`Delete rule ${rule.label}`}
                    className="rounded-lg p-1.5 text-[var(--shield-danger)] hover:bg-[var(--shield-danger-bg)]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowAddRuleSheet(true)}
              className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface)] text-sm font-semibold text-[var(--shield-ink)] hover:border-[var(--shield-verified)] whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Add Country / Prefix Rule</span>
            </button>
          </div>
        )}
      </PremiumCard>

      <h2 className="pt-1 text-sm font-bold text-[var(--shield-ink)]">Community &amp; Testing</h2>

      <SettingsRowCard
        icon={<Trophy className="h-5 w-5" />}
        title="Guardian Badges & Missions"
        subtitle={`${settings.guardianPoints} points · Earn badges for stopping scams`}
        tone="caution"
        badge={`${settings.guardianPoints} pts`}
        onClick={onOpenMissions}
      />

      <SettingsRowCard
        icon={<FlaskConical className="h-5 w-5" />}
        title="Test My Shield (Live Simulator)"
        subtitle="Try 6 safe, scam, spoofed, and phishing text scenarios"
        tone="verified"
        badge="Simulator"
        onClick={onOpenTestLab}
      />

      {/* Hidden-by-default Scam Activity Heatmap Drawer */}
      <PremiumCard className="p-4 space-y-3">
        <button
          type="button"
          aria-expanded={heatmapExpanded}
          onClick={() => setHeatmapExpanded((v) => !v)}
          className="flex w-full items-center justify-between gap-3 text-left"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-xl bg-[var(--shield-danger-bg)] text-[var(--shield-danger)]">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[var(--shield-ink)]">Scam Activity Heatmap</p>
              <p className="text-xs text-[var(--shield-muted)]">
                Regional spam origins &amp; hotspot grid (kept off Home for a cleaner view)
              </p>
            </div>
          </div>
          {heatmapExpanded ? (
            <ChevronUp className="h-5 w-5 shrink-0 text-[var(--shield-muted)]" />
          ) : (
            <ChevronDown className="h-5 w-5 shrink-0 text-[var(--shield-muted)]" />
          )}
        </button>

        {heatmapExpanded && (
          <div className="border-t border-[var(--shield-border)] pt-3">
            <ScamActivityHeatmap />
          </div>
        )}
      </PremiumCard>

      {/* Add Rule Modal */}
      {showAddRuleSheet && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-3 sm:p-4 backdrop-blur-[2px]"
          onClick={() => setShowAddRuleSheet(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-[var(--shield-border)] bg-[var(--shield-surface)] p-5 shadow-2xl space-y-3.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-[var(--shield-ink)]">Create Custom Rule</h3>
              <button
                type="button"
                onClick={() => setShowAddRuleSheet(false)}
                className="rounded-full p-1 text-[var(--shield-muted)]"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {Object.values(RuleType).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => {
                    setRuleType(type);
                    setRulePattern(
                      type === RuleType.COUNTRY_CODE
                        ? '+224'
                        : type === RuleType.AREA_CODE
                        ? '888'
                        : type === RuleType.PREFIX_PATTERN
                        ? '+234-700-*'
                        : type === RuleType.HIDDEN_PRIVATE
                        ? 'PRIVATE'
                        : 'VOIP'
                    );
                  }}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold whitespace-nowrap ${
                    ruleType === type
                      ? 'border-[var(--shield-verified)] bg-[var(--shield-verified-bg)] text-[var(--shield-verified)]'
                      : 'border-[var(--shield-border)] bg-[var(--shield-surface-low)] text-[var(--shield-muted)]'
                  }`}
                >
                  {RULE_TYPE_LABELS[type]}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={ruleLabel}
              onChange={(e) => setRuleLabel(e.target.value)}
              placeholder="Rule Name"
              className="h-11 w-full rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface-low)] px-3.5 text-sm text-[var(--shield-ink)] outline-none focus:border-[var(--shield-verified)]"
            />

            {ruleType !== RuleType.HIDDEN_PRIVATE && ruleType !== RuleType.UNVERIFIED_VOIP && (
              <input
                type="text"
                value={rulePattern}
                onChange={(e) => setRulePattern(e.target.value)}
                placeholder="Code or Pattern (e.g. +234-700-*, +1-800-*)"
                className="h-11 w-full rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface-low)] px-3.5 font-mono-tabular text-sm text-[var(--shield-ink)] outline-none focus:border-[var(--shield-verified)]"
              />
            )}

            <div className="space-y-1.5">
              <p className="text-xs font-bold text-[var(--shield-ink)]">Action</p>
              <div className="flex flex-wrap gap-1.5">
                {Object.values(BlockAction).map((act) => (
                  <button
                    key={act}
                    type="button"
                    onClick={() => setRuleAction(act)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold whitespace-nowrap ${
                      ruleAction === act
                        ? 'border-[var(--shield-verified)] bg-[var(--shield-verified-bg)] text-[var(--shield-verified)]'
                        : 'border-[var(--shield-border)] bg-[var(--shield-surface-low)] text-[var(--shield-muted)]'
                    }`}
                  >
                    {BLOCK_ACTION_LABELS[act]}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                addBlockingRule(ruleLabel, ruleType, rulePattern, ruleAction);
                setRuleLabel('');
                setShowAddRuleSheet(false);
              }}
              className="btn-champagne min-h-[48px] w-full rounded-full text-sm font-bold whitespace-nowrap"
            >
              Save Rule
            </button>
          </div>
        </div>
      )}

      {/* Change PIN Dialog */}
      {showChangePinDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
          onClick={() => setShowChangePinDialog(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-[var(--shield-border)] bg-[var(--shield-surface)] p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-[var(--shield-ink)]">Change 4-Digit PIN</h3>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="Enter 4 digits"
              className="h-12 w-full rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface-low)] px-4 text-center font-mono-tabular text-xl tracking-[0.5em] text-[var(--shield-ink)] outline-none focus:border-[var(--shield-verified)]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowChangePinDialog(false)}
                className="h-10 rounded-xl px-4 text-sm font-semibold text-[var(--shield-muted)]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={newPin.length !== 4}
                onClick={() => {
                  togglePinLock(true, newPin);
                  setNewPin('');
                  setShowChangePinDialog(false);
                }}
                className="btn-champagne min-h-[42px] rounded-full px-5 text-sm font-bold disabled:opacity-40 whitespace-nowrap"
              >
                Save PIN
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const SettingsRowCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  tone: 'verified' | 'caution' | 'info' | 'danger';
  badge?: string;
  onClick: () => void;
}> = ({ icon, title, subtitle, tone, badge, onClick }) => {
  const colorVar =
    tone === 'verified'
      ? 'var(--shield-verified)'
      : tone === 'caution'
      ? 'var(--shield-caution)'
      : tone === 'info'
      ? 'var(--shield-info)'
      : 'var(--shield-danger)';
  const bgVar =
    tone === 'verified'
      ? 'var(--shield-verified-bg)'
      : tone === 'caution'
      ? 'var(--shield-caution-bg)'
      : tone === 'info'
      ? 'var(--shield-info-bg)'
      : 'var(--shield-danger-bg)';

  return (
    <PremiumCard onClick={onClick} className="p-3.5">
      <div className="flex items-center gap-3">
        <div
          className="flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-xl"
          style={{ backgroundColor: bgVar, color: colorVar }}
        >
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-[var(--shield-ink)]">{title}</p>
          <p className="text-xs text-[var(--shield-muted)]">{subtitle}</p>
        </div>
        {badge && <StatusPillBadge text={badge} tone={tone} />}
        <ChevronRight className="h-4.5 w-4.5 shrink-0 text-[var(--shield-muted)]" />
      </div>
    </PremiumCard>
  );
};
