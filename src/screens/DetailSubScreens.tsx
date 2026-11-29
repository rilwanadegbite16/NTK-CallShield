import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  CloudDownload,
  GitMerge,
  ImagePlus,
  Lock,
  Share2,
  ShieldCheck,
  Trash2,
  Trophy,
  Wifi,
} from 'lucide-react';
import {
  NtkFloatingCallerIdPreviewCard,
  PremiumCard,
  StatusPillBadge,
} from '../components/SafetyUi';
import {
  CarrierVerificationStatus,
  OVERLAY_STYLE_INFO,
  OverlayStyle,
} from '../domain/models';
import { useCallShield } from '../state/CallShieldContext';

const SubHeader: React.FC<{ title: string; onBack: () => void }> = ({ title, onBack }) => (
  <header className="flex items-center gap-2.5 pt-1">
    <button
      type="button"
      onClick={onBack}
      aria-label="Back"
      className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--shield-ink)] hover:bg-[var(--shield-surface)]"
    >
      <ArrowLeft className="h-5 w-5" />
    </button>
    <h1 className="text-xl font-bold text-[var(--shield-ink)]">{title}</h1>
  </header>
);

export const OfflineDbManagerScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const {
    offlineRegions,
    settings,
    lastDeltaResult,
    applyRegionalDeltaUpdate,
    setAutoUpdateWifiOnly,
  } = useCallShield();

  return (
    <div className="space-y-4 pb-10">
      <SubHeader title="Works Without Internet" onBack={onBack} />

      <PremiumCard className="p-4 space-y-2.5">
        <p className="text-sm font-bold text-[var(--shield-ink)]">Offline Scam Lists</p>
        <p className="text-xs leading-relaxed text-[var(--shield-muted)]">
          Download small regional updates so NTK CallShield blocks scams even in airplane mode or
          poor signal.
        </p>
        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2">
            <Wifi className="h-4.5 w-4.5 text-[var(--shield-verified)]" />
            <span className="text-sm font-medium text-[var(--shield-ink)]">
              Update automatically on Wi-Fi only
            </span>
          </div>
          <input
            type="checkbox"
            checked={settings.autoUpdateWifiOnly}
            onChange={(e) => setAutoUpdateWifiOnly(e.target.checked)}
            className="h-4.5 w-4.5 accent-[#C9A227]"
          />
        </div>
      </PremiumCard>

      {lastDeltaResult && (
        <PremiumCard className="border-[var(--shield-verified)] bg-[var(--shield-verified-bg)] p-4 space-y-1">
          <p className="text-sm font-bold text-[var(--shield-verified)]">
            Updated {lastDeltaResult.regionName} (v{lastDeltaResult.newVersion})
          </p>
          <p className="font-mono-tabular text-xs text-[var(--shield-ink)]">
            {lastDeltaResult.previousCount.toLocaleString()} + {lastDeltaResult.additionsCount} new
            − {lastDeltaResult.deletionsCount} retired = {lastDeltaResult.newCount.toLocaleString()}{' '}
            numbers
          </p>
        </PremiumCard>
      )}

      <div className="space-y-3">
        {offlineRegions.map((region) => (
          <PremiumCard key={region.regionId} className="p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-base font-bold text-[var(--shield-ink)]">{region.regionName}</p>
                <p className="text-xs text-[var(--shield-muted)]">{region.coverageDescription}</p>
              </div>
              <StatusPillBadge
                text={region.isDownloaded ? 'Ready' : 'Not Saved'}
                tone={region.isDownloaded ? 'verified' : 'caution'}
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-mono-tabular text-xs font-semibold text-[var(--shield-ink)]">
                  {region.entryCount.toLocaleString()} protected numbers · {region.sizeMb} MB
                </p>
                <p className="text-xs text-[var(--shield-muted)]">
                  Updated{' '}
                  {new Date(region.lastSyncedMillis).toLocaleString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false,
                  })}
                </p>
              </div>
              <button
                type="button"
                onClick={() => applyRegionalDeltaUpdate(region.regionId)}
                className="btn-champagne inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-4 text-xs font-bold whitespace-nowrap shrink-0"
              >
                <CloudDownload className="h-4 w-4" />
                <span>{region.isDownloaded ? 'Update' : 'Download'}</span>
              </button>
            </div>
          </PremiumCard>
        ))}
      </div>
    </div>
  );
};

