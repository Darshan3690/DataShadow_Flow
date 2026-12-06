import type { MiddlewareHandler } from 'hono';

const FORBIDDEN_KEYS = new Set([
  'fullname',
  'name',
  'email',
  'phone',
  'ssn',
  'pan',
  'dob',
  'dateofbirth',
  'address',
  'accountnumber',
  'exactincome',
  'annualincome',
  'monthlyincome',
  'exactdebt',
  'monthlydebt',
  'creditscore',
  'rawtransactions',
  'notes',
]);

const PII_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'SSN', regex: /(?<!\d)\d{3}-\d{2}-\d{4}(?!\d)/ },
  { label: 'PAN', regex: /(?<![A-Z0-9])[A-Z]{5}\d{4}[A-Z](?![A-Z0-9])/i },
  { label: 'EMAIL', regex: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i },
  { label: 'PHONE', regex: /(?:\+?\d{1,3}[\s-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/ },
  { label: 'CARD_OR_ACCOUNT', regex: /(?<!\d)\d{12,19}(?!\d)/ },
];

export interface PiiViolation {
  path: string;
  reason: string;
}

export function scanForRawPii(value: unknown, path = '$'): PiiViolation | null {
  if (value === null || value === undefined) return null;

  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      const hit = scanForRawPii(value[i], `${path}[${i}]`);
      if (hit) return hit;
    }
    return null;
  }

  if (typeof value === 'object') {
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      const normalized = key.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (FORBIDDEN_KEYS.has(normalized)) {
        return { path: `${path}.${key}`, reason: `Forbidden raw field "${key}"` };
      }
      const hit = scanForRawPii(nested, `${path}.${key}`);
      if (hit) return hit;
    }
    return null;
  }

  if (typeof value === 'string') {
    for (const pattern of PII_PATTERNS) {
      if (pattern.regex.test(value)) {
        return { path, reason: `Matched raw PII pattern (${pattern.label})` };
      }
    }
  }

  return null;
}

/**
 * Zero-trust server guardrail: rejects any request payload containing
 * un-minimized personal identifiers or raw financial figures.
 */
export const piiGuard: MiddlewareHandler = async (c, next) => {
  if (c.req.method === 'POST' || c.req.method === 'PUT') {
    let body: unknown;
    try {
      body = await c.req.raw.clone().json();
    } catch {
      return c.json({ error: 'Invalid JSON payload' }, 400);
    }

    const violation = scanForRawPii(body);
    if (violation) {
      return c.json(
        {
          error: 'ZERO_TRUST_VIOLATION',
          message: 'Server refused un-minimized PII on wire.',
          violation,
        },
        422,
      );
    }
  }

  await next();
};
