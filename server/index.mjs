import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import express from 'express';
import cors from 'cors';
import { scanWebsite } from './scanner.mjs';
import {
  checkScanQuota,
  deleteSite,
  getSettings,
  getSites,
  saveScan,
  updatePlan,
  updateSettings,
} from './store.mjs';

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const DIST_DIR = resolve(process.cwd(), 'dist');

app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Handle malformed JSON payloads cleanly
app.use((err, _req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Invalid JSON payload.' });
  }
  return next(err);
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'SiteShield Pro API',
    timestamp: new Date().toISOString(),
  });
});

app.post('/api/scan', async (req, res) => {
  const quota = checkScanQuota();
  if (!quota.allowed) {
    return res.status(403).json({
      error: `Monthly scan limit reached for the ${quota.plan.toUpperCase()} plan (${quota.used}/${quota.limit}). Please upgrade to continue scanning.`,
      code: 'PLAN_LIMIT_REACHED',
      plan: quota.plan,
      limit: quota.limit,
      used: quota.used,
    });
  }

  const { url } = req.body || {};
  try {
    const report = await scanWebsite(url);
    saveScan(report);
    res.status(200).json(report);
  } catch (err) {
    const msg = err?.message || 'Unable to scan target URL.';
    const isValidationError =
      msg.includes('provide') ||
      msg.includes('Invalid URL') ||
      msg.includes('protocol') ||
      msg.includes('blocked') ||
      msg.includes('private') ||
      msg.includes('restricted') ||
      msg.includes('DNS');
    res.status(isValidationError ? 400 : 502).json({ error: msg });
  }
});

app.get('/api/sites', (_req, res) => {
  res.json({ sites: getSites() });
});

app.delete('/api/sites/:id', (req, res) => {
  const removed = deleteSite(req.params.id);
  if (!removed) {
    return res.status(404).json({ error: 'Site report not found.' });
  }
  res.json({ ok: true, id: req.params.id });
});

app.get('/api/settings', (_req, res) => {
  res.json({ settings: getSettings() });
});

app.put('/api/settings', (req, res) => {
  try {
    const updated = updateSettings(req.body || {});
    res.json({ settings: updated });
  } catch (err) {
    res.status(400).json({ error: err?.message || 'Invalid settings payload.' });
  }
});

app.post('/api/checkout', (req, res) => {
  const { plan, billingCycle = 'monthly' } = req.body || {};
  const validPlans = ['free', 'pro', 'scale'];
  const validCycles = ['monthly', 'annual'];

  if (typeof plan !== 'string' || !validPlans.includes(plan)) {
    return res.status(400).json({ error: 'Invalid plan selected. Must be free, pro, or scale.' });
  }
  if (typeof billingCycle !== 'string' || !validCycles.includes(billingCycle)) {
    return res.status(400).json({ error: 'Invalid billing cycle. Must be monthly or annual.' });
  }

  const stripeUrlByPlan = {
    pro: process.env.STRIPE_PRO_CHECKOUT_URL || process.env.STRIPE_CHECKOUT_URL,
    scale: process.env.STRIPE_SCALE_CHECKOUT_URL || process.env.STRIPE_CHECKOUT_URL,
  };
  const stripeCheckoutUrl = stripeUrlByPlan[plan];
  if (stripeCheckoutUrl) {
    return res.json({
      mode: 'stripe',
      checkoutUrl: stripeCheckoutUrl,
      plan,
      billingCycle,
    });
  }

  const settings = updatePlan(plan);
  res.json({
    mode: 'demo',
    success: true,
    plan,
    billingCycle,
    settings,
    message: `Workspace upgraded to the ${plan.toUpperCase()} plan (${billingCycle}). White-label features unlocked.`,
  });
});

// Serve built Vite frontend in production / `npm start`
if (existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(resolve(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`SiteShield Pro server listening on http://localhost:${PORT}`);
});
