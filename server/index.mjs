import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import express from 'express';
import cors from 'cors';
import { scanWebsite } from './scanner.mjs';
import {
  InvalidWorkspaceKeyError,
  activateWorkspace,
  checkScanQuota,
  createLicenseWorkspace,
  deleteSite,
  getAnalyticsSummary,
  getSettings,
  getSites,
  getWorkspaceUsage,
  hasProcessedStripeEvent,
  recordPageView,
  recordProcessedStripeEvent,
  recordScanStat,
  saveScan,
  updatePlan,
  updateSettings,
  validateWorkspaceKey,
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

function verifyStripeSignature(rawBody, signatureHeader, secret) {
  if (!signatureHeader || typeof signatureHeader !== 'string') {
    return false;
  }

  const parts = signatureHeader.split(',').map((p) => p.trim());
  let timestamp = '';
  const v1Signatures = [];

  for (const part of parts) {
    const eqIndex = part.indexOf('=');
    if (eqIndex === -1) continue;
    const key = part.slice(0, eqIndex);
    const value = part.slice(eqIndex + 1);
    if (key === 't') timestamp = value;
    if (key === 'v1' && value) v1Signatures.push(value);
  }

  if (!timestamp || !/^\d+$/.test(timestamp) || v1Signatures.length === 0) {
    return false;
  }

  const tsSeconds = Number.parseInt(timestamp, 10);
  if (!Number.isFinite(tsSeconds) || Math.abs(Math.floor(Date.now() / 1000) - tsSeconds) > 300) {
    return false;
  }

  const payload = `${timestamp}.${Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : String(rawBody || '')}`;
  const expectedHex = createHmac('sha256', secret).update(payload, 'utf8').digest('hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');

  return v1Signatures.some((sig) => {
    if (!/^[0-9a-fA-F]+$/.test(sig)) return false;
    const sigBuf = Buffer.from(sig, 'hex');
    if (sigBuf.length !== expectedBuf.length) return false;
    return timingSafeEqual(expectedBuf, sigBuf);
  });
}

// Stripe webhook must receive raw body before express.json()
app.post('/api/webhooks/stripe', express.raw({ type: 'application/json' }), (req, res) => {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    return res.status(503).json({ error: 'Stripe webhook secret is not configured.' });
  }

  const sigHeader = req.headers['stripe-signature'];
  const valid = verifyStripeSignature(req.body, sigHeader, secret);
  if (!valid) {
    return res.status(400).json({ error: 'Invalid or missing Stripe-Signature.' });
  }

  let event;
  try {
    const raw = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : JSON.stringify(req.body || {});
    event = JSON.parse(raw);
  } catch {
    return res.status(400).json({ error: 'Invalid Stripe webhook JSON payload.' });
  }

  const eventId = typeof event?.id === 'string' ? event.id.trim() : '';
  if (eventId && hasProcessedStripeEvent(eventId)) {
    return res.status(200).json({ received: true, duplicate: true });
  }

  const eventType = event?.type;
  if (eventType === 'checkout.session.completed' || eventType === 'customer.subscription.created') {
    const obj = event?.data?.object || {};
    const email =
      obj.customer_details?.email ||
      obj.customer_email ||
      obj.metadata?.email ||
      '';

    const metaPlan = typeof obj.metadata?.plan === 'string' ? obj.metadata.plan.toLowerCase() : '';
    const amount =
      obj.amount_total ??
      obj.amount_subtotal ??
      obj.items?.data?.[0]?.price?.unit_amount ??
      obj.plan?.amount ??
      0;

    const plan =
      metaPlan === 'scale' || metaPlan === 'pro'
        ? metaPlan
        : Number(amount) >= 14900
          ? 'scale'
          : 'pro';

    const created = createLicenseWorkspace(plan, email);
    if (eventId) {
      recordProcessedStripeEvent(eventId);
    }
    return res.status(200).json({
      received: true,
      workspaceKey: created.workspaceKey,
      plan,
    });
  }

  if (eventId) {
    recordProcessedStripeEvent(eventId);
  }
  return res.status(200).json({ received: true });
});

app.use(express.json({ limit: '1mb' }));

// Handle malformed JSON payloads cleanly
app.use((err, _req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Invalid JSON payload.' });
  }
  return next(err);
});

function getWorkspaceKeyFromReq(req) {
  const raw = req.headers['x-workspace-key'];
  if (typeof raw === 'string' && raw.trim()) {
    return validateWorkspaceKey(raw.trim());
  }
  return 'default';
}

function handleWorkspaceError(res, err) {
  if (err instanceof InvalidWorkspaceKeyError || err?.statusCode === 401) {
    return res.status(401).json({ error: err.message || 'Invalid or expired license key.' });
  }
  return null;
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'SiteShield Pro API',
    timestamp: new Date().toISOString(),
  });
});

