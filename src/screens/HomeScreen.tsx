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
  Palette,
  PhoneCall,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';
import { NtkCallShieldLogo } from '../components/NtkCallShieldLogo';
import { PremiumCard, StatusPillBadge } from '../components/SafetyUi';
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
  const ringColor = !active || setupIncomplete ? '#F59E0B' : '#2DD4BF';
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
        accentBg: 'bg-[var(--shield-verified-bg)]',
        accentText: 'text-[var(--shield-verified)]',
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
        statusNote: 'Animated Scan',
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
        accentBg: 'bg-[var(--shield-info-bg)]',
        accentText: 'text-[var(--shield-info)]',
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
        accentBg: 'bg-[var(--shield-verified-bg)]',
        accentText: 'text-[var(--shield-verified)]',
        statusNote: `${contacts.length} saved`,
      },
      {
        id: 'caller-card',
        title: 'My Caller Card',
        plainDescription: 'Create and share a verified digital caller card with friends or clients.',
        category: 'privacy',
        destination: 'my_caller_card',
        icon: <IdCard className="h-4.5 w-4.5" />,
        accentBg: 'bg-[var(--shield-caution-bg)]',
        accentText: 'text-[var(--shield-caution)]',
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
        plainDescription: 'Pick Compact, Detailed, or Minimalist incoming call banner cards.',
        category: 'calls',
        destination: 'overlay_customizer',
        icon: <Layers className="h-4.5 w-4.5" />,
        accentBg: 'bg-[var(--shield-info-bg)]',
        accentText: 'text-[var(--shield-info)]',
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
        accentBg: 'bg-[var(--shield-caution-bg)]',
        accentText: 'text-[var(--shield-caution)]',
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
              Private, calm protection — know who is calling before you answer.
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
            className="hidden sm:inline-flex min-h-[40px] items-center gap-2 rounded-full border backdrop-blur-lg px-3.5 py-1.5 text-xs font-semibold text-[var(--shield-ink)] shadow-xs hover:border-[var(--shield-verified)] whitespace-nowrap"
          >
            <Search className="h-3.5 w-3.5 text-[var(--shield-verified)]" />
            <span>Quick Jump</span>
            <kbd className="rounded bg-[var(--shield-surface-low)] px-1.5 py-0.5 font-mono-tabular text-[10px] text-[var(--shield-muted)]">
              ⌘K
            </kbd>
          </button>

          <span className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--shield-verified)]/30 bg-[var(--shield-verified-bg)] px-3 py-1 text-xs font-semibold text-[var(--shield-verified)] whitespace-nowrap">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{settings.zeroTelemetryMode ? '100% On-Device' : 'Cloud Assisted'}</span>
          </span>
        </div>
      </header>

      {/* ROW 1: Glassmorphic Hero + 2x2 Key Statistics Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Glassmorphic Sanctuary Hero Shield (7 cols) */}
        <section
          className="lg:col-span-7 relative flex flex-col justify-between overflow-hidden rounded-[28px] border border-white/20 p-5 sm:p-6 backdrop-blur-xl shadow-[0_20px_50px_-12px_rgba(9,23,27,0.45),inset_0_1px_0_rgba(255,255,255,0.22)]"
          style={{
            background: active
              ? 'linear-gradient(135deg, rgba(9, 23, 27, 0.94) 0%, rgba(13, 45, 43, 0.90) 52%, rgba(11, 90, 77, 0.88) 100%)'
              : 'linear-gradient(135deg, rgba(23, 20, 17, 0.94) 0%, rgba(43, 32, 20, 0.90) 58%, rgba(64, 42, 18, 0.88) 100%)',
          }}
        >
          <div
            className="pointer-events-none absolute -right-14 -top-14 h-72 w-72 rounded-full"
            style={{
              background: `radial-gradient(circle, ${
                active ? 'rgba(45,212,191,0.26)' : 'rgba(245,158,11,0.26)'
              } 0%, transparent 70%)`,
            }}
          />

          <div className="relative z-10 space-y-4">
            <div className="flex items-start sm:items-center gap-4">
              <div className="relative flex h-[72px] w-[72px] shrink-0 items-center justify-center">
                {active && (
                  <>
                    <span
                      className={`absolute inset-1 rounded-full border ${
                        settings.batterySaverMode ? '' : 'animate-pulse'
                      }`}
                      style={{ borderColor: `${ringColor}4D` }}
                    />
                    <span
                      className="absolute inset-0 rounded-full border"
                      style={{ borderColor: `${ringColor}24` }}
                    />
                  </>
                )}
                <NtkCallShieldLogo size={48} showBadge />
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-xs font-semibold text-[#99F6E4]">
                  {active ? `${presetTitle} Protection Active` : 'Protection Paused'}
                  {settings.batterySaverMode ? ' · Battery Saver On' : ''}
                </p>
                <h2 className="font-display text-2xl sm:text-[28px] font-bold text-white leading-tight">
                  {active ? 'Your Phone Is Protected' : 'Protection Is Paused'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-200/90 leading-relaxed">
                  {!active
                    ? 'Scam screening is turned off right now. Switch Master Protection back on below.'
                    : setupIncomplete
                    ? 'Almost ready — tap Finish Setup below so live incoming calls are screened automatically.'
                    : 'Known scammers are blocked quietly while family, doctors, and saved contacts ring through.'}
                </p>
              </div>
            </div>

            {setupIncomplete && (
              <button
                type="button"
                onClick={onFinishSetupClick}
                className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-2xl border border-amber-300/45 bg-amber-400/15 backdrop-blur-md px-4 py-2.5 text-left hover:bg-amber-400/20"
              >
                <span className="truncate text-xs sm:text-sm font-semibold text-amber-100">
                  Finish 1-Minute Setup · Live Blocking ({readiness}% ready)
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-amber-100" />
              </button>
            )}
          </div>

          <div className="relative z-10 mt-5 space-y-3">
            {/* Frosted Glass Lookup Trigger */}
            <button
              type="button"
              onClick={onCheckNumberClick}
              className="flex min-h-[50px] w-full items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/10 backdrop-blur-md px-4 py-2.5 text-left transition-colors hover:bg-white/15"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Search className="h-4.5 w-4.5 shrink-0 text-[#5EEAD4]" />
                <span className="truncate text-xs sm:text-sm text-slate-100">
                  Got an unknown number? Paste or type to check safety...
                </span>
              </span>
              <span className="rounded-xl bg-[#0B7A69] px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0">
                Check Now
              </span>
            </button>

            {/* Frosted Master Protection Switch */}
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-black/20 backdrop-blur-md px-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white">Master Protection</p>
                <p className="text-xs text-slate-300">
                  {active
                    ? `Screening calls in ${presetTitle} mode`
                    : 'Tap switch to resume scam blocking'}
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
                    ? 'border-[#2DD4BF]/60 bg-[#0B7A69]'
                    : 'border-white/25 bg-white/20'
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
        </section>

        {/* Sophisticated 2x2 Glassmorphic Statistics Bento Grid (5 cols) */}
        <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
          <PremiumCard
            variant="glass"
            onClick={() => onOpenCallsTab(CallFilter.ALL)}
            className="flex flex-col justify-between p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--shield-muted)]">
                Calls Screened
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--shield-info-bg)] text-[var(--shield-info)]">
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
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--shield-verified-bg)] text-[var(--shield-verified)]">
                <Clock className="h-4 w-4" />
              </span>
            </div>
            <div className="my-2">
              <p className="font-mono-tabular text-3xl font-bold tracking-tight text-[var(--shield-verified)]">
                {weeklySummary.timeSavedMinutes}m
              </p>
            </div>
            <p className="text-[11px] font-semibold text-[var(--shield-verified)]">
              {intelPreview.avgScreeningLatencyMs} ms avg · View trends →
            </p>
          </PremiumCard>
        </div>
      </div>

      {/* ROW 2: Quick Actions + Live Recharts Filtering Trend | Comfort Level */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-4">
          {/* 3-Up Glassmorphic Quick Actions */}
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
                <p className="text-sm font-bold text-[var(--shield-ink)]">Check Number</p>
                <p className="text-[11px] text-[var(--shield-muted)]">Caller ID &amp; risk</p>
              </div>
            </PremiumCard>

            <PremiumCard
              variant="glass"
              onClick={onScanLinkClick}
              className="flex min-h-[104px] flex-row sm:flex-col items-center sm:justify-center gap-3 sm:gap-2 p-4 text-left sm:text-center"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--shield-info-bg)] text-[var(--shield-info)]">
                <Link2 className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--shield-ink)]">Scan Link or SMS</p>
                <p className="text-[11px] text-[var(--shield-muted)]">Spot fake messages</p>
              </div>
            </PremiumCard>

            <PremiumCard
              variant="glass"
              onClick={onTestShieldClick}
              className="flex min-h-[104px] flex-row sm:flex-col items-center sm:justify-center gap-3 sm:gap-2 p-4 text-left sm:text-center"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--shield-caution-bg)] text-[var(--shield-caution)]">
                <FlaskConical className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--shield-ink)]">Test My Shield</p>
                <p className="text-[11px] text-[var(--shield-muted)]">Safe call practice</p>
              </div>
            </PremiumCard>
          </div>

          {/* Interactive Recharts Weekly Filtering Pulse + Link to Full Threat Intel Tab */}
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
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#0B7A69] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#095F52] whitespace-nowrap"
              >
                <BarChart3 className="h-3.5 w-3.5" />
                <span>Threat Intelligence</span>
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
                      <stop offset="5%" stopColor="#0B7A69" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#0B7A69" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="homeBlockedGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#DC2626" stopOpacity={0.36} />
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
                    stroke="#0B7A69"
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

        {/* Right Column (5 cols): Glassmorphic Comfort Level Card */}
        <PremiumCard variant="glass" className="lg:col-span-5 p-4 sm:p-5 space-y-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--shield-ink)]">
              Choose Your Comfort Level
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
                  className={`flex min-h-[60px] w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
                    selected
                      ? 'border-[var(--shield-verified)] bg-[var(--shield-verified-bg)]/60'
                      : 'border-[var(--shield-border)] bg-[var(--shield-surface-low)]/75 hover:border-[var(--shield-verified)]/45'
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[var(--shield-ink)]">
                        {info.title}
                      </span>
                      {info.badge && <StatusPillBadge text={info.badge} tone="verified" />}
                    </div>
                    <p className="text-xs text-[var(--shield-muted)]">{info.subtitle}</p>
                  </div>
                  {selected && (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--shield-verified)]" />
                  )}
                </button>
              );
            })}
          </div>
        </PremiumCard>
      </div>

      {/* ROW 3: Glassmorphic Scam Activity Heatmap */}
      <ScamActivityHeatmap variant="glass" />

      {/* ROW 4: Interactive Beginner-Friendly Feature Directory */}
      <PremiumCard variant="glass" className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4.5 w-4.5 text-[var(--shield-verified)]" />
              <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--shield-ink)]">
                Everything CallShield Does For You
              </h2>
            </div>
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
                  className={`min-h-[34px] rounded-full border px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                    selected
                      ? 'border-[var(--shield-verified)] bg-[var(--shield-verified-bg)] text-[var(--shield-verified)]'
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
              className="group flex min-h-[96px] items-start gap-3 rounded-2xl border border-[var(--shield-border)] bg-[var(--shield-surface-low)]/70 p-3.5 text-left transition-all hover:border-[var(--shield-verified)] hover:bg-[var(--shield-surface)]"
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
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--shield-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--shield-verified)]" />
                </div>
                <p className="text-xs leading-relaxed text-[var(--shield-muted)]">
                  {item.plainDescription}
                </p>
                {item.statusNote && (
                  <p className="text-[11px] font-semibold text-[var(--shield-verified)]">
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
            className="inline-flex items-center gap-1 font-semibold text-[var(--shield-verified)] hover:underline whitespace-nowrap"
          >
            <Palette className="h-3.5 w-3.5" />
            <span>View Safety Missions &amp; Badges</span>
          </button>
        </div>
      </PremiumCard>
    </div>
  );
};
