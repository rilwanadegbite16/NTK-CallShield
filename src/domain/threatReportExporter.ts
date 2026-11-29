import { jsPDF } from 'jspdf';
import {
  CALL_DISPOSITION_INFO,
  CallLogRecord,
  CARRIER_VERIFICATION_INFO,
  LINE_TYPE_LABELS,
  PhoneIntelligenceReport,
  PhoneIntelRecord,
  THREAT_CATEGORY_LABELS,
} from './models';
import { PhoneNumberNormalizer } from './phoneNumberNormalizer';

export interface ThreatReportSummary {
  callerName: string;
  displayNumber: string;
  normalizedNumber: string;
  riskScore: number;
  riskLabel: 'High Risk' | 'Caution' | 'Safe';
  dispositionLabel: string;
  verificationLabel: string;
  categoryLabel: string;
  lineTypeLabel: string;
  carrier: string;
  region: string;
  simSlot: number;
  matchedRule: string;
  plainReason: string;
  communityReports: number;
  tags: string[];
  simSwapRisk: string;
  callForwardingRisk: string;
  smsPumpingRisk: string;
  matchingCallsCount: number;
  callTimestampFormatted: string;
  generatedAtFormatted: string;
  statusBadges: string[];
  recommendedAction: string;
  filename: string;
}