app.post('/api/workspace/activate', (req, res) => {
  const { key } = req.body || {};
  if (typeof key !== 'string' || !key.trim()) {
    return res.status(400).json({ error: 'Please provide a valid license key.' });
  }

  const activated = activateWorkspace(key);
  if (!activated) {
    return res.status(404).json({ error: 'License key not found. Please check your key and try again.' });
  }

  return res.json(activated);
});

app.post('/api/scan', async (req, res) => {
  let workspaceKey;
  try {
    workspaceKey = getWorkspaceKeyFromReq(req);
  } catch (err) {
    return handleWorkspaceError(res, err);
  }
  const quota = checkScanQuota(workspaceKey);
  if (!quota.allowed) {
    return res.status(403).json({
      error: `Monthly scan limit reached for the ${quota.plan.toUpperCase()} plan (${quota.used}/${quota.limit}). Please upgrade to continue scanning.`,
      code: 'PLAN_LIMIT_REACHED',
      plan: quota.plan,
      limit: quota.limit,
      used: quota.used,
      usage: { used: quota.used, limit: quota.limit, month: quota.month },
    });
  }

  const { url } = req.body || {};
  try {
    const report = await scanWebsite(url);
    saveScan(report, workspaceKey);
    recordScanStat();
    const usage = getWorkspaceUsage(workspaceKey);
    res.status(200).json({ ...report, usage });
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

app.get('/api/sites', (req, res) => {
  try {
    const workspaceKey = getWorkspaceKeyFromReq(req);
    res.json({
      sites: getSites(workspaceKey),
      usage: getWorkspaceUsage(workspaceKey),
    });
  } catch (err) {
    if (!handleWorkspaceError(res, err)) {
      res.status(500).json({ error: 'Unable to load sites.' });
    }
  }
});

app.delete('/api/sites/:id', (req, res) => {
  try {
    const workspaceKey = getWorkspaceKeyFromReq(req);
    const removed = deleteSite(req.params.id, workspaceKey);
    if (!removed) {
      return res.status(404).json({ error: 'Site report not found.' });
    }
    res.json({ ok: true, id: req.params.id });
  } catch (err) {
    if (!handleWorkspaceError(res, err)) {
      res.status(500).json({ error: 'Unable to delete site.' });
    }
  }
});

app.get('/api/settings', (req, res) => {
  try {
    const workspaceKey = getWorkspaceKeyFromReq(req);
    res.json({
      settings: getSettings(workspaceKey),
      usage: getWorkspaceUsage(workspaceKey),
    });
  } catch (err) {
    if (!handleWorkspaceError(res, err)) {
      res.status(500).json({ error: 'Unable to load settings.' });
    }
  }
});

app.put('/api/settings', (req, res) => {
  try {
    const workspaceKey = getWorkspaceKeyFromReq(req);
    const updated = updateSettings(req.body || {}, workspaceKey);
    res.json({
      settings: updated,
      usage: getWorkspaceUsage(workspaceKey),
    });
  } catch (err) {
    if (!handleWorkspaceError(res, err)) {
      res.status(400).json({ error: err?.message || 'Invalid settings payload.' });
    }
  }
});

app.post('/api/checkout', (req, res) => {
  let workspaceKey;
  try {
    workspaceKey = getWorkspaceKeyFromReq(req);
  } catch (err) {
    return handleWorkspaceError(res, err);
  }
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

  if (plan !== 'free' && process.env.ALLOW_DEMO_CHECKOUT !== 'true') {
    return res.status(503).json({ error: 'Stripe checkout is not configured for this plan yet.' });
  }

  const settings = updatePlan(plan, workspaceKey);
  const usage = getWorkspaceUsage(workspaceKey);
  res.json({
    mode: 'demo',
    success: true,
    plan,
    billingCycle,
    settings,
    usage,
    message: `Workspace switched to the ${plan.toUpperCase()} plan (${billingCycle}).`,
  });
});

app.post('/api/analytics/pageview', (req, res) => {
  try {
    const rawPath = typeof req.body?.path === 'string' ? req.body.path : '/';
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const ua = req.headers['user-agent'] || '';
    const visitorHash = createHash('sha256').update(`${ip}|${ua}`).digest('hex');
    recordPageView({ path: rawPath, visitorHash });
    res.status(200).json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Unable to record page view.' });
  }
});

app.get('/api/analytics', (req, res) => {
  const adminKey = process.env.ADMIN_KEY;
  if (!adminKey) {
    return res.status(403).json({ error: 'Admin analytics key is not configured.' });
  }
  const provided = typeof req.headers['x-admin-key'] === 'string' ? req.headers['x-admin-key'] : '';
  const expectedBuf = Buffer.from(adminKey, 'utf8');
  const providedBuf = Buffer.from(provided, 'utf8');
  if (expectedBuf.length !== providedBuf.length || !timingSafeEqual(expectedBuf, providedBuf)) {
    return res.status(403).json({ error: 'Forbidden.' });
  }
  try {
    res.json(getAnalyticsSummary());
  } catch {
    res.status(500).json({ error: 'Unable to load analytics.' });
  }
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
