import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { piiGuard } from './piiGuard.js';
import { evaluateMinimizedVector, type MinimizedEvaluationRequest } from './rateEngine.js';

export const app = new Hono();

app.use('/api/*', cors());
app.use('/api/*', piiGuard);

app.get('/api/health', (c) => {
  return c.json({ ok: true, service: 'datashadow-zero-trust-server', piiGuard: 'active' });
});

app.get('/api/rules', (c) => {
  return c.json({
    version: '2026.1',
    creditBaseRates: {
      'prime-plus': 7.4,
      prime: 8.9,
      'near-prime': 11.8,
      subprime: 15.6,
    },
    updatedAt: new Date().toISOString(),
  });
});

app.post('/api/evaluate', async (c) => {
  const payload = (await c.req.json()) as MinimizedEvaluationRequest;
  if (!payload.sessionToken || !payload.incomeBand || !payload.creditTier || !payload.goalType) {
    return c.json({ error: 'Missing required minimized fields' }, 400);
  }
  const result = evaluateMinimizedVector(payload);
  return c.json(result, 200);
});

const port = Number(process.env.PORT ?? 8787);

if (process.env.NODE_ENV !== 'test') {
  console.log(`DataShadow Zero-Trust Server listening on http://localhost:${port}`);
  serve({ fetch: app.fetch, port });
}
