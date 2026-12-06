import { useState } from 'react';
import {
  ShieldCheck,
  Accessibility,
  Search,
  Lock,
  FileText,
  Zap,
  CheckCircle2,
  ArrowRight,
  Loader2,
  Calculator,
  Sparkles,
  Globe,
  AlertCircle,
} from 'lucide-react';

const FEATURES = [
  {
    icon: Accessibility,
    title: 'WCAG 2.1 Accessibility Checks',
    desc: 'Audits <html lang>, document title, heading outline, image alt text, form labels, interactive ARIA names, and mobile viewport rules.',
    accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  },
  {
    icon: Lock,
    title: 'HTTP Security Headers',
    desc: 'Verifies HTTPS enforcement, HSTS, Content-Security-Policy, X-Frame-Options, X-Content-Type-Options, and Referrer-Policy.',
    accent: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
  },
  {
    icon: Search,
    title: 'Technical SEO & OpenGraph',
    desc: 'Checks meta descriptions, canonical links, OpenGraph social tags, and semantic H1–H6 hierarchy in milliseconds.',
    accent: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
  },
  {
    icon: ShieldCheck,
    title: 'GDPR & Privacy Readiness',
    desc: 'Detects accessible Privacy Policy links and cookie consent / CMP mechanisms to reduce regulatory compliance risk.',
    accent: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  },
  {
    icon: FileText,
    title: 'White-Label Client Reports',
    desc: 'Export branded HTML & printable PDF audit reports featuring your agency name, brand color, and contact email.',
    accent: 'text-violet-400 bg-violet-500/10 border-violet-500/20',
  },
  {
    icon: Zap,
    title: 'Prioritized Fix Playbooks',
    desc: 'Every finding is ranked Critical, Warning, or Pass with concrete code-level remediation steps for your dev team.',
    accent: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
  },
];

const PRICING_TIERS = [
  {
    id: 'free',
    name: 'Free',
    price: '$0',
    period: '/month',
    tagline: 'For solo freelancers testing client sites.',
    features: [
      '3 live website audits / month',
      '4-pillar scoring (Accessibility, Security, SEO, Privacy)',
      'Actionable issue breakdown & fix playbooks',
      'Sample white-label report preview',
    ],
    cta: 'Start Free',
    popular: false,
  },
  {
    id: 'pro',
    name: 'Pro Agency',
    price: '$49',
    period: '/month',
    tagline: 'Everything growing web agencies need to sell care plans.',
    features: [
      '50 live website audits / month',
      'White-label HTML & PDF client reports',
      'Custom agency name, brand color & email',
      'Up to 50 saved audit reports/mo',
      'Dedicated Pro workspace & license key',
    ],
    cta: 'Upgrade to Pro',
    popular: true,
  },
  {
    id: 'scale',
    name: 'Scale White-Label',
    price: '$149',
    period: '/month',
    tagline: 'Built for high-volume agencies & compliance retainers.',
    features: [
      'Unlimited live website audits',
      'Unlimited monitored client sites',
      'Custom footer domain label & bulk CSV export',
      'Priority founder support',
    ],
    cta: 'Go Scale',
    popular: false,
  },
];

