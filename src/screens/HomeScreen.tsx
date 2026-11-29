import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BarChart3,
  BatteryCharging,
  CheckCircle2,
  Clock,
  Command,
  Contact,
  Database,
  FileText,
  FlaskConical,
  GitMerge,
  IdCard,
  Inbox,
  Layers,
  Link2,
  ListChecks,
  Lock,
  PhoneCall,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';
import { NtkCallShieldLogo } from '../components/NtkCallShieldLogo';
import { InfoExplainChip, PremiumCard } from '../components/SafetyUi';
import { ScamActivityHeatmap } from '../components/ScamActivityHeatmap';
import {
  CallFilter,
  getReadinessScorePercent,
  PROTECTION_PRESET_INFO,
  ProtectionPreset,
} from '../domain/models';
import { buildThreatIntelligenceData } from '../domain/threatIntelligenceAnalytics';
import { useCallShield } from '../state/CallShieldContext';

export type HomeFeatureDestination =
  | 'threat_intel'
  | 'check_number'
  | 'scan_link'
  | 'smart_inbox'
  | 'calls_all'
  | 'calls_blocked'
  | 'contacts'
  | 'my_caller_card'
  | 'duplicate_merger'
  | 'offline_db'
  | 'safe_block_lists'
  | 'overlay_customizer'
  | 'privacy_center'
  | 'missions'
  | 'settings_battery'
  | 'settings_pin'
  | 'test_lab'
  | 'command_palette';

interface HomeScreenProps {
  onCheckNumberClick: () => void;
  onScanLinkClick: () => void;
  onTestShieldClick: () => void;
  onFinishSetupClick: () => void;
  onOpenCallsTab: (filter: CallFilter) => void;
  onOpenThreatIntel: () => void;
  onOpenFeature: (dest: HomeFeatureDestination) => void;
}

type GuideCategory = 'all' | 'calls' | 'messages' | 'privacy';