export const SafeAndBlockListScreen: React.FC<{
  onBack: () => void;
  onOpenCallsForNumber: (num: string) => void;
}> = ({ onBack, onOpenCallsForNumber }) => {
  const { phoneIntelList, removeFromSafeOrBlockListWithUndo } = useCallShield();

  const safeList = useMemo(() => phoneIntelList.filter((i) => i.isWhitelisted), [phoneIntelList]);
  const blockList = useMemo(() => phoneIntelList.filter((i) => i.isBlacklisted), [phoneIntelList]);

  return (
    <div className="space-y-4 pb-10">
      <SubHeader title="Safe List & Block List" onBack={onBack} />

      <PremiumCard className="border-[var(--shield-verified)]/45 bg-[var(--shield-verified-bg)] p-4">
        <div className="flex items-center gap-2.5">
          <Lock className="h-5 w-5 shrink-0 text-[var(--shield-verified)]" />
          <p className="text-xs leading-relaxed text-[var(--shield-ink)]">
            Your Safe List stays strictly on your phone so family, doctors, and trusted numbers
            always ring through.
          </p>
        </div>
      </PremiumCard>

      <div className="space-y-2">
        <h2 className="text-base font-bold text-[var(--shield-ink)]">
          Safe List (Always Allowed · {safeList.length})
        </h2>
        {safeList.length === 0 ? (
          <p className="text-xs text-[var(--shield-muted)]">
            No extra Safe List numbers yet. Tap the shield icon on any call to add one.
          </p>
        ) : (
          safeList.map((item) => (
            <PremiumCard
              key={`safe_${item.normalizedNumber}`}
              onClick={() => onOpenCallsForNumber(item.normalizedNumber)}
              className="p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[var(--shield-ink)]">
                    {item.callerName}
                  </p>
                  <p className="font-mono-tabular text-xs font-medium text-[var(--shield-verified)]">
                    {item.displayNumber} · View Calls ›
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFromSafeOrBlockListWithUndo(item, true);
                  }}
                  aria-label="Remove from Safe List"
                  className="rounded-lg p-2 text-[var(--shield-danger)] hover:bg-[var(--shield-danger-bg)]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </PremiumCard>
          ))
        )}
      </div>

      <div className="space-y-2 pt-2">
        <h2 className="text-base font-bold text-[var(--shield-ink)]">
          Personal Block List ({blockList.length})
        </h2>
        {blockList.length === 0 ? (
          <p className="text-xs text-[var(--shield-muted)]">
            No personally blocked numbers yet. Tap Block on any call to block it.
          </p>
        ) : (
          blockList.map((item) => (
            <PremiumCard
              key={`block_${item.normalizedNumber}`}
              onClick={() => onOpenCallsForNumber(item.normalizedNumber)}
              className="p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[var(--shield-ink)]">
                    {item.callerName}
                  </p>
                  <p className="font-mono-tabular text-xs font-medium text-[var(--shield-danger)]">
                    {item.displayNumber} · View Calls ›
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFromSafeOrBlockListWithUndo(item, false);
                  }}
                  aria-label="Unblock"
                  className="rounded-lg p-2 text-[var(--shield-danger)] hover:bg-[var(--shield-danger-bg)]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </PremiumCard>
          ))
        )}
      </div>
    </div>
  );
};

