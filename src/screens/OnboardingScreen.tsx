import React, { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  Contact,
  History,
  Lock,
  PictureInPicture2,
  Shield,
} from 'lucide-react';
import { NtkCallShieldLogo } from '../components/NtkCallShieldLogo';
import { PremiumCard } from '../components/SafetyUi';
import { PROTECTION_PRESET_INFO, ProtectionPreset, TelecomPermissionStatus } from '../domain/models';
import { useCallShield } from '../state/CallShieldContext';

interface OnboardingScreenProps {
  canDismiss?: boolean;
  onDismiss?: () => void;
}

/**
 * Calm, reassuring vector emblem for Onboarding Step 1:
 * Gentle cradling hands around a safe teal & champagne-gold checkmark shield.
 */
const PrivacyPromiseIllustration: React.FC = () => (
  <svg
    width="112"
    height="92"
    viewBox="0 0 140 112"
    fill="none"
    aria-hidden="true"
    className="mx-auto shrink-0"
  >
    <defs>
      <linearGradient id="onb_shield_fill" x1="48" y1="16" x2="92" y2="74" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#10B981" />
        <stop offset="55%" stopColor="#14B8A6" />
        <stop offset="100%" stopColor="#E5C76B" />
      </linearGradient>
      <linearGradient id="onb_gold_ring" x1="36" y1="14" x2="104" y2="82" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F3DE96" />
        <stop offset="100%" stopColor="#C9A227" />
      </linearGradient>
    </defs>

    {/* Subtle warm protective halo */}
    <circle cx="70" cy="48" r="36" fill="#E5C76B" fillOpacity="0.09" />
    <circle cx="70" cy="48" r="28" stroke="url(#onb_gold_ring)" strokeOpacity="0.28" strokeWidth="1.2" />

    {/* Left cradling palm silhouette */}
    <path
      d="M28 54 C24 62, 26 78, 38 89 C46 96, 56 99, 64 100 L64 91 C54 89, 46 84, 42 75 C39 69, 39 60, 41 53 C42 49, 36 47, 33 50 Z"
      fill="#C9A227"
      fillOpacity="0.22"
      stroke="url(#onb_gold_ring)"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    {/* Right cradling palm silhouette */}
    <path
      d="M112 54 C116 62, 114 78, 102 89 C94 96, 84 99, 76 100 L76 91 C86 89, 94 84, 98 75 C101 69, 101 60, 99 53 C98 49, 104 47, 107 50 Z"
      fill="#C9A227"
      fillOpacity="0.22"
      stroke="url(#onb_gold_ring)"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />

    {/* Rounded safety shield */}
    <path
      d="M70 18 C80 18, 88 20.5, 92 24.5 L92 46 C92 60, 82 70, 70 75 C58 70, 48 60, 48 46 L48 24.5 C52 20.5, 60 18, 70 18 Z"
      fill="url(#onb_shield_fill)"
      stroke="url(#onb_gold_ring)"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />

    {/* Crisp safety checkmark */}
    <path
      d="M60.5 46.5 L67 53 L80 39.5"
      stroke="#101113"
      strokeWidth="4.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  canDismiss = false,
  onDismiss,
}) => {
  const { settings, permissionStatus, grantPermission, completeOnboarding, exploreDemoFirst } =
    useCallShield();
  const [step, setStep] = useState(1);
  const [chosenPreset, setChosenPreset] = useState<ProtectionPreset>(settings.protectionPreset);

  const permCards: Array<{
    key: keyof TelecomPermissionStatus;
    icon: React.ReactNode;
    title: string;
    description: string;
    granted: boolean;
    buttonLabel: string;
  }> = [
    {
      key: 'hasCallScreeningRole',
      icon: <Shield className="h-5 w-5" />,
      title: 'Caller ID & Scam Blocking',
      description:
        'Lets NTK CallShield spot spam callers and stop known scams before your phone rings.',
      granted: permissionStatus.hasCallScreeningRole,
      buttonLabel: 'Turn On Caller ID',
    },
    {
      key: 'hasOverlayPermission',
      icon: <PictureInPicture2 className="h-5 w-5" />,
      title: 'Floating Caller ID Card',
      description:
        'Shows who is calling right on your screen with Safe, Caution, or Scam colors.',
      granted: permissionStatus.hasOverlayPermission,
      buttonLabel: 'Allow Floating Card',
    },
    {
      key: 'hasContactsPermission',
      icon: <Contact className="h-5 w-5" />,
      title: 'Your Contacts (On-Device)',
      description:
        'Shows your saved contacts and ensures friends & family are never accidentally blocked.',
      granted: permissionStatus.hasContactsPermission,
      buttonLabel: 'Allow Contacts Access',
    },
    {
      key: 'hasCallLogPermission',
      icon: <History className="h-5 w-5" />,
      title: 'Your Call History',
      description:
        'Loads your recent calls so tapping any contact number shows all calls with them.',
      granted: permissionStatus.hasCallLogPermission,
      buttonLabel: 'Allow Call Log Access',
    },
    {
      key: 'hasNotificationsPermission',
      icon: <Bell className="h-5 w-5" />,
      title: 'Safety Alerts',
      description:
        'Notifies you if a scam call was stopped or shows a summary after a call ends.',
      granted: permissionStatus.hasNotificationsPermission,
      buttonLabel: 'Allow Alerts',
    },
  ];

  return (
    <div className="min-h-dvh bg-[var(--shield-canvas)] px-4 py-6 sm:px-6">
      <div className="mx-auto flex min-h-[calc(100dvh-3rem)] max-w-xl flex-col">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              aria-label="Back"
              className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--shield-ink)] hover:bg-[var(--shield-surface)]"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          ) : canDismiss && onDismiss ? (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Close setup"
              className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--shield-ink)] hover:bg-[var(--shield-surface)]"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          ) : (
            <div className="h-11 w-11" />
          )}
          <span className="text-xs font-semibold text-[var(--shield-muted)]">Step {step} of 3</span>
          <div className="h-11 w-11" />
        </div>

        {/* Champagne Gold Progress bar */}
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--shield-border)]">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${(step / 3) * 100}%`,
              background: 'linear-gradient(90deg, #C9A227 0%, #E5C76B 100%)',
            }}
          />
        </div>

        {/* Step body */}
        <div className="mt-6 flex flex-1 flex-col">
          {step === 1 && (
            <div className="flex flex-1 flex-col items-center justify-center text-center">
              {/* Sovereign NTK Crest with soft champagne & teal halo */}
              <div className="relative flex h-36 w-36 items-center justify-center">
                <div
                  className="pointer-events-none absolute inset-0 rounded-full animate-gentle-pulse"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(229,199,107,0.24) 0%, rgba(16,185,129,0.10) 48%, transparent 72%)',
                  }}
                />
                <NtkCallShieldLogo size={116} showBadge={false} showSignalWaves />
              </div>

              <h1 className="font-display mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[var(--shield-gold)]">
                NTK CallShield
              </h1>
              <p className="mt-1.5 text-base font-medium text-[var(--shield-muted)]">
                Know before you answer.
              </p>

              {/* Privacy Promise Visual & Card */}
              <PremiumCard
                variant="glass"
                className="mt-6 w-full p-5 sm:p-6 text-center space-y-3"
              >
                <PrivacyPromiseIllustration />

                <div className="space-y-1.5">
                  <div className="inline-flex items-center justify-center gap-2 text-[var(--shield-ink)]">
                    <Lock className="h-4 w-4 text-[var(--shield-verified)] shrink-0" />
                    <h2 className="font-display text-base font-bold">
                      We never upload your contacts.
                    </h2>
                  </div>
                  <p className="mx-auto max-w-md text-sm leading-relaxed text-[var(--shield-muted)]">
                    Your family, friends, and personal address book stay strictly on your phone. NTK
                    CallShield quietly stops scam calls and fake links without ads or tracking.
                  </p>
                </div>
              </PremiumCard>

              <div className="mt-7 w-full space-y-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="btn-champagne min-h-[52px] w-full rounded-full text-base font-bold whitespace-nowrap"
                >
                  Set Up Protection
                </button>
                <button
                  type="button"
                  onClick={exploreDemoFirst}
                  className="min-h-[48px] w-full rounded-full text-sm font-semibold text-[var(--shield-gold)] hover:bg-[var(--shield-surface)] transition-colors whitespace-nowrap"
                >
                  Explore Demo First
                </button>
                <p className="pt-1 text-xs font-medium text-[var(--shield-muted)]">
                  100% On-Device &amp; Private · Ad-Free Forever
                </p>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="flex flex-1 flex-col space-y-4">
              <div>
                <h1 className="font-display text-2xl font-bold text-[var(--shield-ink)]">
                  Turn on Phone Protection
                </h1>
                <p className="mt-1 text-sm text-[var(--shield-muted)]">
                  Allow NTK CallShield to check incoming calls and show friendly caller cards before
                  you pick up.
                </p>
              </div>

              <div className="space-y-3">
                {permCards.map((item) => (
                  <PremiumCard
                    key={item.key}
                    className={`p-4 ${
                      item.granted ? 'border-[var(--shield-verified)]/65' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          item.granted
                            ? 'bg-[var(--shield-verified-bg)] text-[var(--shield-verified)]'
                            : 'bg-[var(--shield-gold-bg)] text-[var(--shield-gold)]'
                        }`}
                      >
                        {item.granted ? <CheckCircle2 className="h-5 w-5" /> : item.icon}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-[var(--shield-ink)]">{item.title}</p>
                        <p
                          className={`text-xs font-semibold ${
                            item.granted ? 'text-[var(--shield-verified)]' : 'text-[var(--shield-muted)]'
                          }`}
                        >
                          {item.granted ? 'Ready ✓' : 'Recommended'}
                        </p>
                      </div>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[var(--shield-muted)]">
                      {item.description}
                    </p>
                    {!item.granted && (
                      <button
                        type="button"
                        onClick={() => grantPermission(item.key)}
                        className="mt-3 min-h-[48px] w-full rounded-xl border border-[var(--shield-gold-border)] bg-[var(--shield-surface-low)] text-sm font-semibold text-[var(--shield-ink)] hover:border-[var(--shield-gold)] hover:text-[var(--shield-gold)] transition-colors whitespace-nowrap"
                      >
                        {item.buttonLabel}
                      </button>
                    )}
                  </PremiumCard>
                ))}
              </div>

              <div className="pt-2 space-y-2.5">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="btn-champagne min-h-[52px] w-full rounded-full text-base font-bold whitespace-nowrap"
                >
                  Continue
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="min-h-[48px] w-full rounded-full text-sm font-semibold text-[var(--shield-muted)] hover:text-[var(--shield-ink)] whitespace-nowrap"
                >
                  Skip for now
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="flex flex-1 flex-col space-y-4">
              <div>
                <h1 className="font-display text-2xl font-bold text-[var(--shield-ink)]">
                  Pick Your Comfort Level
                </h1>
                <p className="mt-1 text-sm text-[var(--shield-muted)]">
                  You can change this anytime with one tap on the Shield Home screen.
                </p>
              </div>

              <div className="space-y-3">
                {Object.values(ProtectionPreset).map((preset) => {
                  const info = PROTECTION_PRESET_INFO[preset];
                  const selected = chosenPreset === preset;
                  return (
                    <PremiumCard
                      key={preset}
                      onClick={() => setChosenPreset(preset)}
                      className={`p-4 transition-all ${
                        selected
                          ? 'border-[var(--shield-gold)] bg-[var(--shield-gold-bg)]/60'
                          : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-base font-bold text-[var(--shield-ink)]">
                              {info.title}
                            </span>
                            {info.badge && (
                              <span className="text-xs font-semibold text-[var(--shield-gold)]">
                                · {info.badge}
                              </span>
                            )}
                          </div>
                          <p className="text-xs leading-relaxed text-[var(--shield-muted)]">
                            {info.subtitle}
                          </p>
                        </div>
                        {selected && (
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--shield-gold)]" />
                        )}
                      </div>
                    </PremiumCard>
                  );
                })}
              </div>

              <div className="pt-3">
                <button
                  type="button"
                  onClick={() => completeOnboarding(chosenPreset)}
                  className="btn-champagne min-h-[52px] w-full rounded-full text-base font-bold whitespace-nowrap"
                >
                  Start Protecting My Phone
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
