import { CarrierVerificationStatus, LineType, ThreatCategory } from '../domain/models';
import { PhoneNumberNormalizer } from '../domain/phoneNumberNormalizer';

export interface RemoteCarrierIntelligence {
  normalizedNumber: string;
  callerName: string;
  lineType: LineType;
  carrier: string;
  riskScore: number;
  category: ThreatCategory;
  verificationStatus: CarrierVerificationStatus;
  simSwapRisk: string;
  callForwardingRisk: string;
  smsPumpingRisk: string;
  providerName: string;
}

const TOLL_FREE_AREAS = new Set(['800', '888', '877', '866', '855', '844', '833']);

export const DefaultCarrierIntelligenceProvider = {
  providerLabel: 'Local Heuristic Adapter (No Live Carrier API)',

  enrich(
    normalizedNumber: string,
    zeroTelemetryMode: boolean
  ): RemoteCarrierIntelligence | null {
    if (zeroTelemetryMode || !normalizedNumber.trim() || normalizedNumber === 'PRIVATE') {
      return null;
    }

    const cc = PhoneNumberNormalizer.extractCountryCode(normalizedNumber);
    const area = PhoneNumberNormalizer.extractUsAreaCode(normalizedNumber);
    const isTollFree = TOLL_FREE_AREAS.has(area);

    const inferredLineType = isTollFree ? LineType.TOLL_FREE : LineType.UNKNOWN;
    const inferredCarrier = isTollFree
      ? 'Toll-Free Line (Unverified)'
      : 'Unlisted Carrier (Offline)';

    // Neutral baseline score: never mark an unlisted real number as a scam without evidence
    const inferredRisk = isTollFree ? 18 : 10;

    return {
      normalizedNumber,
      callerName: isTollFree ? 'Toll-Free Number (Unlisted)' : `Unlisted Number (${cc})`,
      lineType: inferredLineType,
      carrier: inferredCarrier,
      riskScore: inferredRisk,
      category: ThreatCategory.UNKNOWN,
      verificationStatus: CarrierVerificationStatus.UNVERIFIED,
      simSwapRisk: 'Unknown (No Live Carrier API)',
      callForwardingRisk: 'Unknown',
      smsPumpingRisk: 'Low',
      providerName: this.providerLabel,
    };
  },
};
