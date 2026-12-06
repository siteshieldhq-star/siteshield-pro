import { useCallback, useEffect, useRef, useState } from 'react';
import { BarChart3, Eye, Globe, Loader2, RefreshCw, ShieldCheck, Users, X, Zap } from 'lucide-react';

export default function StatsModal({ isOpen, onClose }) {
  const [adminKey, setAdminKey] = useState(() => {
    try {
      return sessionStorage.getItem('siteshield_admin_key') || '';
    } catch {
      return '';
    }
  });
  const [keyInput, setKeyInput] = useState('');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const lastFetchedOpenRef = useRef(false);

  const fetchAnalytics = useCallback(async (overrideKey) => {
    const activeAdminKey = (overrideKey ?? adminKey).trim();
    if (!activeAdminKey) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/analytics', {
        headers: { 'x-admin-key': activeAdminKey },
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Access denied');
      }
      const data = await res.json();
      setStats(data);
      setAdminKey(activeAdminKey);
      try {
        sessionStorage.setItem('siteshield_admin_key', activeAdminKey);
        localStorage.setItem('siteshield_is_admin', '1');
      } catch {
        // ignore storage errors
      }
    } catch (err) {
      setStats(null);
      setError(err?.message || 'Unable to load traffic analytics.');
    } finally {
      setLoading(false);
    }
  }, [adminKey]);

  useEffect(() => {
    if (isOpen && adminKey && !lastFetchedOpenRef.current) {
      lastFetchedOpenRef.current = true;
      fetchAnalytics(adminKey);
    }
    if (!isOpen) {
      lastFetchedOpenRef.current = false;
    }
  }, [isOpen, adminKey, fetchAnalytics]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const last14 = stats?.last14Days || [];
  const maxViews = Math.max(1, ...last14.map((d) => Math.max(d.views || 0, d.scans || 0)));
  const topPaths = stats?.topPaths || [];
  const maxPathViews = Math.max(1, ...topPaths.map((p) => p.views || 0));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="traffic-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <h2 id="traffic-modal-title" className="text-lg font-bold text-white">
                Traffic &amp; Growth Stats
              </h2>
              <p className="text-xs text-slate-400">
                Privacy-friendly built-in analytics · SHA-256 visitor hashing · No cookies or PII
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fetchAnalytics(adminKey)}
              disabled={loading || !adminKey}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-700 hover:text-white disabled:opacity-50"
              title="Refresh analytics"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label="Close traffic stats modal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {loading && !stats ? (
          <div className="flex items-center justify-center py-16 text-sm text-slate-400">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-indigo-400" />
            Loading analytics...
          </div>
        ) : !stats ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchAnalytics(keyInput);
            }}
            className="mt-5 space-y-4"
          >
            <p className="text-sm text-slate-300">
              Enter your private <code className="rounded bg-slate-800 px-1.5 py-0.5 text-indigo-300">ADMIN_KEY</code>{' '}
              to view internal traffic and audit stats.
            </p>
            <input
              type="password"
              aria-label="Admin Key"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="Admin Key"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              autoFocus
            />
            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
                {error}
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={!keyInput.trim() || loading}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                Unlock Stats
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-5 space-y-6">
            {/* KPI Grid */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                <div className="flex items-center justify-between text-xs font-medium text-slate-400">
                  <span>Total Page Views</span>
                  <Eye className="h-4 w-4 text-indigo-400" />
                </div>
                <div className="mt-2 text-2xl font-extrabold text-white">
                  {(stats?.totalPageViews ?? 0).toLocaleString()}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                <div className="flex items-center justify-between text-xs font-medium text-slate-400">
                  <span>Unique Visitors</span>
                  <Users className="h-4 w-4 text-emerald-400" />
                </div>
                <div className="mt-2 text-2xl font-extrabold text-emerald-400">
                  {(stats?.uniqueVisitors ?? 0).toLocaleString()}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                <div className="flex items-center justify-between text-xs font-medium text-slate-400">
                  <span>Total Audits Run</span>
                  <ShieldCheck className="h-4 w-4 text-sky-400" />
                </div>
                <div className="mt-2 text-2xl font-extrabold text-sky-400">
                  {(stats?.totalScans ?? 0).toLocaleString()}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                <div className="flex items-center justify-between text-xs font-medium text-slate-400">
                  <span>Today&apos;s Activity</span>
                  <Zap className="h-4 w-4 text-amber-400" />
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-extrabold text-white">
                    {stats?.today?.views ?? 0}
                  </span>
                  <span className="text-xs text-slate-400">views</span>
                  <span className="text-slate-600">/</span>
                  <span className="text-lg font-bold text-emerald-400">
                    {stats?.today?.scans ?? 0}
                  </span>
                  <span className="text-xs text-slate-400">scans</span>
                </div>
              </div>
            </div>

            {/* 14-Day Bar Chart */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-white">Last 14 Days</h3>
                  <p className="text-xs text-slate-400">Daily page views and live website audits</p>
                </div>
                <div className="flex items-center gap-4 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-indigo-500" />
                    Views
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                    Scans
                  </span>
                </div>
              </div>

              <div className="grid h-40 grid-cols-14 items-end gap-1.5 pt-2">
                {last14.map((day) => {
                  const viewPct = Math.max(day.views > 0 ? 8 : 2, Math.round((day.views / maxViews) * 100));
                  const scanPct = Math.max(day.scans > 0 ? 8 : 0, Math.round((day.scans / maxViews) * 100));
                  const shortDate = day.date.slice(5);
                  return (
                    <div
                      key={day.date}
                      className="group relative flex h-full flex-col items-center justify-end"
                      title={`${day.date}: ${day.views} views, ${day.scans} scans`}
                    >
                      <div className="flex h-full w-full items-end justify-center gap-0.5">
                        <div
                          className="w-1/2 rounded-t bg-indigo-500/85 transition-all group-hover:bg-indigo-400"
                          style={{ height: `${viewPct}%` }}
                        />
                        {scanPct > 0 && (
                          <div
                            className="w-1/2 rounded-t bg-emerald-500/85 transition-all group-hover:bg-emerald-400"
                            style={{ height: `${scanPct}%` }}
                          />
                        )}
                      </div>
                      <span className="mt-1.5 text-[9px] font-mono text-slate-500">{shortDate}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Top Paths */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="mb-3 flex items-center gap-2">
                <Globe className="h-4 w-4 text-indigo-400" />
                <h3 className="text-sm font-semibold text-white">Top Pages</h3>
              </div>

              {topPaths.length === 0 ? (
                <p className="text-xs text-slate-400">No page views recorded yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {topPaths.map((item) => {
                    const widthPct = Math.max(6, Math.round((item.views / maxPathViews) * 100));
                    return (
                      <div key={item.path} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono text-slate-200">{item.path}</span>
                          <span className="font-semibold text-slate-400">{item.views.toLocaleString()} views</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                          <div className="h-full rounded-full bg-indigo-500" style={{ width: `${widthPct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