export const PrivacyCenterScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { settings, privacyAudits, submitUnlistingRequest, clearPrivacyAudits } = useCallShield();
  const [unlistInput, setUnlistInput] = useState(settings.unlistedNumber);

  return (
    <div className="space-y-4 pb-10">
      <SubHeader title="Privacy Center" onBack={onBack} />

      <PremiumCard className="border-[var(--shield-verified)] bg-[var(--shield-verified-bg)] p-4 space-y-1.5">
        <div className="flex items-center gap-2">
          <Lock className="h-5 w-5 text-[var(--shield-verified)]" />
          <h2 className="text-base font-bold text-[var(--shield-verified)]">
            Contacts Never Uploaded
          </h2>
        </div>
        <p className="text-xs leading-relaxed text-[var(--shield-ink)]">
          NTK CallShield never uploads your address book, never shows ads, and never sells call
          history.
        </p>
      </PremiumCard>

      <PremiumCard className="p-4 space-y-3">
        <div>
          <h2 className="text-base font-bold text-[var(--shield-ink)]">Unlist My Number</h2>
          <p className="text-xs text-[var(--shield-muted)]">
            Ask to hide your personal number from public caller lookup directories.
          </p>
        </div>
        <input
          type="text"
          value={unlistInput}
          onChange={(e) => setUnlistInput(e.target.value)}
          placeholder="Your phone number"
          className="h-11 w-full rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface-low)] px-3.5 font-mono-tabular text-sm text-[var(--shield-ink)] outline-none focus:border-[var(--shield-verified)]"
        />
        <button
          type="button"
          onClick={() => submitUnlistingRequest(unlistInput)}
          className="btn-champagne min-h-[46px] w-full rounded-full text-sm font-bold whitespace-nowrap"
        >
          {settings.unlistedSubmitted ? 'Update Unlist Request' : 'Unlist My Number'}
        </button>
        {settings.unlistedSubmitted && (
          <p className="font-mono-tabular text-xs font-semibold text-[var(--shield-verified)]">
            Marked for unlisting: {settings.unlistedNumber}
          </p>
        )}
      </PremiumCard>

      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-[var(--shield-ink)]">Privacy Activity Log</h2>
        <button
          type="button"
          onClick={clearPrivacyAudits}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--shield-verified)] hover:underline"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Clear</span>
        </button>
      </div>

      <div className="space-y-2">
        {privacyAudits.map((audit) => (
          <PremiumCard key={audit.id} className="bg-[var(--shield-surface-low)] p-3.5 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[var(--shield-verified)]">
                {audit.eventType}
              </span>
              <StatusPillBadge
                text={audit.leftDevice ? 'Cloud Check' : 'On-Device Only'}
                tone={audit.leftDevice ? 'caution' : 'verified'}
              />
            </div>
            <p className="text-xs text-[var(--shield-ink)]">{audit.detail}</p>
            <p className="font-mono-tabular text-[11px] text-[var(--shield-muted)]">
              {new Date(audit.timestampMillis).toLocaleString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false,
              })}
            </p>
          </PremiumCard>
        ))}
      </div>
    </div>
  );
};

