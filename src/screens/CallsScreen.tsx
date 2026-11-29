import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  ChevronRight,
  FileDown,
  Flag,
  Grid,
  History,
  Phone,
  PhoneIncoming,
  PhoneMissed,
  Plus,
  RefreshCw,
  Search,
  Share2,
  Shield,
  ShieldCheck,
  Trash2,
  UserPlus,
  VolumeX,
  X,
} from 'lucide-react';
import { ReportScamModal, SmartDialpadModal } from '../components/ModalsAndSheets';
import {
  getRiskColorVar,
  getRiskLevel,
  PremiumCard,
  StatusPillBadge,
} from '../components/SafetyUi';
import {
  CALL_FILTER_LABELS,
  CallDisposition,
  CallFilter,
  CallLogRecord,
  CARRIER_VERIFICATION_INFO,
  CarrierVerificationStatus,
  ThreatCategory,
} from '../domain/models';
import { PhoneNumberNormalizer } from '../domain/phoneNumberNormalizer';
import {
  buildThreatReportSummary,
  exportThreatReportPdf,
  shareCallReportNative,
} from '../domain/threatReportExporter';
import { useCallShield } from '../state/CallShieldContext';

interface CallsScreenProps {
  onInspectNumberInCheck: (num: string) => void;
  onOpenTestLab: () => void;
}

function numbersMatch(a: string, b: string): boolean {
  return PhoneNumberNormalizer.numbersMatch(a, b);
}