function formatDateTime(ms: number): string {
  return new Date(ms).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function buildThreatReportSummary(
  log: CallLogRecord,
  intel?: PhoneIntelRecord | null,
  matchingCallsCount = 1,
  now = Date.now()
): ThreatReportSummary {
  const effectiveRisk = intel
    ? intel.isWhitelisted
      ? 0
      : Math.max(log.riskScore, intel.riskScore)
    : log.riskScore;

  const riskLabel: ThreatReportSummary['riskLabel'] =
    effectiveRisk >= 70 ? 'High Risk' : effectiveRisk >= 35 ? 'Caution' : 'Safe';

  const statusBadges: string[] = [];
  if (intel?.isBlacklisted) statusBadges.push('Local Blocklist');
  if (intel?.isWhitelisted) statusBadges.push('Local Safe List');
  if (intel?.isVerifiedBusiness) statusBadges.push('Verified Business');
  if (intel?.isFinancialInstitution) statusBadges.push('Financial Institution');
  if (statusBadges.length === 0) statusBadges.push('Standard Monitoring');

  const tags = intel?.communityTagsCsv
    ? intel.communityTagsCsv
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
    : [];

  const recommendedAction =
    effectiveRisk >= 70
      ? 'Keep this number blocked. Never share verification codes, PINs, or payment details if contacted from this line.'
      : effectiveRisk >= 35
      ? 'Treat calls from this number with caution. Verify identity independently before returning the call.'
      : 'Caller appears trustworthy based on carrier verification and local records. Remain alert for unexpected requests.';

  const sanitizedDigits =
    log.normalizedNumber === 'PRIVATE'
      ? 'private'
      : log.normalizedNumber.replace(/[^a-zA-Z0-9]/g, '') || 'unknown';

  return {
    callerName: intel?.callerName || log.callerName,
    displayNumber: log.displayNumber || PhoneNumberNormalizer.formatForDisplay(log.normalizedNumber),
    normalizedNumber: log.normalizedNumber,
    riskScore: effectiveRisk,
    riskLabel,
    dispositionLabel: CALL_DISPOSITION_INFO[log.disposition].label,
    verificationLabel: CARRIER_VERIFICATION_INFO[log.verificationStatus].plainLabel,
    categoryLabel: THREAT_CATEGORY_LABELS[intel?.category ?? log.category],
    lineTypeLabel: LINE_TYPE_LABELS[intel?.lineType ?? log.lineType],
    carrier: intel?.carrier || log.carrier || 'Unknown Carrier',
    region: intel?.region || PhoneNumberNormalizer.extractCountryCode(log.normalizedNumber) || 'Local',
    simSlot: log.simSlot,
    matchedRule: log.matchedRule || 'On-Device Screening Engine',
    plainReason: log.plainReason,
    communityReports: intel?.communityReports ?? 0,
    tags,
    simSwapRisk: intel?.simSwapRisk || 'Not Checked Offline',
    callForwardingRisk: intel?.callForwardingRisk || 'Not Checked Offline',
    smsPumpingRisk: intel?.smsPumpingRisk || 'Low',
    matchingCallsCount: Math.max(1, matchingCallsCount),
    callTimestampFormatted: formatDateTime(log.timestampMillis),
    generatedAtFormatted: formatDateTime(now),
    statusBadges,
    recommendedAction,
    filename: `NTK-CallShield-Report-${sanitizedDigits}.pdf`,
  };
}

export async function exportThreatReportPdf(
  summary: ThreatReportSummary
): Promise<'shared' | 'downloaded'> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;

  // Header band
  doc.setFillColor(11, 19, 36);
  doc.rect(0, 0, pageWidth, 34, 'F');
  doc.setFillColor(13, 148, 136);
  doc.rect(0, 32, pageWidth, 2.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('NTK CallShield', margin, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(148, 163, 184);
  doc.text('Caller Threat & Intelligence Report', margin, 21);
  doc.text(`Generated: ${summary.generatedAtFormatted}`, pageWidth - margin, 14, {
    align: 'right',
  });
  doc.text('On-Device Privacy Verified', pageWidth - margin, 21, { align: 'right' });

  // Caller Summary Block
  let y = 46;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(summary.callerName, margin, y);

  // Risk pill on right
  const riskRgb: [number, number, number] =
    summary.riskScore >= 70
      ? [220, 38, 38]
      : summary.riskScore >= 35
      ? [180, 83, 9]
      : [13, 148, 136];
  doc.setFillColor(...riskRgb);
  doc.roundedRect(pageWidth - margin - 46, y - 7, 46, 10, 3, 3, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(`${summary.riskScore}/100 · ${summary.riskLabel}`, pageWidth - margin - 23, y - 0.5, {
    align: 'center',
  });

  y += 7;
  doc.setTextColor(13, 148, 136);
  doc.setFont('courier', 'bold');
  doc.setFontSize(12);
  doc.text(summary.displayNumber, margin, y);

  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `${summary.verificationLabel}   ·   ${summary.categoryLabel}   ·   ${summary.statusBadges.join(' · ')}`,
    margin,
    y
  );

  // Verdict / Assessment Box
  y += 8;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, contentWidth, 24, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('Screening Verdict', margin + 4, y + 6.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  const reasonLines = doc.splitTextToSize(
    `${summary.plainReason} (Matched rule: ${summary.matchedRule})`,
    contentWidth - 8
  );
  doc.text(reasonLines, margin + 4, y + 12.5);

  // Intelligence Grid Section
  y += 32;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Caller & Network Intelligence', margin, y);
  y += 4;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  const rows: Array<[string, string]> = [
    ['Normalized Number', summary.normalizedNumber],
    ['Disposition', summary.dispositionLabel],
    ['Line Type', summary.lineTypeLabel],
    ['Carrier', summary.carrier],
    ['Geographic Region', summary.region],
    ['Last Screened Call', summary.callTimestampFormatted],
    ['Logged Calls (This #)', `${summary.matchingCallsCount}`],
    ['SIM Slot', `SIM ${summary.simSlot}`],
    ['Community Reports', summary.communityReports.toLocaleString('en-US')],
    ['SIM Swap Risk', summary.simSwapRisk],
    ['Call Forwarding Risk', summary.callForwardingRisk],
    ['SMS Pumping Risk', summary.smsPumpingRisk],
  ];

  const colWidth = contentWidth / 2;
  for (let i = 0; i < rows.length; i += 2) {
    const left = rows[i];
    const right = rows[i + 1];

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(left[0], margin, y);
    if (right) doc.text(right[0], margin + colWidth + 4, y);

    y += 4.5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(left[1], margin, y);
    if (right) doc.text(right[1], margin + colWidth + 4, y);

    y += 8.5;
  }

  // Community Tags
  if (summary.tags.length > 0) {
    y += 2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text('Reported Signals & Tags', margin, y);
    y += 5.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    const tagLines = doc.splitTextToSize(summary.tags.join('  ·  '), contentWidth);
    doc.text(tagLines, margin, y);
    y += tagLines.length * 5 + 4;
  }

  // Recommendation Box
  y += 2;
  doc.setFillColor(240, 253, 250);
  doc.setDrawColor(153, 246, 228);
  const recLines = doc.splitTextToSize(summary.recommendedAction, contentWidth - 8);
  const boxHeight = Math.max(20, recLines.length * 5 + 11);
  doc.roundedRect(margin, y, contentWidth, boxHeight, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 118, 110);
  doc.text('Recommended Safety Action', margin + 4, y + 6.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(recLines, margin + 4, y + 12.5);

  // Footer
  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, pageHeight - 18, pageWidth - margin, pageHeight - 18);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'NTK CallShield Threat Summary · Generated locally with zero contact data uploaded.',
    margin,
    pageHeight - 11
  );

  // Attempt native file share on supported mobile browsers, else download PDF directly
  try {
    const pdfBlob = doc.output('blob');
    const pdfFile = new File([pdfBlob], summary.filename, { type: 'application/pdf' });
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [pdfFile] })
    ) {
      await navigator.share({
        title: `NTK CallShield Threat Report — ${summary.displayNumber}`,
        text: `${summary.callerName} (${summary.riskScore}/100 ${summary.riskLabel}): ${summary.plainReason}`,
        files: [pdfFile],
      });
      return 'shared';
    }
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      // User dismissed native share sheet: fall through to direct PDF save
    }
  }

  doc.save(summary.filename);
  return 'downloaded';
}

