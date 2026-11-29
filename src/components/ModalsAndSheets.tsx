import React, { useState } from 'react';
import {
  Ban,
  Delete,
  Fingerprint,
  Flag,
  Lock,
  Phone,
  Shield,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import {
  CARRIER_VERIFICATION_INFO,
  ContactRecord,
  LINE_TYPE_LABELS,
  PhoneIntelRecord,
  ScreeningDecision,
  THREAT_CATEGORY_LABELS,
  ThreatCategory,
} from '../domain/models';
import { PhoneNumberNormalizer } from '../domain/phoneNumberNormalizer';
import { NtkCallShieldLogo } from './NtkCallShieldLogo';
import { getRiskColorVar, getRiskLevel, StatusPillBadge } from './SafetyUi';

export const PostCallSummaryModal: React.FC<{
  decision: ScreeningDecision;
  onBlock: () => void;
  onWhitelist: () => void;
  onReport: () => void;
  onSaveContact: () => void;
  onDismiss: () => void;
}> = ({ decision, onBlock, onWhitelist, onReport, onSaveContact, onDismiss }) => {
  const accent = getRiskColorVar(decision.riskScore);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-3 sm:p-4 backdrop-blur-[2px]"
      onClick={onDismiss}
    >
      <div
        className="w-full max-w-md rounded-3xl border border-[var(--shield-border)] bg-[var(--shield-surface)] p-5 shadow-2xl space-y-3.5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <NtkCallShieldLogo size={36} showBadge />
            <div>
              <h3 className="text-lg font-bold text-[var(--shield-ink)]">Call Summary</h3>
              <p className="text-xs font-semibold" style={{ color: accent }}>
                {CARRIER_VERIFICATION_INFO[decision.verificationStatus].plainLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-full p-1.5 text-[var(--shield-muted)] hover:bg-[var(--shield-surface-low)]"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div>
          <p className="text-xl font-bold text-[var(--shield-ink)]">{decision.displayName}</p>
          <p className="font-mono-tabular text-sm text-[var(--shield-muted)]">
            {PhoneNumberNormalizer.formatForDisplay(decision.normalizedNumber)}
          </p>
        </div>

        <div className="rounded-2xl bg-[var(--shield-surface-low)] p-3.5 space-y-1">
          <p className="text-sm font-medium text-[var(--shield-ink)]">{decision.plainReason}</p>
          <p className="text-xs text-[var(--shield-muted)]">
            {LINE_TYPE_LABELS[decision.lineType]} · {decision.carrier}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onSaveContact}
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface)] px-3 text-sm font-semibold text-[var(--shield-ink)] hover:bg-[var(--shield-surface-low)] whitespace-nowrap"
          >
            <UserPlus className="h-4 w-4" />
            <span>Save</span>
          </button>
          <button
            type="button"
            onClick={onReport}
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface)] px-3 text-sm font-semibold text-[var(--shield-ink)] hover:bg-[var(--shield-surface-low)] whitespace-nowrap"
          >
            <Flag className="h-4 w-4" />
            <span>Report Scam</span>
          </button>
          <button
            type="button"
            onClick={onWhitelist}
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface)] px-3 text-sm font-semibold text-[var(--shield-ink)] hover:bg-[var(--shield-surface-low)] whitespace-nowrap"
          >
            <ShieldCheck className="h-4 w-4 text-[var(--shield-verified)]" />
            <span>Safe List</span>
          </button>
          <button
            type="button"
            onClick={onBlock}
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[var(--shield-danger)] px-3 text-sm font-semibold text-white hover:opacity-90 whitespace-nowrap"
          >
            <Ban className="h-4 w-4" />
            <span>Block</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const ReportScamModal: React.FC<{
  phoneNumber: string;
  initialName: string;
  onSubmit: (callerName: string, category: ThreatCategory, blockLocally: boolean) => void;
  onDismiss: () => void;
}> = ({ phoneNumber, initialName, onSubmit, onDismiss }) => {
  const [name, setName] = useState(initialName);
  const [selectedCategory, setSelectedCategory] = useState<ThreatCategory>(ThreatCategory.TELEMARKETER);
  const [blockLocally, setBlockLocally] = useState(true);

  const categoryChoices: Array<{ cat: ThreatCategory; label: string }> = [
    { cat: ThreatCategory.TELEMARKETER, label: 'Telemarketing' },
    { cat: ThreatCategory.ROBOCALL, label: 'Scam' },
    { cat: ThreatCategory.HARASSMENT, label: 'Harassment' },
    { cat: ThreatCategory.BANK_IMPERSONATION, label: THREAT_CATEGORY_LABELS[ThreatCategory.BANK_IMPERSONATION] },
    { cat: ThreatCategory.DELIVERY_SCAM, label: THREAT_CATEGORY_LABELS[ThreatCategory.DELIVERY_SCAM] },
    { cat: ThreatCategory.TECH_SUPPORT_SCAM, label: THREAT_CATEGORY_LABELS[ThreatCategory.TECH_SUPPORT_SCAM] },
    { cat: ThreatCategory.VERIFIED_BUSINESS, label: THREAT_CATEGORY_LABELS[ThreatCategory.VERIFIED_BUSINESS] },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-3 sm:p-4 backdrop-blur-[2px]"
      onClick={onDismiss}
    >
      <div
        className="w-full max-w-md rounded-3xl border border-[var(--shield-border)] bg-[var(--shield-surface)] p-5 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-xl font-bold text-[var(--shield-ink)]">Report Number</h3>
            <p className="font-mono-tabular text-sm font-medium text-[var(--shield-verified)]">
              {PhoneNumberNormalizer.formatForDisplay(phoneNumber)}
            </p>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-full p-1 text-[var(--shield-muted)] hover:bg-[var(--shield-surface-low)]"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <label className="block space-y-1">
          <span className="text-xs font-medium text-[var(--shield-muted)]">
            Who was calling? (optional)
          </span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Caller name or company"
            className="w-full rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface-low)] px-3.5 py-2.5 text-sm text-[var(--shield-ink)] outline-none focus:border-[var(--shield-verified)]"
          />
        </label>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-[var(--shield-ink)]">What kind of call was it?</p>
          <div className="flex flex-wrap gap-2">
            {categoryChoices.map(({ cat, label }) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat);
                    setBlockLocally(cat !== ThreatCategory.VERIFIED_BUSINESS);
                  }}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[var(--shield-verified)] bg-[var(--shield-verified-bg)] text-[var(--shield-verified)]'
                      : 'border-[var(--shield-border)] bg-[var(--shield-surface-low)] text-[var(--shield-muted)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {selectedCategory !== ThreatCategory.VERIFIED_BUSINESS && (
          <label className="flex items-center justify-between gap-3 rounded-xl bg-[var(--shield-surface-low)] px-3.5 py-2.5">
            <span className="text-sm font-medium text-[var(--shield-ink)]">
              Save to local blocklist
            </span>
            <input
              type="checkbox"
              checked={blockLocally}
              onChange={(e) => setBlockLocally(e.target.checked)}
              className="h-4 w-4 accent-[#0D9488]"
            />
          </label>
        )}

        <button
          type="button"
          onClick={() => {
            onSubmit(name, selectedCategory, blockLocally);
            onDismiss();
          }}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#0D9488] text-sm font-semibold text-white hover:bg-[#0F766E] whitespace-nowrap"
        >
          <Flag className="h-4 w-4" />
          <span>Save Feedback &amp; Report</span>
        </button>
      </div>
    </div>
  );
};

