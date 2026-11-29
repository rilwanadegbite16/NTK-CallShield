import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clipboard,
  Clock,
  Copy,
  Download,
  Flag,
  History,
  Info,
  Link2,
  MessageSquare,
  PhoneCall,
  Plus,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { ReportScamModal } from '../components/ModalsAndSheets';
import {
  getRiskLevel,
  PremiumCard,
  SafetyMeterGauge,
  ScanProgressIndicator,
  StatusPillBadge,
} from '../components/SafetyUi';
import {
  CARRIER_VERIFICATION_INFO,
  LINE_TYPE_LABELS,
  SMS_CATEGORY_LABELS,
  SmsCategory,
  ThreatCategory,
} from '../domain/models';
import {
  buildCallerIntelligenceJsonReport,
  exportCallerIntelligenceJsonReport,
  serializeCallerIntelligenceJson,
} from '../domain/threatReportExporter';
import { useCallShield } from '../state/CallShieldContext';

interface CheckScreenProps {
  initialSection?: number;
  onOpenCallsForNumber: (num: string) => void;
}

export const CheckScreen: React.FC<CheckScreenProps> = ({
  initialSection = 0,
  onOpenCallsForNumber,
}) => {
  const [selectedSegment, setSelectedSegment] = useState(initialSection);

  useEffect(() => {
    setSelectedSegment(initialSection);
  }, [initialSection]);

  const segments = ['Phone', 'Link & Text', 'Inbox'];

  return (
    <div className="space-y-4 pb-10">
      <header className="pt-1">
        <h1 className="text-xl font-bold text-[var(--shield-ink)]">Scam &amp; Caller Check</h1>
        <p className="text-xs text-[var(--shield-muted)]">
          Look up any number, link, or suspicious text
        </p>
      </header>

      {/* Segmented Control */}
      <div className="grid grid-cols-3 rounded-2xl border border-[var(--shield-border)] bg-[var(--shield-surface)] p-1">
        {segments.map((label, idx) => {
          const active = selectedSegment === idx;
          return (
            <button
              key={label}
              type="button"
              onClick={() => setSelectedSegment(idx)}
              className={`min-h-[40px] rounded-xl py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'border border-[var(--shield-gold-border)] bg-[var(--shield-gold-bg)] text-[var(--shield-gold)]'
                  : 'text-[var(--shield-muted)] hover:text-[var(--shield-ink)]'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {selectedSegment === 0 && (
        <ReversePhoneLookupSection onOpenCallsForNumber={onOpenCallsForNumber} />
      )}
      {selectedSegment === 1 && <LinkAndSmsScannerSection />}
      {selectedSegment === 2 && <SmartSmsInboxSection />}
    </div>
  );
};

function formatRelativeLookupTime(timestampMillis: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestampMillis) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

const ReversePhoneLookupSection: React.FC<{ onOpenCallsForNumber: (num: string) => void }> = ({
  onOpenCallsForNumber,
}) => {
  const {
    lookupQuery,
    lookupReport,
    lookupHistory,
    isLookingUpNumber,
    lookupScanStage,
    updateLookupQuery,
    runReverseLookup,
    removeLookupHistoryItem,
    clearLookupHistory,
    blockNumberWithUndo,
    whitelistNumberWithUndo,
    reportNumberWithUndo,
    recordJsonReportExport,
    showMessage,
  } = useCallShield();

  const [showReportSheet, setShowReportSheet] = useState(false);
  const [isExportingJson, setIsExportingJson] = useState(false);

  const quickSamples: Array<[string, string]> = [
    ['Chase Bank', '+18009359935'],
    ['Robocall Bot', '+18885550194'],
    ['+224 Fraud', '+224620550194'],
    ['VoIP Solar', '+14155550182'],
  ];

  const handlePaste = async () => {
    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (text) {
        runReverseLookup(text);
      } else {
        showMessage('Clipboard is empty');
      }
    } catch {
      showMessage('Paste a number into the field above');
    }
  };

  const handleExportJsonReport = async () => {
    if (!lookupReport || isExportingJson) return;
    setIsExportingJson(true);
    try {
      const { outcome, filename } = await exportCallerIntelligenceJsonReport(lookupReport);
      recordJsonReportExport(lookupReport.normalizedNumber, lookupReport.callerName);
      showMessage(
        outcome === 'shared'
          ? `Shared Caller Intelligence JSON (${filename})`
          : `Saved Caller Intelligence JSON (${filename})`
      );
    } catch {
      showMessage('Could not export JSON report');
    } finally {
      setIsExportingJson(false);
    }
  };

  const handleCopyJsonReport = async () => {
    if (!lookupReport) return;
    const payload = buildCallerIntelligenceJsonReport(lookupReport);
    const json = serializeCallerIntelligenceJson(payload);
    try {
      await navigator.clipboard.writeText(json);
      showMessage('Copied Caller Intelligence JSON to clipboard');
    } catch {
      showMessage('Use Export Report to save the JSON file locally');
    }
  };

  return (
    <div className="space-y-4">
      <PremiumCard className="p-4 space-y-3">
        <div className="relative flex items-center">
          <PhoneCall className="pointer-events-none absolute left-3.5 h-4.5 w-4.5 text-[var(--shield-verified)]" />
          <input
            type="text"
            value={lookupQuery}
            onChange={(e) => updateLookupQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') runReverseLookup();
            }}
            placeholder="Type or paste a phone number"
            className="h-12 w-full rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface-low)] pl-10 pr-10 font-mono-tabular text-sm text-[var(--shield-ink)] outline-none focus:border-[var(--shield-verified)]"
          />
          {lookupQuery && (
            <button
              type="button"
              onClick={() => updateLookupQuery('')}
              aria-label="Clear"
              className="absolute right-2.5 rounded-full p-1 text-[var(--shield-muted)] hover:bg-[var(--shield-surface-high)]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => runReverseLookup()}
            className="btn-champagne flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-bold whitespace-nowrap"
          >
            <Search className="h-4 w-4" />
            <span>Check Number</span>
          </button>
          <button
            type="button"
            onClick={handlePaste}
            className="flex h-12 items-center justify-center gap-1.5 rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface)] px-3.5 text-sm font-semibold text-[var(--shield-ink)] hover:bg-[var(--shield-surface-low)] whitespace-nowrap shrink-0"
          >
            <Clipboard className="h-4 w-4" />
            <span>Paste</span>
          </button>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[var(--shield-muted)]">Try an example:</p>
          <div className="flex flex-wrap gap-2">
            {quickSamples.map(([label, num]) => (
              <button
                key={num}
                type="button"
                onClick={() => runReverseLookup(num)}
                className="rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface-low)] px-3 py-1.5 text-xs font-semibold text-[var(--shield-ink)] hover:border-[var(--shield-verified)] whitespace-nowrap"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </PremiumCard>

      {lookupHistory.length > 0 && (
        <PremiumCard className="p-4 space-y-2.5" aria-label="Recent Lookups">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[var(--shield-gold)]" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--shield-muted)]">
                Recent Lookups ({lookupHistory.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={clearLookupHistory}
              aria-label="Clear recent lookups"
              className="rounded-lg px-2 py-1 text-xs font-semibold text-[var(--shield-muted)] transition-colors hover:bg-[var(--shield-surface-low)] hover:text-[var(--shield-ink)] whitespace-nowrap"
            >
              Clear All
            </button>
          </div>

          <div className="space-y-1.5">
            {lookupHistory.map((entry) => {
              const riskTone = getRiskLevel(entry.riskScore);
              const riskLabel =
                entry.riskScore >= 70
                  ? 'High Risk'
                  : entry.riskScore >= 35
                  ? 'Caution'
                  : 'Safe';
              const isActive = lookupReport?.normalizedNumber === entry.normalizedNumber;

              return (
                <div
                  key={entry.normalizedNumber}
                  className={`flex items-center gap-2 rounded-xl border p-1.5 transition-colors ${
                    isActive
                      ? 'border-[var(--shield-gold-border)] bg-[var(--shield-gold-bg)]/60'
                      : 'border-[var(--shield-border)] bg-[var(--shield-surface-low)]/75 hover:border-[var(--shield-gold-border)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => runReverseLookup(entry.normalizedNumber)}
                    className="flex min-h-[44px] min-w-0 flex-1 items-center justify-between gap-2.5 rounded-lg px-2 py-1 text-left"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[var(--shield-ink)]">
                        {entry.callerName}
                      </p>
                      <p className="font-mono-tabular truncate text-xs text-[var(--shield-muted)]">
                        {entry.displayNumber} · {formatRelativeLookupTime(entry.lookedUpAtMillis)}
                      </p>
                    </div>
                    <StatusPillBadge
                      text={`${riskLabel} · ${entry.riskScore}`}
                      tone={riskTone}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeLookupHistoryItem(entry.normalizedNumber)}
                    aria-label={`Remove ${entry.displayNumber} from recent lookups`}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--shield-muted)] transition-colors hover:bg-[var(--shield-surface-high)] hover:text-[var(--shield-ink)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </PremiumCard>
      )}

      {isLookingUpNumber ? (
        <ScanProgressIndicator query={lookupQuery} stage={lookupScanStage} />
      ) : lookupReport ? (
        <PremiumCard
          className="p-4.5 space-y-3.5"
          style={{
            borderColor:
              lookupReport.riskScore >= 70
                ? 'var(--shield-danger)'
                : lookupReport.riskScore >= 35
                ? 'var(--shield-caution)'
                : 'var(--shield-verified)',
          }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1.5">
              <StatusPillBadge
                text={CARRIER_VERIFICATION_INFO[lookupReport.verificationStatus].plainLabel}
                tone={getRiskLevel(lookupReport.riskScore)}
              />
              <h2 className="truncate text-xl font-bold text-[var(--shield-ink)]">
                {lookupReport.callerName}
              </h2>
              <button
                type="button"
                onClick={() => onOpenCallsForNumber(lookupReport.normalizedNumber)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--shield-verified-bg)]/60 px-2.5 py-1 font-mono-tabular text-xs font-semibold text-[var(--shield-verified)] hover:underline"
              >
                <History className="h-3.5 w-3.5" />
                <span>{lookupReport.displayNumber} · Calls</span>
              </button>
              <p className="text-xs font-semibold text-[var(--shield-verified)]">
                {lookupReport.sourceLabel}
              </p>
            </div>
            <SafetyMeterGauge
              score={lookupReport.riskScore}
              label={
                lookupReport.riskScore >= 70
                  ? 'High Risk'
                  : lookupReport.riskScore >= 35
                  ? 'Caution'
                  : 'Safe'
              }
              size={100}
            />
          </div>

          {/* Plain-English Verdict */}
          <div
            className="flex items-center gap-2 rounded-2xl border px-3.5 py-2.5"
            style={{
              backgroundColor:
                lookupReport.riskScore >= 70
                  ? 'var(--shield-danger-bg)'
                  : lookupReport.riskScore >= 35
                  ? 'var(--shield-caution-bg)'
                  : 'var(--shield-verified-bg)',
              borderColor:
                lookupReport.riskScore >= 70
                  ? 'var(--shield-danger)'
                  : lookupReport.riskScore >= 35
                  ? 'var(--shield-caution)'
                  : 'var(--shield-verified)',
              color:
                lookupReport.riskScore >= 70
                  ? 'var(--shield-danger)'
                  : lookupReport.riskScore >= 35
                  ? 'var(--shield-caution)'
                  : 'var(--shield-verified)',
            }}
          >
            {lookupReport.riskScore >= 35 ? (
              <AlertTriangle className="h-4.5 w-4.5 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4.5 w-4.5 shrink-0" />
            )}
            <span className="text-sm font-semibold">
              {lookupReport.riskScore >= 70
                ? 'High risk — Do not answer or share codes'
                : lookupReport.riskScore >= 35
                ? 'Use caution — Unverified caller'
                : 'Safe to answer — Verified trusted caller'}
            </span>
          </div>

          {lookupReport.isFinancialInstitution && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--shield-caution)]/40 bg-[var(--shield-caution-bg)] p-3">
              <Info className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[var(--shield-caution)]" />
              <p className="text-xs leading-relaxed text-[var(--shield-ink)]">
                Tip: Scammers can fake real numbers. If unsure, hang up and dial the number on your
                card.
              </p>
            </div>
          )}

          {lookupReport.category === ThreatCategory.UNKNOWN && lookupReport.communityReports === 0 && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--shield-info)]/35 bg-[var(--shield-info-bg)]/70 p-3">
              <Info className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[var(--shield-info)]" />
              <p className="text-xs leading-relaxed text-[var(--shield-ink)]">
                Not listed in the offline spam database. Treated as neutral unless you block or
                report it below.
              </p>
            </div>
          )}

          {/* 7-row Intelligence Table */}
          <div className="divide-y divide-[var(--shield-border)] rounded-2xl border border-[var(--shield-border)] bg-[var(--shield-surface-low)] px-3.5">
            {[
              ['Line Type', LINE_TYPE_LABELS[lookupReport.lineType]],
              ['Carrier', lookupReport.carrier],
              ['Carrier Check', CARRIER_VERIFICATION_INFO[lookupReport.verificationStatus].plainLabel],
              ['Region', lookupReport.region],
              ['SIM Swap Risk', lookupReport.simSwapRisk],
              ['Call Forwarding', lookupReport.callForwardingRisk],
              ['Community Reports', `${lookupReport.communityReports}`],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-3 py-2.5">
                <span className="text-xs text-[var(--shield-muted)]">{label}</span>
                <span className="font-mono-tabular text-right text-xs font-semibold text-[var(--shield-ink)]">
                  {value}
                </span>
              </div>
            ))}
          </div>

          {lookupReport.communityTags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {lookupReport.communityTags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-[var(--shield-surface-low)] px-2.5 py-1 text-xs font-medium text-[var(--shield-ink)]"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() =>
                blockNumberWithUndo(lookupReport.normalizedNumber, lookupReport.callerName)
              }
              className="flex h-11 items-center justify-center gap-1 rounded-xl bg-[var(--shield-danger)] px-2 text-xs font-semibold text-white whitespace-nowrap"
            >
              <Ban className="h-4 w-4" />
              <span>Block</span>
            </button>
            <button
              type="button"
              onClick={() =>
                whitelistNumberWithUndo(lookupReport.normalizedNumber, lookupReport.callerName)
              }
              className="flex h-11 items-center justify-center gap-1 rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface)] px-2 text-xs font-semibold text-[var(--shield-ink)] whitespace-nowrap"
            >
              <ShieldCheck className="h-4 w-4 text-[var(--shield-verified)]" />
              <span>Safe List</span>
            </button>
            <button
              type="button"
              onClick={() => setShowReportSheet(true)}
              className="flex h-11 items-center justify-center gap-1 rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface)] px-2 text-xs font-semibold text-[var(--shield-ink)] whitespace-nowrap"
            >
              <Flag className="h-4 w-4" />
              <span>Report</span>
            </button>
          </div>

          <div className="flex gap-2 pt-0.5">
            <button
              type="button"
              disabled={isExportingJson}
              onClick={handleExportJsonReport}
              className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--shield-gold-border)] bg-[var(--shield-gold-bg)] px-3.5 text-xs font-bold text-[var(--shield-gold)] transition-colors hover:bg-[var(--shield-gold-bg)]/80 disabled:opacity-60 whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>{isExportingJson ? 'Exporting JSON…' : 'Export Report'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopyJsonReport}
              aria-label="Copy JSON summary"
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface)] px-3.5 text-xs font-semibold text-[var(--shield-ink)] transition-colors hover:bg-[var(--shield-surface-low)] whitespace-nowrap shrink-0"
            >
              <Copy className="h-3.5 w-3.5 text-[var(--shield-muted)]" />
              <span>Copy JSON</span>
            </button>
          </div>
        </PremiumCard>
      ) : (
        <PremiumCard className="bg-[var(--shield-surface-low)] p-6 text-center">
          <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
            <Shield className="h-9 w-9 text-[var(--shield-verified)]" />
            <h2 className="text-base font-bold text-[var(--shield-ink)]">
              Instant Caller Intelligence
            </h2>
            <p className="text-xs leading-relaxed text-[var(--shield-muted)]">
              Check verified banks, delivery couriers, hospitals, or known scam numbers in under a
              second.
            </p>
          </div>
        </PremiumCard>
      )}

      {showReportSheet && lookupReport && (
        <ReportScamModal
          phoneNumber={lookupReport.normalizedNumber}
          initialName={lookupReport.callerName}
          onSubmit={(name, cat, block) =>
            reportNumberWithUndo(lookupReport.normalizedNumber, name, cat, block)
          }
          onDismiss={() => setShowReportSheet(false)}
        />
      )}
    </div>
  );
};

