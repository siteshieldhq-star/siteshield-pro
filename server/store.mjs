import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const DB_PATH = resolve(process.cwd(), 'data', 'db.json');

const DEFAULT_SETTINGS = {
  agencyName: 'Apex Digital Studio',
  brandColor: '#6366f1',
  contactEmail: 'audits@apexdigital.io',
  customDomain: 'reports.apexdigital.io',
  plan: 'free',
};

const SEED_SITES = [
  {
    id: 'stripe.com-seed-1',
    url: 'https://stripe.com/',
    hostname: 'stripe.com',
    scannedAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    httpStatus: 200,
    responseTimeMs: 184,
    isHttps: true,
    pageTitle: 'Stripe | Financial Infrastructure to Grow Your Revenue',
    overallScore: 94,
    scores: {
      accessibility: 92,
      security: 100,
      seo: 95,
      privacy: 89,
    },
    counts: {
      critical: 0,
      warning: 3,
      pass: 15,
    },
    headers: {
      'strict-transport-security': 'max-age=63072000; includeSubDomains; preload',
      'content-security-policy': "default-src 'self'; script-src 'self' https://js.stripe.com;",
      'x-frame-options': 'SAMEORIGIN',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'strict-origin-when-cross-origin',
    },
    issues: [
      {
        id: 'sec-https',
        category: 'security',
        severity: 'pass',
        title: 'HTTPS Encryption Active',
        description: 'The site serves content over an encrypted HTTPS connection.',
        fix: 'No action needed.',
        evidence: 'https://stripe.com/',
      },
      {
        id: 'sec-content-security-policy',
        category: 'security',
        severity: 'pass',
        title: 'Content-Security-Policy (CSP) Present',
        description: 'Security header "content-security-policy" is configured.',
        fix: 'Verify policy directives remain up to date.',
        evidence: "default-src 'self'; script-src 'self' https://js.stripe.com;",
      },
      {
        id: 'a11y-controls',
        category: 'accessibility',
        severity: 'warning',
        title: '1 Link(s) or Button(s) Lack Accessible Text',
        description: 'Icon-only buttons without aria-label are announced ambiguously by screen readers.',
        fix: 'Add visible text or an aria-label="..." attribute inside icon-only buttons.',
        evidence: '1 empty <button> element',
      },
      {
        id: 'priv-policy',
        category: 'privacy',
        severity: 'pass',
        title: 'Privacy Policy Link Detected',
        description: 'A link to a privacy policy or GDPR notice was found on the page.',
        fix: 'Ensure the policy lists data processors and retention periods.',
        evidence: '/privacy',
      },
      {
        id: 'seo-meta-desc',
        category: 'seo',
        severity: 'pass',
        title: 'Meta Description Optimal',
        description: 'Meta description is present and well-sized (138 characters).',
        fix: 'No action needed.',
        evidence: 'Stripe powers online and in-person payment processing and financial solutions for businesses of all sizes.',
      },
    ],
  },
  {
    id: 'nordic-roast.example-seed-2',
    url: 'https://nordic-roast.example/',
    hostname: 'nordic-roast.example',
    scannedAt: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
    httpStatus: 200,
    responseTimeMs: 462,
    isHttps: true,
    pageTitle: 'Nordic Roast — Specialty Coffee Subscriptions',
    overallScore: 68,
    scores: {
      accessibility: 64,
      security: 54,
      seo: 89,
      privacy: 65,
    },
    counts: {
      critical: 3,
      warning: 4,
      pass: 9,
    },
    headers: {
      'strict-transport-security': null,
      'content-security-policy': null,
      'x-frame-options': 'SAMEORIGIN',
      'x-content-type-options': 'nosniff',
      'referrer-policy': null,
    },
    issues: [
      {
        id: 'sec-content-security-policy',
        category: 'security',
        severity: 'critical',
        title: 'Missing Content-Security-Policy (CSP)',
        description: 'The "content-security-policy" response header was not detected.',
        fix: "Configure a Content-Security-Policy header (e.g., default-src 'self';) to mitigate XSS and data injection.",
        evidence: 'Header absent in HTTP response',
      },
      {
        id: 'a11y-img-alt',
        category: 'accessibility',
        severity: 'critical',
        title: '4 Image(s) Missing alt Attribute',
        description: 'Images without alt attributes cannot be interpreted by screen readers (WCAG 1.1.1).',
        fix: 'Add descriptive alt="..." text to informative images, or alt="" for decorative graphics.',
        evidence: '4 of 14 <img> tags lack alt',
      },
      {
        id: 'a11y-form-labels',
        category: 'accessibility',
        severity: 'critical',
        title: '2 Form Input(s) Missing Labels',
        description: 'Unlabeled inputs prevent assistive technology users from knowing what data to enter.',
        fix: 'Associate a <label for="inputId"> or provide an aria-label attribute on each input.',
        evidence: '2 of 3 inputs unlabeled',
      },
      {
        id: 'sec-strict-transport-security',
        category: 'security',
        severity: 'warning',
        title: 'Missing Strict-Transport-Security (HSTS)',
        description: 'The "strict-transport-security" response header was not detected.',
        fix: 'Add header: Strict-Transport-Security: max-age=31536000; includeSubDomains; preload',
        evidence: 'Header absent in HTTP response',
      },
      {
        id: 'priv-cookies',
        category: 'privacy',
        severity: 'warning',
        title: 'No Cookie Consent Banner Indicators',
        description: 'No cookie policy or consent management mechanism was detected in the initial HTML.',
        fix: 'If using analytics, ads, or third-party embeds, deploy a GDPR-compliant Cookie Consent banner.',
        evidence: 'No consent keywords or CMP detected',
      },
      {
        id: 'seo-canonical',
        category: 'seo',
        severity: 'pass',
        title: 'Canonical URL Tag Present',
        description: 'Helps search engines consolidate duplicate URLs and preserve link equity.',
        fix: 'No action needed.',
        evidence: 'https://nordic-roast.example/',
      },
    ],
  },
];

