import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import Navbar from './components/Navbar.jsx';
import LandingPage from './components/LandingPage.jsx';
import Dashboard from './components/Dashboard.jsx';

export default function App() {
  const [activeView, setActiveView] = useState('landing');
  const [sites, setSites] = useState([]);
  const [selectedSiteId, setSelectedSiteId] = useState(null);
  const [settings, setSettings] = useState({
    agencyName: 'Apex Digital Studio',
    brandColor: '#6366f1',
    contactEmail: 'audits@apexdigital.io',
    customDomain: 'reports.apexdigital.io',
    plan: 'pro',
  });

  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const [checkoutLoadingPlan, setCheckoutLoadingPlan] = useState(null);
  const [checkoutNotice, setCheckoutNotice] = useState(null);

  const loadInitialData = useCallback(async () => {
    try {
      const [sitesRes, settingsRes] = await Promise.all([fetch('/api/sites'), fetch('/api/settings')]);
      if (sitesRes.ok) {
        const data = await sitesRes.json();
        const list = data.sites || [];
        setSites(list);
        if (list.length > 0) {
          setSelectedSiteId((prev) => prev || list[0].id);
        }
      }
      if (settingsRes.ok) {
        const data = await settingsRes.json();
        if (data.settings) setSettings(data.settings);
      }
    } catch {
      // Silently ignore initial network hiccup; user can retry via UI
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const handleRunScan = async (url, { openDashboardOnSuccess = false } = {}) => {
    setScanning(true);
    setScanError('');
    try {
      const res = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (!res.ok) {
        setScanError(data.error || 'Scan failed. Please check the URL and try again.');
        return false;
      }

      setSites((prev) => [data, ...prev]);
      setSelectedSiteId(data.id);
      if (openDashboardOnSuccess) {
        setActiveView('dashboard');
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
      const res = await fetch(`/api/sites/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (res.ok) {
        setSites((prev) => {
          const next = prev.filter((s) => s.id !== id);
          if (selectedSiteId === id) {
            setSelectedSiteId(next[0]?.id || null);
          }
          return next;
        });
      }
    } catch {
      // Ignore delete error
    }
  };

  const handleSaveSettings = async (updated) => {
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.settings) setSettings(data.settings);
    }
  };

  const handleCheckout = async (plan) => {
    setCheckoutLoadingPlan(plan);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan, billingCycle: 'monthly' }),
      });
      const data = await res.json();
      if (data.mode === 'stripe' && data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }
      if (data.settings) setSettings(data.settings);
      setCheckoutNotice(data.message || `Switched to ${plan.toUpperCase()} plan.`);
    } finally {
      setCheckoutLoadingPlan(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar activeView={activeView} setActiveView={setActiveView} settings={settings} />

      {checkoutNotice && (
        <div className="fixed right-5 bottom-5 z-50 flex max-w-md items-start gap-3 rounded-2xl border border-emerald-500/40 bg-slate-900 p-4 shadow-2xl">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
          <div className="text-sm text-slate-200">{checkoutNotice}</div>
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

      {activeView === 'landing' ? (
        <LandingPage
          onRunScan={handleRunScan}
          scanning={scanning}
          scanError={scanError}
          onOpenDashboard={() => setActiveView('dashboard')}
          onCheckout={handleCheckout}
          checkoutLoadingPlan={checkoutLoadingPlan}
          currentPlan={settings.plan}
        />
      ) : (
        <Dashboard
          sites={sites}
          selectedSiteId={selectedSiteId}
          onSelectSite={setSelectedSiteId}
          onRunScan={handleRunScan}
          scanning={scanning}
          scanError={scanError}
          onDeleteSite={handleDeleteSite}
          settings={settings}
          onSaveSettings={handleSaveSettings}
          onCheckout={handleCheckout}
          checkoutLoadingPlan={checkoutLoadingPlan}
        />
      )}
    </div>
  );
}
