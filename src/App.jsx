import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, KeyRound, Mail, Sparkles, X } from 'lucide-react';
import Navbar from './components/Navbar.jsx';
import LandingPage from './components/LandingPage.jsx';
import Dashboard from './components/Dashboard.jsx';
import BenchmarkPage from './components/BenchmarkPage.jsx';
import SeoToolPage, { SEO_TOOLS } from './components/SeoToolPage.jsx';
import PublicReportPage from './components/PublicReportPage.jsx';
import EmbedWidgetPage from './components/EmbedWidgetPage.jsx';
import FixGuidePage from './components/FixGuidePage.jsx';
import { FIX_GUIDES } from './data/fixGuides.js';
import StatsModal from './components/StatsModal.jsx';

const WORKSPACE_STORAGE_KEY = 'siteshield_workspace_key';
const DEFAULT_DOC_TITLE = 'SiteShield Pro — White-Label Website Audit & Compliance SaaS';

function normalizeRoutePath(pathname) {
  if (!pathname || pathname === '/') return '/';
  const trimmed = pathname.replace(/\/+$/, '');
  if (
    trimmed === '/benchmark' ||
    trimmed === '/dashboard' ||
    trimmed === '/embed' ||
    trimmed.startsWith('/r/') ||
    SEO_TOOLS[trimmed] ||
    FIX_GUIDES[trimmed]
  ) {
    return trimmed;
  }
  return '/';
}

function viewFromPath(path) {
  if (path === '/dashboard') return 'dashboard';
  if (path === '/benchmark') return 'benchmark';
  if (path === '/embed') return 'embed';
  if (path.startsWith('/r/')) return 'publicReport';
  if (SEO_TOOLS[path]) return 'tool';
  if (FIX_GUIDES[path]) return 'fixGuide';
  return 'landing';
}

function extractPublicReportId(path) {
  try {
    return decodeURIComponent(path.slice(3)).split('/')[0];
  } catch {
    return '';
  }
}

function getStoredWorkspaceKey() {
  try {
    return localStorage.getItem(WORKSPACE_STORAGE_KEY) || 'default';
  } catch {
    return 'default';
  }
}

