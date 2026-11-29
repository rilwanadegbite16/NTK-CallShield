import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Contact,
  FlaskConical,
  Phone,
  Search,
  Settings,
  Shield,
  X,
} from 'lucide-react';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { PinLockGateScreen } from './components/ModalsAndSheets';
import { NtkCallShieldLogo } from './components/NtkCallShieldLogo';
import { CallFilter } from './domain/models';
import { CallsScreen } from './screens/CallsScreen';
import { CheckScreen } from './screens/CheckScreen';
import { ContactsScreen } from './screens/ContactsScreen';
import {
  DuplicateMergerScreen,
  MissionsAndBadgesScreen,
  MyCallerCardScreen,
  OfflineDbManagerScreen,
  OverlayCustomizerScreen,
  PrivacyCenterScreen,
  SafeAndBlockListScreen,
} from './screens/DetailSubScreens';
import { HomeFeatureDestination, HomeScreen } from './screens/HomeScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { TestLabScreen } from './screens/TestLabScreen';
import { ThreatIntelligenceScreen } from './screens/ThreatIntelligenceScreen';
import { CallShieldProvider, useCallShield } from './state/CallShieldContext';

type MainTab = 'home' | 'calls' | 'intel' | 'check' | 'contacts' | 'settings';
type SubRoute =
  | null
  | 'test_lab'
  | 'offline_db'
  | 'safe_block_lists'
  | 'duplicate_merger'
  | 'my_caller_card'
  | 'privacy_center'
  | 'overlay_customizer'
  | 'missions';

const DESKTOP_NAV_ITEMS: Array<{ id: MainTab; label: string; icon: React.ReactNode }> = [
  { id: 'home', label: 'Shield Home', icon: <Shield className="h-5 w-5" /> },
  { id: 'calls', label: 'Calls', icon: <Phone className="h-5 w-5" /> },
  { id: 'intel', label: 'Threat Intel', icon: <BarChart3 className="h-5 w-5" /> },
  { id: 'check', label: 'Check', icon: <Search className="h-5 w-5" /> },
  { id: 'contacts', label: 'Contacts', icon: <Contact className="h-5 w-5" /> },
  { id: 'settings', label: 'Settings', icon: <Settings className="h-5 w-5" /> },
];

// 5 crystal-clear mobile bottom navigation tabs matching the consumer mobile layout
const MOBILE_NAV_ITEMS: Array<{ id: MainTab; label: string; icon: React.ReactNode }> = [
  { id: 'home', label: 'Shield', icon: <Shield className="h-5 w-5" /> },
  { id: 'calls', label: 'Calls', icon: <Phone className="h-5 w-5" /> },
  { id: 'check', label: 'Check', icon: <Search className="h-5 w-5" /> },
  { id: 'contacts', label: 'Contacts', icon: <Contact className="h-5 w-5" /> },
  { id: 'settings', label: 'Settings', icon: <Settings className="h-5 w-5" /> },
];

