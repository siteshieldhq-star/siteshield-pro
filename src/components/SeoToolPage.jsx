import { useEffect, useState } from 'react';
import {
  Accessibility,
  ArrowRight,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  FileText,
  Globe,
  Loader2,
  Lock,
  Search,
  Shield,
  Sparkles,
} from 'lucide-react';

export const SEO_TOOLS = {
  '/tools/csp-checker': {
    path: '/tools/csp-checker',
    badge: 'Security Headers & CSP',
    title: 'Free CSP & Security Headers Checker',
    documentTitle: 'Free CSP & Security Headers Checker | SiteShield Pro',
    subtitle:
      'Detect missing Content-Security-Policy, HSTS, X-Frame-Options, and Referrer-Policy headers in seconds — plus copy-paste fixes for Webflow, WordPress, Nginx, and Shopify.',
    placeholder: 'https://your-client-site.com',
    ctaLabel: 'Check Security Headers',
    icon: Shield,
    accent: 'indigo',
    statsPill: '93% of audited agency sites miss Content-Security-Policy',
    checklist: [
      'Detects missing Content-Security-Policy (CSP) XSS protection',
      'Verifies Strict-Transport-Security (HSTS) preload readiness',
      'Checks X-Frame-Options clickjacking defense & X-Content-Type-Options',
      'Inspects Referrer-Policy & HTTPS enforcement across redirects',
    ],
    snippets: [
      {
        platform: 'WordPress / Nginx',
        language: 'nginx',
        description: 'Add inside your Nginx server { } block to enforce CSP, HSTS, and clickjacking protection.',
        code: `add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: https:; font-src 'self' https://fonts.gstatic.com; frame-ancestors 'self';" always;
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;
add_header X-Frame-Options "SAMEORIGIN" always;
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;`,
      },
      {
        platform: 'Webflow (Cloudflare Worker / Meta)',
        language: 'html',
        description:
          'Webflow does not expose raw HTTP response headers natively. Configure a Cloudflare Response Header Transform Rule for full HTTP CSP enforcement (recommended), or use this meta fallback in Head Code:',
        code: `<meta http-equiv="Content-Security-Policy" content="default-src 'self' https://cdn.prod.website-files.com; script-src 'self' 'unsafe-inline' https://cdn.prod.website-files.com https://www.googletagmanager.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: https:; font-src 'self' https://fonts.gstatic.com;">`,
      },
      {
        platform: 'Shopify (theme.liquid / Cloudflare)',
        language: 'html',
        description:
          'For full HTTP header CSP enforcement on Shopify, configure via Cloudflare O2O; alternatively, add a baseline meta policy in layout/theme.liquid:',
        code: `<meta http-equiv="Content-Security-Policy" content="default-src 'self' https://cdn.shopify.com; script-src 'self' 'unsafe-inline' https://cdn.shopify.com https://monorail-edge.shopifysvc.com; style-src 'self' 'unsafe-inline' https://cdn.shopify.com; img-src 'self' data: https://cdn.shopify.com https:;">`,
      },
    ],
  },
  '/tools/wcag-checker': {
    path: '/tools/wcag-checker',
    badge: 'WCAG 2.2 Accessibility',
    title: 'Free WCAG Accessibility Quick-Check',
    documentTitle: 'Free WCAG Accessibility Quick-Check | SiteShield Pro',
    subtitle:
      'Audit any client URL for WCAG 2.2 AA blockers: missing image alt attributes, unlabeled form inputs, empty icon buttons, missing html lang, and heading hierarchy gaps.',
    placeholder: 'https://your-client-site.com',
    ctaLabel: 'Run WCAG Check',
    icon: Accessibility,
    accent: 'emerald',
    statsPill: '25% of agency sites fail basic form label & alt-text checks',
    checklist: [
      'Flags <img> tags missing descriptive alt attributes (WCAG 1.1.1)',
      'Detects <input> / <select> / <textarea> missing <label> or aria-label',
      'Catches icon-only buttons & links without accessible screen-reader text',
      'Verifies <html lang="..."> declaration & H1-H6 heading order',
    ],
    snippets: [
      {
        platform: 'Accessible Form Inputs',
        language: 'html',
        description: 'Every form field needs a programmatic label or aria-label for screen readers:',
        code: `<label for="client-email" class="sr-only">Work Email</label>
<input id="client-email" type="email" name="email" placeholder="you@agency.com" required />`,
      },
      {
        platform: 'Icon-Only Buttons',
        language: 'html',
        description: 'Add aria-label to hamburger menus, close buttons, and social icon links:',
        code: `<button type="button" aria-label="Open navigation menu">
  <svg aria-hidden="true" width="20" height="20">...</svg>
</button>`,
      },
      {
        platform: 'HTML Language & Decorative Images',
        language: 'html',
        description: 'Declare page language and mark decorative images with empty alt="":',
        code: `<html lang="en">
...
<img src="/divider-wave.svg" alt="" role="presentation" />`,
      },
    ],
  },
  '/tools/gdpr-scanner': {
    path: '/tools/gdpr-scanner',
    badge: 'GDPR & Privacy',
    title: 'Free GDPR & Privacy Policy Scanner',
    documentTitle: 'Free GDPR & Privacy Policy Scanner | SiteShield Pro',
    subtitle:
      'Verify whether your client site exposes a discoverable Privacy Policy, Cookie Consent banner / CMP, and third-party tracker disclosures before sending a proposal.',
    placeholder: 'https://your-client-site.com',
    ctaLabel: 'Scan Privacy & GDPR',
    icon: Lock,
    accent: 'sky',
    statsPill: 'Instant compliance proof for EU & UK agency retainers',
    checklist: [
      'Checks for discoverable Privacy Policy / GDPR notice links',
      'Detects Cookie Consent / CMP indicators (Cookiebot, OneTrust, Complianz)',
      'Checks Referrer-Policy & HTTPS transport privacy',
      'Generates client-ready compliance summary reports',
    ],
    snippets: [
      {
        platform: 'Footer Privacy & Cookie Links',
        language: 'html',
        description: 'Ensure every page footer links clearly to Privacy Policy and Cookie Preferences:',
        code: `<footer aria-label="Legal links">
  <a href="/privacy-policy">Privacy Policy</a>
  <a href="/cookie-policy">Cookie Policy</a>
  <button type="button" data-cc="show-preferencesModal">Manage Cookie Preferences</button>
</footer>`,
      },
      {
        platform: 'Google Consent Mode v2 (Default Denied)',
        language: 'html',
        description: 'Set default denied consent before loading GA4 or advertising tags in EU/EEA:',
        code: `<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('consent', 'default', {
    'ad_storage': 'denied',
    'ad_user_data': 'denied',
    'ad_personalization': 'denied',
    'analytics_storage': 'denied'
  });
</script>`,
      },
    ],
  },
  '/tools/seo-audit': {
    path: '/tools/seo-audit',
    badge: 'Technical SEO',
    title: 'Free Technical SEO Meta & Heading Checker',
    documentTitle: 'Free Technical SEO Meta & Heading Checker | SiteShield Pro',
    subtitle:
      'Inspect title tags, meta descriptions, canonical URLs, Open Graph tags, H1 structure, and robots directives in one fast audit.',
    placeholder: 'https://your-client-site.com',
    ctaLabel: 'Audit Technical SEO',
    icon: Search,
    accent: 'amber',
    statsPill: 'Turn technical SEO gaps into $1,500+ agency retainers',
    checklist: [
      'Validates <title> presence & optimal 30–65 character length',
      'Checks <meta name="description"> length (110–160 characters)',
      'Verifies <link rel="canonical"> & Open Graph social preview tags',
      'Detects missing or duplicate <h1> tags & noindex blockers',
    ],
    snippets: [
      {
        platform: 'Optimal SEO Head Template',
        language: 'html',
        description: 'Drop this clean metadata template into your base layout <head>:',
        code: `<title>Brand Name — Primary Keyword Value Proposition</title>
<meta name="description" content="Concise 140-character summary of your service with a clear call to action for prospective clients." />
<link rel="canonical" href="https://example.com/page-slug" />
<meta property="og:title" content="Brand Name — Primary Keyword Value Proposition" />
<meta property="og:description" content="Concise 140-character summary for social shares." />
<meta property="og:type" content="website" />`,
      },
      {
        platform: 'robots.txt & XML Sitemap',
        language: 'txt',
        description: 'Expose crawlable sitemaps at /robots.txt for Google Search Console:',
        code: `User-agent: *
Allow: /
Disallow: /admin/

Sitemap: https://example.com/sitemap.xml`,
      },
    ],
  },
};

