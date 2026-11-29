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
import { PremiumCard, StatusPillBadge } from '../components/SafetyUi';
import { PROTECTION_PRESET_INFO, ProtectionPreset, TelecomPermissionStatus } from '../domain/models';
import { useCallShield } from '../state/CallShieldContext';

interface OnboardingScreenProps {
  canDismiss?: boolean;
  onDismiss?: () => void;
}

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
              className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--shield-ink)] hover:bg-[var(--shield-surface)]"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          ) : canDismiss && onDismiss ? (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Close setup"
              className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--shield-ink)] hover:bg-[var(--shield-surface)]"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          ) : (
            <div className="h-10 w-10" />
          )}
          <span className="text-xs font-semibold text-[var(--shield-muted)]">Step {step} of 3</span>
          <div className="h-10 w-10" />
        </div>

        {/* Progress bar */}
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--shield-border)]">
          <div
            className="h-full rounded-full bg-[#0B7A69] transition-all duration-300"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>

        {/* Step body */}
        <div className="mt-6 flex flex-1 flex-col">
          {step === 1 && (
            <div className="flex flex-1 flex-col items-center justify-center text-center">
              <div className="relative flex h-32 w-32 items-center justify-center">
                <div
                  className="absolute inset-0 rounded-full"
                  style={{
                    background: 'radial-gradient(circle, rgba(45,212,191,0.22) 0%, transparent 70%)',
                  }}
                />
                <NtkCallShieldLogo size={96} showBadge />
              </div>

              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[var(--shield-ink)]">
                NTK CallShield
              </h1>
              <p className="mt-1.5 text-base font-semibold text-[var(--shield-verified)]">
                Know before you answer.
              </p>

              <PremiumCard className="mt-6 w-full p-5 text-left">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--shield-verified-bg)] text-[var(--shield-verified)]">
                    <Lock className="h-4.5 w-4.5" />
                  </div>
                  <h2 className="text-base font-bold text-[var(--shield-ink)]">
                    We never upload your contacts.
                  </h2>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--shield-muted)]">
                  Your family, friends, and personal address book stay strictly on your phone. NTK
                  CallShield quietly stops scam calls and fake links without ads or tracking.
                </p>
              </PremiumCard>

              <div className="mt-7 w-full space-y-2.5">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="h-13 w-full rounded-2xl bg-[#0B7A69] text-base font-semibold text-white hover:bg-[#095F52] transition-colors whitespace-nowrap"
                >
                  Set Up Protection
                </button>
                <button
                  type="button"
                  onClick={exploreDemoFirst}
                  className="h-11 w-full rounded-2xl text-sm font-semibold text-[var(--shield-verified)] hover:bg-[var(--shield-surface)] whitespace-nowrap"
                >
                  Explore Demo First
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="flex flex-1 flex-col space-y-4">
              <div>
                <h1 className="text-2xl font-bold text-[var(--shield-ink)]">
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
                    className={`p-4 ${item.granted ? 'border-[var(--shield-verified)]' : ''}`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          item.granted
                            ? 'bg-[var(--shield-verified-bg)] text-[var(--shield-verified)]'
                            : 'bg-[var(--shield-surface-low)] text-[var(--shield-verified)]'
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
                          {item.granted ? 'Ready ✓' : 'Optional'}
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
                        className="mt-3 h-11 w-full rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface-low)] text-sm font-semibold text-[var(--shield-ink)] hover:border-[var(--shield-verified)] hover:text-[var(--shield-verified)] whitespace-nowrap"
                      >
                        {item.buttonLabel}
                      </button>
                    )}
                  </PremiumCard>
                ))}
              </div>

              <div className="pt-2 space-y-2">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="h-13 w-full rounded-2xl bg-[#0B7A69] text-base font-semibold text-white hover:bg-[#095F52] whitespace-nowrap"
                >
                  Continue
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="h-11 w-full rounded-2xl text-sm font-semibold text-[var(--shield-muted)] hover:text-[var(--shield-ink)] whitespace-nowrap"
                >
                  Skip for now
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="flex flex-1 flex-col space-y-4">
              <div>
                <h1 className="text-2xl font-bold text-[var(--shield-ink)]">
                  Pick Your Comfort Level
                </h1>
                <p className="mt-1 text-sm text-[var(--shield-muted)]">
                  You can change this anytime with one tap on the Home screen.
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
                          ? 'border-[var(--shield-verified)] bg-[var(--shield-verified-bg)]/45'
                          : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-base font-bold text-[var(--shield-ink)]">
                              {info.title}
                            </span>
                            {info.badge && <StatusPillBadge text={info.badge} tone="verified" />}
                          </div>
                          <p className="text-xs leading-relaxed text-[var(--shield-muted)]">
                            {info.subtitle}
                          </p>
                        </div>
                        {selected && (
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--shield-verified)]" />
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
                  className="h-13 w-full rounded-2xl bg-[#0B7A69] text-base font-semibold text-white hover:bg-[#095F52] whitespace-nowrap"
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
