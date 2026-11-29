import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BatteryCharging,
  CloudOff,
  Contact,
  Database,
  FlaskConical,
  Home,
  IdCard,
  Layers,
  Link2,
  ListChecks,
  Lock,
  MessageSquare,
  Palette,
  Phone,
  Search,
  Settings,
  Shield,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { ThemeMode } from '../domain/models';
import { PhoneNumberNormalizer } from '../domain/phoneNumberNormalizer';
import { useCallShield } from '../state/CallShieldContext';

export type PaletteMainTab = 'home' | 'calls' | 'intel' | 'check' | 'contacts' | 'settings';
export type PaletteSubRoute =
  | null
  | 'test_lab'
  | 'offline_db'
  | 'safe_block_lists'
  | 'duplicate_merger'
  | 'my_caller_card'
  | 'privacy_center'
  | 'overlay_customizer'
  | 'missions';

interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
  onNavigateTab: (tab: PaletteMainTab, checkSection?: number) => void;
  onOpenSubRoute: (route: Exclude<PaletteSubRoute, null>) => void;
  onOpenCallsForNumber: (num: string) => void;
  onInspectNumberInCheck: (num: string) => void;
  onOpenSettingsWithAdvanced: () => void;
  onOpenSetupWizard: () => void;
}

interface PaletteItem {
  id: string;
  group: 'Navigation' | 'Settings' | 'Contacts' | 'Lookup';
  title: string;
  subtitle: string;
  badge?: string;
  keywords: string;
  icon: React.ReactNode;
  onSelect: () => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  open,
  onClose,
  onNavigateTab,
  onOpenSubRoute,
  onOpenCallsForNumber,
  onInspectNumberInCheck,
  onOpenSettingsWithAdvanced,
  onOpenSetupWizard,
}) => {
  const {
    settings,
    contacts,
    usingDemoData,
    setMasterProtectionEnabled,
    setBatterySaverMode,
    setZeroTelemetryMode,
    togglePinLock,
    setThemeMode,
    setBlockHiddenNumbers,
    setBlockUnverifiedVoip,
    setRepeatedCallerBypass,
    clearDemoData,
  } = useCallShield();

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(timer);
  }, [open]);

  const allItems = useMemo<PaletteItem[]>(() => {
    const navItems: PaletteItem[] = [
      {
        id: 'nav-home',
        group: 'Navigation',
        title: 'Home Dashboard',
        subtitle: 'Protection status, presets & 7-day safety summary',
        keywords: 'home dashboard overview shield stats',
        icon: <Home className="h-4 w-4" />,
        onSelect: () => onNavigateTab('home'),
      },
      {
        id: 'nav-calls',
        group: 'Navigation',
        title: 'Recent Calls',
        subtitle: 'Blocked, verified & missed call log with SIM filters',
        keywords: 'calls history log blocked sim dialpad',
        icon: <Phone className="h-4 w-4" />,
        onSelect: () => onNavigateTab('calls'),
      },
      {
        id: 'nav-intel',
        group: 'Navigation',
        title: 'Threat Intelligence Dashboard',
        subtitle: '7D/30D/90D filtering trends, scam patterns & carrier trust charts',
        keywords: 'threat intelligence analytics charts trends recharts heatmap',
        icon: <BarChart3 className="h-4 w-4" />,
        onSelect: () => onNavigateTab('intel'),
      },
      {
        id: 'nav-check-phone',
        group: 'Navigation',
        title: 'Reverse Phone Lookup',
        subtitle: 'Check any phone number for scam risk & carrier signals',
        keywords: 'check phone lookup reverse caller id spam',
        icon: <Search className="h-4 w-4" />,
        onSelect: () => onNavigateTab('check', 0),
      },
      {
        id: 'nav-check-link',
        group: 'Navigation',
        title: 'Link & Text Phishing Scanner',
        subtitle: 'Inspect suspicious URLs and SMS messages',
        keywords: 'link url phishing sms scanner text check',
        icon: <Link2 className="h-4 w-4" />,
        onSelect: () => onNavigateTab('check', 1),
      },
      {
        id: 'nav-check-inbox',
        group: 'Navigation',
        title: 'Smart SMS Inbox',
        subtitle: 'Codes, alerts, promos & blocked scam texts',
        keywords: 'sms inbox otp codes messages alerts',
        icon: <MessageSquare className="h-4 w-4" />,
        onSelect: () => onNavigateTab('check', 2),
      },
      {
        id: 'nav-contacts',
        group: 'Navigation',
        title: 'Contacts Directory',
        subtitle: 'Search saved contacts, duplicates & JSON backup',
        keywords: 'contacts phonebook directory backup',
        icon: <Contact className="h-4 w-4" />,
        onSelect: () => onNavigateTab('contacts'),
      },
      {
        id: 'nav-settings',
        group: 'Navigation',
        title: 'Settings',
        subtitle: 'Theme, Battery Saver, App Lock, Offline Mode & Rules',
        keywords: 'settings preferences configuration',
        icon: <Settings className="h-4 w-4" />,
        onSelect: () => onNavigateTab('settings'),
      },
      {
        id: 'sub-test-lab',
        group: 'Navigation',
        title: 'Test My Shield (Simulator)',
        subtitle: 'Simulate scam, bank, delivery & repeat caller checks',
        keywords: 'test lab simulator demo scenario overlay',
        icon: <FlaskConical className="h-4 w-4" />,
        onSelect: () => onOpenSubRoute('test_lab'),
      },
      {
        id: 'sub-offline-db',
        group: 'Navigation',
        title: 'Offline Threat Lists',
        subtitle: 'Manage regional spam database packs & delta updates',
        keywords: 'offline database regions delta update packs',
        icon: <Database className="h-4 w-4" />,
        onSelect: () => onOpenSubRoute('offline_db'),
      },
      {
        id: 'sub-safe-block',
        group: 'Navigation',
        title: 'Safe List & Block List',
        subtitle: 'Manage trusted & blocked phone numbers',
        keywords: 'safe whitelist blocklist blacklist numbers',
        icon: <ListChecks className="h-4 w-4" />,
        onSelect: () => onOpenSubRoute('safe_block_lists'),
      },
      {
        id: 'sub-privacy',
        group: 'Navigation',
        title: 'Privacy Center & Directory Opt-Out',
        subtitle: 'Inspect audit log & unlist your phone number',
        keywords: 'privacy center audit log unlist opt out',
        icon: <ShieldAlert className="h-4 w-4" />,
        onSelect: () => onOpenSubRoute('privacy_center'),
      },
      {
        id: 'sub-overlay',
        group: 'Navigation',
        title: 'Caller ID Popup Style',
        subtitle: 'Customize floating banner style & vertical position',
        keywords: 'overlay popup caller id style position',
        icon: <Layers className="h-4 w-4" />,
        onSelect: () => onOpenSubRoute('overlay_customizer'),
      },
      {
        id: 'sub-card',
        group: 'Navigation',
        title: 'My Caller Card',
        subtitle: 'Edit your personal caller profile & photo',
        keywords: 'caller card profile photo identity',
        icon: <IdCard className="h-4 w-4" />,
        onSelect: () => onOpenSubRoute('my_caller_card'),
      },
      {
        id: 'sub-missions',
        group: 'Navigation',
        title: 'Guardian Badges & Missions',
        subtitle: 'View guardian points, badges & safety progress',
        keywords: 'missions badges points achievements',
        icon: <Trophy className="h-4 w-4" />,
        onSelect: () => onOpenSubRoute('missions'),
      },
      {
        id: 'sub-wizard',
        group: 'Navigation',
        title: 'Phone Permissions & Setup Wizard',
        subtitle: 'Re-run onboarding steps and readiness toggles',
        keywords: 'setup wizard onboarding permissions',
        icon: <Shield className="h-4 w-4" />,
        onSelect: onOpenSetupWizard,
      },
    ];

    const settingItems: PaletteItem[] = [
      {
        id: 'set-battery-saver',
        group: 'Settings',
        title: 'Toggle Battery Saver Mode',
        subtitle: 'Reduces sync frequency to 60m and disables animations',
        badge: settings.batterySaverMode ? 'ON' : 'OFF',
        keywords: 'battery saver power efficiency sync animations',
        icon: <BatteryCharging className="h-4 w-4" />,
        onSelect: () => setBatterySaverMode(!settings.batterySaverMode),
      },
      {
        id: 'set-master-shield',
        group: 'Settings',
        title: 'Toggle Master Protection',
        subtitle: 'Pause or resume call screening shield',
        badge: settings.masterProtectionEnabled ? 'Active' : 'Paused',
        keywords: 'master protection toggle shield pause resume',
        icon: <Shield className="h-4 w-4" />,
        onSelect: () => setMasterProtectionEnabled(!settings.masterProtectionEnabled),
      },
      {
        id: 'set-offline-mode',
        group: 'Settings',
        title: 'Toggle Private Offline-Only Mode',
        subtitle: 'Keep all lookups on-device with zero network egress',
        badge: settings.zeroTelemetryMode ? 'Offline' : 'Cloud',
        keywords: 'private offline zero telemetry mode',
        icon: <CloudOff className="h-4 w-4" />,
        onSelect: () => setZeroTelemetryMode(!settings.zeroTelemetryMode),
      },
      {
        id: 'set-pin-lock',
        group: 'Settings',
        title: 'Toggle 4-Digit PIN App Lock',
        subtitle: 'Protect NTK CallShield with PIN lock',
        badge: settings.pinLockEnabled ? 'ON' : 'OFF',
        keywords: 'app lock pin security biometric',
        icon: <Lock className="h-4 w-4" />,
        onSelect: () => togglePinLock(!settings.pinLockEnabled),
      },
      {
        id: 'set-theme-light',
        group: 'Settings',
        title: 'Theme: Light Mode',
        subtitle: 'Switch appearance to Light theme',
        badge: settings.themeMode === ThemeMode.LIGHT ? 'Active' : undefined,
        keywords: 'theme appearance light bright',
        icon: <Palette className="h-4 w-4" />,
        onSelect: () => setThemeMode(ThemeMode.LIGHT),
      },
      {
        id: 'set-theme-dark',
        group: 'Settings',
        title: 'Theme: Dark Mode',
        subtitle: 'Switch appearance to Dark slate theme',
        badge: settings.themeMode === ThemeMode.DARK ? 'Active' : undefined,
        keywords: 'theme appearance dark night',
        icon: <Palette className="h-4 w-4" />,
        onSelect: () => setThemeMode(ThemeMode.DARK),
      },
      {
        id: 'set-theme-amoled',
        group: 'Settings',
        title: 'Theme: True Black (AMOLED)',
        subtitle: 'Pure black surfaces for OLED screens',
        badge: settings.themeMode === ThemeMode.AMOLED ? 'Active' : undefined,
        keywords: 'theme appearance amoled pure black oled',
        icon: <Palette className="h-4 w-4" />,
        onSelect: () => setThemeMode(ThemeMode.AMOLED),
      },
      {
        id: 'set-hidden-numbers',
        group: 'Settings',
        title: 'Toggle Block Private / Hidden Numbers',
        subtitle: 'Block or allow calls with withheld Caller ID',
        badge: settings.blockHiddenNumbers ? 'ON' : 'OFF',
        keywords: 'block hidden private anonymous numbers rule',
        icon: <SlidersHorizontal className="h-4 w-4" />,
        onSelect: () => {
          setBlockHiddenNumbers(!settings.blockHiddenNumbers);
          onOpenSettingsWithAdvanced();
        },
      },
      {
        id: 'set-voip',
        group: 'Settings',
        title: 'Toggle Silence Unverified VoIP Calls',
        subtitle: 'Quietly silence unverified internet calls',
        badge: settings.blockUnverifiedVoip ? 'ON' : 'OFF',
        keywords: 'silence voip internet calls rule',
        icon: <SlidersHorizontal className="h-4 w-4" />,
        onSelect: () => {
          setBlockUnverifiedVoip(!settings.blockUnverifiedVoip);
          onOpenSettingsWithAdvanced();
        },
      },
      {
        id: 'set-repeat-bypass',
        group: 'Settings',
        title: 'Toggle Emergency Repeat Caller Bypass',
        subtitle: `Let caller ring through if they call twice within ${settings.repeatedCallerWindowMinutes}m`,
        badge: settings.repeatedCallerBypassEnabled ? 'ON' : 'OFF',
        keywords: 'repeat caller bypass emergency rule',
        icon: <SlidersHorizontal className="h-4 w-4" />,
        onSelect: () => {
          setRepeatedCallerBypass(!settings.repeatedCallerBypassEnabled);
          onOpenSettingsWithAdvanced();
        },
      },
    ];

    if (usingDemoData) {
      settingItems.push({
        id: 'set-clear-demo',
        group: 'Settings',
        title: 'Clear Sample Demo Calls & SMS',
        subtitle: 'Remove pre-loaded demo entries so only your checks remain',
        keywords: 'clear demo sample fake numbers reset',
        icon: <Trash2 className="h-4 w-4" />,
        onSelect: clearDemoData,
      });
    }

    const contactItems: PaletteItem[] = contacts.map((c) => ({
      id: `contact-${c.id}`,
      group: 'Contacts',
      title: c.displayName,
      subtitle: `${PhoneNumberNormalizer.formatForDisplay(c.normalizedNumber)} · ${c.roleOrLabel}`,
      badge: c.isWhitelisted ? 'Safe' : undefined,
      keywords: `${c.displayName} ${c.displayNumber} ${c.normalizedNumber} ${c.roleOrLabel}`,
      icon: <Contact className="h-4 w-4" />,
      onSelect: () => onOpenCallsForNumber(c.normalizedNumber),
    }));

    return [...navItems, ...settingItems, ...contactItems];
  }, [
    contacts,
    settings,
    usingDemoData,
    onNavigateTab,
    onOpenSubRoute,
    onOpenCallsForNumber,
    onOpenSettingsWithAdvanced,
    onOpenSetupWizard,
    setBatterySaverMode,
    setMasterProtectionEnabled,
    setZeroTelemetryMode,
    togglePinLock,
    setThemeMode,
    setBlockHiddenNumbers,
    setBlockUnverifiedVoip,
    setRepeatedCallerBypass,
    clearDemoData,
  ]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matched = !q
      ? allItems.slice(0, 14)
      : allItems.filter(
          (item) =>
            item.title.toLowerCase().includes(q) ||
            item.subtitle.toLowerCase().includes(q) ||
            item.keywords.toLowerCase().includes(q)
        );

    const digitsOnly = query.replace(/\D/g, '');
    if (digitsOnly.length >= 4) {
      return [
        {
          id: 'lookup-direct',
          group: 'Lookup' as const,
          title: `Check number "${query.trim()}"`,
          subtitle: 'Run reverse lookup & risk inspection in Check tab',
          badge: 'Lookup',
          keywords: query,
          icon: <Search className="h-4 w-4" />,
          onSelect: () => onInspectNumberInCheck(query.trim()),
        },
        ...matched.slice(0, 15),
      ];
    }

    return matched.slice(0, 16);
  }, [allItems, query, onInspectNumberInCheck]);

  useEffect(() => {
    if (activeIndex >= filteredItems.length) {
      setActiveIndex(0);
    }
  }, [filteredItems.length, activeIndex]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filteredItems.length > 0) {
        setActiveIndex((i) => (i + 1) % filteredItems.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filteredItems.length > 0) {
        setActiveIndex((i) => (i - 1 + filteredItems.length) % filteredItems.length);
      }
    } else if (e.key === 'Enter' && filteredItems[activeIndex]) {
      e.preventDefault();
      filteredItems[activeIndex].onSelect();
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-3 pt-14 sm:pt-20 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-3xl border border-[var(--shield-border)] bg-[var(--shield-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search Bar */}
        <div className="flex items-center gap-2.5 border-b border-[var(--shield-border)] px-4 py-3">
          <Search className="h-4.5 w-4.5 shrink-0 text-[var(--shield-verified)]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Jump to a tab, setting, contact, or phone number..."
            aria-label="Search tabs, settings, or contacts"
            className="min-w-0 flex-1 bg-transparent text-sm text-[var(--shield-ink)] placeholder:text-[var(--shield-muted)] outline-none"
          />
          <kbd className="hidden sm:inline-flex items-center rounded-md border border-[var(--shield-border)] bg-[var(--shield-surface-low)] px-1.5 py-0.5 font-mono-tabular text-[10px] font-semibold text-[var(--shield-muted)]">
            ESC
          </kbd>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="rounded-full p-1 text-[var(--shield-muted)] hover:bg-[var(--shield-surface-low)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[60vh] overflow-y-auto p-2 space-y-1">
          {filteredItems.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-[var(--shield-muted)]">
              No matching tabs, settings, or contacts found.
            </div>
          ) : (
            filteredItems.map((item, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    item.onSelect();
                    onClose();
                  }}
                  className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors ${
                    selected
                      ? 'bg-[var(--shield-verified-bg)]/70 text-[var(--shield-ink)]'
                      : 'hover:bg-[var(--shield-surface-low)]'
                  }`}
                >
                  <div
                    className={`flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl ${
                      selected
                        ? 'bg-[#0B7A69] text-white'
                        : 'bg-[var(--shield-surface-low)] text-[var(--shield-verified)]'
                    }`}
                  >
                    {item.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold text-[var(--shield-ink)]">
                        {item.title}
                      </span>
                      <span className="rounded-md bg-[var(--shield-surface-high)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--shield-muted)] whitespace-nowrap shrink-0">
                        {item.group}
                      </span>
                    </div>
                    <p className="truncate text-xs text-[var(--shield-muted)]">{item.subtitle}</p>
                  </div>
                  {item.badge && (
                    <span className="rounded-full border border-[var(--shield-verified)]/30 bg-[var(--shield-verified-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--shield-verified)] whitespace-nowrap shrink-0">
                      {item.badge}
                    </span>
                  )}
                  <ArrowRight className="h-4 w-4 shrink-0 text-[var(--shield-muted)]" />
                </button>
              );
            })
          )}
        </div>

        {/* Footer Hints */}
        <div className="flex items-center justify-between border-t border-[var(--shield-border)] bg-[var(--shield-surface-low)] px-4 py-2 text-[11px] text-[var(--shield-muted)]">
          <span>↑↓ Navigate · Enter Select</span>
          <span className="font-mono-tabular">Ctrl/Cmd + K</span>
        </div>
      </div>
    </div>
  );
};
