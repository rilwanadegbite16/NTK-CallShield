import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  FlaskConical,
  Play,
  Shield,
  Terminal,
} from 'lucide-react';
import { PostCallSummaryModal } from '../components/ModalsAndSheets';
import {
  NtkFloatingCallerIdPreviewCard,
  PremiumCard,
  StatusPillBadge,
} from '../components/SafetyUi';
import {
  LINE_TYPE_LABELS,
  THREAT_CATEGORY_LABELS,
  ThreatCategory,
} from '../domain/models';
import { PhoneNumberNormalizer } from '../domain/phoneNumberNormalizer';
import { useCallShield } from '../state/CallShieldContext';

export const TestLabScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const {
    testLabState,
    settings,
    simulationScenarios,
    runSimulationScenario,
    openPostCallSummary,
    dismissPostCallSummary,
    blockNumberWithUndo,
    whitelistNumberWithUndo,
    reportNumberWithUndo,
    saveContact,
  } = useCallShield();

  const [techDetailsExpanded, setTechDetailsExpanded] = useState(false);

  const telemetry = testLabState.activeTelemetry;
  const activeDecision = telemetry?.decision ?? null;

  return (
    <div className="space-y-4 pb-12">
      <header className="flex items-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--shield-ink)] hover:bg-[var(--shield-surface)]"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <FlaskConical className="h-5 w-5 text-[var(--shield-verified)]" />
        <h1 className="text-xl font-bold text-[var(--shield-ink)]">Test My Shield</h1>
      </header>

      {/* Interactive Floating Caller ID Popup Preview */}
      {testLabState.showLiveOverlayBanner && activeDecision && (
        <div className="mx-auto max-w-md space-y-2.5">
          <p className="text-center text-xs font-bold tracking-wider text-[var(--shield-gold)] uppercase">
            Live Caller ID Overlay Preview
          </p>
          <NtkFloatingCallerIdPreviewCard
            callerName={activeDecision.displayName}
            phoneNumber={PhoneNumberNormalizer.formatForDisplay(activeDecision.normalizedNumber)}
            riskScore={activeDecision.riskScore}
            categoryLabel={THREAT_CATEGORY_LABELS[activeDecision.category]}
            carrierAndLine={`${LINE_TYPE_LABELS[activeDecision.lineType]} · ${
              activeDecision.carrier
            }`}
            verificationStatus={activeDecision.verificationStatus}
            style={settings.overlayStyle}
            onDismiss={openPostCallSummary}
            onDecline={openPostCallSummary}
            onAnswer={openPostCallSummary}
            onBlockAndReport={() => {
              reportNumberWithUndo(
                activeDecision.normalizedNumber,
                activeDecision.displayName,
                activeDecision.riskScore >= 50 ? ThreatCategory.ROBOCALL : ThreatCategory.TELEMARKETER,
                true
              );
              openPostCallSummary();
            }}
          />
          <button
            type="button"
            onClick={openPostCallSummary}
            className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full border border-[var(--shield-border)] bg-[var(--shield-surface)] text-sm font-semibold text-[var(--shield-ink)] hover:border-[var(--shield-gold)] whitespace-nowrap"
          >
            <Eye className="h-4 w-4 text-[var(--shield-gold)]" />
            <span>End Call &amp; View Summary</span>
          </button>
        </div>
      )}

      {/* Simulation Result Card */}
      <PremiumCard className="border-[var(--shield-gold-border)] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-[var(--shield-ink)]">Simulation Result</h2>
          {telemetry && (
            <StatusPillBadge
              text={
                telemetry.compliantUnder500Ms
                  ? `${telemetry.phase1LatencyMs}ms · SLA ✓`
                  : `${telemetry.phase1LatencyMs}ms`
              }
              tone="verified"
            />
          )}
        </div>

        {!telemetry ? (
          <p className="text-sm text-[var(--shield-muted)]">
            Tap any test card below to see how NTK CallShield protects your phone in real time.
          </p>
        ) : (
          <>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--shield-verified)]" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-[var(--shield-ink)]">
                  {telemetry.scenarioTitle}
                </p>
                <p className="text-sm text-[var(--shield-ink)]">{telemetry.plainOutcome}</p>
              </div>
            </div>

            {telemetry.showAfterCallReady && (
              <button
                type="button"
                onClick={openPostCallSummary}
                className="min-h-[44px] w-full rounded-xl border border-[var(--shield-border)] bg-[var(--shield-surface-low)] text-sm font-semibold text-[var(--shield-ink)] hover:border-[var(--shield-gold)] whitespace-nowrap"
              >
                View Post-Call Summary
              </button>
            )}

            <button
              type="button"
              onClick={() => setTechDetailsExpanded((v) => !v)}
              className="w-full rounded-2xl bg-[var(--shield-surface-low)] p-3 text-left"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--shield-ink)]">
                  <Terminal className="h-4 w-4 text-[var(--shield-gold)]" />
                  <span>Technical Telemetry Details</span>
                </span>
                {techDetailsExpanded ? (
                  <ChevronUp className="h-4 w-4 text-[var(--shield-muted)]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[var(--shield-muted)]" />
                )}
              </div>
              {techDetailsExpanded && (
                <pre className="mt-2 whitespace-pre-wrap font-mono-tabular text-[11px] leading-relaxed text-[var(--shield-muted)]">
                  {telemetry.technicalLog}
                </pre>
              )}
            </button>
          </>
        )}
      </PremiumCard>

      <div>
        <h2 className="font-display text-lg font-bold text-[var(--shield-ink)]">Tap a Scenario to Test</h2>
        <p className="text-xs text-[var(--shield-muted)]">
          Results are saved automatically to Calls, Home Summary, and Missions.
        </p>
      </div>

      {/* Scenarios List */}
      <div className="space-y-2.5">
        {simulationScenarios.map((scenario) => {
          const isRisk =
            scenario.id.includes('scam') ||
            scenario.id.includes('spoof') ||
            scenario.id.includes('phish');
          return (
            <PremiumCard key={scenario.id} className="p-4">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: isRisk
                      ? 'var(--shield-danger-bg)'
                      : 'var(--shield-gold-bg)',
                    color: isRisk ? 'var(--shield-danger)' : 'var(--shield-gold)',
                  }}
                >
                  {isRisk ? (
                    <AlertTriangle className="h-5 w-5" />
                  ) : (
                    <Shield className="h-5 w-5" />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-sm font-bold text-[var(--shield-ink)]">{scenario.title}</p>
                  <p className="text-xs leading-relaxed text-[var(--shield-muted)]">
                    {scenario.plainDescription}
                  </p>
                  <p className="font-mono-tabular text-[11px] font-semibold text-[var(--shield-gold)]">
                    {PhoneNumberNormalizer.formatForDisplay(scenario.phoneNumber)} · SIM{' '}
                    {scenario.simSlot}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={testLabState.isRunning}
                  onClick={() => runSimulationScenario(scenario)}
                  className="btn-champagne inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 text-xs font-bold disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Test</span>
                </button>
              </div>
            </PremiumCard>
          );
        })}
      </div>

      {testLabState.activePostCallDecision && (
        <PostCallSummaryModal
          decision={testLabState.activePostCallDecision}
          onBlock={() => {
            const dec = testLabState.activePostCallDecision!;
            blockNumberWithUndo(dec.normalizedNumber, dec.displayName);
            dismissPostCallSummary();
          }}
          onWhitelist={() => {
            const dec = testLabState.activePostCallDecision!;
            whitelistNumberWithUndo(dec.normalizedNumber, dec.displayName);
            dismissPostCallSummary();
          }}
          onReport={() => {
            const dec = testLabState.activePostCallDecision!;
            reportNumberWithUndo(
              dec.normalizedNumber,
              dec.displayName,
              dec.riskScore >= 50 ? ThreatCategory.ROBOCALL : ThreatCategory.TELEMARKETER,
              dec.riskScore >= 50
            );
            dismissPostCallSummary();
          }}
          onSaveContact={() => {
            const dec = testLabState.activePostCallDecision!;
            saveContact(dec.displayName, dec.normalizedNumber, dec.carrier, true);
            dismissPostCallSummary();
          }}
          onDismiss={dismissPostCallSummary}
        />
      )}
    </div>
  );
};