export const OverlayCustomizerScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { settings, updateOverlayConfig } = useCallShield();
  const [previewRisk, setPreviewRisk] = useState(64);

  const posPercent = Math.round(settings.overlayVerticalPosition * 100);
  const topOffsetPx = Math.round(settings.overlayVerticalPosition * 175);

  return (
    <div className="space-y-4 pb-10">
      <SubHeader title="Caller ID Popup Style" onBack={onBack} />

      <div className="relative h-[290px] overflow-hidden rounded-3xl border border-[var(--shield-border)] bg-[var(--shield-surface-low)] p-3.5">
        <p className="text-center font-mono-tabular text-[11px] font-semibold text-[var(--shield-muted)]">
          LIVE POPUP PREVIEW ({posPercent}%)
        </p>
        <div style={{ marginTop: `${topOffsetPx}px` }}>
          <NtkFloatingCallerIdPreviewCard
            callerName={
              previewRisk >= 75
                ? 'Fake Bank Alert Desk'
                : previewRisk >= 40
                ? 'Apex Solar Lead Center'
                : 'Chase Bank Fraud Desk'
            }
            phoneNumber="+1 (415) 555-0182"
            riskScore={previewRisk}
            categoryLabel={
              previewRisk >= 75
                ? 'High Risk'
                : previewRisk >= 40
                ? 'Telemarketer'
                : 'Verified Bank'
            }
            carrierAndLine="Internet VoIP · RingCentral"
            verificationStatus={
              previewRisk < 35
                ? CarrierVerificationStatus.VERIFIED
                : CarrierVerificationStatus.SPOOF_WARNING
            }
            style={settings.overlayStyle}
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setPreviewRisk(4)}
          className="h-10 rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface)] text-xs font-semibold text-[var(--shield-ink)] hover:border-[var(--shield-verified)]"
        >
          Safe
        </button>
        <button
          type="button"
          onClick={() => setPreviewRisk(64)}
          className="h-10 rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface)] text-xs font-semibold text-[var(--shield-ink)] hover:border-[var(--shield-caution)]"
        >
          Caution
        </button>
        <button
          type="button"
          onClick={() => setPreviewRisk(95)}
          className="h-10 rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface)] text-xs font-semibold text-[var(--shield-ink)] hover:border-[var(--shield-danger)]"
        >
          Scam
        </button>
      </div>

      <div className="space-y-2">
        <h2 className="text-base font-bold text-[var(--shield-ink)]">Popup Style</h2>
        {Object.values(OverlayStyle).map((style) => {
          const info = OVERLAY_STYLE_INFO[style];
          const selected = settings.overlayStyle === style;
          return (
            <PremiumCard
              key={style}
              onClick={() => updateOverlayConfig(style)}
              className={`p-3.5 ${
                selected
                  ? 'border-[var(--shield-verified)] bg-[var(--shield-verified-bg)]/50'
                  : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-[var(--shield-ink)]">{info.label}</p>
                  <p className="text-xs text-[var(--shield-muted)]">{info.description}</p>
                </div>
                {selected && <CheckCircle2 className="h-5 w-5 text-[var(--shield-verified)]" />}
              </div>
            </PremiumCard>
          );
        })}
      </div>

      <PremiumCard className="p-4 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold text-[var(--shield-ink)]">
            Vertical Position on Screen
          </span>
          <span className="font-mono-tabular text-sm font-bold text-[var(--shield-verified)]">
            {posPercent}%
          </span>
        </div>
        <input
          type="range"
          min={0.08}
          max={0.72}
          step={0.02}
          value={settings.overlayVerticalPosition}
          onChange={(e) => updateOverlayConfig(undefined, Number(e.target.value))}
          className="w-full accent-[#C9A227]"
        />
      </PremiumCard>
    </div>
  );
};

export const MissionsAndBadgesScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { settings, missions, guardianBadges } = useCallShield();

  return (
    <div className="space-y-4 pb-10">
      <SubHeader title="Guardian Badges & Missions" onBack={onBack} />

      <PremiumCard className="border-[var(--shield-verified)] bg-[var(--shield-verified-bg)] p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold tracking-wider text-[var(--shield-verified)] uppercase">
              GUARDIAN POINTS
            </p>
            <p className="font-mono-tabular text-3xl font-extrabold text-[var(--shield-ink)]">
              {settings.guardianPoints} PTS
            </p>
          </div>
          <Trophy className="h-11 w-11 text-amber-500" />
        </div>
      </PremiumCard>

      <h2 className="text-base font-bold text-[var(--shield-ink)]">Milestone Badges</h2>
      <div className="grid grid-cols-2 gap-2.5">
        {guardianBadges.map((badge) => (
          <PremiumCard
            key={badge.id}
            className={`p-3.5 space-y-1.5 ${
              badge.unlocked ? 'border-[var(--shield-verified)] bg-[var(--shield-verified-bg)]/60' : ''
            }`}
          >
            <div
              className={`flex h-8.5 w-8.5 items-center justify-center rounded-full ${
                badge.unlocked
                  ? 'btn-champagne'
                  : 'bg-[var(--shield-surface-low)] text-[var(--shield-muted)]'
              }`}
            >
              <ShieldCheck className="h-4.5 w-4.5" />
            </div>
            <p className="text-sm font-bold text-[var(--shield-ink)]">{badge.title}</p>
            <p className="text-xs text-[var(--shield-muted)]">{badge.description}</p>
          </PremiumCard>
        ))}
      </div>

      <h2 className="text-base font-bold text-[var(--shield-ink)]">Active Missions</h2>
      <div className="space-y-2.5">
        {missions.map((mission) => {
          const pct = Math.min(
            100,
            Math.round((mission.currentProgress / Math.max(1, mission.targetProgress)) * 100)
          );
          return (
            <PremiumCard
              key={mission.missionId}
              className={`p-4 space-y-2 ${
                mission.completed ? 'border-[var(--shield-verified)]' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-[var(--shield-ink)]">{mission.title}</p>
                <StatusPillBadge
                  text={mission.completed ? 'Done' : `+${mission.rewardPoints} pts`}
                  tone={mission.completed ? 'verified' : 'caution'}
                />
              </div>
              <p className="text-xs text-[var(--shield-muted)]">{mission.description}</p>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--shield-surface-high)]">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${pct}%`,
                    background: 'linear-gradient(90deg, #C9A227 0%, #E5C76B 100%)',
                  }}
                />
              </div>
              <p className="font-mono-tabular text-xs text-[var(--shield-muted)]">
                {mission.currentProgress} / {mission.targetProgress}
              </p>
            </PremiumCard>
          );
        })}
      </div>
    </div>
  );
};