const PLAN_LIMITS = {
  free: 3,
  pro: 50,
  scale: Infinity,
};

function currentMonthKey() {
  return new Date().toISOString().slice(0, 7);
}

function currentDateKey() {
  return new Date().toISOString().slice(0, 10);
}

function createDefaultAnalytics() {
  return {
    totalPageViews: 0,
    uniqueVisitors: 0,
    daily: {},
    paths: {},
    visitorHashes: [],
  };
}

function normalizeAnalytics(raw) {
  const base = createDefaultAnalytics();
  if (!raw || typeof raw !== 'object') return base;
  return {
    totalPageViews: Number(raw.totalPageViews) || 0,
    uniqueVisitors: Number(raw.uniqueVisitors) || 0,
    daily: raw.daily && typeof raw.daily === 'object' && !Array.isArray(raw.daily) ? raw.daily : {},
    paths: raw.paths && typeof raw.paths === 'object' && !Array.isArray(raw.paths) ? raw.paths : {},
    visitorHashes: Array.isArray(raw.visitorHashes) ? raw.visitorHashes.slice(-1000) : [],
  };
}

function generateWidgetId() {
  return `wid_${randomBytes(6).toString('hex')}`;
}

function createDefaultWorkspace(overrides = {}) {
  return {
    widgetId: overrides.widgetId || generateWidgetId(),
    settings: { ...DEFAULT_SETTINGS, ...(overrides.settings || {}) },
    monthlyScans: overrides.monthlyScans || { month: currentMonthKey(), count: 0 },
    sites: Array.isArray(overrides.sites) ? overrides.sites : SEED_SITES,
    leads: Array.isArray(overrides.leads) ? overrides.leads : [],
  };
}

function ensureDb() {
  const dir = dirname(DB_PATH);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
  if (!existsSync(DB_PATH)) {
    const initial = {
      workspaces: {
        default: createDefaultWorkspace({ settings: { ...DEFAULT_SETTINGS, plan: 'free' } }),
      },
      processedEvents: [],
      analytics: createDefaultAnalytics(),
    };
    writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
  }
}

