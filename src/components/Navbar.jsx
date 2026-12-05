import { ShieldCheck, LayoutDashboard, Sparkles, ArrowRight, KeyRound, BarChart3, Award } from 'lucide-react';

export default function Navbar({
  activeView,
  currentPath,
  setActiveView,
  onNavigate,
  settings,
  workspaceKey,
  onOpenLicenseModal,
  onOpenStatsModal,
}) {
  const planLabel = (settings?.plan || 'free').toUpperCase();
  const hasLicense = workspaceKey && workspaceKey !== 'default';
  const isBenchmark = currentPath === '/benchmark';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3.5 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => (onNavigate ? onNavigate('/') : setActiveView('landing'))}
          className="flex items-center gap-2.5 text-left transition hover:opacity-90"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-emerald-500 shadow-lg shadow-indigo-500/20">
            <ShieldCheck className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-white">SiteShield Pro</span>
              <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
                {planLabel}
              </span>
            </div>
            <p className="hidden text-[11px] text-slate-400 sm:block">
              White-Label Accessibility, Security &amp; SEO Audits
            </p>
          </div>
        </button>

        <nav className="flex items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={onOpenStatsModal}
            className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
            title="Traffic & Growth Analytics"
          >
            <BarChart3 className="h-3.5 w-3.5 text-emerald-400" />
            <span className="hidden lg:inline">Traffic</span>
          </button>

          <button
            type="button"
            onClick={() => (onNavigate ? onNavigate('/benchmark') : setActiveView('benchmark'))}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium transition sm:text-sm ${
              isBenchmark
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
            }`}
          >
            <Award className="h-4 w-4 text-amber-400" />
            <span className="hidden md:inline">2026 Benchmark</span>
          </button>

          <button
            type="button"
            onClick={onOpenLicenseModal}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition sm:px-3 sm:text-sm ${
              hasLicense
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
            title={hasLicense ? `Active workspace: ${workspaceKey}` : 'Enter license key'}
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{hasLicense ? 'License Active' : 'License Key'}</span>
          </button>

          <button
            type="button"
            onClick={() => (onNavigate ? onNavigate('/') : setActiveView('landing'))}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium transition ${
              activeView === 'landing' && !isBenchmark && !currentPath?.startsWith('/tools/')
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
            }`}
          >
            <Sparkles className="h-4 w-4 text-indigo-400" />
            <span className="hidden lg:inline">Overview &amp; Pricing</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('dashboard')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition sm:px-3.5 sm:text-sm ${
              activeView === 'dashboard'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25'
                : 'bg-slate-900 text-slate-200 ring-1 ring-slate-700 hover:bg-slate-800'
            }`}
          >
            <LayoutDashboard className="h-4 w-4" />
            <span>Agency Dashboard</span>
            {activeView !== 'dashboard' && <ArrowRight className="hidden h-3.5 w-3.5 sm:inline" />}
          </button>
        </nav>
      </div>
    </header>
  );
}