interface FeatureGuideItem {
  id: string;
  title: string;
  plainDescription: string;
  category: Exclude<GuideCategory, 'all'>;
  destination: HomeFeatureDestination;
  icon: React.ReactNode;
  accentBg: string;
  accentText: string;
  statusNote?: string;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onCheckNumberClick,
  onScanLinkClick,
  onTestShieldClick,
  onFinishSetupClick,
  onOpenCallsTab,
  onOpenThreatIntel,
  onOpenFeature,
}) => {
  const {
    settings,
    weeklySummary,
    permissionStatus,
    contacts,
    offlineRegions,
    callLogs,
    phoneIntelList,
    smsMessages,
    setMasterProtectionEnabled,
    setProtectionPreset,
  } = useCallShield();

  const [guideCategory, setGuideCategory] = useState<GuideCategory>('all');

  const active = settings.masterProtectionEnabled;
  const setupIncomplete = active && !permissionStatus.hasCallScreeningRole;
  const readiness = getReadinessScorePercent(permissionStatus);
  const presetTitle = PROTECTION_PRESET_INFO[settings.protectionPreset].title;
  const downloadedRegionsCount = offlineRegions.filter((r) => r.isDownloaded).length;

  const intelPreview = useMemo(
    () => buildThreatIntelligenceData(callLogs, phoneIntelList, smsMessages, '7D'),
    [callLogs, phoneIntelList, smsMessages]
  );

  const featureCatalog: FeatureGuideItem[] = useMemo(
    () => [
      {
        id: 'threat-intel',
        title: 'Threat Intelligence Trends',
        plainDescription: 'Explore 7-day, 30-day & 90-day scam patterns and filtering charts.',
        category: 'calls',
        destination: 'threat_intel',
        icon: <BarChart3 className="h-4.5 w-4.5" />,
        accentBg: 'bg-[var(--shield-gold-bg)]',
        accentText: 'text-[var(--shield-gold)]',
        statusNote: 'Interactive Charts',
      },
      {
        id: 'check-number',
        title: 'Check Any Number',
        plainDescription: 'See who called, carrier details, and scam risk before calling back.',
        category: 'calls',
        destination: 'check_number',
        icon: <PhoneCall className="h-4.5 w-4.5" />,
        accentBg: 'bg-[var(--shield-verified-bg)]',
        accentText: 'text-[var(--shield-verified)]',
        statusNote: 'Instant Lookup',
      },
      {
        id: 'call-inspector',
        title: 'Call Inspector, PDF & Share',
        plainDescription: 'Inspect calls, report scammers, export PDF reports, or share alerts.',
        category: 'calls',
        destination: 'calls_all',
        icon: <FileText className="h-4.5 w-4.5" />,
        accentBg: 'bg-[var(--shield-info-bg)]',
        accentText: 'text-[var(--shield-info)]',
        statusNote: 'PDF + Native Share',
      },
      {
        id: 'scan-links',
        title: 'Scan Links & Texts',
        plainDescription: 'Paste suspicious texts or URLs to spot fake delivery and bank scams.',
        category: 'messages',
        destination: 'scan_link',
        icon: <Link2 className="h-4.5 w-4.5" />,
        accentBg: 'bg-[var(--shield-caution-bg)]',
        accentText: 'text-[var(--shield-caution)]',
      },
      {
        id: 'smart-inbox',
        title: 'Smart OTP & Safe Inbox',
        plainDescription: 'Automatically separates 1-time passcodes from junk and phishing SMS.',
        category: 'messages',
        destination: 'smart_inbox',
        icon: <Inbox className="h-4.5 w-4.5" />,
        accentBg: 'bg-[var(--shield-verified-bg)]',
        accentText: 'text-[var(--shield-verified)]',
      },
      {
        id: 'auto-contacts',
        title: 'Auto-Labeled Contacts',
        plainDescription: 'Tags Frequent Callers, Recent Callers, and New Contacts automatically.',
        category: 'privacy',
        destination: 'contacts',
        icon: <Contact className="h-4.5 w-4.5" />,
        accentBg: 'bg-[var(--shield-gold-bg)]',
        accentText: 'text-[var(--shield-gold)]',
        statusNote: `${contacts.length} saved`,
      },
      {
        id: 'caller-card',
        title: 'My Caller Card',
        plainDescription: 'Create and share a verified digital caller card with friends or clients.',
        category: 'privacy',
        destination: 'my_caller_card',
        icon: <IdCard className="h-4.5 w-4.5" />,
        accentBg: 'bg-[var(--shield-gold-bg)]',
        accentText: 'text-[var(--shield-gold)]',
      },
      {
        id: 'tidy-duplicates',
        title: 'Tidy Duplicate Contacts',
        plainDescription: 'Safely merge repeated phonebook entries in one tap.',
        category: 'privacy',
        destination: 'duplicate_merger',
        icon: <GitMerge className="h-4.5 w-4.5" />,
        accentBg: 'bg-[var(--shield-caution-bg)]',
        accentText: 'text-[var(--shield-caution)]',
      },
      {
        id: 'offline-db',
        title: 'Offline Regional Spam Lists',
        plainDescription: 'Stop known robocallers even when you have weak or zero mobile data.',
        category: 'calls',
        destination: 'offline_db',
        icon: <Database className="h-4.5 w-4.5" />,
        accentBg: 'bg-[var(--shield-verified-bg)]',
        accentText: 'text-[var(--shield-verified)]',
        statusNote: `${downloadedRegionsCount} active`,
      },
      {
        id: 'safe-block',
        title: 'Safe List & Block List',
        plainDescription: 'Always let family through while permanently silencing repeat scammers.',
        category: 'calls',
        destination: 'safe_block_lists',
        icon: <ListChecks className="h-4.5 w-4.5" />,
        accentBg: 'bg-[var(--shield-danger-bg)]',
        accentText: 'text-[var(--shield-danger)]',
      },
      {
        id: 'overlay-style',
        title: 'Caller ID Card Style',
        plainDescription: 'Pick Compact Pill, Rich Card, or Full Alert Banner caller cards.',
        category: 'calls',
        destination: 'overlay_customizer',
        icon: <Layers className="h-4.5 w-4.5" />,
        accentBg: 'bg-[var(--shield-gold-bg)]',
        accentText: 'text-[var(--shield-gold)]',
      },
      {
        id: 'battery-saver',
        title: 'Battery Saver Mode',
        plainDescription: 'Cuts background sync frequency and softens motion to extend battery.',
        category: 'privacy',
        destination: 'settings_battery',
        icon: <BatteryCharging className="h-4.5 w-4.5" />,
        accentBg: 'bg-[var(--shield-verified-bg)]',
        accentText: 'text-[var(--shield-verified)]',
        statusNote: settings.batterySaverMode ? 'On' : 'Off',
      },
      {
        id: 'pin-privacy',
        title: 'App PIN & Privacy Center',
        plainDescription: 'Lock call history with a PIN, switch themes, or stay 100% offline.',
        category: 'privacy',
        destination: 'privacy_center',
        icon: <Lock className="h-4.5 w-4.5" />,
        accentBg: 'bg-[var(--shield-caution-bg)]',
        accentText: 'text-[var(--shield-caution)]',
        statusNote: settings.pinLockEnabled ? 'PIN On' : 'Unlocked',
      },
      {
        id: 'test-lab',
        title: 'Test My Shield Lab',
        plainDescription: 'Preview how real scam, unknown, or family calls look before they happen.',
        category: 'calls',
        destination: 'test_lab',
        icon: <FlaskConical className="h-4.5 w-4.5" />,
        accentBg: 'bg-[var(--shield-gold-bg)]',
        accentText: 'text-[var(--shield-gold)]',
      },
      {
        id: 'quick-jump',
        title: 'Quick Jump Palette (⌘K)',
        plainDescription: 'Search tabs, contacts, numbers, and settings from anywhere instantly.',
        category: 'privacy',
        destination: 'command_palette',
        icon: <Command className="h-4.5 w-4.5" />,
        accentBg: 'bg-[var(--shield-info-bg)]',
        accentText: 'text-[var(--shield-info)]',
      },
    ],
    [contacts.length, downloadedRegionsCount, settings.batterySaverMode, settings.pinLockEnabled]
  );

  const visibleFeatures = useMemo(
    () =>
      guideCategory === 'all'
        ? featureCatalog
        : featureCatalog.filter((item) => item.category === guideCategory),
    [featureCatalog, guideCategory]
  );

  return (
    <div className="space-y-5 pb-10">
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-3 min-w-0">
          <NtkCallShieldLogo size={42} showBadge />
          <div className="min-w-0">
            <h1 className="font-display truncate text-xl sm:text-2xl font-bold tracking-tight text-[var(--shield-ink)]">
              NTK CallShield
            </h1>
            <p className="truncate text-xs sm:text-sm text-[var(--shield-muted)]">
              Know before you answer · {settings.zeroTelemetryMode ? 'Works Offline — Local Database' : 'Cloud Assisted'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenFeature('command_palette')}
            style={{
              backgroundColor: 'var(--shield-glass-bg)',
              borderColor: 'var(--shield-glass-border)',
            }}
            className="hidden sm:inline-flex min-h-[44px] items-center gap-2 rounded-full border backdrop-blur-lg px-4 py-2 text-xs font-semibold text-[var(--shield-ink)] hover:border-[var(--shield-gold)] transition-colors whitespace-nowrap"
          >
            <Search className="h-3.5 w-3.5 text-[var(--shield-gold)]" />
            <span>Quick Jump</span>
            <kbd className="rounded bg-[var(--shield-surface-low)] px-1.5 py-0.5 font-mono-tabular text-[10px] text-[var(--shield-muted)]">
              ⌘K
            </kbd>
          </button>
        </div>
      </header>

      {/* ROW 1: Sovereign Active Shield Radar Hero (7 cols) + 2x2 Key Statistics Bento Grid (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section
          className="lg:col-span-7 relative flex flex-col justify-between overflow-hidden rounded-[28px] border p-5 sm:p-6 shadow-[0_24px_56px_-16px_rgba(0,0,0,0.58)]"
          style={{
            borderColor: active
              ? 'rgba(229, 199, 107, 0.28)'
              : 'rgba(217, 119, 6, 0.42)',
            background: active
              ? 'radial-gradient(circle at 28% 26%, rgba(201,162,39,0.12) 0%, transparent 55%), radial-gradient(circle at 78% 68%, rgba(16,185,129,0.12) 0%, transparent 55%), linear-gradient(155deg, #1E2026 0%, #15171B 58%, #101113 100%)'
              : 'radial-gradient(circle at 30% 25%, rgba(217,119,6,0.16) 0%, transparent 58%), linear-gradient(155deg, #211B16 0%, #161412 60%, #101113 100%)',
          }}
        >
          {/* Header inside Radar Card */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold tracking-wide text-[#E5C76B]">
                Active Shield Radar
              </span>
              <span className="text-xs text-[#A19E95]" aria-hidden="true">·</span>
              <span className="text-xs font-medium text-[#A19E95]">
                {active ? `${presetTitle} Mode` : 'Paused'}
              </span>
            </div>
            <InfoExplainChip
              title="Active Shield Radar"
              explanation="NTK CallShield checks incoming calls against your on-device spam list and carrier verification in under half a second. Saved contacts and your Safe List always ring through."
            />
          </div>

          {/* Centerpiece: Animated Champagne Gold & Safe Teal Radar + Status + Master Toggle */}
          <div className="relative z-10 my-5 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
            {/* Animated Radar Dial */}
            <div className="sm:col-span-5 flex flex-col items-center justify-center">
              <div className="relative flex h-44 w-44 items-center justify-center">
                {/* Outer Champagne & Teal Dual Ring */}
                <div
                  className="absolute inset-0 rounded-full"
                  style={{
                    border: '1.5px solid',
                    borderColor: active
                      ? 'rgba(229, 199, 107, 0.55)'
                      : 'rgba(217, 119, 6, 0.5)',
                    boxShadow: active
                      ? '0 0 28px rgba(229, 199, 107, 0.14), inset 0 0 24px rgba(16, 185, 129, 0.12)'
                      : '0 0 22px rgba(217, 119, 6, 0.14)',
                  }}
                />
                {/* Second Concentric Ring */}
                <div
                  className="absolute inset-4 rounded-full border"
                  style={{
                    borderColor: active
                      ? 'rgba(16, 185, 129, 0.36)'
                      : 'rgba(217, 119, 6, 0.28)',
                  }}
                />
                {/* Third Concentric Ring */}
                <div
                  className="absolute inset-8 rounded-full border"
                  style={{
                    borderColor: active
                      ? 'rgba(229, 199, 107, 0.26)'
                      : 'rgba(217, 119, 6, 0.22)',
                  }}
                />

                {/* Smooth Rotating Conic Radar Sweep (Compositor transform-only) */}
                {active && (
                  <div
                    className={`pointer-events-none absolute inset-[2px] rounded-full ${
                      settings.batterySaverMode ? '' : 'animate-radar-sweep'
                    }`}
                    style={{
                      background:
                        'conic-gradient(from 0deg, rgba(229,199,107,0.34) 0deg, rgba(16,185,129,0.22) 56deg, transparent 115deg, transparent 360deg)',
                    }}
                  />
                )}

                {/* Center Crest Disc */}
                <div className="relative z-10 flex h-24 w-24 items-center justify-center rounded-full border border-[#E5C76B]/45 bg-[#121418] shadow-[0_8px_24px_rgba(0,0,0,0.6)]">
                  <NtkCallShieldLogo size={76} showBadge={false} showSignalWaves={false} />
                </div>
              </div>

              <p
                className="mt-2.5 text-[11px] font-bold tracking-[0.14em]"
                style={{ color: active ? '#10B981' : '#F59E0B' }}
              >
                {active ? 'PROTECTION ACTIVE' : 'PROTECTION PAUSED'}
              </p>
            </div>

            {/* Right Hero Summary + Master Switch + Quick Segmented Comfort Selector */}
            <div className="sm:col-span-7 space-y-3.5 text-center sm:text-left">
              <div className="space-y-1">
                <h2 className="font-display text-2xl sm:text-[26px] font-bold text-[#F5F5F4] leading-tight">
                  {active ? 'NTK CallShield is Active' : 'Protection is Paused'}
                </h2>
                <p className="text-xs sm:text-sm text-[#A19E95] leading-relaxed">
                  {!active
                    ? 'Scam screening is turned off right now. Switch Master Protection back on below.'
                    : setupIncomplete
                    ? 'Almost ready — finish quick setup so live incoming calls are screened automatically.'
                    : 'Known scammers are blocked quietly while family, doctors, and saved contacts ring through.'}
                </p>
              </div>

              {setupIncomplete && (
                <button
                  type="button"
                  onClick={onFinishSetupClick}
                  className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-2xl border border-[#D97706]/50 bg-[#D97706]/15 px-4 py-2 text-left hover:bg-[#D97706]/22 transition-colors"
                >
                  <span className="truncate text-xs font-semibold text-[#FDE68A]">
                    Finish 1-Minute Setup · {readiness}% ready
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#FDE68A]" />
                </button>
              )}

              {/* Master Protection Switch */}
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#14161A]/85 px-4 py-3 text-left">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#F5F5F4]">Master Protection</p>
                  <p className="text-xs text-[#A19E95]">
                    {active ? `Active in ${presetTitle} mode` : 'Tap switch to turn back on'}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={active}
                  aria-label="Master Protection"
                  onClick={() => setMasterProtectionEnabled(!active)}
                  className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition-colors ${
                    active
                      ? 'border-[#10B981]/60 bg-[#10B981]'
                      : 'border-white/20 bg-white/15'
                  }`}
                >
                  <span
                    className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                      active ? 'translate-x-7' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Hero Row: 1-Tap Comfort Switcher + Champagne Test My Shield CTA (matches Phone 2) */}
          <div className="relative z-10 space-y-3 pt-1">
            <div className="space-y-1.5">
              <p className="text-center sm:text-left text-xs font-medium text-[#A19E95]">
                Simple 1-tap protection comfort levels
              </p>
              <div
                role="group"
                aria-label="Quick comfort level selector"
                className="grid grid-cols-3 gap-1 rounded-full border border-white/10 bg-[#121316] p-1"
              >
                {Object.values(ProtectionPreset).map((preset) => {
                  const info = PROTECTION_PRESET_INFO[preset];
                  const selected = settings.protectionPreset === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setProtectionPreset(preset)}
                      className={`min-h-[40px] rounded-full px-3 text-xs font-semibold transition-all whitespace-nowrap ${
                        selected
                          ? 'border border-[#E5C76B]/75 bg-[#242119] text-[#E5C76B]'
                          : 'text-[#A19E95] hover:text-[#F5F5F4]'
                      }`}
                    >
                      {info.title}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={onTestShieldClick}
              className="btn-champagne flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-bold whitespace-nowrap"
            >
              <FlaskConical className="h-4 w-4" />
              <span>Test My Shield</span>
            </button>
          </div>
        </section>

        {/* Sophisticated 2x2 Statistics Bento Grid (5 cols) */}
        <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
          <PremiumCard
            variant="glass"
            onClick={() => onOpenCallsTab(CallFilter.ALL)}
            className="flex flex-col justify-between p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--shield-muted)]">
                Calls Checked
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--shield-verified-bg)] text-[var(--shield-verified)]">
                <Activity className="h-4 w-4" />
              </span>
            </div>
            <div className="my-2">
              <p className="font-mono-tabular text-3xl font-bold tracking-tight text-[var(--shield-ink)]">
                {weeklySummary.callsChecked}
              </p>
            </div>
            <p className="text-[11px] font-medium text-[var(--shield-muted)]">
              7-day total · Tap to view log
            </p>
          </PremiumCard>

          <PremiumCard
            variant="glass"
            onClick={() => onOpenCallsTab(CallFilter.BLOCKED)}
            className="flex flex-col justify-between p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--shield-muted)]">
                Scams Stopped
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--shield-danger-bg)] text-[var(--shield-danger)]">
                <ShieldAlert className="h-4 w-4" />
              </span>
            </div>
            <div className="my-2">
              <p className="font-mono-tabular text-3xl font-bold tracking-tight text-[var(--shield-danger)]">
                {weeklySummary.scamsStopped}
              </p>
            </div>
            <p className="text-[11px] font-medium text-[var(--shield-muted)]">
              {intelPreview.blockRatePercent}% threat rate · Auto-blocked
            </p>
          </PremiumCard>

          <PremiumCard
            variant="glass"
            onClick={onScanLinkClick}
            className="flex flex-col justify-between p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--shield-muted)]">
                Bad Links Caught
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--shield-caution-bg)] text-[var(--shield-caution)]">
                <Link2 className="h-4 w-4" />
              </span>
            </div>
            <div className="my-2">
              <p className="font-mono-tabular text-3xl font-bold tracking-tight text-[var(--shield-caution)]">
                {weeklySummary.badLinksCaught}
              </p>
            </div>
            <p className="text-[11px] font-medium text-[var(--shield-muted)]">
              Phishing &amp; SMS alerts
            </p>
          </PremiumCard>

          <PremiumCard
            variant="glass"
            onClick={onOpenThreatIntel}
            className="flex flex-col justify-between p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--shield-muted)]">
                Time Reclaimed
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--shield-gold-bg)] text-[var(--shield-gold)]">
                <Clock className="h-4 w-4" />
              </span>
            </div>
            <div className="my-2">
              <p className="font-mono-tabular text-3xl font-bold tracking-tight text-[var(--shield-gold)]">
                {weeklySummary.timeSavedMinutes}m
              </p>
            </div>
            <p className="text-[11px] font-semibold text-[var(--shield-verified)]">
              {intelPreview.avgScreeningLatencyMs} ms avg · View trends →
            </p>
          </PremiumCard>
        </div>
      </div>

      {/* ROW 2: Quick Actions + Live Recharts Filtering Trend | Comfort Level Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-4">
          {/* 3-Up Quick Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <PremiumCard
              variant="glass"
              onClick={onCheckNumberClick}
              className="flex min-h-[104px] flex-row sm:flex-col items-center sm:justify-center gap-3 sm:gap-2 p-4 text-left sm:text-center"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--shield-verified-bg)] text-[var(--shield-verified)]">
                <PhoneCall className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--shield-ink)]">Check a Number</p>
                <p className="text-[11px] text-[var(--shield-muted)]">Caller ID &amp; risk</p>
              </div>
            </PremiumCard>

            <PremiumCard
              variant="glass"
              onClick={onScanLinkClick}
              className="flex min-h-[104px] flex-row sm:flex-col items-center sm:justify-center gap-3 sm:gap-2 p-4 text-left sm:text-center"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--shield-caution-bg)] text-[var(--shield-caution)]">
                <Link2 className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--shield-ink)]">Scan Link / SMS</p>
                <p className="text-[11px] text-[var(--shield-muted)]">Spot fake messages</p>
              </div>
            </PremiumCard>

            <PremiumCard
              variant="glass"
              onClick={onTestShieldClick}
              className="flex min-h-[104px] flex-row sm:flex-col items-center sm:justify-center gap-3 sm:gap-2 p-4 text-left sm:text-center"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--shield-gold-bg)] text-[var(--shield-gold)]">
                <FlaskConical className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--shield-ink)]">Test My Shield</p>
                <p className="text-[11px] text-[var(--shield-muted)]">Live call simulator</p>
              </div>
            </PremiumCard>
          </div>

          {/* Interactive Recharts Weekly Filtering Pulse */}
          <PremiumCard variant="glass" className="p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-[var(--shield-ink)]">
                  7-Day Call Filtering Pulse
                </h2>
                <p className="text-xs text-[var(--shield-muted)]">
                  Safe calls vs blocked scams · Top threat: {intelPreview.peakThreatLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenThreatIntel}
                className="btn-champagne inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold whitespace-nowrap"
              >
                <BarChart3 className="h-3.5 w-3.5" />
                <span>Threat Intel</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={intelPreview.series}
                  margin={{ top: 6, right: 8, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="homeSafeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.34} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="homeBlockedGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#DC2626" stopOpacity={0.34} />
                      <stop offset="95%" stopColor="#DC2626" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'var(--shield-muted)', fontSize: 11 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--shield-surface)',
                      borderColor: 'var(--shield-border)',
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="verifiedSafe"
                    name="Safe Calls"
                    stroke="#10B981"
                    strokeWidth={2.2}
                    fill="url(#homeSafeGrad)"
                    isAnimationActive={!settings.batterySaverMode}
                  />
                  <Area
                    type="monotone"
                    dataKey="blocked"
                    name="Blocked Scams"
                    stroke="#DC2626"
                    strokeWidth={2.2}
                    fill="url(#homeBlockedGrad)"
                    isAnimationActive={!settings.batterySaverMode}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </PremiumCard>
        </div>

        {/* Right Column (5 cols): Detailed Protection Comfort Level Cards */}
        <PremiumCard variant="glass" className="lg:col-span-5 p-4 sm:p-5 space-y-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--shield-ink)]">
              Protection Comfort Levels
            </h2>
            <p className="text-xs text-[var(--shield-muted)]">
              Pick how gently or strictly unknown callers are handled.
            </p>
          </div>

          <div className="space-y-2.5">
            {Object.values(ProtectionPreset).map((preset) => {
              const info = PROTECTION_PRESET_INFO[preset];
              const selected = settings.protectionPreset === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setProtectionPreset(preset)}
                  className={`flex min-h-[64px] w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
                    selected
                      ? 'border-[var(--shield-gold)] bg-[var(--shield-gold-bg)]'
                      : 'border-[var(--shield-border)] bg-[var(--shield-surface-low)]/75 hover:border-[var(--shield-gold-border)]'
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[var(--shield-ink)]">
                        {info.title}
                      </span>
                      {info.badge && (
                        <span className="text-xs font-semibold text-[var(--shield-gold)]">
                          · {info.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--shield-muted)]">{info.subtitle}</p>
                  </div>
                  {selected && (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--shield-gold)]" />
                  )}
                </button>
              );
            })}
          </div>
        </PremiumCard>
      </div>

      {/* ROW 3: Scam Activity Heatmap */}
      <ScamActivityHeatmap variant="glass" />

      {/* ROW 4: Interactive Beginner-Friendly Feature Directory */}
      <PremiumCard variant="glass" className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--shield-ink)]">
              Everything CallShield Does For You
            </h2>
            <p className="text-xs sm:text-sm text-[var(--shield-muted)]">
              New to call protection? Tap any tool below to open it right away.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', `All (${featureCatalog.length})`],
                ['calls', 'Calls & Scams'],
                ['messages', 'Texts & Links'],
                ['privacy', 'Contacts & Privacy'],
              ] as Array<[GuideCategory, string]>
            ).map(([cat, label]) => {
              const selected = guideCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setGuideCategory(cat)}
                  className={`min-h-[38px] rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                    selected
                      ? 'border-[var(--shield-gold)] bg-[var(--shield-gold-bg)] text-[var(--shield-gold)]'
                      : 'border-[var(--shield-border)] bg-[var(--shield-surface-low)] text-[var(--shield-muted)] hover:text-[var(--shield-ink)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {visibleFeatures.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onOpenFeature(item.destination)}
              className="group flex min-h-[96px] items-start gap-3 rounded-2xl border border-[var(--shield-border)] bg-[var(--shield-surface-low)]/75 p-3.5 text-left transition-all hover:border-[var(--shield-gold-border)] hover:bg-[var(--shield-surface)]"
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.accentBg} ${item.accentText}`}
              >
                {item.icon}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-bold text-[var(--shield-ink)]">
                    {item.title}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--shield-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--shield-gold)]" />
                </div>
                <p className="text-xs leading-relaxed text-[var(--shield-muted)]">
                  {item.plainDescription}
                </p>
                {item.statusNote && (
                  <p className="text-[11px] font-semibold text-[var(--shield-gold)]">
                    {item.statusNote}
                  </p>
                )}
              </div>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--shield-border)] bg-[var(--shield-surface-low)]/80 px-4 py-3 text-xs text-[var(--shield-muted)]">
          <span className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-[var(--shield-verified)] shrink-0" />
            <span>
              <strong className="text-[var(--shield-ink)]">Zero ads &amp; no tracking:</strong>{' '}
              your contacts and call history stay privately on your device.
            </span>
          </span>
          <button
            type="button"
            onClick={() => onOpenFeature('missions')}
            className="inline-flex min-h-[36px] items-center gap-1.5 font-semibold text-[var(--shield-gold)] hover:underline whitespace-nowrap"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>View Guardian Missions &amp; Badges</span>
          </button>
        </div>
      </PremiumCard>
    </div>
  );
};