const LinkAndSmsScannerSection: React.FC = () => {
  const { urlScanInput, urlScanResult, updateUrlScanInput, runUrlPhishingScan } = useCallShield();

  const samplePayloads: Array<[string, string]> = [
    [
      'Toll Text Scam',
      'FINAL NOTICE: Unpaid toll $6.99. Account suspended within 24 hours: http://usps-toll-pay.xyz/verify',
    ],
    [
      'Fake PayPal',
      'PayPa1 Security: Unauthorized login. Verify immediately via https://bit.ly/paypa1-recover',
    ],
    ['Real Bank Link', 'Your Chase receipt is ready at https://www.chase.com/personal/banking'],
  ];

  return (
    <div className="space-y-4">
      <PremiumCard className="p-4 space-y-3">
        <h2 className="text-base font-bold text-[var(--shield-ink)]">
          Link &amp; Message Scam Scanner
        </h2>
        <div className="relative">
          <Link2 className="pointer-events-none absolute left-3.5 top-3.5 h-4.5 w-4.5 text-[var(--shield-verified)]" />
          <textarea
            rows={3}
            value={urlScanInput}
            onChange={(e) => updateUrlScanInput(e.target.value)}
            placeholder="Paste any suspicious text message or link"
            className="w-full rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface-low)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--shield-ink)] outline-none focus:border-[var(--shield-verified)]"
          />
        </div>
        <button
          type="button"
          onClick={() => runUrlPhishingScan()}
          className="btn-champagne flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full text-sm font-bold whitespace-nowrap"
        >
          <Shield className="h-4.5 w-4.5" />
          <span>Check for Scams (On-Device)</span>
        </button>

        <div className="flex flex-wrap gap-2">
          {samplePayloads.map(([title, payload]) => (
            <button
              key={title}
              type="button"
              onClick={() => runUrlPhishingScan(payload)}
              className="rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface-low)] px-3 py-1.5 text-xs font-semibold text-[var(--shield-ink)] hover:border-[var(--shield-verified)] whitespace-nowrap"
            >
              {title}
            </button>
          ))}
        </div>
      </PremiumCard>

      {urlScanResult && (
        <PremiumCard
          className="p-4.5 space-y-3.5"
          style={{
            borderColor:
              urlScanResult.riskScore >= 70
                ? 'var(--shield-danger)'
                : urlScanResult.riskScore >= 35
                ? 'var(--shield-caution)'
                : 'var(--shield-verified)',
          }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1.5">
              <StatusPillBadge
                text={urlScanResult.severity}
                tone={getRiskLevel(urlScanResult.riskScore)}
              />
              <p className="text-sm font-medium text-[var(--shield-ink)]">
                {urlScanResult.recommendedAction}
              </p>
            </div>
            <SafetyMeterGauge score={urlScanResult.riskScore} label="Risk" size={96} />
          </div>

          {urlScanResult.factors.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold text-[var(--shield-ink)]">Why we flagged this:</p>
              {urlScanResult.factors.map((factor, idx) => (
                <div
                  key={`${factor.title}-${idx}`}
                  className="flex items-start gap-2.5 rounded-xl bg-[var(--shield-surface-low)] p-3"
                >
                  <AlertTriangle
                    className="mt-0.5 h-4.5 w-4.5 shrink-0"
                    style={{
                      color:
                        urlScanResult.riskScore >= 70
                          ? 'var(--shield-danger)'
                          : urlScanResult.riskScore >= 35
                          ? 'var(--shield-caution)'
                          : 'var(--shield-verified)',
                    }}
                  />
                  <div>
                    <p className="text-sm font-semibold text-[var(--shield-ink)]">{factor.title}</p>
                    <p className="text-xs text-[var(--shield-muted)]">{factor.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </PremiumCard>
      )}
    </div>
  );
};

const SmartSmsInboxSection: React.FC = () => {
  const {
    smsMessages,
    selectedSmsCategory,
    permissionStatus,
    grantPermission,
    setSmsCategoryFilter,
    pasteAndIngestSms,
    deleteSmsWithUndo,
    showMessage,
  } = useCallShield();

  const [showPasteComposer, setShowPasteComposer] = useState(false);
  const [pasteSender, setPasteSender] = useState('');
  const [pasteBody, setPasteBody] = useState('');

  const filtered = useMemo(
    () =>
      selectedSmsCategory === null
        ? smsMessages
        : smsMessages.filter((m) => m.category === selectedSmsCategory),
    [smsMessages, selectedSmsCategory]
  );

  const handleCopyOtp = async (otp: string) => {
    try {
      await navigator.clipboard.writeText(otp);
    } catch {
      // Clipboard fallback silent
    }
    showMessage(`Copied code ${otp}`);
  };

  return (
    <div className="space-y-3">
      {!permissionStatus.hasSmsPermission && (
        <PremiumCard className="border-[var(--shield-verified)]/55 bg-[var(--shield-verified-bg)]/45 p-4 space-y-2.5">
          <p className="text-sm font-bold text-[var(--shield-ink)]">Connect Your SMS Inbox</p>
          <p className="text-xs text-[var(--shield-muted)]">
            Automatically sort OTP verification codes, highlight phishing texts, and keep everything
            on-device.
          </p>
          <button
            type="button"
            onClick={() => grantPermission('hasSmsPermission')}
            className="btn-champagne min-h-[46px] w-full rounded-full text-sm font-bold whitespace-nowrap"
          >
            Allow SMS Access
          </button>
        </PremiumCard>
      )}

      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-[var(--shield-ink)]">Smart SMS Inbox</h2>
        <button
          type="button"
          onClick={() => setShowPasteComposer((v) => !v)}
          className="inline-flex items-center gap-1 rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--shield-ink)] hover:border-[var(--shield-verified)] whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Paste &amp; Check</span>
        </button>
      </div>

      {showPasteComposer && (
        <PremiumCard className="bg-[var(--shield-surface-low)] p-4 space-y-2.5">
          <input
            type="text"
            value={pasteSender}
            onChange={(e) => setPasteSender(e.target.value)}
            placeholder="Sender (optional)"
            className="h-10 w-full rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface)] px-3 text-sm text-[var(--shield-ink)] outline-none focus:border-[var(--shield-verified)]"
          />
          <textarea
            rows={2}
            value={pasteBody}
            onChange={(e) => setPasteBody(e.target.value)}
            placeholder="Paste any message to sort & check"
            className="w-full rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface)] p-3 text-sm text-[var(--shield-ink)] outline-none focus:border-[var(--shield-verified)]"
          />
          <button
            type="button"
            disabled={!pasteBody.trim()}
            onClick={() => {
              pasteAndIngestSms(pasteSender, pasteBody);
              setPasteSender('');
              setPasteBody('');
              setShowPasteComposer(false);
            }}
            className="btn-champagne min-h-[46px] w-full rounded-full text-sm font-bold disabled:opacity-40 whitespace-nowrap"
          >
            Sort &amp; Check Message
          </button>
        </PremiumCard>
      )}

      {/* Category Chips */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSmsCategoryFilter(null)}
          className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap ${
            selectedSmsCategory === null
              ? 'border-[var(--shield-verified)] bg-[var(--shield-verified-bg)] text-[var(--shield-verified)]'
              : 'border-[var(--shield-border)] bg-[var(--shield-surface)] text-[var(--shield-muted)]'
          }`}
        >
          All ({smsMessages.length})
        </button>
        {Object.values(SmsCategory).map((cat) => {
          const active = selectedSmsCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSmsCategoryFilter(active ? null : cat)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap ${
                active
                  ? 'border-[var(--shield-verified)] bg-[var(--shield-verified-bg)] text-[var(--shield-verified)]'
                  : 'border-[var(--shield-border)] bg-[var(--shield-surface)] text-[var(--shield-muted)]'
              }`}
            >
              {SMS_CATEGORY_LABELS[cat]}
            </button>
          );
        })}
      </div>

      {/* SMS Cards */}
      <div className="space-y-2.5">
        {filtered.map((sms) => {
          const tone =
            sms.category === SmsCategory.BLOCKED_SCAMS
              ? 'danger'
              : sms.category === SmsCategory.CODES_ALERTS
              ? 'verified'
              : sms.category === SmsCategory.PROMOS
              ? 'caution'
              : 'info';

          return (
            <PremiumCard
              key={sms.id}
              className="p-4 space-y-2.5"
              style={
                sms.category === SmsCategory.BLOCKED_SCAMS
                  ? { borderColor: 'var(--shield-danger)' }
                  : undefined
              }
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <MessageSquare
                    className="h-4.5 w-4.5 shrink-0"
                    style={{
                      color:
                        tone === 'danger'
                          ? 'var(--shield-danger)'
                          : tone === 'verified'
                          ? 'var(--shield-verified)'
                          : tone === 'caution'
                          ? 'var(--shield-caution)'
                          : 'var(--shield-info)',
                    }}
                  />
                  <span className="truncate text-sm font-bold text-[var(--shield-ink)]">
                    {sms.sender}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <StatusPillBadge text={SMS_CATEGORY_LABELS[sms.category]} tone={tone} />
                  <button
                    type="button"
                    onClick={() => deleteSmsWithUndo(sms)}
                    aria-label="Delete message"
                    className="rounded-lg p-1 text-[var(--shield-muted)] hover:bg-[var(--shield-surface-low)]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-[var(--shield-ink)]">{sms.body}</p>

              {sms.extractedOtp && (
                <button
                  type="button"
                  onClick={() => handleCopyOtp(sms.extractedOtp!)}
                  className="flex w-full items-center justify-between rounded-xl bg-[var(--shield-verified-bg)] px-3.5 py-2.5 text-left"
                >
                  <div>
                    <p className="text-[11px] font-semibold text-[var(--shield-verified)]">
                      Verification Code
                    </p>
                    <p className="font-mono-tabular text-xl font-bold text-[var(--shield-verified)]">
                      {sms.extractedOtp}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--shield-verified)] whitespace-nowrap">
                    <Copy className="h-4 w-4" />
                    <span>Copy Code</span>
                  </span>
                </button>
              )}

              {sms.riskScore >= 40 && (
                <div className="rounded-xl bg-[var(--shield-danger-bg)] px-3 py-2 text-xs font-semibold text-[var(--shield-danger)]">
                  Scam Alert · {sms.riskSummary}
                </div>
              )}
            </PremiumCard>
          );
        })}
      </div>
    </div>
  );
};