function matchesT9Name(name: string, digits: string): boolean {
  if (!/^\d+$/.test(digits)) return false;
  let t9 = '';
  for (const ch of name.toUpperCase()) {
    if ('ABC'.includes(ch)) t9 += '2';
    else if ('DEF'.includes(ch)) t9 += '3';
    else if ('GHI'.includes(ch)) t9 += '4';
    else if ('JKL'.includes(ch)) t9 += '5';
    else if ('MNO'.includes(ch)) t9 += '6';
    else if ('PQRS'.includes(ch)) t9 += '7';
    else if ('TUV'.includes(ch)) t9 += '8';
    else if ('WXYZ'.includes(ch)) t9 += '9';
  }
  return t9.includes(digits);
}

export const SmartDialpadModal: React.FC<{
  contacts: ContactRecord[];
  intelList: PhoneIntelRecord[];
  onLookupNumber: (num: string) => void;
  onDialNumber: (num: string) => void;
  onDismiss: () => void;
}> = ({ contacts, intelList, onLookupNumber, onDialNumber, onDismiss }) => {
  const [digits, setDigits] = useState('');

  const keys: Array<Array<[string, string]>> = [
    [
      ['1', ''],
      ['2', 'ABC'],
      ['3', 'DEF'],
    ],
    [
      ['4', 'GHI'],
      ['5', 'JKL'],
      ['6', 'MNO'],
    ],
    [
      ['7', 'PQRS'],
      ['8', 'TUV'],
      ['9', 'WXYZ'],
    ],
    [
      ['+', ''],
      ['0', '+'],
      ['#', ''],
    ],
  ];

  const liveContactMatch =
    digits.length >= 2
      ? contacts.find((c) => c.normalizedNumber.includes(digits) || matchesT9Name(c.displayName, digits))
      : undefined;
  const liveIntelMatch =
    digits.length >= 3 ? intelList.find((i) => i.normalizedNumber.includes(digits)) : undefined;

  const previewTitle = liveContactMatch?.displayName ?? liveIntelMatch?.callerName ?? '';
  const previewNumber = liveContactMatch?.displayNumber ?? liveIntelMatch?.displayNumber ?? '';
  const previewRisk = liveContactMatch ? 0 : liveIntelMatch?.riskScore ?? 0;
  const target = liveContactMatch?.normalizedNumber ?? (digits || '');
  const canAct = digits.length >= 3 || Boolean(liveContactMatch);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-3 sm:p-4 backdrop-blur-[2px]"
      onClick={onDismiss}
    >
      <div
        className="w-full max-w-sm rounded-3xl border border-[var(--shield-border)] bg-[var(--shield-surface)] p-5 shadow-2xl space-y-3.5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className={`min-w-0 flex-1 truncate font-mono-tabular text-xl font-bold ${
              digits ? 'text-[var(--shield-ink)]' : 'text-sm font-sans text-[var(--shield-muted)]'
            }`}
          >
            {digits || 'Type number or name (T9)'}
          </span>
          <button
            type="button"
            onClick={() => setDigits((d) => d.slice(0, -1))}
            disabled={!digits}
            aria-label="Backspace"
            className="rounded-full p-2 text-[var(--shield-muted)] hover:bg-[var(--shield-surface-low)] disabled:opacity-35"
          >
            <Delete className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close dialpad"
            className="rounded-full p-2 text-[var(--shield-muted)] hover:bg-[var(--shield-surface-low)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {(liveContactMatch || liveIntelMatch) && (
          <button
            type="button"
            onClick={() =>
              setDigits(liveContactMatch?.normalizedNumber ?? liveIntelMatch?.normalizedNumber ?? digits)
            }
            className="flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-left"
            style={{
              backgroundColor:
                previewRisk >= 70
                  ? 'var(--shield-danger-bg)'
                  : previewRisk >= 35
                  ? 'var(--shield-caution-bg)'
                  : 'var(--shield-verified-bg)',
            }}
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[var(--shield-ink)]">{previewTitle}</p>
              <p className="font-mono-tabular text-xs text-[var(--shield-muted)]">{previewNumber}</p>
            </div>
            <StatusPillBadge
              text={previewRisk >= 70 ? 'High Risk' : previewRisk >= 35 ? 'Caution' : 'Safe'}
              tone={getRiskLevel(previewRisk)}
            />
          </button>
        )}

        <div className="border-t border-[var(--shield-border)] pt-3 grid grid-cols-3 gap-2.5 place-items-center">
          {keys.flat().map(([digit, letters]) => (
            <button
              key={digit}
              type="button"
              onClick={() => setDigits((d) => (d.length < 18 ? d + digit : d))}
              className="flex h-16 w-16 flex-col items-center justify-center rounded-full bg-[var(--shield-surface-low)] hover:bg-[var(--shield-surface-high)] transition-colors"
            >
              <span className="font-mono-tabular text-xl font-bold text-[var(--shield-ink)] leading-none">
                {digit}
              </span>
              {letters && (
                <span className="mt-0.5 text-[9px] font-semibold tracking-wider text-[var(--shield-muted)]">
                  {letters}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            disabled={!canAct}
            onClick={() => {
              onLookupNumber(target);
              onDismiss();
            }}
            className="flex h-12 items-center justify-center gap-1.5 rounded-2xl border border-[var(--shield-border)] bg-[var(--shield-surface)] text-sm font-semibold text-[var(--shield-ink)] hover:bg-[var(--shield-surface-low)] disabled:opacity-40 whitespace-nowrap"
          >
            <Shield className="h-4 w-4 text-[var(--shield-verified)]" />
            <span>Check</span>
          </button>
          <button
            type="button"
            disabled={!canAct}
            onClick={() => {
              onDialNumber(target);
              onDismiss();
            }}
            className="flex h-12 items-center justify-center gap-1.5 rounded-2xl bg-[#0D9488] text-sm font-semibold text-white hover:bg-[#0F766E] disabled:opacity-40 whitespace-nowrap"
          >
            <Phone className="h-4 w-4" />
            <span>Call</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const PinLockGateScreen: React.FC<{
  biometricAllowed: boolean;
  errorMessage: string | null;
  onPinComplete: (pin: string) => void;
  onBiometricUnlock: () => void;
}> = ({ biometricAllowed, errorMessage, onPinComplete, onBiometricUnlock }) => {
  const [entered, setEntered] = useState('');

  const pressDigit = (d: string) => {
    if (entered.length >= 4) return;
    const next = entered + d;
    setEntered(next);
    if (next.length === 4) {
      onPinComplete(next);
      setEntered('');
    }
  };

  return (
    <div className="flex min-h-dvh flex-col items-center justify-between bg-[var(--shield-canvas)] px-6 py-12">
      <div className="flex flex-col items-center gap-3 text-center">
        <NtkCallShieldLogo size={64} showBadge />
        <div className="flex items-center gap-1.5">
          <Lock className="h-4 w-4 text-[var(--shield-verified)]" />
          <h1 className="text-xl font-bold text-[var(--shield-ink)]">NTK CallShield Locked</h1>
        </div>
        <p className="text-sm text-[var(--shield-muted)]">Enter your 4-digit PIN (default: 1234)</p>

        <div className="mt-2 flex gap-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`h-4 w-4 rounded-full border-2 border-[var(--shield-verified)] transition-colors ${
                idx < entered.length ? 'bg-[var(--shield-verified)]' : 'bg-transparent'
              }`}
            />
          ))}
        </div>

        {errorMessage && <p className="text-xs font-medium text-[var(--shield-danger)]">{errorMessage}</p>}
      </div>

      <div className="grid grid-cols-3 gap-5">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => pressDigit(d)}
            className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--shield-surface)] font-mono-tabular text-2xl font-bold text-[var(--shield-ink)] shadow-sm border border-[var(--shield-border)] hover:bg-[var(--shield-surface-low)]"
          >
            {d}
          </button>
        ))}

        {biometricAllowed ? (
          <button
            type="button"
            onClick={onBiometricUnlock}
            aria-label="Unlock with biometrics"
            className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--shield-verified-bg)] text-[var(--shield-verified)] border border-[var(--shield-verified)]/30 hover:opacity-90"
          >
            <Fingerprint className="h-7 w-7" />
          </button>
        ) : (
          <div className="h-16 w-16" />
        )}

        <button
          type="button"
          onClick={() => pressDigit('0')}
          className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--shield-surface)] font-mono-tabular text-2xl font-bold text-[var(--shield-ink)] shadow-sm border border-[var(--shield-border)] hover:bg-[var(--shield-surface-low)]"
        >
          0
        </button>

        <button
          type="button"
          onClick={() => setEntered((e) => e.slice(0, -1))}
          aria-label="Backspace"
          className="flex h-16 w-16 items-center justify-center rounded-full text-[var(--shield-muted)] hover:bg-[var(--shield-surface)]"
        >
          <Delete className="h-6 w-6" />
        </button>
      </div>
    </div>
  );
};