const CallShieldShell: React.FC = () => {
  const {
    settings,
    isAppUnlocked,
    pinError,
    reopenOnboarding,
    snackbarEvent,
    clearSnackbar,
    verifyPin,
    unlockWithBiometric,
    closeSetupWizard,
    reopenSetupWizard,
    setCallFilter,
    setCallNumberFilter,
    clearCallNumberFilter,
    runReverseLookup,
  } = useCallShield();

  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [subRoute, setSubRoute] = useState<SubRoute>(null);
  const [checkInitialSection, setCheckInitialSection] = useState(0);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [expandAdvancedInSettings, setExpandAdvancedInSettings] = useState(false);

  useEffect(() => {
    if (!snackbarEvent) return;
    const timer = window.setTimeout(() => {
      clearSnackbar();
    }, 4200);
    return () => window.clearTimeout(timer);
  }, [snackbarEvent, clearSnackbar]);

  useEffect(() => {
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, []);

  if (settings.pinLockEnabled && !isAppUnlocked) {
    return (
      <PinLockGateScreen
        biometricAllowed={settings.biometricAllowed}
        errorMessage={pinError}
        onPinComplete={verifyPin}
        onBiometricUnlock={unlockWithBiometric}
      />
    );
  }

  const skipOnboarding =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  if ((!settings.onboardingCompleted && !skipOnboarding) || reopenOnboarding) {
    return (
      <OnboardingScreen
        canDismiss={settings.onboardingCompleted || skipOnboarding}
        onDismiss={closeSetupWizard}
      />
    );
  }

  const navigateTab = (tab: MainTab, checkSection?: number) => {
    setSubRoute(null);
    if (typeof checkSection === 'number') {
      setCheckInitialSection(checkSection);
    }
    if (tab !== 'settings') {
      setExpandAdvancedInSettings(false);
    }
    setActiveTab(tab);
  };

  const openCallsForNumber = (num: string) => {
    setCallNumberFilter(num);
    setSubRoute(null);
    setActiveTab('calls');
  };

  const inspectNumberInCheck = (num: string) => {
    setCheckInitialSection(0);
    runReverseLookup(num);
    setSubRoute(null);
    setActiveTab('check');
  };

  const handleOpenFeature = (dest: HomeFeatureDestination) => {
    switch (dest) {
      case 'threat_intel':
        navigateTab('intel');
        return;
      case 'check_number':
        navigateTab('check', 0);
        return;
      case 'scan_link':
        navigateTab('check', 1);
        return;
      case 'smart_inbox':
        navigateTab('check', 2);
        return;
      case 'calls_all':
        clearCallNumberFilter();
        setCallFilter(CallFilter.ALL);
        navigateTab('calls');
        return;
      case 'calls_blocked':
        clearCallNumberFilter();
        setCallFilter(CallFilter.BLOCKED);
        navigateTab('calls');
        return;
      case 'contacts':
        navigateTab('contacts');
        return;
      case 'my_caller_card':
        setSubRoute('my_caller_card');
        return;
      case 'duplicate_merger':
        setSubRoute('duplicate_merger');
        return;
      case 'offline_db':
        setSubRoute('offline_db');
        return;
      case 'safe_block_lists':
        setSubRoute('safe_block_lists');
        return;
      case 'overlay_customizer':
        setSubRoute('overlay_customizer');
        return;
      case 'privacy_center':
        setSubRoute('privacy_center');
        return;
      case 'missions':
        setSubRoute('missions');
        return;
      case 'settings_battery':
      case 'settings_pin':
        setExpandAdvancedInSettings(false);
        setSubRoute(null);
        setActiveTab('settings');
        return;
      case 'test_lab':
        setSubRoute('test_lab');
        return;
      case 'command_palette':
        setCommandPaletteOpen(true);
        return;
    }
  };

  const renderScreen = () => {
    if (subRoute === 'test_lab') return <TestLabScreen onBack={() => setSubRoute(null)} />;
    if (subRoute === 'offline_db')
      return <OfflineDbManagerScreen onBack={() => setSubRoute(null)} />;
    if (subRoute === 'safe_block_lists')
      return (
        <SafeAndBlockListScreen
          onBack={() => setSubRoute(null)}
          onOpenCallsForNumber={openCallsForNumber}
        />
      );
    if (subRoute === 'duplicate_merger')
      return <DuplicateMergerScreen onBack={() => setSubRoute(null)} />;
    if (subRoute === 'my_caller_card')
      return <MyCallerCardScreen onBack={() => setSubRoute(null)} />;
    if (subRoute === 'privacy_center')
      return <PrivacyCenterScreen onBack={() => setSubRoute(null)} />;
    if (subRoute === 'overlay_customizer')
      return <OverlayCustomizerScreen onBack={() => setSubRoute(null)} />;
    if (subRoute === 'missions')
      return <MissionsAndBadgesScreen onBack={() => setSubRoute(null)} />;

    switch (activeTab) {
      case 'home':
        return (
          <HomeScreen
            onCheckNumberClick={() => {
              setCheckInitialSection(0);
              navigateTab('check');
            }}
            onScanLinkClick={() => {
              setCheckInitialSection(1);
              navigateTab('check');
            }}
            onTestShieldClick={() => setSubRoute('test_lab')}
            onFinishSetupClick={reopenSetupWizard}
            onOpenCallsTab={(filter: CallFilter) => {
              clearCallNumberFilter();
              setCallFilter(filter);
              navigateTab('calls');
            }}
            onOpenThreatIntel={() => navigateTab('intel')}
            onOpenFeature={handleOpenFeature}
          />
        );
      case 'calls':
        return (
          <CallsScreen
            onInspectNumberInCheck={inspectNumberInCheck}
            onOpenTestLab={() => setSubRoute('test_lab')}
          />
        );
      case 'intel':
        return (
          <ThreatIntelligenceScreen
            onOpenCallsTab={(filter: CallFilter) => {
              clearCallNumberFilter();
              setCallFilter(filter);
              navigateTab('calls');
            }}
            onOpenCheckNumber={() => {
              setCheckInitialSection(0);
              navigateTab('check');
            }}
          />
        );
      case 'check':
        return (
          <CheckScreen
            initialSection={checkInitialSection}
            onOpenCallsForNumber={openCallsForNumber}
          />
        );
      case 'contacts':
        return (
          <ContactsScreen
            onOpenMyCallerCard={() => setSubRoute('my_caller_card')}
            onOpenDuplicateMerger={() => setSubRoute('duplicate_merger')}
            onOpenCallsForNumber={openCallsForNumber}
          />
        );
      case 'settings':
        return (
          <SettingsScreen
            onOpenSetupWizard={reopenSetupWizard}
            onOpenOfflineDb={() => setSubRoute('offline_db')}
            onOpenSafeBlockLists={() => setSubRoute('safe_block_lists')}
            onOpenPrivacyCenter={() => setSubRoute('privacy_center')}
            onOpenOverlayCustomizer={() => setSubRoute('overlay_customizer')}
            onOpenMissions={() => setSubRoute('missions')}
            onOpenTestLab={() => setSubRoute('test_lab')}
            expandAdvancedRules={expandAdvancedInSettings}
          />
        );
    }
  };

  return (
    <div className="min-h-dvh bg-[var(--shield-canvas)] text-[var(--shield-ink)] flex flex-col md:flex-row">
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden md:flex md:w-68 md:shrink-0 md:flex-col md:border-r md:border-[var(--shield-border)] md:bg-[var(--shield-surface)]/95 md:backdrop-blur-md md:p-4">
        <div className="mb-6 flex items-center gap-2.5 px-2 pt-1">
          <NtkCallShieldLogo size={40} showBadge />
          <div className="min-w-0">
            <p className="font-display truncate text-base font-bold text-[var(--shield-ink)]">
              NTK CallShield
            </p>
            <p className="truncate text-[11px] text-[var(--shield-muted)]">
              Know before you answer
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          className="mb-4 flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface-low)] px-3 py-2 text-xs font-semibold text-[var(--shield-muted)] transition-colors hover:border-[var(--shield-gold-border)] hover:text-[var(--shield-ink)]"
        >
          <span className="inline-flex items-center gap-2">
            <Search className="h-3.5 w-3.5 text-[var(--shield-gold)]" />
            <span>Quick Jump</span>
          </span>
          <kbd className="rounded-md border border-[var(--shield-border)] bg-[var(--shield-surface)] px-1.5 py-0.5 font-mono-tabular text-[10px]">
            ⌘K
          </kbd>
        </button>

        <nav className="flex-1 space-y-1.5">
          {DESKTOP_NAV_ITEMS.map((item) => {
            const selected = subRoute === null && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTab(item.id)}
                className={`flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                  selected
                    ? 'border border-[var(--shield-gold-border)] bg-[var(--shield-gold-bg)] text-[var(--shield-gold)]'
                    : 'border border-transparent text-[var(--shield-muted)] hover:bg-[var(--shield-surface-low)] hover:text-[var(--shield-ink)]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-4 space-y-2.5">
          <div className="rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface-low)] px-3.5 py-2.5">
            <p className="text-[11px] font-semibold text-[var(--shield-verified)]">
              {settings.masterProtectionEnabled ? 'Shield Active' : 'Shield Paused'}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--shield-muted)]">
              {settings.zeroTelemetryMode ? 'Works Offline — Local DB' : 'Cloud Assist Enabled'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSubRoute('test_lab')}
            className={`flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold transition-all whitespace-nowrap ${
              subRoute === 'test_lab'
                ? 'btn-champagne ring-2 ring-[var(--shield-gold)]/40'
                : 'btn-champagne'
            }`}
          >
            <FlaskConical className="h-4 w-4" />
            <span>Test My Shield</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 px-4 py-4 sm:px-6 lg:px-8 md:py-6 pb-24 md:pb-8">
        <div className="mx-auto w-full max-w-6xl">{renderScreen()}</div>
      </main>

      {/* Mobile 5-Tab Bottom Navigation Bar */}
      {subRoute === null && (
        <nav
          aria-label="Primary Navigation"
          className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[var(--shield-border)] bg-[var(--shield-surface)]/95 backdrop-blur-md md:hidden"
        >
          {MOBILE_NAV_ITEMS.map((item) => {
            const selected = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTab(item.id)}
                className={`relative flex min-h-[58px] flex-col items-center justify-center gap-1 py-2 text-[11px] font-semibold transition-colors ${
                  selected ? 'text-[var(--shield-gold)]' : 'text-[var(--shield-muted)]'
                }`}
              >
                {selected && (
                  <span
                    className="absolute top-0 inset-x-4 h-[2px] rounded-full"
                    style={{ background: 'linear-gradient(90deg, #C9A227, #E5C76B)' }}
                  />
                )}
                {item.icon}
                <span className="whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Global Snackbar with Undo */}
      {snackbarEvent && (
        <div className="fixed bottom-20 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 md:bottom-6">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5C76B]/30 bg-[#1A1C20] px-4 py-3 text-sm text-[#F5F5F4] shadow-2xl">
            <span className="min-w-0 flex-1 truncate">{snackbarEvent.message}</span>
            <div className="flex items-center gap-2 shrink-0">
              {snackbarEvent.undoLabel && snackbarEvent.onUndo && (
                <button
                  type="button"
                  onClick={() => {
                    snackbarEvent.onUndo?.();
                    clearSnackbar();
                  }}
                  className="text-xs font-bold text-[#E5C76B] hover:underline whitespace-nowrap"
                >
                  {snackbarEvent.undoLabel}
                </button>
              )}
              <button
                type="button"
                onClick={clearSnackbar}
                aria-label="Dismiss"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#A19E95] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Command Palette (Ctrl/Cmd+K) */}
      <CommandPaletteModal
        open={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        onNavigateTab={(tab, section) => navigateTab(tab, section)}
        onOpenSubRoute={(route) => setSubRoute(route)}
        onOpenCallsForNumber={openCallsForNumber}
        onInspectNumberInCheck={inspectNumberInCheck}
        onOpenSettingsWithAdvanced={() => {
          setExpandAdvancedInSettings(true);
          setSubRoute(null);
          setActiveTab('settings');
        }}
        onOpenSetupWizard={() => {
          setCommandPaletteOpen(false);
          reopenSetupWizard();
        }}
      />
    </div>
  );
};

export function App() {
  return (
    <CallShieldProvider>
      <CallShieldShell />
    </CallShieldProvider>
  );
}

export default App;