export function formatShareableCallReportText(summary: ThreatReportSummary): string {
  return [
    `NTK CallShield Report — ${summary.callerName}`,
    `Number: ${summary.displayNumber}`,
    `Risk Score: ${summary.riskScore}/100 (${summary.riskLabel})`,
    `Status: ${summary.verificationLabel} · ${summary.categoryLabel}`,
    `Disposition: ${summary.dispositionLabel}`,
    `Carrier & Region: ${summary.carrier} · ${summary.region}`,
    `Assessment: ${summary.plainReason}`,
    `Recommendation: ${summary.recommendedAction}`,
  ].join('\n');
}

export async function shareCallReportNative(
  summary: ThreatReportSummary
): Promise<'shared' | 'copied' | 'cancelled'> {
  const shareText = formatShareableCallReportText(summary);
  const shareTitle = `NTK CallShield Report: ${summary.callerName} (${summary.displayNumber})`;

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: shareTitle,
        text: shareText,
      });
      return 'shared';
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'cancelled';
      }
      // Fall back to clipboard if share API rejects in desktop/iframe context
    }
  }

  try {
    await navigator.clipboard.writeText(shareText);
  } catch {
    // Silent fallback
  }
  return 'copied';
}

export interface CallerIntelligenceJsonReport {
  app: 'NTK CallShield';
  reportType: 'CallerIntelligenceSummary';
  schemaVersion: 1;
  generatedAtIso: string;
  generatedAtFormatted: string;
  filename: string;
  caller: {
    callerName: string;
    displayNumber: string;
    normalizedNumber: string;
    riskScore: number;
    riskLevel: 'High Risk' | 'Caution' | 'Safe';
    verdict: string;
    category: string;
    verificationStatus: string;
    verificationTechnical: string;
    isVerifiedBusiness: boolean;
    isFinancialInstitution: boolean;
    isWhitelisted: boolean;
    isBlacklisted: boolean;
  };
  networkIntelligence: {
    lineType: string;
    carrier: string;
    region: string;
    simSwapRisk: string;
    callForwardingRisk: string;
    smsPumpingRisk: string;
    communityReports: number;
    communityTags: string[];
    sourceLabel: string;
  };
  recommendedAction: string;
  privacyNote: string;
}

