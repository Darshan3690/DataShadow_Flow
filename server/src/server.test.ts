import { describe, expect, it } from 'vitest';
import { app } from './index.js';

describe('Zero-Trust Server & PII Guard', () => {
  it('rejects payloads containing raw PII keys or patterns with 422', async () => {
    const res = await app.request('/api/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionToken: 'tok_test123',
        fullName: 'Priya Sharma',
        incomeBand: '120k-180k',
        creditTier: 'prime',
      }),
    });

    expect(res.status).toBe(422);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBe('ZERO_TRUST_VIOLATION');
  });

  it('rejects embedded SSN/PAN strings even in allowed fields', async () => {
    const res = await app.request('/api/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionToken: 'tok_123-45-6789',
        incomeBand: '120k-180k',
        creditTier: 'prime',
      }),
    });

    expect(res.status).toBe(422);
  });

  it('evaluates valid minimized feature vector without PII', async () => {
    const res = await app.request('/api/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionToken: 'tok_anon_9821',
        incomeBand: '120k-180k',
        ageBand: '25-34',
        dtiTier: 'low',
        creditTier: 'prime-plus',
        utilizationBand: '10-30',
        runwayTier: '6m+',
        requestedAmount: 25000,
        tenureMonths: 36,
        goalType: 'auto-loan',
        redactedIntentTags: ['vehicle-upgrade'],
      }),
    });

    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      sessionToken: string;
      executionMode: string;
      offers: unknown[];
    };
    expect(body.sessionToken).toBe('tok_anon_9821');
    expect(body.executionMode).toBe('REMOTE_MINIMIZED');
    expect(body.offers.length).toBe(3);
  });
});
