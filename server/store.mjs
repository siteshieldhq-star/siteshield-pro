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
        fix: 'If using analytics or ads, deploy a GDPR-compliant Cookie Consent banner.',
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

function ensureDb() {
  const dir = dirname(DB_PATH);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
  if (!existsSync(DB_PATH)) {
    const initial = {
      settings: DEFAULT_SETTINGS,
      monthlyScans: { month: currentMonthKey(), count: 0 },
      sites: SEED_SITES,
    };
    writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
  }
}

function readDb() {
  ensureDb();
  const raw = readFileSync(DB_PATH, 'utf8');
  return JSON.parse(raw);
}

function writeDb(data) {
  ensureDb();
  writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

function getNormalizedMonthlyScans(db) {
  const month = currentMonthKey();
  if (!db.monthlyScans || db.monthlyScans.month !== month) {
    return { month, count: 0 };
  }
  return { month, count: Number(db.monthlyScans.count) || 0 };
}

export function checkScanQuota() {
  const db = readDb();
  const plan = db.settings?.plan && PLAN_LIMITS[db.settings.plan] !== undefined ? db.settings.plan : DEFAULT_SETTINGS.plan;
  const limit = PLAN_LIMITS[plan];
  const { count: used } = getNormalizedMonthlyScans(db);
  return {
    allowed: used < limit,
    plan,
    limit: Number.isFinite(limit) ? limit : null,
    used,
  };
}

export function getSites() {
  const db = readDb();
  return db.sites || [];
}

export function saveScan(report) {
  const db = readDb();
  const existing = db.sites || [];
  // Keep latest scan at top; limit history to 50 items
  const updated = [report, ...existing].slice(0, 50);
  db.sites = updated;
  const monthly = getNormalizedMonthlyScans(db);
  db.monthlyScans = { month: monthly.month, count: monthly.count + 1 };
  writeDb(db);
  return report;
}

export function deleteSite(id) {
  const db = readDb();
  const before = (db.sites || []).length;
  db.sites = (db.sites || []).filter((site) => site.id !== id);
  writeDb(db);
  return db.sites.length < before;
}

export function getSettings() {
  const db = readDb();
  return { ...DEFAULT_SETTINGS, ...(db.settings || {}) };
}

export function updateSettings(patch) {
  const db = readDb();
  const current = { ...DEFAULT_SETTINGS, ...(db.settings || {}) };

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

  db.settings = current;
  writeDb(db);
  return current;
}

export function updatePlan(plan) {
  const db = readDb();
  const current = { ...DEFAULT_SETTINGS, ...(db.settings || {}) };
  current.plan = plan;
  db.settings = current;
  writeDb(db);
  return current;
}