export default function SeoToolPage({
  routePath,
  onNavigate,
  onRunScan,
  scanning,
  scanError,
  scanErrorCode,
  onCheckout,
  checkoutLoadingPlan,
  currentPlan,
}) {
  const tool = SEO_TOOLS[routePath] || SEO_TOOLS['/tools/csp-checker'];
  const [urlInput, setUrlInput] = useState('');
  const [copiedIndex, setCopiedIndex] = useState(null);
  const Icon = tool.icon;

  useEffect(() => {
    setUrlInput('');
    setCopiedIndex(null);
  }, [routePath]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!urlInput.trim() || scanning) return;
    await onRunScan(urlInput.trim(), { openDashboardOnSuccess: true });
  };

  const handleCopy = async (code, idx) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedIndex(idx);
      setTimeout(() => setCopiedIndex(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="space-y-14 pb-16 pt-10">
      {/* Tool Switcher Bar */}
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-3">
          <div className="flex flex-wrap items-center gap-2">
            {Object.values(SEO_TOOLS).map((item) => {
              const active = item.path === tool.path;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => onNavigate(item.path)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-800/70 text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {item.badge}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/benchmark')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
          >
            <span>2026 Agency Benchmark</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Hero + Live Scan Bar */}
      <section className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-300">
          <Icon className="h-3.5 w-3.5" />
          <span>{tool.statsPill}</span>
        </div>

        <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
          {tool.title}
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-400">
          {tool.subtitle}
        </p>

        <form
          onSubmit={handleSubmit}
          className="mx-auto mt-8 flex max-w-2xl flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-2.5 shadow-xl sm:flex-row sm:items-center"
        >
          <div className="flex flex-1 items-center gap-2.5 px-3">
            <Globe className="h-5 w-5 shrink-0 text-slate-500" />
            <input
              type="text"
              aria-label="Website URL to audit"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder={tool.placeholder}
              className="w-full bg-transparent py-2 text-sm text-white placeholder-slate-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={scanning || !urlInput.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {scanning ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Scanning...</span>
              </>
            ) : (
              <>
                <span>{tool.ctaLabel}</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        {scanError && (
          <div className="mx-auto mt-3 flex max-w-2xl flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-left text-xs text-rose-300">
            <span>{scanError}</span>
            {scanErrorCode === 'PLAN_LIMIT_REACHED' && (
              <button
                type="button"
                onClick={() => onCheckout('pro')}
                disabled={checkoutLoadingPlan === 'pro'}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{checkoutLoadingPlan === 'pro' ? 'Redirecting...' : 'Upgrade to Pro ($49/mo)'}</span>
              </button>
            )}
          </div>
        )}

        <div className="mx-auto mt-8 grid max-w-3xl gap-3 text-left sm:grid-cols-2">
          {tool.checklist.map((item) => (
            <div
              key={item}
              className="flex items-start gap-2.5 rounded-xl border border-slate-800/80 bg-slate-900/40 p-3.5 text-xs text-slate-300"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Copy-Paste Fix Guides */}
      <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center gap-2.5">
          <Code2 className="h-5 w-5 text-indigo-400" />
          <h2 className="text-xl font-bold text-white">Copy-Paste Remediation Snippets</h2>
        </div>

        <div className="space-y-5">
          {tool.snippets.map((snippet, idx) => (
            <div
              key={snippet.platform}
              className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950/60 px-5 py-3">
                <div>
                  <h3 className="text-sm font-bold text-white">{snippet.platform}</h3>
                  <p className="mt-0.5 text-xs text-slate-400">{snippet.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(snippet.code, idx)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                >
                  {copiedIndex === idx ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      <span className="text-emerald-300">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy Snippet</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="overflow-x-auto p-5 font-mono text-xs leading-relaxed text-indigo-200">
                <code>{snippet.code}</code>
              </pre>
            </div>
          ))}
        </div>
      </section>

      {/* White-Label PDF CTA */}
      <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-indigo-950/70 via-slate-900 to-slate-900 p-8 sm:flex-row sm:items-center">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Turn Audits Into Retainers</span>
            </div>
            <h2 className="mt-3 text-2xl font-bold text-white">
              Export Branded White-Label PDF Reports ($49/mo)
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Upgrade to Pro to run 50 client audits/month, customize reports with your agency name &amp; brand
              color, and close security + accessibility retainers faster.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={currentPlan === 'pro' || checkoutLoadingPlan === 'pro'}
              onClick={() => onCheckout('pro')}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 disabled:opacity-60"
            >
              <FileText className="h-4 w-4" />
              <span>
                {currentPlan === 'pro'
                  ? 'Pro Plan Active'
                  : checkoutLoadingPlan === 'pro'
                    ? 'Redirecting...'
                    : 'Upgrade to Pro — $49/mo'}
              </span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
