import { useEffect, useState } from 'react';
import { ArrowRight, ExternalLink, Globe, Loader2, Mail, ShieldCheck } from 'lucide-react';

function scoreColor(score) {
  if (score >= 85) return 'text-emerald-400';
  if (score >= 65) return 'text-amber-400';
  return 'text-rose-400';
}

export default function EmbedWidgetPage() {
  const [widgetId] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('widget') || params.get('key') || 'default';
    } catch {
      return 'default';
    }
  });

  const [widgetConfig, setWidgetConfig] = useState({ agencyName: '', brandColor: '#6366f1', plan: 'free' });
  const [url, setUrl] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/public/widget-config?widget=${encodeURIComponent(widgetId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setWidgetConfig(data);
      })
      .catch(() => {
        // Ignore config fetch error; fall back to defaults
      });
    return () => {
      active = false;
    };
  }, [widgetId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!url.trim() || !leadEmail.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/public/widget-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: url.trim(),
          leadEmail: leadEmail.trim(),
          widgetId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to run audit right now.');
        return;
      }
      setResult(data);
    } catch {
      setError('Network error while running website audit.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-slate-950 p-4 text-slate-100 sm:p-6">
      <div className="mx-auto w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-2xl">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600/20 text-indigo-400">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-white">Free Instant Website Audit</h1>
            <p className="text-xs text-slate-400">
              Accessibility, Security Headers, GDPR &amp; Technical SEO in 3 seconds
            </p>
          </div>
        </div>

        {!result ? (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div>
              <label htmlFor="embed-url" className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Website URL
              </label>
              <div className="mt-1 flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 focus-within:border-indigo-500">
                <Globe className="h-4 w-4 shrink-0 text-slate-500" />
                <input
                  id="embed-url"
                  type="text"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://yourwebsite.com"
                  className="w-full bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="embed-email" className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Work Email
              </label>
              <div className="mt-1 flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 focus-within:border-indigo-500">
                <Mail className="h-4 w-4 shrink-0 text-slate-500" />
                <input
                  id="embed-email"
                  type="email"
                  required
                  value={leadEmail}
                  onChange={(e) => setLeadEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Auditing Website...</span>
                </>
              ) : (
                <>
                  <span>Get My Free Score</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </form>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/80 p-4">
              <div>
                <div className="text-xs text-slate-400">{result.hostname}</div>
                <div className="mt-0.5 text-xs text-slate-500">
                  {result.counts?.critical ?? 0} critical · {result.counts?.warning ?? 0} warnings
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Overall</div>
                <div className={`text-3xl font-extrabold ${scoreColor(result.score)}`}>
                  {result.score}
                  <span className="text-xs font-normal text-slate-500">/100</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
              <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5 text-center">
                <div className="text-[10px] text-slate-400">A11y</div>
                <div className={`mt-0.5 font-bold ${scoreColor(result.scores?.accessibility ?? 0)}`}>
                  {result.scores?.accessibility ?? 0}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5 text-center">
                <div className="text-[10px] text-slate-400">Security</div>
                <div className={`mt-0.5 font-bold ${scoreColor(result.scores?.security ?? 0)}`}>
                  {result.scores?.security ?? 0}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5 text-center">
                <div className="text-[10px] text-slate-400">SEO</div>
                <div className={`mt-0.5 font-bold ${scoreColor(result.scores?.seo ?? 0)}`}>
                  {result.scores?.seo ?? 0}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5 text-center">
                <div className="text-[10px] text-slate-400">Privacy</div>
                <div className={`mt-0.5 font-bold ${scoreColor(result.scores?.privacy ?? 0)}`}>
                  {result.scores?.privacy ?? 0}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <a
                href={`/r/${encodeURIComponent(result.publicId)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
              >
                <span>View Full Audit Report</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  setUrl('');
                }}
                className="rounded-xl border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
              >
                Scan Another
              </button>
            </div>
          </div>
        )}
      </div>

      {(result?.plan || widgetConfig.plan) !== 'scale' && (
        <div className="mt-3 text-center text-[11px] text-slate-500">
          Powered by{' '}
          <a
            href="https://siteshield-pro.onrender.com"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-indigo-400 hover:text-indigo-300"
          >
            SiteShield Pro
          </a>
        </div>
      )}
    </div>
  );
}
