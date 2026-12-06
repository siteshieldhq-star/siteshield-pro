import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  FileText,
  Globe,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { FIX_GUIDES } from '../data/fixGuides.js';

export default function FixGuidePage({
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
  const guide = FIX_GUIDES[routePath] || Object.values(FIX_GUIDES)[0];
  const [urlInput, setUrlInput] = useState('');
  const [copiedIdx, setCopiedIdx] = useState(null);

  useEffect(() => {
    setUrlInput('');
    setCopiedIdx(null);
  }, [routePath]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!urlInput.trim() || scanning) return;
    await onRunScan(urlInput.trim(), { openDashboardOnSuccess: true });
  };

  const handleCopy = async (code, idx) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const relatedGuides = Object.values(FIX_GUIDES)
    .filter((g) => g.path !== guide.path)
    .slice(0, 4);

  return (
    <div className="space-y-14 pb-16 pt-10">
      {/* Hero + Live Scan Bar */}
      <section className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>{guide.badge}</span>
        </div>

        <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
          {guide.title}
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-400">
          {guide.subtitle}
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
              placeholder={guide.placeholder}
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
                <span>{guide.ctaLabel}</span>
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
          {guide.checklist.map((item) => (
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

      {/* Code Snippets (for /fix/*) */}
      {Array.isArray(guide.snippets) && guide.snippets.length > 0 && (
        <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-center gap-2.5">
            <Code2 className="h-5 w-5 text-indigo-400" />
            <h2 className="text-xl font-bold text-white">Copy-Paste Implementation</h2>
          </div>

          <div className="space-y-5">
            {guide.snippets.map((snippet, idx) => (
              <div
                key={snippet.title}
                className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950/60 px-5 py-3">
                  <div>
                    <h3 className="text-sm font-bold text-white">{snippet.title}</h3>
                    <p className="mt-0.5 text-xs text-slate-400">{snippet.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(snippet.code, idx)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                  >
                    {copiedIdx === idx ? (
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
      )}

      {/* Comparison Table (for /alternatives/*) */}
      {Array.isArray(guide.comparisonRows) && guide.comparisonRows.length > 0 && (
        <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-5 text-xl font-bold text-white">Feature &amp; Pricing Comparison</h2>
          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 bg-slate-950/70 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Capability</th>
                  <th className="px-5 py-3.5 text-emerald-400">SiteShield Pro</th>
                  <th className="px-5 py-3.5">Legacy Tool</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-xs sm:text-sm">
                {guide.comparisonRows.map((row) => (
                  <tr key={row.feature} className="hover:bg-slate-800/30">
                    <td className="px-5 py-3.5 font-medium text-slate-200">{row.feature}</td>
                    <td className="px-5 py-3.5 font-semibold text-emerald-400">{row.siteshield}</td>
                    <td className="px-5 py-3.5 text-slate-400">{row.competitor}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Pro White-Label CTA */}
      <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-indigo-950/70 via-slate-900 to-slate-900 p-8 sm:flex-row sm:items-center">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Agency White-Label Reports</span>
            </div>
            <h2 className="mt-3 text-2xl font-bold text-white">
              Send Branded Audit Reports That Close Retainers ($49/mo)
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Unlock 50 monthly audits, custom agency branding, shareable client links, and the embeddable lead
              capture widget.
            </p>
          </div>
          <button
            type="button"
            disabled={currentPlan === 'pro' || checkoutLoadingPlan === 'pro'}
            onClick={() => onCheckout('pro')}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 disabled:opacity-60"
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
      </section>

      {/* Related Guides */}
      <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-400">
          More Agency Fix Guides &amp; Comparisons
        </h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {relatedGuides.map((item) => (
            <button
              key={item.path}
              type="button"
              onClick={() => onNavigate(item.path)}
              className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-left transition hover:border-indigo-500/50 hover:bg-slate-900"
            >
              <div className="text-[11px] font-semibold text-indigo-400">{item.badge}</div>
              <div className="mt-1 text-xs font-bold text-white">{item.title}</div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