export default function LandingPage({
  onRunScan,
  scanning,
  scanError,
  scanErrorCode,
  onOpenDashboard,
  onCheckout,
  checkoutLoadingPlan,
  currentPlan,
}) {
  const [urlInput, setUrlInput] = useState('https://example.com');
  const [clientSites, setClientSites] = useState(15);
  const [retainerPrice, setRetainerPrice] = useState(199);

  const monthlyRevenue = clientSites * retainerPrice;
  const annualRevenue = monthlyRevenue * 12;
  const hoursSaved = Math.round(clientSites * 2.5);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    await onRunScan(urlInput.trim(), { openDashboardOnSuccess: true });
  };

  return (
    <div className="space-y-24 pb-24">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-800/80 pt-16 pb-20 sm:pt-24 sm:pb-28">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/30 via-slate-950 to-slate-950" />
        <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-semibold text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Built for Web Agencies &amp; Freelance Consultants</span>
          </div>

          <h1 className="mx-auto max-w-4xl text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
            Turn Website Audits Into{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-sky-400 to-emerald-400 bg-clip-text text-transparent">
              Recurring Retainers
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Run instant Accessibility (WCAG), Security Header, Technical SEO &amp; GDPR Privacy audits on any live
            website—and export branded white-label reports your clients happily pay for.
          </p>

          {/* Live Quick-Scan Bar */}
          <form onSubmit={handleSubmit} className="mx-auto mt-10 max-w-2xl">
            <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-2.5 shadow-2xl shadow-indigo-950/50 sm:flex-row sm:items-center">
              <div className="flex flex-1 items-center gap-2.5 px-3">
                <Globe className="h-5 w-5 shrink-0 text-slate-400" />
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="Enter any website URL (e.g. https://stripe.com)"
                  aria-label="Website URL to scan"
                  className="w-full bg-transparent py-2 text-sm text-white placeholder-slate-500 focus:outline-none sm:text-base"
                />
              </div>
              <button
                type="submit"
                disabled={scanning}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {scanning ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Scanning Live...</span>
                  </>
                ) : (
                  <>
                    <span>Run Live Audit</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>

            {scanError && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-300">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{scanError}</span>
                </div>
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

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
              <span>Try a live scan:</span>
              {['https://example.com', 'https://stripe.com', 'https://cloudflare.com'].map((demoUrl) => (
                <button
                  key={demoUrl}
                  type="button"
                  onClick={() => setUrlInput(demoUrl)}
                  className="rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 font-mono text-slate-300 transition hover:border-indigo-500/50 hover:text-white"
                >
                  {demoUrl.replace('https://', '')}
                </button>
              ))}
              <button
                type="button"
                onClick={onOpenDashboard}
                className="ml-2 font-semibold text-indigo-400 hover:text-indigo-300"
              >
                or view sample reports &rarr;
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Features Grid */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Four Critical Audits in One Fast Automated Scan
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-slate-400">
            Stop stitching together 5 different browser extensions. SiteShield Pro inspects live HTTP headers and DOM
            structure in real time.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 transition hover:border-slate-700 hover:bg-slate-900"
              >
                <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${feat.accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-white">{feat.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{feat.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ROI Calculator */}
      <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/40 p-8 sm:p-10">
          <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-lg bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400">
                <Calculator className="h-3.5 w-3.5" />
                <span>Agency ROI Calculator</span>
              </div>
              <h2 className="mt-4 text-2xl font-bold text-white sm:text-3xl">
                Productize Website Care Plans
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                Agencies use monthly white-label compliance &amp; security reports to justify high-margin maintenance
                retainers.
              </p>

              <div className="mt-8 space-y-6">
                <div>
                  <div className="flex justify-between text-sm">
                    <label htmlFor="roi-sites" className="font-medium text-slate-200">
                      Client Sites Managed
                    </label>
                    <span className="font-mono font-bold text-indigo-400">{clientSites} sites</span>
                  </div>
                  <input
                    id="roi-sites"
                    type="range"
                    min="5"
                    max="100"
                    step="1"
                    value={clientSites}
                    onChange={(e) => setClientSites(Number(e.target.value))}
                    className="mt-2 w-full accent-indigo-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-sm">
                    <label htmlFor="roi-retainer" className="font-medium text-slate-200">
                      Monthly Care Plan Price
                    </label>
                    <span className="font-mono font-bold text-emerald-400">${retainerPrice}/mo</span>
                  </div>
                  <input
                    id="roi-retainer"
                    type="range"
                    min="50"
                    max="500"
                    step="10"
                    value={retainerPrice}
                    onChange={(e) => setRetainerPrice(Number(e.target.value))}
                    className="mt-2 w-full accent-emerald-500"
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-5 sm:col-span-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Projected Monthly Recurring Revenue
                </div>
                <div className="mt-2 text-4xl font-extrabold text-emerald-400">
                  ${monthlyRevenue.toLocaleString()}
                  <span className="text-base font-medium text-slate-400">/mo</span>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-5">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Annualized ARR</div>
                <div className="mt-2 text-2xl font-bold text-white">${annualRevenue.toLocaleString()}</div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-5">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Audit Hours Saved</div>
                <div className="mt-2 text-2xl font-bold text-indigo-400">{hoursSaved} hrs/mo</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Tiers */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Simple, Transparent Agency Pricing
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-slate-400">
            One client care-plan retainer pays for SiteShield Pro 4x over.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {PRICING_TIERS.map((tier) => {
            const isCurrent = currentPlan === tier.id;
            const isLoading = checkoutLoadingPlan === tier.id;
            return (
              <div
                key={tier.id}
                className={`relative flex flex-col justify-between rounded-2xl border p-7 ${
                  tier.popular
                    ? 'border-indigo-500 bg-slate-900 shadow-2xl shadow-indigo-950/50'
                    : 'border-slate-800 bg-slate-900/50'
                }`}
              >
                {tier.popular && (
                  <span className="absolute -top-3 right-6 rounded-full bg-indigo-600 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
                    Most Popular
                  </span>
                )}

                <div>
                  <h3 className="text-xl font-bold text-white">{tier.name}</h3>
                  <p className="mt-1.5 text-sm text-slate-400">{tier.tagline}</p>

                  <div className="mt-6 flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold text-white">{tier.price}</span>
                    <span className="text-sm text-slate-400">{tier.period}</span>
                  </div>

                  <ul className="mt-6 space-y-3">
                    {tier.features.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-sm text-slate-300">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={isCurrent || isLoading}
                  onClick={() => {
                    if (tier.id === 'free' && currentPlan !== 'free') {
                      if (!window.confirm('Downgrade your workspace back to the Free plan (3 audits/month)?')) {
                        return;
                      }
                    }
                    onCheckout(tier.id);
                  }}
                  className={`mt-8 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                    isCurrent
                      ? 'cursor-default border border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                      : tier.popular
                        ? 'bg-indigo-600 text-white hover:bg-indigo-500'
                        : 'bg-slate-800 text-white hover:bg-slate-700'
                  }`}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Processing...</span>
                    </>
                  ) : isCurrent ? (
                    'Current Active Plan'
                  ) : (
                    tier.cta
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
