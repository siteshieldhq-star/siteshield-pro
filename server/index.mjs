import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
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
  getLeads,
  getOrCreateWorkspaceForStripeSession,
  getPublicReport,
  getSettings,
  getSites,
  getWorkspaceUsage,
  hasProcessedStripeEvent,
  recordPageView,
  recordProcessedStripeEvent,
  recordScanStat,
  resolveWorkspaceByWidgetId,
  saveScan,
  saveWidgetLead,
  updatePlan,
  updateSettings,
  validateWorkspaceKey,
} from './store.mjs';

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const DIST_DIR = resolve(process.cwd(), 'dist');
const BASE_SITE_URL = 'https://siteshield-pro.onrender.com';
const PUBLIC_SITE_URL = process.env.PUBLIC_SITE_URL || BASE_SITE_URL;

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const isEmbed = req.path.startsWith('/embed');
  if (!isEmbed) {
    res.setHeader('X-Frame-Options', 'DENY');
  }
  const frameAncestors = isEmbed ? '*' : "'none'";
  res.setHeader(
    'Content-Security-Policy',
    `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self'; frame-ancestors ${frameAncestors}`
  );
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const rateLimitStore = new Map();

function createRateLimiter(maxRequests, windowMs = 60_000, keyFn = null) {
  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const customKey = typeof keyFn === 'function' ? keyFn(req) : null;
    const key = customKey ? `${req.path}:custom:${customKey}` : `${req.path}:ip:${ip}`;
    const now = Date.now();
    const timestamps = (rateLimitStore.get(key) || []).filter((ts) => now - ts < windowMs);
    if (timestamps.length >= maxRequests) {
      return res.status(429).json({ error: 'Too many requests. Please slow down and try again in a minute.' });
    }
    timestamps.push(now);
    rateLimitStore.set(key, timestamps);
    if (rateLimitStore.size > 5000) {
      // Prune stale entries periodically
      for (const [k, list] of rateLimitStore.entries()) {
        if (!list.length || now - list[list.length - 1] >= windowMs) {
          rateLimitStore.delete(k);
        }
      }
    }
    return next();
  };
}

const scanRateLimiter = createRateLimiter(15, 60_000);
const widgetIdRateLimiter = createRateLimiter(10, 60_000, (req) => {
  const raw = req.body?.widgetId;
  return typeof raw === 'string' && raw.trim() ? raw.trim() : 'default';
});
const activateRateLimiter = createRateLimiter(10, 60_000);
const pageviewRateLimiter = createRateLimiter(30, 60_000);
const publicCors = cors();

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