function formatRelativeTime(timestampMillis: number): string {
  const diffMinutes = Math.max(0, Math.floor((Date.now() - timestampMillis) / 60_000));
  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  if (diffMinutes < 1440) return `${Math.floor(diffMinutes / 60)}h ago`;
  return new Date(timestampMillis).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export const CallsScreen: React.FC<CallsScreenProps> = ({
  onInspectNumberInCheck,
  onOpenTestLab,
}) => {
  const {
    callLogs,
    contacts,
    phoneIntelList,
    selectedCallFilter,
    selectedSimFilter,
    selectedCallNumberFilter,
    permissionStatus,
    isSyncingDeviceData,
    usingDemoData,
    setCallFilter,
    setSimFilter,
    setCallNumberFilter,
    clearCallNumberFilter,
    grantPermission,
    refreshPermissionsAndSyncDeviceData,
    blockNumberWithUndo,
    whitelistNumberWithUndo,
    deleteCallLogWithUndo,
    reportNumberWithUndo,
    clearDemoData,
    logAndScreenNumber,
    recordPdfExport,
    saveContact,
    showMessage,
  } = useCallShield();

  const [showDialpad, setShowDialpad] = useState(false);
  const [showScreenModal, setShowScreenModal] = useState(false);
  const [manualNumber, setManualNumber] = useState('');
  const [callSearchQuery, setCallSearchQuery] = useState('');
  const [detailTarget, setDetailTarget] = useState<CallLogRecord | null>(null);
  const [reportTarget, setReportTarget] = useState<CallLogRecord | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isSharingReport, setIsSharingReport] = useState(false);

  const filteredLogs = useMemo(() => {
    const q = callSearchQuery.trim().toLowerCase();
    return callLogs.filter((log) => {
      const filterMatch =
        selectedCallFilter === CallFilter.ALL ||
        (selectedCallFilter === CallFilter.BLOCKED &&
          (log.disposition === CallDisposition.BLOCKED ||
            log.disposition === CallDisposition.SILENCED)) ||
        (selectedCallFilter === CallFilter.VERIFIED &&
          (log.category === ThreatCategory.VERIFIED_BANK ||
            log.category === ThreatCategory.VERIFIED_BUSINESS ||
            log.verificationStatus === CarrierVerificationStatus.VERIFIED)) ||
        (selectedCallFilter === CallFilter.MISSED &&
          (log.disposition === CallDisposition.MISSED ||
            log.disposition === CallDisposition.SILENCED));

      const simMatch = selectedSimFilter === 0 || log.simSlot === selectedSimFilter;
      const numberMatch =
        !selectedCallNumberFilter ||
        numbersMatch(log.normalizedNumber, selectedCallNumberFilter) ||
        log.normalizedNumber === selectedCallNumberFilter;

      const searchMatch =
        !q ||
        log.callerName.toLowerCase().includes(q) ||
        log.displayNumber.toLowerCase().includes(q) ||
        log.normalizedNumber.toLowerCase().includes(q) ||
        log.carrier.toLowerCase().includes(q) ||
        log.plainReason.toLowerCase().includes(q);

      return filterMatch && simMatch && numberMatch && searchMatch;
    });
  }, [callLogs, callSearchQuery, selectedCallFilter, selectedSimFilter, selectedCallNumberFilter]);

  const blockedCount = useMemo(
    () => callLogs.filter((l) => l.disposition === CallDisposition.BLOCKED).length,
    [callLogs]
  );

  const handleDialNumber = (num: string) => {
    if (!num || num === 'PRIVATE') return;
    showMessage(`Ready to dial ${PhoneNumberNormalizer.formatForDisplay(num)}`);
  };

  const handleExportThreatPdf = async (log: CallLogRecord) => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      const intel = phoneIntelList.find((p) =>
        numbersMatch(p.normalizedNumber, log.normalizedNumber)
      );
      const matchingCallsCount = callLogs.filter((c) =>
        numbersMatch(c.normalizedNumber, log.normalizedNumber)
      ).length;
      const summary = buildThreatReportSummary(log, intel, matchingCallsCount);
      const outcome = await exportThreatReportPdf(summary);
      recordPdfExport(log.normalizedNumber, summary.callerName);
      showMessage(
        outcome === 'shared'
          ? `Shared threat report (${summary.filename})`
          : `Saved PDF threat report (${summary.filename})`
      );
    } catch {
      showMessage('Could not export PDF threat report');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleShareCallReport = async (log: CallLogRecord) => {
    if (isSharingReport) return;
    setIsSharingReport(true);
    try {
      const intel = phoneIntelList.find((p) =>
        numbersMatch(p.normalizedNumber, log.normalizedNumber)
      );
      const matchingCallsCount = callLogs.filter((c) =>
        numbersMatch(c.normalizedNumber, log.normalizedNumber)
      ).length;
      const summary = buildThreatReportSummary(log, intel, matchingCallsCount);
      const result = await shareCallReportNative(summary);
      if (result === 'shared') {
        showMessage(`Shared call report for ${summary.callerName}`);
      } else if (result === 'copied') {
        showMessage('Copied shareable call report to clipboard');
      }
    } finally {
      setIsSharingReport(false);
    }
  };

  return (
    <div className="relative space-y-3.5 pb-20">
      {/* Header */}
      <header className="flex items-center justify-between gap-3 pt-1">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-[var(--shield-ink)]">Recent Calls</h1>
          <p className="truncate text-xs text-[var(--shield-muted)]">
            Tap a number to filter · Quick Safe or Block actions
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowScreenModal(true)}
            aria-label="Screen and log a number"
            className="inline-flex h-9 items-center gap-1 rounded-full border border-[var(--shield-border)] bg-[var(--shield-surface)] px-3 text-xs font-semibold text-[var(--shield-ink)] hover:border-[var(--shield-verified)] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5 text-[var(--shield-verified)]" />
            <span>Screen</span>
          </button>
          <button
            type="button"
            onClick={() => refreshPermissionsAndSyncDeviceData(true)}
            aria-label="Sync calls"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--shield-border)] bg-[var(--shield-surface)] text-[var(--shield-ink)] hover:border-[var(--shield-verified)]"
          >
            <RefreshCw className={`h-4 w-4 ${isSyncingDeviceData ? 'animate-spin' : ''}`} />
          </button>
          <StatusPillBadge text={`${blockedCount} Blocked`} tone="danger" />
        </div>
      </header>

      {/* Active Number Filter Banner */}
      {selectedCallNumberFilter && (
        <PremiumCard className="border-[var(--shield-verified)]/55 bg-[var(--shield-verified-bg)]/50 px-3.5 py-2.5">
          <div className="flex items-center gap-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate font-mono-tabular text-sm font-bold text-[var(--shield-verified)]">
                Calls for{' '}
                {selectedCallNumberFilter === 'PRIVATE'
                  ? 'Private / Hidden'
                  : PhoneNumberNormalizer.formatForDisplay(selectedCallNumberFilter)}
              </p>
              <p className="text-xs text-[var(--shield-muted)]">
                {filteredLogs.length} call{filteredLogs.length === 1 ? '' : 's'} found
              </p>
            </div>
            {selectedCallNumberFilter !== 'PRIVATE' && (
              <a
                href={`tel:${selectedCallNumberFilter}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleDialNumber(selectedCallNumberFilter);
                }}
                aria-label="Call number"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--shield-surface)] text-[var(--shield-verified)]"
              >
                <Phone className="h-4 w-4" />
              </a>
            )}
            <button
              type="button"
              onClick={clearCallNumberFilter}
              className="inline-flex items-center gap-1 rounded-full bg-[var(--shield-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--shield-ink)] whitespace-nowrap shrink-0"
            >
              <X className="h-3.5 w-3.5" />
              <span>Show All</span>
            </button>
          </div>
        </PremiumCard>
      )}

      {/* Call Log Permission Card */}
      {!permissionStatus.hasCallLogPermission && !selectedCallNumberFilter && (
        <PremiumCard className="border-[var(--shield-verified)]/55 bg-[var(--shield-verified-bg)]/45 p-4 space-y-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--shield-verified-bg)] text-[var(--shield-verified)]">
              <History className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[var(--shield-ink)]">Connect Your Call History</p>
              <p className="text-xs text-[var(--shield-muted)]">
                See your incoming, outgoing, and blocked calls matched with caller protection.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => grantPermission('hasCallLogPermission')}
            className="h-11 w-full rounded-xl bg-[#0D9488] text-sm font-semibold text-white hover:bg-[#0F766E] whitespace-nowrap"
          >
            Allow Call Log Access
          </button>
        </PremiumCard>
      )}

      {/* Demo Data Transparency Notice */}
      {usingDemoData && callLogs.length > 0 && !selectedCallNumberFilter && (
        <PremiumCard className="border-[var(--shield-caution)]/45 bg-[var(--shield-caution-bg)]/45 px-3.5 py-2.5">
          <div className="flex items-center justify-between gap-2.5">
            <p className="min-w-0 flex-1 text-xs text-[var(--shield-ink)]">
              Showing <span className="font-bold">sample demo calls</span>. Web browsers cannot access
              real SIM/device call logs. Use <span className="font-semibold">Check</span> to screen
              real numbers.
            </p>
            <button
              type="button"
              onClick={clearDemoData}
              className="rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--shield-ink)] hover:border-[var(--shield-danger)] whitespace-nowrap shrink-0"
            >
              Clear Demo
            </button>
          </div>
        </PremiumCard>
      )}


      {/* Call History Search */}
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3.5 h-4.5 w-4.5 text-[var(--shield-verified)]" />
        <input
          type="text"
          value={callSearchQuery}
          onChange={(e) => setCallSearchQuery(e.target.value)}
          placeholder="Search recent calls by name, number, or carrier..."
          className="h-11 w-full rounded-2xl border border-[var(--shield-border)] bg-[var(--shield-surface)] pl-10 pr-9 text-sm text-[var(--shield-ink)] outline-none focus:border-[var(--shield-verified)]"
        />
        {callSearchQuery && (
          <button
            type="button"
            onClick={() => setCallSearchQuery('')}
            aria-label="Clear call search"
            className="absolute right-2.5 rounded-full p-1 text-[var(--shield-muted)] hover:bg-[var(--shield-surface-low)]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Filter Chips */}
      <div className="flex flex-wrap items-center gap-2">
        {Object.values(CallFilter).map((filter) => {
          const active = selectedCallFilter === filter;
          return (
            <button
              key={filter}
              type="button"
              onClick={() => setCallFilter(filter)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'border-[var(--shield-verified)] bg-[var(--shield-verified-bg)] text-[var(--shield-verified)]'
                  : 'border-[var(--shield-border)] bg-[var(--shield-surface)] text-[var(--shield-muted)]'
              }`}
            >
              {CALL_FILTER_LABELS[filter]}
            </button>
          );
        })}

        {[1, 2].map((sim) => {
          const active = selectedSimFilter === sim;
          return (
            <button
              key={sim}
              type="button"
              onClick={() => setSimFilter(active ? 0 : sim)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'border-[var(--shield-verified)] bg-[var(--shield-verified-bg)] text-[var(--shield-verified)]'
                  : 'border-[var(--shield-border)] bg-[var(--shield-surface)] text-[var(--shield-muted)]'
              }`}
            >
              SIM {sim}
            </button>
          );
        })}
      </div>

      {/* Call List or Empty State */}
      {filteredLogs.length === 0 ? (
        <PremiumCard className="p-8 text-center">
          <div className="mx-auto flex max-w-sm flex-col items-center gap-3">
            <Shield className="h-12 w-12 text-[var(--shield-verified)]" />
            {selectedCallNumberFilter ? (
              <>
                <h2 className="text-base font-bold text-[var(--shield-ink)]">
                  No calls with {PhoneNumberNormalizer.formatForDisplay(selectedCallNumberFilter)} yet
                </h2>
                <p className="text-xs text-[var(--shield-muted)]">
                  Calls made to or from this number appear here automatically.
                </p>
                <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                  {selectedCallNumberFilter !== 'PRIVATE' && (
                    <button
                      type="button"
                      onClick={() => handleDialNumber(selectedCallNumberFilter)}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white whitespace-nowrap"
                    >
                      <Phone className="h-4 w-4" />
                      <span>Call Now</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={clearCallNumberFilter}
                    className="h-10 rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface)] px-4 text-sm font-semibold text-[var(--shield-ink)] whitespace-nowrap"
                  >
                    Show All Calls
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-base font-bold text-[var(--shield-ink)]">No calls here yet</h2>
                <p className="text-xs text-[var(--shield-muted)]">
                  Screen a phone number manually or run a scenario in Test My Shield.
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowScreenModal(true)}
                    className="h-10 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white whitespace-nowrap"
                  >
                    Screen a Number
                  </button>
                  <button
                    type="button"
                    onClick={onOpenTestLab}
                    className="h-10 rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface)] px-4 text-sm font-semibold text-[var(--shield-ink)] whitespace-nowrap"
                  >
                    Try Test My Shield
                  </button>
                </div>
              </>
            )}
          </div>
        </PremiumCard>
      ) : (
        <div className="space-y-2.5">
          {filteredLogs.map((log) => {
            const tone = getRiskLevel(log.riskScore);
            const accent = getRiskColorVar(log.riskScore);
            const badgeText =
              log.disposition === CallDisposition.BLOCKED
                ? 'Blocked'
                : log.disposition === CallDisposition.MISSED
                ? 'Missed'
                : log.disposition === CallDisposition.SILENCED
                ? 'Caution'
                : log.verificationStatus === CarrierVerificationStatus.VERIFIED && log.riskScore < 20
                ? 'Verified ✓'
                : log.riskScore >= 40
                ? 'Caution'
                : 'Safe';

            const StatusIcon =
              log.disposition === CallDisposition.BLOCKED
                ? Ban
                : log.disposition === CallDisposition.SILENCED
                ? VolumeX
                : log.disposition === CallDisposition.MISSED
                ? PhoneMissed
                : log.disposition === CallDisposition.BYPASSED_REPEAT
                ? PhoneIncoming
                : log.riskScore < 35
                ? ShieldCheck
                : AlertTriangle;

            return (
              <PremiumCard
                key={log.id}
                onClick={() => setDetailTarget(log)}
                className="p-3.5"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor:
                        tone === 'danger'
                          ? 'var(--shield-danger-bg)'
                          : tone === 'caution'
                          ? 'var(--shield-caution-bg)'
                          : 'var(--shield-verified-bg)',
                      color: accent,
                    }}
                  >
                    <StatusIcon className="h-5 w-5" />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-bold text-[var(--shield-ink)]">
                        {log.callerName}
                      </p>
                      <span className="text-xs text-[var(--shield-muted)] whitespace-nowrap shrink-0">
                        {formatRelativeTime(log.timestampMillis)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCallNumberFilter(log.normalizedNumber);
                        }}
                        className="font-mono-tabular text-xs font-semibold text-[var(--shield-verified)] hover:underline"
                      >
                        {log.displayNumber}
                      </button>
                      <span className="rounded bg-[var(--shield-surface-low)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--shield-muted)]">
                        SIM {log.simSlot}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPillBadge text={badgeText} tone={tone} />
                      <span
                        className="truncate text-xs font-medium"
                        style={{
                          color: log.riskScore >= 70 ? 'var(--shield-danger)' : 'var(--shield-muted)',
                        }}
                      >
                        {log.plainReason}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => whitelistNumberWithUndo(log.normalizedNumber, log.callerName)}
                      title="Add to Safe List"
                      aria-label={`Safe list ${log.callerName}`}
                      className="rounded-lg p-1.5 text-[var(--shield-verified)] hover:bg-[var(--shield-verified-bg)]"
                    >
                      <ShieldCheck className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => blockNumberWithUndo(log.normalizedNumber, log.callerName)}
                      title="Block Number"
                      aria-label={`Block ${log.callerName}`}
                      className="rounded-lg p-1.5 text-[var(--shield-danger)] hover:bg-[var(--shield-danger-bg)]"
                    >
                      <Ban className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCallLogWithUndo(log)}
                      title="Remove from history"
                      aria-label={`Delete ${log.callerName} log`}
                      className="rounded-lg p-1.5 text-[var(--shield-muted)] hover:bg-[var(--shield-surface-low)]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <ChevronRight className="h-4 w-4 text-[var(--shield-muted)]/70" />
                  </div>
                </div>
              </PremiumCard>
            );
          })}
        </div>
      )}

      {/* Dialpad Floating Action Button */}
      <button
        type="button"
        onClick={() => setShowDialpad(true)}
        aria-label="Open Smart Dialpad"
        className="fixed bottom-20 right-5 md:bottom-6 md:right-8 z-30 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0D9488] text-white shadow-lg hover:bg-[#0F766E] transition-colors"
      >
        <Grid className="h-6 w-6" />
      </button>

      {/* Caller Detail Modal */}
      {detailTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-3 sm:p-4 backdrop-blur-[2px]"
          onClick={() => setDetailTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-[var(--shield-border)] bg-[var(--shield-surface)] p-5 shadow-2xl space-y-3.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <StatusPillBadge
                  text={CARRIER_VERIFICATION_INFO[detailTarget.verificationStatus].plainLabel}
                  tone={getRiskLevel(detailTarget.riskScore)}
                />
                <h3 className="text-xl font-bold text-[var(--shield-ink)]">
                  {detailTarget.callerName}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setCallNumberFilter(detailTarget.normalizedNumber);
                    setDetailTarget(null);
                  }}
                  className="font-mono-tabular text-sm font-semibold text-[var(--shield-verified)] hover:underline"
                >
                  {detailTarget.displayNumber}
                </button>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={isSharingReport}
                  onClick={() => handleShareCallReport(detailTarget)}
                  title="Share call report"
                  aria-label="Share call report"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--shield-border)] bg-[var(--shield-surface-low)] text-[var(--shield-verified)] hover:border-[var(--shield-verified)] disabled:opacity-50"
                >
                  <Share2 className="h-4.5 w-4.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDetailTarget(null)}
                  className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--shield-muted)] hover:bg-[var(--shield-surface-low)]"
                  aria-label="Close"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="rounded-2xl bg-[var(--shield-surface-low)] p-3.5 space-y-1">
              <p className="text-sm font-medium text-[var(--shield-ink)]">
                {detailTarget.plainReason}
              </p>
              <p className="text-xs text-[var(--shield-muted)]">
                Carrier: {detailTarget.carrier} · SIM {detailTarget.simSlot}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  handleDialNumber(detailTarget.normalizedNumber);
                  setDetailTarget(null);
                }}
                className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#0D9488] text-sm font-semibold text-white whitespace-nowrap"
              >
                <Phone className="h-4 w-4" />
                <span>Call Back</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  whitelistNumberWithUndo(detailTarget.normalizedNumber, detailTarget.callerName);
                  setDetailTarget(null);
                }}
                className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--shield-border)] text-sm font-semibold text-[var(--shield-ink)] whitespace-nowrap"
              >
                <ShieldCheck className="h-4 w-4 text-[var(--shield-verified)]" />
                <span>Safe List</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setReportTarget(detailTarget);
                  setDetailTarget(null);
                }}
                className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--shield-border)] text-sm font-semibold text-[var(--shield-ink)] hover:border-[var(--shield-verified)] whitespace-nowrap"
              >
                <Flag className="h-4 w-4 text-[var(--shield-caution)]" />
                <span>Report Number</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  blockNumberWithUndo(detailTarget.normalizedNumber, detailTarget.callerName);
                  setDetailTarget(null);
                }}
                className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[var(--shield-danger)] text-sm font-semibold text-white whitespace-nowrap"
              >
                <Ban className="h-4 w-4" />
                <span>Block</span>
              </button>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  setCallNumberFilter(detailTarget.normalizedNumber);
                  setDetailTarget(null);
                }}
                className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--shield-border)] text-sm font-semibold text-[var(--shield-ink)] whitespace-nowrap"
              >
                <History className="h-4 w-4" />
                <span>View All Calls with This Number</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onInspectNumberInCheck(detailTarget.normalizedNumber);
                  setDetailTarget(null);
                }}
                className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--shield-border)] text-sm font-semibold text-[var(--shield-ink)] whitespace-nowrap"
              >
                <Search className="h-4 w-4" />
                <span>View Full Caller Report</span>
              </button>
              {detailTarget.normalizedNumber !== 'PRIVATE' &&
                !contacts.some((c) => numbersMatch(c.normalizedNumber, detailTarget.normalizedNumber)) && (
                  <button
                    type="button"
                    onClick={() => {
                      saveContact(
                        detailTarget.callerName,
                        detailTarget.normalizedNumber,
                        detailTarget.carrier || 'Added from Call Inspector',
                        detailTarget.riskScore < 35
                      );
                      setDetailTarget(null);
                    }}
                    className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--shield-border)] text-sm font-semibold text-[var(--shield-ink)] hover:border-[var(--shield-verified)] whitespace-nowrap"
                  >
                    <UserPlus className="h-4 w-4 text-[var(--shield-verified)]" />
                    <span>Save to Contacts</span>
                  </button>
                )}
              <button
                type="button"
                disabled={isExportingPdf}
                onClick={() => handleExportThreatPdf(detailTarget)}
                className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--shield-verified)]/45 bg-[var(--shield-verified-bg)]/60 text-sm font-semibold text-[var(--shield-verified)] hover:bg-[var(--shield-verified-bg)] disabled:opacity-50 whitespace-nowrap"
              >
                <FileDown className="h-4 w-4" />
                <span>
                  {isExportingPdf ? 'Generating PDF...' : 'Export Threat Report (PDF)'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {showDialpad && (
        <SmartDialpadModal
          contacts={contacts}
          intelList={phoneIntelList}
          onLookupNumber={(num) => onInspectNumberInCheck(num)}
          onDialNumber={(num) => handleDialNumber(num)}
          onDismiss={() => setShowDialpad(false)}
        />
      )}

      {reportTarget && (
        <ReportScamModal
          phoneNumber={reportTarget.normalizedNumber}
          initialName={reportTarget.callerName}
          onSubmit={(name, cat, block) =>
            reportNumberWithUndo(reportTarget.normalizedNumber, name, cat, block)
          }
          onDismiss={() => setReportTarget(null)}
        />
      )}

      {showScreenModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-3 sm:p-4 backdrop-blur-[2px]"
          onClick={() => setShowScreenModal(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-[var(--shield-border)] bg-[var(--shield-surface)] p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-bold text-[var(--shield-ink)]">Screen a Real Number</h3>
                <p className="text-xs text-[var(--shield-muted)]">
                  Evaluate an incoming number against your local rules and log the result.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowScreenModal(false)}
                className="rounded-full p-1 text-[var(--shield-muted)] hover:bg-[var(--shield-surface-low)]"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <input
              type="tel"
              value={manualNumber}
              onChange={(e) => setManualNumber(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && manualNumber.trim()) {
                  logAndScreenNumber(manualNumber);
                  setManualNumber('');
                  setShowScreenModal(false);
                }
              }}
              placeholder="e.g. +1 415 555 0199"
              className="h-12 w-full rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface-low)] px-3.5 font-mono-tabular text-sm text-[var(--shield-ink)] outline-none focus:border-[var(--shield-verified)]"
            />
            <button
              type="button"
              disabled={!manualNumber.trim()}
              onClick={() => {
                logAndScreenNumber(manualNumber);
                setManualNumber('');
                setShowScreenModal(false);
              }}
              className="h-12 w-full rounded-2xl bg-[#0D9488] text-sm font-semibold text-white hover:bg-[#0F766E] disabled:opacity-40 whitespace-nowrap"
            >
              Screen &amp; Log Number
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