export function buildCallerIntelligenceJsonReport(
  report: PhoneIntelligenceReport,
  now = Date.now()
): CallerIntelligenceJsonReport {
  const riskLevel: CallerIntelligenceJsonReport['caller']['riskLevel'] =
    report.riskScore >= 70 ? 'High Risk' : report.riskScore >= 35 ? 'Caution' : 'Safe';

  const verdict =
    report.riskScore >= 70
      ? 'High risk — Do not answer or share codes'
      : report.riskScore >= 35
      ? 'Use caution — Unverified caller'
      : 'Safe to answer — Verified trusted caller';

  const recommendedAction =
    report.riskScore >= 70
      ? 'Block this number and avoid sharing one-time verification codes, banking PINs, or payment details.'
      : report.riskScore >= 35
      ? 'Verify the caller independently using an official number before returning the call or sharing personal details.'
      : 'Caller matches verified local or carrier records. Stay alert for unexpected sensitive requests.';

  const sanitizedDigits =
    report.normalizedNumber === 'PRIVATE'
      ? 'private'
      : report.normalizedNumber.replace(/[^a-zA-Z0-9]/g, '') || 'unknown';

  const verificationInfo = CARRIER_VERIFICATION_INFO[report.verificationStatus];

  return {
    app: 'NTK CallShield',
    reportType: 'CallerIntelligenceSummary',
    schemaVersion: 1,
    generatedAtIso: new Date(now).toISOString(),
    generatedAtFormatted: formatDateTime(now),
    filename: `NTK-CallShield-Caller-${sanitizedDigits}.json`,
    caller: {
      callerName: report.callerName,
      displayNumber: report.displayNumber,
      normalizedNumber: report.normalizedNumber,
      riskScore: report.riskScore,
      riskLevel,
      verdict,
      category: THREAT_CATEGORY_LABELS[report.category],
      verificationStatus: verificationInfo.plainLabel,
      verificationTechnical: verificationInfo.technicalLabel,
      isVerifiedBusiness: report.isVerifiedBusiness,
      isFinancialInstitution: report.isFinancialInstitution,
      isWhitelisted: report.isWhitelisted,
      isBlacklisted: report.isBlacklisted,
    },
    networkIntelligence: {
      lineType: LINE_TYPE_LABELS[report.lineType],
      carrier: report.carrier,
      region: report.region,
      simSwapRisk: report.simSwapRisk,
      callForwardingRisk: report.callForwardingRisk,
      smsPumpingRisk: report.smsPumpingRisk,
      communityReports: report.communityReports,
      communityTags: [...report.communityTags],
      sourceLabel: report.sourceLabel,
    },
    recommendedAction,
    privacyNote: 'Generated locally on-device by NTK CallShield with zero contact data uploaded.',
  };
}

export function serializeCallerIntelligenceJson(payload: CallerIntelligenceJsonReport): string {
  return JSON.stringify(payload, null, 2);
}

export async function exportCallerIntelligenceJsonReport(
  report: PhoneIntelligenceReport,
  now = Date.now()
): Promise<{ outcome: 'shared' | 'downloaded'; filename: string; json: string }> {
  const payload = buildCallerIntelligenceJsonReport(report, now);
  const json = serializeCallerIntelligenceJson(payload);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });

  // Attempt native file share on supported mobile browsers, else download locally
  try {
    const jsonFile = new File([blob], payload.filename, { type: 'application/json' });
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [jsonFile] })
    ) {
      await navigator.share({
        title: `NTK CallShield Caller Report — ${payload.caller.displayNumber}`,
        text: `${payload.caller.callerName} (${payload.caller.riskScore}/100 ${payload.caller.riskLevel}): ${payload.caller.verdict}`,
        files: [jsonFile],
      });
      return { outcome: 'shared', filename: payload.filename, json };
    }
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      // User dismissed share sheet; fall through to direct JSON file download
    }
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = payload.filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);

  return { outcome: 'downloaded', filename: payload.filename, json };
}

