const HIDDEN_TOKENS = new Set([
  'private',
  'unknown',
  'anonymous',
  'restricted',
  'payphone',
  'unavailable',
]);

export const PhoneNumberNormalizer = {
  normalize(raw: string | null | undefined): string {
    if (!raw || !raw.trim()) return '';
    const trimmed = raw.trim().replace(/^tel:/, '');
    const hasPlus = trimmed.startsWith('+');
    let digitsOnly = '';
    for (const ch of trimmed) {
      if (ch >= '0' && ch <= '9') {
        digitsOnly += ch;
      }
    }
    if (!digitsOnly) return '';
    if (hasPlus) return `+${digitsOnly}`;
    if (digitsOnly.length === 10 && digitsOnly[0] >= '2' && digitsOnly[0] <= '9') {
      return `+1${digitsOnly}`;
    }
    if (digitsOnly.length === 11 && digitsOnly.startsWith('1')) return `+${digitsOnly}`;
    return `+${digitsOnly}`;
  },

  isHiddenOrPrivate(raw: string | null | undefined): boolean {
    if (!raw || !raw.trim()) return true;
    const lower = raw.trim().toLowerCase();
    if (HIDDEN_TOKENS.has(lower)) return true;
    return this.normalize(raw).length === 0;
  },

  extractCountryCode(normalized: string): string {
    if (!normalized.startsWith('+') || normalized.length < 3) return '';
    const digits = normalized.slice(1);
    const knownThree = ['224', '232', '233', '234', '254', '353', '372', '375', '881'];
    for (const code of knownThree) {
      if (digits.startsWith(code)) return `+${code}`;
    }
    if (digits.startsWith('1')) return '+1';
    const knownTwo = ['44', '33', '49', '81', '82', '86', '91'];
    for (const code of knownTwo) {
      if (digits.startsWith(code)) return `+${code}`;
    }
    return `+${digits.slice(0, 2)}`;
  },

  extractUsAreaCode(normalized: string): string {
    if (normalized.startsWith('+1') && normalized.length >= 5) {
      return normalized.slice(2, 5);
    }
    return '';
  },

  matchesPattern(normalized: string, pattern: string): boolean {
    if (!normalized || !pattern.trim()) return false;
    const cleanedPattern = pattern
      .trim()
      .replace(/[\s\-()]/g, '');

    const hasWildcard = cleanedPattern.includes('*');
    const prefix = cleanedPattern.split('*')[0];
    const normalizedPrefix = prefix.startsWith('+') ? prefix : `+${prefix}`;
    const rawPrefix = prefix.replace(/^\+/, '');

    if (hasWildcard) {
      return (
        normalized.startsWith(normalizedPrefix) ||
        normalized.replace(/^\+/, '').startsWith(rawPrefix)
      );
    }
    return (
      normalized.startsWith(normalizedPrefix) ||
      normalized === normalizedPrefix ||
      normalized.replace(/^\+1/, '').startsWith(rawPrefix)
    );
  },

  formatForDisplay(raw: string): string {
    const norm = this.normalize(raw);
    if (!norm) return 'Private Number';
    if (norm.startsWith('+1') && norm.length === 12) {
      const area = norm.slice(2, 5);
      const mid = norm.slice(5, 8);
      const end = norm.slice(8, 12);
      return `+1 (${area}) ${mid}-${end}`;
    }
    return norm;
  },

  numbersMatch(a: string | null | undefined, b: string | null | undefined): boolean {
    const normA = this.normalize(a);
    const normB = this.normalize(b);
    if (!normA || !normB) return false;
    if (normA === normB) return true;
    const digitsA = normA.replace(/\D/g, '');
    const digitsB = normB.replace(/\D/g, '');
    if (digitsA.length >= 10 && digitsB.length >= 10) {
      return digitsA.slice(-10) === digitsB.slice(-10);
    }
    return false;
  },
};
