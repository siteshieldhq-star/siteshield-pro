import { useState } from 'react';
import {
  Accessibility,
  AlertTriangle,
  ArrowRight,
  Award,
  BarChart3,
  Globe,
  Loader2,
  Lock,
  Search,
  Shield,
  Sparkles,
} from 'lucide-react';

const BENCHMARK_FINDINGS = [
  {
    label: 'Missing Content-Security-Policy (CSP)',
    percentage: 93,
    severity: 'Critical Security Gap',
    barColor: 'bg-rose-500',
    textColor: 'text-rose-400',
    detail:
      '30 of 32 audited web agency sites ship without any CSP header, leaving marketing & client portals exposed to third-party script injection.',
    toolPath: '/tools/csp-checker',
    toolLabel: 'Get CSP Fix Snippets',
  },
  {
    label: 'Missing HSTS or X-Frame-Options',
    percentage: 55,
    severity: 'High Security Risk',
    barColor: 'bg-amber-500',
    textColor: 'text-amber-400',
    detail:
      'Over half of agency domains lack Strict-Transport-Security preload or clickjacking protection headers.',
    toolPath: '/tools/csp-checker',
    toolLabel: 'Check Security Headers',
  },
  {
    label: 'Missing Form Labels or Image Alt Attributes',
    percentage: 25,
    severity: 'WCAG 2.2 AA Blocker',
    barColor: 'bg-indigo-500',
    textColor: 'text-indigo-400',
    detail:
      '1 in 4 agency homepages have unlabeled lead-gen inputs or unlabelled hero/portfolio images.',
    toolPath: '/tools/wcag-checker',
    toolLabel: 'Run WCAG Check',
  },
];

const PILLAR_MEDIANS = [
  { name: 'Technical SEO', median: 88, icon: Search, color: 'text-emerald-400', bar: 'bg-emerald-500' },
  { name: 'Accessibility', median: 81, icon: Accessibility, color: 'text-indigo-400', bar: 'bg-indigo-500' },
  { name: 'Privacy & GDPR', median: 74, icon: Lock, color: 'text-sky-400', bar: 'bg-sky-500' },
  { name: 'Security Headers', median: 62, icon: Shield, color: 'text-rose-400', bar: 'bg-rose-500' },
];

export default function BenchmarkPage({
  onRunScan,
  scanning,
  scanError,
  scanErrorCode,
  onCheckout,
  checkoutLoadingPlan,
  onNavigate,
}) {
  const [urlInput, setUrlInput] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!urlInput.trim() || scanning) return;
    await onRunScan(urlInput.trim(), { openDashboardOnSuccess: true });
  };

  return (
    <div className="space-y-14 pb-16 pt-10">
      {/* Header */}
      <section className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-300">
          <BarChart3 className="h-3.5 w-3.5" />
          <span>2026 Live Dataset · 32 Web Agencies Audited</span>
        </div>

        <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
          2026 Web Agency Security &amp; Compliance Benchmark
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-400">
          We scanned 32 active digital &amp; Webflow/WordPress agencies across Accessibility, Security Headers,
          Privacy/GDPR, and Technical SEO. Even top design studios leave critical gaps on their own homepages.
        </p>

        {/* Key Metric Cards */}
        <div className="mt-10 grid gap-4 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 text-left">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Median Score</div>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="text-3xl font-extrabold text-amber-400">77</span>
              <span className="text-xs text-slate-500">/100</span>
            </div>
            <p className="mt-1 text-xs text-slate-400">Across 32 live agencies</p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 text-left">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Missing CSP</div>
            <div className="mt-2 text-3xl font-extrabold text-rose-400">93%</div>
            <p className="mt-1 text-xs text-slate-400">No Content-Security-Policy</p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 text-left">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Missing HSTS / XFO</div>
            <div className="mt-2 text-3xl font-extrabold text-amber-400">55%</div>
            <p className="mt-1 text-xs text-slate-400">Transport &amp; frame gaps</p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 text-left">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">A11y Markup Gaps</div>
            <div className="mt-2 text-3xl font-extrabold text-indigo-400">25%</div>
            <p className="mt-1 text-xs text-slate-400">Missing labels or alt tags</p>
          </div>
        </div>
      </section>

      {/* Interactive Benchmark Test */}
      <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-indigo-950/60 via-slate-900 to-slate-900 p-7 text-center shadow-xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-300">
            <Award className="h-3.5 w-3.5" />
            <span>Beat the 77/100 Agency Median</span>
          </div>
          <h2 className="mt-3 text-2xl font-bold text-white">Test Your Agency Against the Benchmark</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-300">
            Enter your agency or client domain below. Score 90+ to unlock the embeddable{' '}
            <strong className="text-emerald-300">SiteShield 90+ Verified</strong> badge.
          </p>

          <form
            onSubmit={handleSubmit}
            className="mx-auto mt-6 flex max-w-2xl flex-col gap-3 rounded-2xl border border-slate-700 bg-slate-950/90 p-2 sm:flex-row sm:items-center"
          >
            <div className="flex flex-1 items-center gap-2.5 px-3">
              <Globe className="h-5 w-5 shrink-0 text-slate-500" />
              <input
                type="text"
                aria-label="Agency website URL to benchmark"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://your-agency.com"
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
                  <span>Benchmarking...</span>
                </>
              ) : (
                <>
                  <span>Compare My Score</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {scanError && (
            <div className="mx-auto mt-3 flex max-w-2xl flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-left text-xs text-rose-300">
              <span>{scanError}</span>
              {scanErrorCode === 'PLAN_LIMIT_REACHED' && onCheckout && (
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
        </div>
      </section>

      {/* Visual Breakdown Bars */}
      <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-400" />
              <h2 className="text-xl font-bold text-white">Most Common Agency Failures</h2>
            </div>

            <div className="space-y-4">
              {BENCHMARK_FINDINGS.map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white">{item.label}</span>
                    <span className={`text-lg font-extrabold ${item.textColor}`}>{item.percentage}%</span>
                  </div>
                  <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full ${item.barColor}`}
                      style={{ width: `${item.percentage}%` }}
                    />
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-slate-400">{item.detail}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-300">
                      {item.severity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate(item.toolPath)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-400 hover:text-indigo-300"
                    >
                      <span>{item.toolLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 4-Pillar Medians */}
          <div className="space-y-4 lg:col-span-5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-400" />
              <h2 className="text-xl font-bold text-white">4-Pillar Median Scores</h2>
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
              {PILLAR_MEDIANS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div key={pillar.name} className="space-y-1.5 border-b border-slate-800/80 pb-3 last:border-0 last:pb-0">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-2 font-semibold text-slate-200">
                        <Icon className={`h-4 w-4 ${pillar.color}`} />
                        {pillar.name}
                      </span>
                      <span className={`font-mono font-bold ${pillar.color}`}>{pillar.median}/100</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div className={`h-full rounded-full ${pillar.bar}`} style={{ width: `${pillar.median}%` }} />
                    </div>
                  </div>
                );
              })}

              <div className="pt-2 text-xs leading-relaxed text-slate-400">
                Agencies lose the most points on <strong className="text-slate-200">Security Headers (62/100)</strong>{' '}
                because CMS platforms like Webflow and WordPress do not configure CSP or HSTS by default.
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