function readDb() {
  ensureDb();
  const raw = readFileSync(DB_PATH, 'utf8');
  const parsed = JSON.parse(raw);

  // Migrate legacy flat db.json into multi-workspace structure
  if (!parsed.workspaces || typeof parsed.workspaces !== 'object') {
    const migrated = {
      workspaces: {
        default: createDefaultWorkspace({
          settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}), plan: 'free' },
          monthlyScans: parsed.monthlyScans || { month: currentMonthKey(), count: 0 },
          sites: Array.isArray(parsed.sites) && parsed.sites.length > 0 ? parsed.sites : SEED_SITES,
        }),
      },
      processedEvents: Array.isArray(parsed.processedEvents) ? parsed.processedEvents.slice(-500) : [],
      analytics: normalizeAnalytics(parsed.analytics),
    };
    writeFileSync(DB_PATH, JSON.stringify(migrated, null, 2), 'utf8');
    return migrated;
  }

  let dirty = false;
  if (!parsed.workspaces.default) {
    parsed.workspaces.default = createDefaultWorkspace({ settings: { ...DEFAULT_SETTINGS, plan: 'free' } });
    dirty = true;
  }
  if (!Array.isArray(parsed.processedEvents)) {
    parsed.processedEvents = [];
    dirty = true;
  }
  if (!parsed.analytics || typeof parsed.analytics !== 'object') {
    parsed.analytics = createDefaultAnalytics();
    dirty = true;
  }
  for (const ws of Object.values(parsed.workspaces)) {
    if (ws && typeof ws === 'object' && !ws.widgetId) {
      ws.widgetId = generateWidgetId();
      dirty = true;
    }
  }
  if (dirty) {
    writeFileSync(DB_PATH, JSON.stringify(parsed, null, 2), 'utf8');
  }

  return parsed;
}

