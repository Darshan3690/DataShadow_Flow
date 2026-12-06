import type { ClassifiedField, RawProfile } from '../types/datashadow';

const INLINE_PII_RULES: Array<{ tag: string; regex: RegExp; replacement: string }> = [
  { tag: 'SSN', regex: /\b\d{3}-\d{2}-\d{4}\b/g, replacement: '[REDACTED_SSN]' },
  { tag: 'PAN', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi, replacement: '[REDACTED_PAN]' },
  {
    tag: 'EMAIL',
    regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
    replacement: '[REDACTED_EMAIL]',
  },
  {
    tag: 'PHONE',
    regex: /(?:\+?\d{1,3}[\s-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/g,
    replacement: '[REDACTED_PHONE]',
  },
  {
    tag: 'ACCOUNT_OR_CARD',
    regex: /\b\d{12,19}\b/g,
    replacement: '[REDACTED_ACCOUNT]',
  },
];

export function redactInlinePii(text: string): { redacted: string; hits: string[] } {
  let redacted = text;
  const hits: string[] = [];

  for (const rule of INLINE_PII_RULES) {
    const matches = redacted.match(rule.regex);
    if (matches && matches.length > 0) {
      hits.push(`${rule.tag} (${matches.length})`);
      redacted = redacted.replace(rule.regex, rule.replacement);
    }
  }

  return { redacted, hits };
}

export function extractIntentTags(redactedNotes: string, goalType: RawProfile['goalType']): string[] {
  const tags = new Set<string>([goalType]);
  const lower = redactedNotes.toLowerCase();

  if (lower.includes('ev') || lower.includes('car') || lower.includes('vehicle')) {
    tags.add('vehicle-upgrade');
  }
  if (lower.includes('solar') || lower.includes('renovat') || lower.includes('home')) {
    tags.add('home-improvement');
  }
  if (lower.includes('consolidat') || lower.includes('card') || lower.includes('interest')) {
    tags.add('rate-reduction');
  }
  if (lower.includes('freelance') || lower.includes('variable') || lower.includes('contract')) {
    tags.add('variable-cashflow');
  }
  if (lower.includes('medical') || lower.includes('emergency')) {
    tags.add('contingency-buffer');
  }

  return Array.from(tags);
}

/**
 * Classifies every personal & financial input into zero-trust sensitivity tiers.
 */
export function classifyProfile(profile: RawProfile): ClassifiedField[] {
  const noteScan = redactInlinePii(profile.freeTextNotes);
  const csvScan = redactInlinePii(profile.bankCsv);

  return [
    {
      field: 'fullName',
      label: 'Full Name',
      tier: 'CRITICAL_PII',
      rawPreview: profile.fullName || '—',
      action: 'STRIP',
      inlinePiiHits: [],
    },
    {
      field: 'email',
      label: 'Email Address',
      tier: 'CRITICAL_PII',
      rawPreview: profile.email || '—',
      action: 'STRIP',
      inlinePiiHits: profile.email ? ['EMAIL'] : [],
    },
    {
      field: 'phone',
      label: 'Phone Number',
      tier: 'CRITICAL_PII',
      rawPreview: profile.phone || '—',
      action: 'STRIP',
      inlinePiiHits: profile.phone ? ['PHONE'] : [],
    },
    {
      field: 'govId',
      label: 'Gov ID (PAN / SSN)',
      tier: 'CRITICAL_PII',
      rawPreview: profile.govId || '—',
      action: 'STRIP',
      inlinePiiHits: profile.govId ? ['GOV_ID'] : [],
    },
    {
      field: 'dob',
      label: 'Date of Birth',
      tier: 'SENSITIVE_RAW',
      rawPreview: profile.dob || '—',
      action: 'BUCKET_LOCAL',
      inlinePiiHits: [],
    },
    {
      field: 'annualIncome',
      label: 'Exact Annual Income',
      tier: 'SENSITIVE_RAW',
      rawPreview: `$${profile.annualIncome.toLocaleString()}`,
      action: 'BUCKET_LOCAL',
      inlinePiiHits: [],
    },
    {
      field: 'monthlyDebt',
      label: 'Exact Monthly Debt',
      tier: 'SENSITIVE_RAW',
      rawPreview: `$${profile.monthlyDebt.toLocaleString()}/mo`,
      action: 'DERIVE_LOCAL',
      inlinePiiHits: [],
    },
    {
      field: 'creditScore',
      label: 'Exact Credit Score',
      tier: 'SENSITIVE_RAW',
      rawPreview: String(profile.creditScore),
      action: 'BUCKET_LOCAL',
      inlinePiiHits: [],
    },
    {
      field: 'liquidSavings',
      label: 'Liquid Savings',
      tier: 'SENSITIVE_RAW',
      rawPreview: `$${profile.liquidSavings.toLocaleString()}`,
      action: 'DERIVE_LOCAL',
      inlinePiiHits: [],
    },
    {
      field: 'bankCsv',
      label: 'Bank Transactions CSV',
      tier: 'SENSITIVE_RAW',
      rawPreview: `${profile.bankCsv.split('\n').filter(Boolean).length} rows`,
      action: 'DERIVE_LOCAL',
      inlinePiiHits: csvScan.hits,
    },
    {
      field: 'freeTextNotes',
      label: 'Personal Notes',
      tier: noteScan.hits.length > 0 ? 'CRITICAL_PII' : 'DERIVABLE',
      rawPreview: `${profile.freeTextNotes.length} chars`,
      action: noteScan.hits.length > 0 ? 'STRIP' : 'DERIVE_LOCAL',
      inlinePiiHits: noteScan.hits,
    },
    {
      field: 'requestedAmount',
      label: 'Requested Amount & Tenure',
      tier: 'PUBLIC_PARAM',
      rawPreview: `$${profile.requestedAmount.toLocaleString()} / ${profile.tenureMonths}m`,
      action: 'ALLOW_WIRE',
      inlinePiiHits: [],
    },
  ];
}
