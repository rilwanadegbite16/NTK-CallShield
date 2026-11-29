import { SmsCategory, UrlRiskAnalysis, UrlRiskFactor } from './models';

const URL_REGEX = /((https?:\/\/|www\.)[^\s<>"]+)|(\b[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+(\/[^\s<>"]*)?\b)/gi;
const IP_HOST_REGEX = /^\d{1,3}(\.\d{1,3}){3}$/;
const OTP_REGEX = /\b(\d{6}|\d{4}|\d{3}-\d{3})\b/;

const SHORTENER_DOMAINS = new Set([
  'bit.ly', 'tinyurl.com', 't.co', 'rb.gy', 'cutt.ly', 'is.gd',
  'ow.ly', 'shorturl.at', 'short.link', 'tiny.cc', 'rebrand.ly', 'goo.gl',
]);

const SUSPICIOUS_TLDS = new Set([
  'xyz', 'top', 'click', 'tk', 'ml', 'ga', 'cf', 'gq', 'buzz',
  'loan', 'work', 'zip', 'mov', 'kim', 'country', 'vip', 'icu', 'cfd',
]);

const TRUSTED_OFFICIAL_DOMAINS = [
  'chase.com', 'bankofamerica.com', 'wellsfargo.com', 'paypal.com',
  'amazon.com', 'apple.com', 'google.com', 'microsoft.com',
  'usps.com', 'ups.com', 'fedex.com', 'dhl.com', 'irs.gov',
  'netflix.com', 'citibank.com', 'stripe.com', 'gtbank.com', 'barclays.co.uk',
];

const IMPERSONATED_BRAND_TOKENS: Array<[string, string]> = [
  ['paypal', 'paypal.com'],
  ['paypa1', 'paypal.com'],
  ['chase', 'chase.com'],
  ['ch4se', 'chase.com'],
  ['amazon', 'amazon.com'],
  ['amaz0n', 'amazon.com'],
  ['apple', 'apple.com'],
  ['app1e', 'apple.com'],
  ['usps', 'usps.com'],
  ['fedex', 'fedex.com'],
  ['fedx', 'fedex.com'],
  ['ups', 'ups.com'],
  ['dhl', 'dhl.com'],
  ['bankofamerica', 'bankofamerica.com'],
  ['wellsfargo', 'wellsfargo.com'],
  ['gtbank', 'gtbank.com'],
  ['irs', 'irs.gov'],
  ['netflix', 'netflix.com'],
  ['coinbase', 'coinbase.com'],
  ['binance', 'binance.com'],
];

const URGENCY_PHRASES: Array<[string, number]> = [
  ['account suspended', 22],
  ['verify immediately', 22],
  ['urgent action required', 20],
  ['final notice', 18],
  ['unpaid toll', 24],
  ['package held', 18],
  ['delivery suspended', 20],
  ['click here to avoid', 18],
  ['within 24 hours', 14],
  ['unauthorized login', 16],
  ['confirm your identity', 18],
  ['tax refund', 18],
  ['wire transfer', 16],
  ['gift card', 20],
  ['prize winner', 22],
  ['claim your reward', 18],
  ['frozen account', 22],
  ['reactivate now', 18],
];

const OTP_KEYWORDS = [
  'verification code', 'otp', 'one-time', 'security code', 'passcode', 'login code', '2fa', 'auth code',
];

const PROMO_KEYWORDS = [
  'unsubscribe', '% off', 'promo code', 'flash sale', 'limited time offer', 'shop now', 'deal ends', 'discount',
];

function parseHostAndPath(rawUrl: string): { host: string; path: string } | null {
  const normalizedUrl =
    /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
  try {
    const parsed = new URL(normalizedUrl);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const path = parsed.pathname.toLowerCase();
    return host ? { host, path } : null;
  } catch {
    return null;
  }
}