app.post('/api/workspace/activate', activateRateLimiter, (req, res) => {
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

app.post('/api/scan', scanRateLimiter, async (req, res) => {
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
    const savedReport = saveScan(report, workspaceKey);
    recordScanStat();
    const usage = getWorkspaceUsage(workspaceKey);
    res.status(200).json({ ...savedReport, usage });
  } catch (err) {
    const msg = err?.message || 'Unable to scan target URL.';
    const isValidationError =
      msg.includes('provide') ||
      msg.includes('Invalid URL') ||
      msg.includes('protocol') ||
      msg.includes('ports') ||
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
    const currentSettings = getSettings(workspaceKey);
    if (currentSettings.plan === 'free') {
      return res.status(403).json({ error: 'Upgrade to Pro to customize white-label branding.' });
    }
    if (
      req.body?.customDomain !== undefined &&
      String(req.body.customDomain).trim() !== String(currentSettings.customDomain || '').trim() &&
      currentSettings.plan !== 'scale'
    ) {
      return res.status(403).json({ error: 'Custom reporting domain requires the Scale plan.' });
    }
    const updated = updateSettings(req.body || {}, workspaceKey);
    res.json({
      settings: { ...updated, widgetId: currentSettings.widgetId },
      usage: getWorkspaceUsage(workspaceKey),
    });
  } catch (err) {
    if (!handleWorkspaceError(res, err)) {
      res.status(400).json({ error: err?.message || 'Invalid settings payload.' });
    }
  }
});

app.get('/api/checkout/session', async (req, res) => {
  const sessionId = typeof req.query.session_id === 'string' ? req.query.session_id.trim() : '';
  if (!sessionId) {
    return res.status(400).json({ error: 'Missing checkout session_id.' });
  }
  const stripeSecret = process.env.STRIPE_SECRET_KEY;
  if (!stripeSecret) {
    return res.status(503).json({ error: 'Stripe session verification is not configured.' });
  }
  try {
    const stripeRes = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
      {
        headers: { Authorization: `Bearer ${stripeSecret}` },
      }
    );
    if (!stripeRes.ok) {
      return res.status(404).json({ error: 'Checkout session not found or expired.' });
    }
    const session = await stripeRes.json();
    if (session.payment_status !== 'paid' && session.status !== 'complete') {
      return res.status(402).json({ error: 'Checkout session has not been paid yet.' });
    }
    const email = session.customer_details?.email || session.customer_email || session.metadata?.email || '';
    const metaPlan = typeof session.metadata?.plan === 'string' ? session.metadata.plan.toLowerCase() : '';
    const amount = Number(session.amount_total ?? session.amount_subtotal ?? 0);
    const plan = metaPlan === 'scale' || metaPlan === 'pro' ? metaPlan : amount >= 14900 ? 'scale' : 'pro';

    const workspace = getOrCreateWorkspaceForStripeSession(sessionId, plan, email);
    return res.json(workspace);
  } catch {
    return res.status(502).json({ error: 'Unable to verify checkout session with Stripe.' });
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

  if (process.env.ALLOW_DEMO_CHECKOUT !== 'true') {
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

app.post('/api/analytics/pageview', pageviewRateLimiter, (req, res) => {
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

app.options('/api/public/*', publicCors);
app.get('/api/public/reports/:id', publicCors, (req, res) => {
  const found = getPublicReport(req.params.id);
  if (!found) {
    return res.status(404).json({ error: 'Public audit report not found.' });
  }
  return res.json(found);
});

app.get('/api/leads', (req, res) => {
  try {
    const workspaceKey = getWorkspaceKeyFromReq(req);
    res.json({ leads: getLeads(workspaceKey) });
  } catch (err) {
    if (!handleWorkspaceError(res, err)) {
      res.status(500).json({ error: 'Unable to load captured leads.' });
    }
  }
});

app.get('/api/public/widget-config', publicCors, (req, res) => {
  const rawWidget = typeof req.query.widget === 'string' ? req.query.widget : typeof req.query.key === 'string' ? req.query.key : 'default';
  try {
    const workspaceKey = resolveWorkspaceByWidgetId(rawWidget);
    const settings = getSettings(workspaceKey);
    return res.json({
      agencyName: settings.agencyName,
      brandColor: settings.brandColor,
      plan: settings.plan,
    });
  } catch (err) {
    return handleWorkspaceError(res, err);
  }
});

app.post('/api/public/widget-scan', publicCors, scanRateLimiter, widgetIdRateLimiter, async (req, res) => {
  const { url, leadEmail, widgetId } = req.body || {};

  if (typeof leadEmail !== 'string' || !leadEmail.trim() || leadEmail.trim().length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(leadEmail.trim())) {
    return res.status(400).json({ error: 'Please provide a valid work email address.' });
  }

  let workspaceKey;
  try {
    workspaceKey = resolveWorkspaceByWidgetId(widgetId);
  } catch (err) {
    return handleWorkspaceError(res, err);
  }

  const quota = checkScanQuota(workspaceKey);
  if (!quota.allowed) {
    return res.status(403).json({
      error: 'This agency widget has reached its monthly audit quota.',
      code: 'PLAN_LIMIT_REACHED',
    });
  }

  try {
    const report = await scanWebsite(url);
    const savedReport = saveScan(report, workspaceKey);
    recordScanStat();
    saveWidgetLead({
      workspaceKey,
      url: savedReport.url,
      hostname: savedReport.hostname,
      leadEmail: leadEmail.trim(),
      score: savedReport.overallScore,
      publicId: savedReport.publicId || savedReport.id,
    });
    const settings = getSettings(workspaceKey);
    return res.status(200).json({
      score: savedReport.overallScore,
      scores: savedReport.scores,
      counts: savedReport.counts,
      hostname: savedReport.hostname,
      publicId: savedReport.publicId || savedReport.id,
      plan: settings.plan,
      agencyName: settings.agencyName,
    });
  } catch (err) {
    const msg = err?.message || 'Unable to scan target URL.';
    const isValidationError =
      msg.includes('provide') ||
      msg.includes('Invalid URL') ||
      msg.includes('protocol') ||
      msg.includes('ports') ||
      msg.includes('blocked') ||
      msg.includes('private') ||
      msg.includes('restricted') ||
      msg.includes('DNS');
    return res.status(isValidationError ? 400 : 502).json({ error: msg });
  }
});

app.get('/widget.js', publicCors, (_req, res) => {
  const script = `(function(){
  var target = document.getElementById('siteshield-audit-widget');
  var currentScript = document.currentScript;
  if (!target && currentScript && currentScript.parentElement) {
    target = document.createElement('div');
    currentScript.parentElement.insertBefore(target, currentScript);
  }
  if (!target) return;
  var widgetId = target.getAttribute('data-widget') || target.getAttribute('data-key') || 'default';
  var iframe = document.createElement('iframe');
  iframe.src = ${JSON.stringify(PUBLIC_SITE_URL)} + '/embed?widget=' + encodeURIComponent(widgetId);
  iframe.title = 'Free Website Audit Widget';
  iframe.style.width = '100%';
  iframe.style.minHeight = '420px';
  iframe.style.border = '0';
  iframe.style.borderRadius = '16px';
  iframe.style.overflow = 'hidden';
  iframe.loading = 'lazy';
  target.innerHTML = '';
  target.appendChild(iframe);
})();`;

  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.send(script);
});

const ROUTE_SEO = {
  '/': {
    title: 'SiteShield Pro — White-Label Website Audit & Compliance SaaS for Agencies',
    description:
      'Run 3-second website audits covering WCAG Accessibility, Security Headers (CSP, HSTS), GDPR Privacy, and Technical SEO. Export white-label HTML & PDF client reports.',
  },
  '/benchmark': {
    title: '2026 Web Agency Security & WCAG Benchmark — SiteShield Pro',
    description:
      'Live benchmark of 32 web agencies across the UK, US, EU & Australia: 93% missing CSP headers, 55% missing HSTS, and 25% with WCAG form/alt issues.',
  },
  '/tools/csp-checker': {
    title: 'Free CSP & Security Headers Checker (Webflow, WordPress, Shopify) — SiteShield Pro',
    description:
      'Test any website for Content-Security-Policy (CSP), HSTS, X-Frame-Options, and X-Content-Type-Options in 3 seconds with copy-paste fix snippets.',
  },
  '/tools/wcag-checker': {
    title: 'Free WCAG Accessibility Quick-Check & Alt/Form Label Scanner — SiteShield Pro',
    description:
      'Scan any URL for missing alt attributes, unlabeled form inputs, missing html lang, and heading hierarchy issues for WCAG & EAA compliance.',
  },
  '/tools/gdpr-scanner': {
    title: 'Free GDPR & Privacy Policy Website Scanner — SiteShield Pro',
    description:
      'Check any website for privacy policy links, cookie consent banner indicators, HTTPS enforcement, and Referrer-Policy privacy headers.',
  },
  '/tools/seo-audit': {
    title: 'Free Technical SEO Meta, Canonical & Heading Checker — SiteShield Pro',
    description:
      'Audit title tags, meta descriptions, canonical links, H1 structure, OpenGraph tags, and mobile viewport configuration in 3 seconds.',
  },
  '/fix/webflow-csp-header': {
    title: 'How to Fix Missing CSP Header in Webflow (Copy-Paste Guide) — SiteShield Pro',
    description:
      'Step-by-step guide to adding a Content-Security-Policy (CSP) header to Webflow using Cloudflare Transform Rules or meta tags, plus a live CSP scanner.',
  },
  '/fix/wordpress-hsts-headers': {
    title: 'How to Fix Missing HSTS & Security Headers in WordPress (Nginx & Apache) — SiteShield Pro',
    description:
      'Copy-paste Nginx, Apache .htaccess, and WordPress snippets to enable Strict-Transport-Security (HSTS) and pass client security audits.',
  },
  '/fix/shopify-wcag-alt-text': {
    title: 'How to Fix Missing Image Alt Text in Shopify for WCAG 2.2 Compliance — SiteShield Pro',
    description:
      'Audit your Shopify store for missing img alt attributes and fix Liquid templates to pass WCAG 2.2 accessibility checks.',
  },
  '/fix/missing-form-labels-wcag': {
    title: 'How to Fix Missing Form Labels for WCAG 2.2 AA & EAA Compliance — SiteShield Pro',
    description:
      'Detect unlabeled inputs across lead-gen forms and fix them with accessible label and aria-label HTML patterns.',
  },
  '/fix/gdpr-cookie-consent-checklist': {
    title: 'GDPR Cookie Consent & Privacy Policy Checklist for Agencies — SiteShield Pro',
    description:
      'Verify privacy policy links, cookie consent indicators, and HTTPS privacy headers on client websites with an automated scan.',
  },
  '/fix/missing-meta-description-seo': {
    title: 'How to Fix Missing or Short Meta Descriptions for Technical SEO — SiteShield Pro',
    description:
      'Check every landing page for optimal 110–160 character meta descriptions and boost organic search click-through rates.',
  },
  '/fix/canonical-tag-duplicate-seo': {
    title: 'How to Fix Missing Canonical Tags & Duplicate Content in Technical SEO — SiteShield Pro',
    description:
      'Detect missing rel="canonical" tags across client websites and prevent duplicate URL indexing issues.',
  },
  '/fix/x-frame-options-clickjacking': {
    title: 'How to Fix Missing X-Frame-Options & Clickjacking Protection — SiteShield Pro',
    description:
      'Add X-Frame-Options SAMEORIGIN and CSP frame-ancestors headers on Nginx, Apache, and Cloudflare in 2 minutes.',
  },
  '/alternatives/seoptimer-alternative': {
    title: 'Best SEOptimer Alternative for Agencies (4-Pillar Security, WCAG, GDPR & SEO) — SiteShield Pro',
    description:
      'Compare SiteShield Pro vs SEOptimer: why agencies switch for CSP/HSTS security headers, WCAG accessibility, GDPR checks, and $49/mo white-label reports.',
  },
  '/alternatives/mywebaudit-alternative': {
    title: 'Best MyWebAudit Alternative for Web Agencies ($49/mo White-Label) — SiteShield Pro',
    description:
      'Compare SiteShield Pro vs MyWebAudit: fast automated 4-pillar audits, embeddable lead widget, and instant white-label HTML/PDF reports.',
  },
};

function escapeHtmlAttr(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Serve built Vite frontend in production / `npm start`
if (existsSync(DIST_DIR)) {
  const indexHtmlPath = resolve(DIST_DIR, 'index.html');
  const rawIndexHtml = existsSync(indexHtmlPath) ? readFileSync(indexHtmlPath, 'utf8') : '';

  app.use(express.static(DIST_DIR, { index: false }));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    if (!rawIndexHtml) return res.sendFile(indexHtmlPath);

    let seo = ROUTE_SEO[req.path] || ROUTE_SEO['/'];
    if (req.path.startsWith('/r/')) {
      let reportId = '';
      try {
        reportId = decodeURIComponent(req.path.slice(3)).split('/')[0];
      } catch {
        return res.status(404).type('html').send(rawIndexHtml);
      }
      const found = getPublicReport(reportId);
      if (found?.report) {
        const r = found.report;
        const agencySuffix =
          found.branding?.plan && found.branding.plan !== 'free' && found.branding.agencyName
            ? found.branding.agencyName
            : 'SiteShield Pro';
        seo = {
          title: `${r.hostname} scored ${r.overallScore}/100 — ${r.counts?.critical ?? 0} Critical Gaps | ${agencySuffix}`,
          description: `4-pillar website audit for ${r.hostname}: Accessibility ${r.scores?.accessibility ?? 0}/100, Security ${r.scores?.security ?? 0}/100, SEO ${r.scores?.seo ?? 0}/100, Privacy ${r.scores?.privacy ?? 0}/100.`,
        };
      }
    }
    const canonicalUrl = `${BASE_SITE_URL}${req.path === '/' ? '' : req.path}`;
    const jsonLd = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'SiteShield Pro',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      url: canonicalUrl,
      description: seo.description,
      offers: {
        '@type': 'Offer',
        price: '49.00',
        priceCurrency: 'USD',
      },
    }).replace(/</g, '\\u003c');

    const metaBlock = [
      `<title>${escapeHtmlAttr(seo.title)}</title>`,
      `<meta name="description" content="${escapeHtmlAttr(seo.description)}" />`,
      `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`,
      `<meta property="og:type" content="website" />`,
      `<meta property="og:title" content="${escapeHtmlAttr(seo.title)}" />`,
      `<meta property="og:description" content="${escapeHtmlAttr(seo.description)}" />`,
      `<meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}" />`,
      `<script type="application/ld+json">${jsonLd}</script>`,
    ].join('\n    ');

    const html = rawIndexHtml
      .replace(/<title>[\s\S]*?<\/title>/i, metaBlock)
      .replace(/<meta\s+name="description"[\s\S]*?\/>/i, '');

    res.type('html').send(html);
  });
}

app.listen(PORT, () => {
  console.log(`SiteShield Pro server listening on http://localhost:${PORT}`);
});