export const DuplicateMergerScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { duplicateGroups, mergeDuplicateGroup, mergeAllDuplicates } = useCallShield();
  const groupEntries = Object.entries(duplicateGroups);

  return (
    <div className="space-y-4 pb-10">
      <SubHeader title="Merge Duplicates" onBack={onBack} />

      {groupEntries.length === 0 ? (
        <PremiumCard className="border-[var(--shield-verified)] bg-[var(--shield-verified-bg)] p-6 text-center">
          <div className="flex flex-col items-center gap-2">
            <BadgeCheck className="h-10 w-10 text-[var(--shield-verified)]" />
            <h2 className="text-lg font-bold text-[var(--shield-verified)]">All Clean!</h2>
            <p className="text-xs text-[var(--shield-ink)]">No duplicate phone numbers found.</p>
          </div>
        </PremiumCard>
      ) : (
        <>
          <button
            type="button"
            onClick={mergeAllDuplicates}
            className="btn-champagne flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full text-sm font-bold whitespace-nowrap"
          >
            <GitMerge className="h-4.5 w-4.5" />
            <span>Merge All {groupEntries.length} Duplicate Groups</span>
          </button>

          <div className="space-y-3">
            {groupEntries.map(([normalized, entries]) => (
              <PremiumCard
                key={normalized}
                className="border-[var(--shield-caution)]/50 p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tabular text-sm font-bold text-[var(--shield-ink)]">
                    {entries[0].displayNumber}
                  </span>
                  <StatusPillBadge text={`${entries.length} Copies`} tone="caution" />
                </div>
                <div className="space-y-1">
                  {entries.map((c) => (
                    <p key={c.id} className="text-xs text-[var(--shield-muted)]">
                      • {c.displayName} ({c.roleOrLabel})
                    </p>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => mergeDuplicateGroup(normalized)}
                  className="h-10 w-full rounded-xl border border-[var(--shield-border)] text-xs font-semibold text-[var(--shield-ink)] hover:border-[var(--shield-verified)] whitespace-nowrap"
                >
                  Merge These Entries
                </button>
              </PremiumCard>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export const MyCallerCardScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { settings, updateMyCallerCard, showMessage } = useCallShield();
  const card = settings.myCallerCard;

  const [name, setName] = useState(card.displayName);
  const [role, setRole] = useState(card.roleCompany);
  const [phone, setPhone] = useState(card.phoneNumber);
  const [note, setNote] = useState(card.statusNote);
  const [verifiedBadge, setVerifiedBadge] = useState(card.verifiedBadge);
  const [avatarUri, setAvatarUri] = useState<string | null>(card.avatarUri);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUri(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4 pb-10">
      <SubHeader title="My NTK Caller Card" onBack={onBack} />

      <div
        className="rounded-3xl border border-[#E5C76B]/55 p-5 space-y-4 shadow-xl"
        style={{ background: 'linear-gradient(155deg, #25272E 0%, #17191E 58%, #101113 100%)' }}
      >
        <div className="flex items-center gap-3.5">
          <div className="btn-champagne flex h-15 w-15 shrink-0 items-center justify-center overflow-hidden rounded-full text-xl font-bold">
            {avatarUri ? (
              <img src={avatarUri} alt="Caller avatar" className="h-full w-full object-cover" />
            ) : (
              <span>{name.slice(0, 2).toUpperCase() || 'AM'}</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-xl font-bold text-white">{name || 'Your Name'}</p>
              {verifiedBadge && <BadgeCheck className="h-5 w-5 shrink-0 text-[#10B981]" />}
            </div>
            <p className="truncate text-xs text-[#A19E95]">{role}</p>
            <p className="font-mono-tabular text-xs font-medium text-[#E5C76B]">{phone}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5C76B]/25 bg-[#121418]/75 p-3 space-y-0.5">
          <p className="text-[10px] font-bold tracking-wider text-[#E5C76B] uppercase">
            Status Note Shown After Calls
          </p>
          <p className="text-xs text-white">{note || 'No note added'}</p>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoChange}
        className="hidden"
      />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface)] text-sm font-semibold text-[var(--shield-ink)] hover:border-[var(--shield-verified)] whitespace-nowrap"
      >
        <ImagePlus className="h-4.5 w-4.5" />
        <span>Choose Photo</span>
      </button>

      <div className="space-y-3">
        <label className="block space-y-1">
          <span className="text-xs font-medium text-[var(--shield-muted)]">Display Name</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-11 w-full rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface)] px-3.5 text-sm text-[var(--shield-ink)] outline-none focus:border-[var(--shield-verified)]"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-medium text-[var(--shield-muted)]">Role or Business</span>
          <input
            type="text"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="h-11 w-full rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface)] px-3.5 text-sm text-[var(--shield-ink)] outline-none focus:border-[var(--shield-verified)]"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-medium text-[var(--shield-muted)]">Phone Number</span>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="h-11 w-full rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface)] px-3.5 font-mono-tabular text-sm text-[var(--shield-ink)] outline-none focus:border-[var(--shield-verified)]"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-medium text-[var(--shield-muted)]">
            Optional Note After Calls
          </span>
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface)] p-3 text-sm text-[var(--shield-ink)] outline-none focus:border-[var(--shield-verified)]"
          />
        </label>
        <label className="flex items-center justify-between rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface)] px-3.5 py-3">
          <span className="text-sm font-medium text-[var(--shield-ink)]">Show Verified Badge</span>
          <input
            type="checkbox"
            checked={verifiedBadge}
            onChange={(e) => setVerifiedBadge(e.target.checked)}
            className="h-4.5 w-4.5 accent-[#C9A227]"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() =>
              updateMyCallerCard({
                displayName: name,
                roleCompany: role,
                phoneNumber: phone,
                statusNote: note,
                avatarUri,
                verifiedBadge,
              })
            }
            className="btn-champagne min-h-[48px] w-full rounded-full text-sm font-bold whitespace-nowrap"
          >
            Save My Caller Card
          </button>
          <button
            type="button"
            onClick={async () => {
              const summary = `${name || 'My Caller Card'}\n${role}\n${phone}\n${note}`;
              if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
                try {
                  await navigator.share({ title: `${name} — NTK Caller Card`, text: summary });
                  showMessage('Shared your Caller Card');
                  return;
                } catch (err) {
                  if (err instanceof Error && err.name === 'AbortError') return;
                }
              }
              try {
                await navigator.clipboard.writeText(summary);
              } catch {
                // ignore
              }
              showMessage('Copied Caller Card to clipboard');
            }}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-[var(--shield-border)] bg-[var(--shield-surface)] text-sm font-semibold text-[var(--shield-ink)] hover:border-[var(--shield-verified)] whitespace-nowrap"
          >
            <Share2 className="h-4 w-4 text-[var(--shield-verified)]" />
            <span>Share My Card</span>
          </button>
        </div>
      </div>
    </div>
  );
};