export const ScamUrlAnalyzer = {
  extractUrls(text: string): string[] {
    const matches = text.match(URL_REGEX) ?? [];
    const cleaned = matches
      .map((m) => m.replace(/[.,!?)\]]+$/, ''))
      .filter((candidate) => {
        const lower = candidate.toLowerCase();
        return (
          lower.startsWith('http://') ||
          lower.startsWith('https://') ||
          lower.startsWith('www.') ||
          (candidate.includes('.') && !/^[0-9.]+$/.test(candidate))
        );
      });
    return Array.from(new Set(cleaned));
  },

  extractOtp(text: string): string | null {
    const lower = text.toLowerCase();
    const hasOtpContext =
      OTP_KEYWORDS.some((kw) => lower.includes(kw)) ||
      lower.includes('code is') ||
      lower.includes('code:');
    if (!hasOtpContext) return null;
    const match = text.match(OTP_REGEX);
    return match ? match[0] : null;
  },

  analyze(input: string): UrlRiskAnalysis {
    const trimmed = input.trim();
    const urls = this.extractUrls(trimmed);
    const otp = this.extractOtp(trimmed);
    const factors: UrlRiskFactor[] = [];
    const lowerText = trimmed.toLowerCase();

    for (const rawUrl of urls) {
      const parsed = parseHostAndPath(rawUrl);
      if (!parsed) continue;
      const { host, path } = parsed;

      const isOfficialDomain = TRUSTED_OFFICIAL_DOMAINS.some(
        (official) => host === official || host.endsWith(`.${official}`)
      );

      if (IP_HOST_REGEX.test(host)) {
        factors.push({
          title: 'Numeric IP Web Address',
          detail: `Link uses a raw IP number (${host}) instead of a real company website.`,
          weight: 42,
        });
      }

      if (host.includes('xn--')) {
        factors.push({
          title: 'Disguised Lookalike Characters',
          detail: `Website '${host}' uses hidden international encoding to mimic a real brand.`,
          weight: 40,
        });
      }

      const isShortener = Array.from(SHORTENER_DOMAINS).some(
        (s) => host === s || host.endsWith(`.${s}`)
      );
      if (isShortener) {
        factors.push({
          title: 'Hidden Shortened Link',
          detail: `Short link '${host}' hides where the button actually takes you.`,
          weight: 25,
        });
      }

      const tld = host.includes('.') ? host.split('.').pop() ?? '' : '';
      if (SUSPICIOUS_TLDS.has(tld)) {
        factors.push({
          title: `High-Risk Website Ending (.${tld})`,
          detail: `The ending '.${tld}' is commonly used by scam text campaigns.`,
          weight: 26,
        });
      }

      if (!isOfficialDomain) {
        for (const [brandToken, officialDomain] of IMPERSONATED_BRAND_TOKENS) {
          const suspiciousPathBrand =
            path.includes(brandToken) &&
            (isShortener ||
              host.includes('verify') ||
              host.includes('secure') ||
              host.includes('login'));
          if (host.includes(brandToken) || suspiciousPathBrand) {
            factors.push({
              title: 'Fake Bank / Brand Website',
              detail: `Pretends to be '${brandToken}' on an unofficial site '${host}' (real site: ${officialDomain}).`,
              weight: 44,
            });
            break;
          }
        }
      }

      if (rawUrl.includes('@')) {
        factors.push({
          title: "Deceptive '@' Web Trick",
          detail: "Uses '@' inside the link to hide the real destination website.",
          weight: 35,
        });
      }

      if (/^http:\/\//i.test(rawUrl) && !isOfficialDomain) {
        factors.push({
          title: 'Unencrypted Connection',
          detail: 'Link uses plain http:// without modern security protection.',
          weight: 16,
        });
      }

      const dotCount = (host.match(/\./g) ?? []).length;
      if (dotCount >= 3 && !isOfficialDomain) {
        factors.push({
          title: 'Unusually Long Web Address',
          detail: `Chains ${dotCount} website layers to disguise the real owner.`,
          weight: 18,
        });
      }
    }

    let urgencyMatched = 0;
    for (const [phrase, weight] of URGENCY_PHRASES) {
      if (lowerText.includes(phrase)) {
        urgencyMatched++;
        if (urgencyMatched <= 3) {
          factors.push({
            title: 'Scam Pressure Language',
            detail: `Tries to rush you with the phrase: "${phrase}".`,
            weight,
          });
        }
      }
    }

    const rawScore = factors.reduce((sum, f) => sum + f.weight, 0);
    let finalScore = Math.max(0, Math.min(100, rawScore));
    if (
      rawScore === 0 &&
      urls.length > 0 &&
      urls.every((u) => {
        const p = parseHostAndPath(u);
        return (
          p !== null &&
          TRUSTED_OFFICIAL_DOMAINS.some(
            (official) => p.host === official || p.host.endsWith(`.${official}`)
          )
        );
      })
    ) {
      finalScore = 4;
    }

    const severity =
      finalScore >= 70
        ? 'High Scam Risk'
        : finalScore >= 40
        ? 'Caution · Looks Suspicious'
        : finalScore >= 15
        ? 'Low Risk · Double Check'
        : 'Safe · No Scam Signs Found';

    const recommendedAction =
      finalScore >= 70
        ? 'Do not tap this link or share codes. Delete this message.'
        : finalScore >= 40
        ? 'Avoid tapping the link. Open your bank or delivery app directly instead.'
        : finalScore >= 15
        ? 'Make sure you recognize the sender before clicking.'
        : 'Looks clean based on our on-device safety check.';

    return {
      inputText: trimmed,
      extractedUrls: urls,
      extractedOtp: otp,
      riskScore: finalScore,
      severity,
      factors,
      recommendedAction,
    };
  },

  categorizeSms(_sender: string, body: string): { category: SmsCategory; analysis: UrlRiskAnalysis } {
    const analysis = this.analyze(body);
    const lowerBody = body.toLowerCase();
    let category: SmsCategory;
    if (analysis.riskScore >= 45) {
      category = SmsCategory.BLOCKED_SCAMS;
    } else if (
      analysis.extractedOtp !== null ||
      lowerBody.includes('transaction') ||
      lowerBody.includes('charged $') ||
      lowerBody.includes('debited') ||
      lowerBody.includes('statement ready')
    ) {
      category = SmsCategory.CODES_ALERTS;
    } else if (PROMO_KEYWORDS.some((kw) => lowerBody.includes(kw))) {
      category = SmsCategory.PROMOS;
    } else {
      category = SmsCategory.PERSONAL;
    }
    return { category, analysis };
  },
};