export default function App() {
  const [currentPath, setCurrentPath] = useState(() => normalizeRoutePath(window.location.pathname));
  const [activeView, setActiveView] = useState(() => viewFromPath(normalizeRoutePath(window.location.pathname)));
  const [statsModalOpen, setStatsModalOpen] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('admin') === '1' || window.location.pathname === '/admin';
  });
  const lastTrackedPathRef = useRef(null);
  const [workspaceKey, setWorkspaceKey] = useState(getStoredWorkspaceKey);
  const [sites, setSites] = useState([]);
  const [selectedSiteId, setSelectedSiteId] = useState(null);
  const [settings, setSettings] = useState({
    agencyName: 'Apex Digital Studio',
    brandColor: '#6366f1',
    contactEmail: 'audits@apexdigital.io',
    customDomain: 'reports.apexdigital.io',
    plan: 'free',
  });
  const [usage, setUsage] = useState({ used: 0, limit: 3, month: '' });

  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const [scanErrorCode, setScanErrorCode] = useState('');
  const [checkoutLoadingPlan, setCheckoutLoadingPlan] = useState(null);
  const [checkoutNotice, setCheckoutNotice] = useState(null);
  const [checkoutSuccessBanner, setCheckoutSuccessBanner] = useState(false);

  const [licenseModalOpen, setLicenseModalOpen] = useState(false);
  const [licenseInput, setLicenseInput] = useState('');
  const [licenseLoading, setLicenseLoading] = useState(false);
  const [licenseError, setLicenseError] = useState('');

  const apiFetch = useCallback(
    (url, options = {}) => {
      const headers = {
        ...(options.headers || {}),
        'x-workspace-key': workspaceKey || 'default',
      };
      return fetch(url, { ...options, headers });
    },
    [workspaceKey]
  );

  const loadWorkspaceData = useCallback(async (keyOverride) => {
    const activeKey = keyOverride || workspaceKey || 'default';
    try {
      const headers = { 'x-workspace-key': activeKey };
      const [sitesRes, settingsRes] = await Promise.all([
        fetch('/api/sites', { headers }),
        fetch('/api/settings', { headers }),
      ]);
      if ((sitesRes.status === 401 || settingsRes.status === 401) && activeKey !== 'default') {
        try {
          localStorage.removeItem(WORKSPACE_STORAGE_KEY);
        } catch {
          // Ignore storage error
        }
        setWorkspaceKey('default');
        return;
      }
      if (sitesRes.ok) {
        const data = await sitesRes.json();
        const list = data.sites || [];
        setSites(list);
        setSelectedSiteId(list[0]?.id || null);
        if (data.usage) setUsage(data.usage);
      }
      if (settingsRes.ok) {
        const data = await settingsRes.json();
        if (data.settings) setSettings(data.settings);
        if (data.usage) setUsage(data.usage);
      }
    } catch {
      // Silently ignore initial network hiccup; user can retry via UI
    }
  }, [workspaceKey]);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  useEffect(() => {
    const handlePopState = () => {
      const nextPath = normalizeRoutePath(window.location.pathname);
      setCurrentPath(nextPath);
      setActiveView(viewFromPath(nextPath));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = useCallback((targetPath) => {
    const normalized = normalizeRoutePath(targetPath);
    if (window.location.pathname !== normalized) {
      window.history.pushState({}, '', normalized);
    }
    setScanError('');
    setScanErrorCode('');
    setCurrentPath(normalized);
    setActiveView(viewFromPath(normalized));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSetActiveView = useCallback(
    (view) => {
      if (view === 'dashboard') {
        navigateTo('/dashboard');
      } else if (view === 'benchmark') {
        navigateTo('/benchmark');
      } else {
        navigateTo('/');
      }
    },
    [navigateTo]
  );

  useEffect(() => {
    if (activeView === 'tool' && SEO_TOOLS[currentPath]) {
      document.title = SEO_TOOLS[currentPath].documentTitle;
    } else if (activeView === 'fixGuide' && FIX_GUIDES[currentPath]) {
      document.title = FIX_GUIDES[currentPath].seoTitle;
    } else if (activeView === 'benchmark') {
      document.title = '2026 Web Agency Security & Compliance Benchmark | SiteShield Pro';
    } else if (activeView === 'dashboard') {
      document.title = 'Agency Dashboard | SiteShield Pro';
    } else if (activeView === 'embed') {
      document.title = 'Free Website Audit Widget | SiteShield Pro';
    } else if (activeView !== 'publicReport') {
      document.title = DEFAULT_DOC_TITLE;
    }
  }, [activeView, currentPath]);

  useEffect(() => {
    const pathToTrack = currentPath || '/';
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('admin') === '1' || pathToTrack === '/admin') {
        localStorage.setItem('siteshield_is_admin', '1');
        return;
      }
      if (localStorage.getItem('siteshield_is_admin') === '1') {
        return;
      }
    } catch {
      // Ignore storage errors
    }
    if (lastTrackedPathRef.current === pathToTrack) return;
    lastTrackedPathRef.current = pathToTrack;

    fetch('/api/analytics/pageview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: pathToTrack }),
    }).catch(() => {
      // Ignore analytics network errors
    });
  }, [currentPath]);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('checkout') === 'success') {
        const sessionId = params.get('session_id');
        if (sessionId) {
          fetch(`/api/checkout/session?session_id=${encodeURIComponent(sessionId)}`)
            .then((res) => (res.ok ? res.json() : null))
            .then(async (data) => {
              if (data?.workspaceKey) {
                persistWorkspaceKey(data.workspaceKey);
                if (data.settings) setSettings(data.settings);
                if (data.usage) setUsage(data.usage);
                await loadWorkspaceData(data.workspaceKey);
                setCheckoutNotice({
                  text: `Plan activated! Workspace ${data.workspaceKey} is ready.`,
                  isError: false,
                });
                window.history.replaceState({}, '', '/dashboard');
                setCurrentPath('/dashboard');
                setActiveView('dashboard');
              } else {
                setCheckoutSuccessBanner(true);
              }
            })
            .catch(() => setCheckoutSuccessBanner(true));
        } else {
          setCheckoutSuccessBanner(true);
        }
      }
    } catch {
      // Ignore URL parsing errors
    }
  }, [loadWorkspaceData]);

  useEffect(() => {
    if (!licenseModalOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setLicenseModalOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [licenseModalOpen]);

  const persistWorkspaceKey = (nextKey) => {
    setWorkspaceKey(nextKey);
    try {
      if (nextKey === 'default') {
        localStorage.removeItem(WORKSPACE_STORAGE_KEY);
      } else {
        localStorage.setItem(WORKSPACE_STORAGE_KEY, nextKey);
      }
    } catch {
      // Ignore storage errors
    }
  };

  const handleActivateLicense = async (e) => {
    e.preventDefault();
    const trimmed = licenseInput.trim();
    if (!trimmed) {
      setLicenseError('Please enter your license key (e.g. SS-PRO-XXXX).');
      return;
    }

    setLicenseLoading(true);
    setLicenseError('');
    try {
      const res = await fetch('/api/workspace/activate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-workspace-key': workspaceKey || 'default',
        },
        body: JSON.stringify({ key: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLicenseError(data.error || 'Could not activate license key.');
        return;
      }

      persistWorkspaceKey(data.workspaceKey);
      if (data.settings) setSettings(data.settings);
      if (data.usage) setUsage(data.usage);
      await loadWorkspaceData(data.workspaceKey);

      setLicenseModalOpen(false);
      setLicenseInput('');
      setCheckoutSuccessBanner(false);
      setCheckoutNotice({
        text: `Workspace ${data.workspaceKey} activated (${(data.settings?.plan || 'pro').toUpperCase()} plan).`,
        isError: false,
      });
      handleSetActiveView('dashboard');
    } catch {
      setLicenseError('Network error while activating license key.');
    } finally {
      setLicenseLoading(false);
    }
  };

  const handleSwitchToDefault = async () => {
    persistWorkspaceKey('default');
    await loadWorkspaceData('default');
    setLicenseModalOpen(false);
    setLicenseError('');
    setCheckoutNotice({ text: 'Switched back to the default Free workspace.', isError: false });
  };

  const handleRunScan = async (url, { openDashboardOnSuccess = false } = {}) => {
    setScanning(true);
    setScanError('');
    setScanErrorCode('');
    try {
      const res = await apiFetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.usage) setUsage(data.usage);
        setScanError(data.error || 'Scan failed. Please check the URL and try again.');
        setScanErrorCode(data.code || '');
        return false;
      }

      const { usage: nextUsage, ...report } = data;
      if (nextUsage) setUsage(nextUsage);
      setSites((prev) => [report, ...prev]);
      setSelectedSiteId(report.id);
      if (openDashboardOnSuccess) {
        handleSetActiveView('dashboard');
      }
      return true;
    } catch {
      setScanError('Could not reach the SiteShield Pro scanner API.');
      return false;
    } finally {
      setScanning(false);
    }
  };

  const handleDeleteSite = async (id) => {
    try {
      const res = await apiFetch(`/api/sites/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (res.ok) {
        setSites((prev) => {
          const next = prev.filter((s) => s.id !== id);
          if (selectedSiteId === id) {
            setSelectedSiteId(next[0]?.id || null);
          }
          return next;
        });
      } else {
        setCheckoutNotice({ text: 'Could not delete audit report. Please try again.', isError: true });
      }
    } catch {
      setCheckoutNotice({ text: 'Network error while deleting audit report.', isError: true });
    }
  };

  const handleSaveSettings = async (updated) => {
    const res = await apiFetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: data.error || 'Could not save white-label settings.' };
    }
    if (data.settings) setSettings(data.settings);
    if (data.usage) setUsage(data.usage);
    return { ok: true };
  };

  const handleCheckout = async (plan) => {
    if (plan === 'free') {
      if (workspaceKey !== 'default') {
        await handleSwitchToDefault();
      } else {
        setCheckoutNotice({ text: 'You are already on the Free workspace.', isError: false });
      }
      return;
    }
    setCheckoutLoadingPlan(plan);
    try {
      const res = await apiFetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan, billingCycle: 'monthly' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCheckoutNotice({ text: data.error || 'Checkout is currently unavailable.', isError: true });
        return;
      }
      if (data.mode === 'stripe' && data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }
      if (data.settings) setSettings(data.settings);
      if (data.usage) setUsage(data.usage);
      setCheckoutNotice({ text: data.message || `Switched to ${plan.toUpperCase()} plan.`, isError: false });
    } catch {
      setCheckoutNotice({ text: 'Network error while connecting to checkout.', isError: true });
    } finally {
      setCheckoutLoadingPlan(null);
    }
  };

  if (activeView === 'embed') {
    return <EmbedWidgetPage />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar
        activeView={activeView}
        currentPath={currentPath}
        setActiveView={handleSetActiveView}
        onNavigate={navigateTo}
        settings={settings}
        workspaceKey={workspaceKey}
        onOpenLicenseModal={() => {
          setLicenseError('');
          setLicenseModalOpen(true);
        }}
      />

      {checkoutSuccessBanner && (
        <div className="border-b border-emerald-500/30 bg-emerald-950/50 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
              <div className="text-sm text-emerald-100">
                <strong className="font-semibold text-white">Thank you for upgrading to SiteShield Pro!</strong>{' '}
                Activate your workspace license key to unlock your plan quota and white-label features. Haven&apos;t
                received your key yet? Contact{' '}
                <a
                  href="mailto:siteshield.hq@gmail.com"
                  className="inline-flex items-center gap-1 font-semibold text-emerald-300 underline hover:text-emerald-200"
                >
                  <Mail className="h-3.5 w-3.5" />
                  siteshield.hq@gmail.com
                </a>
                .
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setLicenseError('');
                  setLicenseModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>Activate License Key</span>
              </button>
              <button
                type="button"
                onClick={() => setCheckoutSuccessBanner(false)}
                className="rounded-lg p-1 text-emerald-300 hover:bg-emerald-900/60 hover:text-white"
                aria-label="Dismiss checkout success banner"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {licenseModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="license-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLicenseModalOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <h2 id="license-modal-title" className="text-base font-bold text-white">
                    Activate License Key
                  </h2>
                  <p className="text-xs text-slate-400">
                    Current workspace: <span className="font-mono text-slate-300">{workspaceKey}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLicenseModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                aria-label="Close license modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleActivateLicense} className="mt-5 space-y-4">
              <div>
                <label htmlFor="license-key-input" className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Workspace License Key
                </label>
                <input
                  id="license-key-input"
                  type="text"
                  value={licenseInput}
                  onChange={(e) => setLicenseInput(e.target.value)}
                  placeholder="SS-PRO-XXXXXXXX or SS-SCALE-XXXXXXXX"
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              {licenseError && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                  {licenseError}
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-1">
                {workspaceKey !== 'default' ? (
                  <button
                    type="button"
                    onClick={handleSwitchToDefault}
                    className="text-xs font-medium text-slate-400 hover:text-slate-200"
                  >
                    Switch to Free workspace
                  </button>
                ) : (
                  <span className="text-xs text-slate-500">Need help? siteshield.hq@gmail.com</span>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setLicenseModalOpen(false)}
                    className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={licenseLoading}
                    className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
                  >
                    {licenseLoading ? 'Activating...' : 'Activate Key'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {checkoutNotice && (
        <div
          className={`fixed right-5 bottom-5 z-50 flex max-w-md items-start gap-3 rounded-2xl border bg-slate-900 p-4 shadow-2xl ${
            checkoutNotice.isError ? 'border-rose-500/40' : 'border-emerald-500/40'
          }`}
        >
          {checkoutNotice.isError ? (
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
          )}
          <div className="text-sm text-slate-200">{checkoutNotice.text || checkoutNotice}</div>
          <button
            type="button"
            onClick={() => setCheckoutNotice(null)}
            className="text-slate-400 hover:text-white"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <main>
      {activeView === 'landing' && (
        <LandingPage
          onRunScan={handleRunScan}
          scanning={scanning}
          scanError={scanError}
          scanErrorCode={scanErrorCode}
          onOpenDashboard={() => handleSetActiveView('dashboard')}
          onCheckout={handleCheckout}
          checkoutLoadingPlan={checkoutLoadingPlan}
          currentPlan={settings.plan}
        />
      )}

      {activeView === 'benchmark' && (
        <BenchmarkPage
          onRunScan={handleRunScan}
          scanning={scanning}
          scanError={scanError}
          scanErrorCode={scanErrorCode}
          onCheckout={handleCheckout}
          checkoutLoadingPlan={checkoutLoadingPlan}
          onNavigate={navigateTo}
        />
      )}

      {activeView === 'tool' && (
        <SeoToolPage
          routePath={currentPath}
          onNavigate={navigateTo}
          onRunScan={handleRunScan}
          scanning={scanning}
          scanError={scanError}
          scanErrorCode={scanErrorCode}
          onCheckout={handleCheckout}
          checkoutLoadingPlan={checkoutLoadingPlan}
          currentPlan={settings.plan}
        />
      )}

      {activeView === 'fixGuide' && (
        <FixGuidePage
          routePath={currentPath}
          onNavigate={navigateTo}
          onRunScan={handleRunScan}
          scanning={scanning}
          scanError={scanError}
          scanErrorCode={scanErrorCode}
          onCheckout={handleCheckout}
          checkoutLoadingPlan={checkoutLoadingPlan}
          currentPlan={settings.plan}
        />
      )}

      {activeView === 'publicReport' && (
        <PublicReportPage
          reportId={extractPublicReportId(currentPath)}
          onNavigate={navigateTo}
        />
      )}

      {activeView === 'dashboard' && (
        <Dashboard
          sites={sites}
          selectedSiteId={selectedSiteId}
          onSelectSite={setSelectedSiteId}
          onRunScan={handleRunScan}
          scanning={scanning}
          scanError={scanError}
          scanErrorCode={scanErrorCode}
          onDeleteSite={handleDeleteSite}
          settings={settings}
          usage={usage}
          workspaceKey={workspaceKey}
          onOpenLicenseModal={() => {
            setLicenseError('');
            setLicenseModalOpen(true);
          }}
          onSaveSettings={handleSaveSettings}
          onCheckout={handleCheckout}
          checkoutLoadingPlan={checkoutLoadingPlan}
        />
      )}
      </main>

      <footer className="border-t border-slate-800/80 bg-slate-950/90 py-10">
        <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div>
              <div className="text-sm font-bold text-white">SiteShield Pro</div>
              <p className="mt-1 text-xs text-slate-400">
                White-Label Website Accessibility, Security, Privacy &amp; SEO Audit SaaS
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
              <a
                href="/benchmark"
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo('/benchmark');
                }}
                className="hover:text-white"
              >
                2026 Benchmark
              </a>
              <a
                href="/tools/csp-checker"
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo('/tools/csp-checker');
                }}
                className="hover:text-white"
              >
                CSP Checker
              </a>
              <a
                href="/tools/wcag-checker"
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo('/tools/wcag-checker');
                }}
                className="hover:text-white"
              >
                WCAG Checker
              </a>
              <a
                href="/tools/gdpr-scanner"
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo('/tools/gdpr-scanner');
                }}
                className="hover:text-white"
              >
                GDPR Scanner
              </a>
              <a
                href="/tools/seo-audit"
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo('/tools/seo-audit');
                }}
                className="hover:text-white"
              >
                SEO Audit
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-900 pt-4 text-[11px] text-slate-500">
            <span className="font-semibold text-slate-400">Fix Guides &amp; Alternatives:</span>
            {Object.values(FIX_GUIDES).map((guide) => (
              <a
                key={guide.path}
                href={guide.path}
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo(guide.path);
                }}
                className="hover:text-slate-300"
              >
                {guide.badge}
              </a>
            ))}
          </div>
        </div>
      </footer>

      <StatsModal isOpen={statsModalOpen} onClose={() => setStatsModalOpen(false)} />
    </div>
  );
}