function writeDb(data) {
  ensureDb();
  writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

export class InvalidWorkspaceKeyError extends Error {
  constructor(message = 'Invalid or expired license key.') {
    super(message);
    this.name = 'InvalidWorkspaceKeyError';
    this.statusCode = 401;
  }
}

function resolveWorkspaceKey(db, workspaceKey) {
  if (typeof workspaceKey === 'string') {
    const trimmed = workspaceKey.trim();
    if (trimmed && trimmed !== 'default') {
      if (Object.prototype.hasOwnProperty.call(db.workspaces, trimmed)) {
        return trimmed;
      }
      throw new InvalidWorkspaceKeyError('Invalid or expired license key.');
    }
  }
  return 'default';
}

export function validateWorkspaceKey(workspaceKey) {
  const db = readDb();
  return resolveWorkspaceKey(db, workspaceKey);
}

export function resolveWorkspaceByWidgetId(widgetId) {
  const db = readDb();
  if (typeof widgetId !== 'string' || !widgetId.trim() || widgetId.trim() === 'default') {
    return 'default';
  }
  const target = widgetId.trim();
  for (const [wsKey, ws] of Object.entries(db.workspaces || {})) {
    if (ws && ws.widgetId === target) {
      return wsKey;
    }
  }
  throw new InvalidWorkspaceKeyError('Invalid or unknown widget ID.');
}

export function hasProcessedStripeEvent(eventId) {
  if (typeof eventId !== 'string' || !eventId.trim()) return false;
  const db = readDb();
  return Array.isArray(db.processedEvents) && db.processedEvents.includes(eventId.trim());
}

export function recordProcessedStripeEvent(eventId) {
  if (typeof eventId !== 'string' || !eventId.trim()) return;
  const db = readDb();
  const list = Array.isArray(db.processedEvents) ? db.processedEvents : [];
  const trimmed = eventId.trim();
  if (!list.includes(trimmed)) {
    db.processedEvents = [...list, trimmed].slice(-500);
    writeDb(db);
  }
}

function getNormalizedMonthlyScans(workspace) {
  const month = currentMonthKey();
  if (!workspace.monthlyScans || workspace.monthlyScans.month !== month) {
    return { month, count: 0 };
  }
  return { month, count: Number(workspace.monthlyScans.count) || 0 };
}

function buildUsage(workspace) {
  const plan =
    workspace.settings?.plan && PLAN_LIMITS[workspace.settings.plan] !== undefined
      ? workspace.settings.plan
      : DEFAULT_SETTINGS.plan;
  const limit = PLAN_LIMITS[plan];
  const { month, count: used } = getNormalizedMonthlyScans(workspace);
  return {
    plan,
    used,
    limit: Number.isFinite(limit) ? limit : null,
    month,
    allowed: used < limit,
  };
}

export function getWorkspaceUsage(workspaceKey = 'default') {
  const db = readDb();
  const key = resolveWorkspaceKey(db, workspaceKey);
  const { used, limit, month } = buildUsage(db.workspaces[key]);
  return { used, limit, month };
}

export function checkScanQuota(workspaceKey = 'default') {
  const db = readDb();
  const key = resolveWorkspaceKey(db, workspaceKey);
  return buildUsage(db.workspaces[key]);
}

export function getSites(workspaceKey = 'default') {
  const db = readDb();
  const key = resolveWorkspaceKey(db, workspaceKey);
  return db.workspaces[key].sites || [];
}

export function saveScan(report, workspaceKey = 'default') {
  const db = readDb();
  const key = resolveWorkspaceKey(db, workspaceKey);
  const ws = db.workspaces[key];
  const existing = ws.sites || [];
  const plan = ws.settings?.plan || DEFAULT_SETTINGS.plan;
  const publicId = report.publicId || String(report.id).replace(/[^a-zA-Z0-9._-]/g, '-');
  const savedReport = { ...report, publicId };
  const updated = [savedReport, ...existing];
  ws.sites = plan === 'scale' ? updated : updated.slice(0, 50);
  const monthly = getNormalizedMonthlyScans(ws);
  ws.monthlyScans = { month: monthly.month, count: monthly.count + 1 };
  writeDb(db);
  return savedReport;
}

export function getPublicReport(publicId) {
  if (typeof publicId !== 'string' || !publicId.trim()) return null;
  const target = publicId.trim();
  const db = readDb();

  for (const ws of Object.values(db.workspaces || {})) {
    const sites = Array.isArray(ws?.sites) ? ws.sites : [];
    const found = sites.find((s) => s.publicId === target || s.id === target);
    if (found) {
      const settings = { ...DEFAULT_SETTINGS, ...(ws.settings || {}) };
      return {
        report: found,
        branding: {
          agencyName: settings.agencyName,
          brandColor: settings.brandColor,
          contactEmail: settings.contactEmail,
          customDomain: settings.customDomain,
          plan: settings.plan,
        },
      };
    }
  }
  return null;
}

export function getLeads(workspaceKey = 'default') {
  const db = readDb();
  const key = resolveWorkspaceKey(db, workspaceKey);
  const ws = db.workspaces[key];
  return Array.isArray(ws.leads) ? ws.leads : [];
}

export function saveWidgetLead({ workspaceKey = 'default', url, hostname, leadEmail, score, publicId }) {
  const db = readDb();
  const key = resolveWorkspaceKey(db, workspaceKey);
  const ws = db.workspaces[key];
  const existing = Array.isArray(ws.leads) ? ws.leads : [];
  const normalizedEmail = String(leadEmail || '').trim().toLowerCase();
  const normalizedUrl = String(url || '').trim();
  const deduped = existing.filter(
    (item) =>
      !(String(item.leadEmail || '').trim().toLowerCase() === normalizedEmail && String(item.url || '').trim() === normalizedUrl)
  );
  const lead = {
    id: `lead-${Date.now()}-${randomBytes(4).toString('hex')}`,
    url: normalizedUrl,
    hostname,
    leadEmail: String(leadEmail || '').trim(),
    score: Number(score) || 0,
    publicId,
    createdAt: new Date().toISOString(),
  };
  ws.leads = [lead, ...deduped].slice(0, 500);
  writeDb(db);
  return lead;
}

export function getOrCreateWorkspaceForStripeSession(sessionId, plan, customerEmail = '') {
  if (typeof sessionId !== 'string' || !sessionId.trim()) {
    return null;
  }
  const cleanSessionId = sessionId.trim();
  const db = readDb();
  if (!db.stripeSessions || typeof db.stripeSessions !== 'object') {
    db.stripeSessions = {};
  }
  const existingKey = db.stripeSessions[cleanSessionId];
  if (existingKey && Object.prototype.hasOwnProperty.call(db.workspaces, existingKey)) {
    return activateWorkspace(existingKey);
  }
  const created = createLicenseWorkspace(plan, customerEmail);
  const refreshedDb = readDb();
  if (!refreshedDb.stripeSessions || typeof refreshedDb.stripeSessions !== 'object') {
    refreshedDb.stripeSessions = {};
  }
  refreshedDb.stripeSessions[cleanSessionId] = created.workspaceKey;
  writeDb(refreshedDb);
  return created;
}

export function deleteSite(id, workspaceKey = 'default') {
  const db = readDb();
  const key = resolveWorkspaceKey(db, workspaceKey);
  const ws = db.workspaces[key];
  const before = (ws.sites || []).length;
  ws.sites = (ws.sites || []).filter((site) => site.id !== id);
  writeDb(db);
  return ws.sites.length < before;
}

export function getSettings(workspaceKey = 'default') {
  const db = readDb();
  const key = resolveWorkspaceKey(db, workspaceKey);
  const ws = db.workspaces[key];
  return { ...DEFAULT_SETTINGS, ...(ws.settings || {}), widgetId: ws.widgetId };
}

export function updateSettings(patch, workspaceKey = 'default') {
  const db = readDb();
  const key = resolveWorkspaceKey(db, workspaceKey);
  const ws = db.workspaces[key];
  const current = { ...DEFAULT_SETTINGS, ...(ws.settings || {}) };

  if (patch.agencyName !== undefined) {
    if (typeof patch.agencyName !== 'string' || !patch.agencyName.trim() || patch.agencyName.trim().length > 80) {
      throw new Error('Agency name must be a non-empty string (max 80 characters).');
    }
    current.agencyName = patch.agencyName.trim();
  }

  if (patch.brandColor !== undefined) {
    if (typeof patch.brandColor !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(patch.brandColor.trim())) {
      throw new Error('Brand color must be a valid 6-digit hex color (e.g. #6366f1).');
    }
    current.brandColor = patch.brandColor.trim().toLowerCase();
  }

  if (patch.contactEmail !== undefined) {
    if (typeof patch.contactEmail !== 'string' || patch.contactEmail.trim().length > 120) {
      throw new Error('Contact email must be under 120 characters.');
    }
    const email = patch.contactEmail.trim();
    if (email !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('Contact email must be a valid email address.');
    }
    current.contactEmail = email;
  }

  if (patch.customDomain !== undefined) {
    if (typeof patch.customDomain !== 'string' || patch.customDomain.trim().length > 120) {
      throw new Error('Custom domain must be under 120 characters.');
    }
    current.customDomain = patch.customDomain.trim();
  }

  ws.settings = current;
  writeDb(db);
  return current;
}

export function updatePlan(plan, workspaceKey = 'default') {
  const db = readDb();
  const key = resolveWorkspaceKey(db, workspaceKey);
  const ws = db.workspaces[key];
  const current = { ...DEFAULT_SETTINGS, ...(ws.settings || {}) };
  current.plan = plan;
  ws.settings = current;
  writeDb(db);
  return current;
}

export function createLicenseWorkspace(plan, customerEmail = '') {
  const normalizedPlan = plan === 'scale' ? 'scale' : 'pro';
  const prefix = normalizedPlan === 'scale' ? 'SS-SCALE' : 'SS-PRO';
  const db = readDb();

  let workspaceKey = '';
  do {
    const token = randomBytes(8).toString('hex').toUpperCase();
    workspaceKey = `${prefix}-${token}`;
  } while (Object.prototype.hasOwnProperty.call(db.workspaces, workspaceKey));

  const cleanEmail = typeof customerEmail === 'string' ? customerEmail.trim() : '';

  db.workspaces[workspaceKey] = {
    widgetId: generateWidgetId(),
    settings: {
      ...DEFAULT_SETTINGS,
      contactEmail: cleanEmail || DEFAULT_SETTINGS.contactEmail,
      plan: normalizedPlan,
    },
    monthlyScans: { month: currentMonthKey(), count: 0 },
    sites: [],
    leads: [],
    createdAt: new Date().toISOString(),
    customerEmail: cleanEmail,
  };

  writeDb(db);
  return {
    workspaceKey,
    widgetId: db.workspaces[workspaceKey].widgetId,
    settings: { ...db.workspaces[workspaceKey].settings, widgetId: db.workspaces[workspaceKey].widgetId },
    usage: getWorkspaceUsage(workspaceKey),
  };
}

export function activateWorkspace(key) {
  if (typeof key !== 'string' || !key.trim()) {
    return null;
  }
  const trimmed = key.trim();
  const db = readDb();
  if (!Object.prototype.hasOwnProperty.call(db.workspaces, trimmed)) {
    return null;
  }
  const ws = db.workspaces[trimmed];
  const { used, limit, month } = buildUsage(ws);
  return {
    workspaceKey: trimmed,
    widgetId: ws.widgetId,
    settings: { ...DEFAULT_SETTINGS, ...(ws.settings || {}), widgetId: ws.widgetId },
    usage: { used, limit, month },
  };
}

function normalizeTrackPath(rawPath) {
  if (typeof rawPath !== 'string' || !rawPath.trim()) return '/';
  const cleaned = rawPath.trim().split('?')[0].slice(0, 200);
  return cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
}

export function recordPageView({ path = '/', visitorHash = '' } = {}) {
  const db = readDb();
  const analytics = normalizeAnalytics(db.analytics);
  const dateKey = currentDateKey();
  const normalizedPath = normalizeTrackPath(path);

  analytics.totalPageViews += 1;

  const existingDay = analytics.daily[dateKey] || { views: 0, scans: 0 };
  analytics.daily[dateKey] = {
    views: (Number(existingDay.views) || 0) + 1,
    scans: Number(existingDay.scans) || 0,
  };

  if (Object.prototype.hasOwnProperty.call(analytics.paths, normalizedPath)) {
    analytics.paths[normalizedPath] = (Number(analytics.paths[normalizedPath]) || 0) + 1;
  } else if (Object.keys(analytics.paths).length < 200) {
    analytics.paths[normalizedPath] = 1;
  }

  if (typeof visitorHash === 'string' && visitorHash.trim()) {
    const hash = visitorHash.trim();
    if (!analytics.visitorHashes.includes(hash)) {
      analytics.uniqueVisitors += 1;
      analytics.visitorHashes = [...analytics.visitorHashes, hash].slice(-1000);
    }
  }

  db.analytics = analytics;
  writeDb(db);
  return { ok: true };
}

export function recordScanStat() {
  const db = readDb();
  const analytics = normalizeAnalytics(db.analytics);
  const dateKey = currentDateKey();

  const existingDay = analytics.daily[dateKey] || { views: 0, scans: 0 };
  analytics.daily[dateKey] = {
    views: Number(existingDay.views) || 0,
    scans: (Number(existingDay.scans) || 0) + 1,
  };

  db.analytics = analytics;
  writeDb(db);
}

export function getAnalyticsSummary() {
  const db = readDb();
  const analytics = normalizeAnalytics(db.analytics);
  const todayKey = currentDateKey();

  const workspaceScans = Object.values(db.workspaces || {}).reduce(
    (sum, ws) => sum + (Array.isArray(ws?.sites) ? ws.sites.length : 0),
    0
  );
  const dailyScansTotal = Object.values(analytics.daily || {}).reduce(
    (sum, day) => sum + (Number(day?.scans) || 0),
    0
  );
  const totalScans = Math.max(workspaceScans, dailyScansTotal);

  const todayEntry = analytics.daily[todayKey] || { views: 0, scans: 0 };

  const last14Days = [];
  const now = new Date();
  for (let i = 13; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
    const key = d.toISOString().slice(0, 10);
    const entry = analytics.daily[key] || { views: 0, scans: 0 };
    last14Days.push({
      date: key,
      views: Number(entry.views) || 0,
      scans: Number(entry.scans) || 0,
    });
  }

  const topPaths = Object.entries(analytics.paths || {})
    .map(([path, views]) => ({ path, views: Number(views) || 0 }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 10);

  return {
    totalPageViews: analytics.totalPageViews,
    uniqueVisitors: analytics.uniqueVisitors,
    totalScans,
    today: {
      date: todayKey,
      views: Number(todayEntry.views) || 0,
      scans: Number(todayEntry.scans) || 0,
    },
    last14Days,
    topPaths,
  };
}
