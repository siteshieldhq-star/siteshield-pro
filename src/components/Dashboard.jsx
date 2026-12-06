import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Globe,
  Loader2,
  Trash2,
  Download,
  Printer,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Shield,
  Accessibility,
  Search,
  Lock,
  Settings,
  LayoutList,
  ExternalLink,
  Clock,
  Save,
  Sparkles,
  FileSpreadsheet,
  KeyRound,
  Award,
  Copy,
  Check,
  Share2,
  Users,
  Code2,
} from 'lucide-react';
import { downloadWhiteLabelReport, printWhiteLabelReport } from '../utils/reportHtml.js';

function escapeCsvCell(value) {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadSitesCsv(sites) {
  const headers = [
    'Hostname',
    'URL',
    'Page Title',
    'Scanned At',
    'HTTP Status',
    'Response Time (ms)',
    'HTTPS',
    'Overall Score',
    'Accessibility Score',
    'Security Score',
    'SEO Score',
    'Privacy Score',
    'Critical Issues',
    'Warnings',
    'Passed Checks',
  ];

  const rows = (sites || []).map((site) => [
    site.hostname,
    site.url,
    site.pageTitle || '',
    site.scannedAt,
    site.httpStatus,
    site.responseTimeMs,
    site.isHttps ? 'Yes' : 'No',
    site.overallScore,
    site.scores?.accessibility ?? 0,
    site.scores?.security ?? 0,
    site.scores?.seo ?? 0,
    site.scores?.privacy ?? 0,
    site.counts?.critical ?? 0,
    site.counts?.warning ?? 0,
    site.counts?.pass ?? 0,
  ]);

  const csvContent = [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `siteshield-audits-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function scoreTone(score) {
  if (score >= 85) return { text: 'text-emerald-400', ring: 'border-emerald-500/40 bg-emerald-500/10', bar: 'bg-emerald-500' };
  if (score >= 65) return { text: 'text-amber-400', ring: 'border-amber-500/40 bg-amber-500/10', bar: 'bg-amber-500' };
  return { text: 'text-rose-400', ring: 'border-rose-500/40 bg-rose-500/10', bar: 'bg-rose-500' };
}

function ScoreGauge({ label, score, icon: Icon }) {
  const tone = scoreTone(score);
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
      <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
        <span>{label}</span>
        <Icon className="h-4 w-4 text-slate-500" />
      </div>
      <div className="mt-3 flex items-baseline gap-1.5">
        <span className={`text-3xl font-extrabold ${tone.text}`}>{score}</span>
        <span className="text-xs text-slate-500">/100</span>
      </div>
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
        <div className={`h-full rounded-full transition-all ${tone.bar}`} style={{ width: `${score}%` }} />
      </div>
    </div>
  );
}

const BRAND_PRESETS = ['#6366f1', '#10b981', '#0ea5e9', '#8b5cf6', '#f43f5e', '#f59e0b'];

export default function Dashboard({
  sites,
  selectedSiteId,
  onSelectSite,
  onRunScan,
  scanning,
  scanError,
  scanErrorCode,
  onDeleteSite,
  settings,
  usage,
  workspaceKey,
  onOpenLicenseModal,
  onSaveSettings,
  onCheckout,
  checkoutLoadingPlan,
}) {
  const [tab, setTab] = useState('reports');
  const [urlInput, setUrlInput] = useState('');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [badgeCopied, setBadgeCopied] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [widgetCopied, setWidgetCopied] = useState(false);
  const [leads, setLeads] = useState([]);
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [leadsError, setLeadsError] = useState('');

  const [formSettings, setFormSettings] = useState(settings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState('');
  const [settingsErrorMsg, setSettingsErrorMsg] = useState('');
  const settingsTimerRef = useRef(null);

  const isFreePlan = (settings?.plan || 'free') === 'free';
  const isScalePlan = settings?.plan === 'scale';
  const publicWidgetId = settings?.widgetId || 'default';
  const siteOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://siteshield-pro.onrender.com';

  useEffect(() => {
    setFormSettings(settings);
  }, [settings]);

  useEffect(() => {
    if (tab !== 'leads') return;
    let active = true;
    setLeadsLoading(true);
    setLeadsError('');
    fetch('/api/leads', {
      headers: { 'x-workspace-key': workspaceKey || 'default' },
    })
      .then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || 'Unable to load captured leads.');
        }
        return res.json();
      })
      .then((data) => {
        if (active) setLeads(Array.isArray(data.leads) ? data.leads : []);
      })
      .catch((err) => {
        if (active) {
          setLeads([]);
          setLeadsError(err?.message || 'Unable to load captured leads.');
        }
      })
      .finally(() => {
        if (active) setLeadsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tab, workspaceKey]);

  useEffect(() => {
    return () => {
      if (settingsTimerRef.current) clearTimeout(settingsTimerRef.current);
    };
  }, []);

  const activeReport = useMemo(() => {
    if (!sites.length) return null;
    return sites.find((s) => s.id === selectedSiteId) || sites[0];
  }, [sites, selectedSiteId]);

  const filteredIssues = useMemo(() => {
    if (!activeReport?.issues) return [];
    return activeReport.issues.filter((issue) => {
      if (severityFilter !== 'all' && issue.severity !== severityFilter) return false;
      if (categoryFilter !== 'all' && issue.category !== categoryFilter) return false;
      return true;
    });
  }, [activeReport, severityFilter, categoryFilter]);

  const handleScanSubmit = async (e) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    const ok = await onRunScan(urlInput.trim());
    if (ok) {
      setUrlInput('');
      setTab('reports');
    }
  };

  const handleSettingsSubmit = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsSavedMsg('');
    setSettingsErrorMsg('');
    try {
      const result = await onSaveSettings(formSettings);
      if (result && !result.ok) {
        setSettingsErrorMsg(result.error || 'Could not save settings.');
        return;
      }
      setSettingsSavedMsg('White-label settings saved.');
      if (settingsTimerRef.current) clearTimeout(settingsTimerRef.current);
      settingsTimerRef.current = setTimeout(() => setSettingsSavedMsg(''), 3000);
    } catch (err) {
      setSettingsErrorMsg(err?.message || 'Network error while saving settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Bar: Scanner + Tab Switcher */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 lg:flex-row lg:items-center lg:justify-between">
        <form onSubmit={handleScanSubmit} className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="flex flex-1 items-center gap-2.5 rounded-xl border border-slate-700/80 bg-slate-950 px-3.5 py-2.5 focus-within:border-indigo-500">
            <Globe className="h-4 w-4 shrink-0 text-slate-400" />
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Audit any live URL (e.g. https://vercel.com)"
              aria-label="Website URL to audit"
              className="w-full bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={scanning}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
          >
            {scanning ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Scanning...</span>
              </>
            ) : (
              <span>Scan Website</span>
            )}
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 border-t border-slate-800 pt-3 lg:border-t-0 lg:pt-0">
          <div
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-300"
            title={`Monthly audit quota (${usage?.month || 'current month'})`}
          >
            <span className="text-slate-400">Quota:</span>
            {usage?.limit === null || settings?.plan === 'scale' ? (
              <span className="text-emerald-400">Unlimited</span>
            ) : (
              <span className={usage?.used >= (usage?.limit ?? 3) ? 'text-rose-400' : 'text-indigo-300'}>
                {usage?.used ?? 0} / {usage?.limit ?? 3} used
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setTab('reports')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
              tab === 'reports' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <LayoutList className="h-4 w-4" />
            <span>Audits ({sites.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('leads')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
              tab === 'leads' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="h-4 w-4 text-emerald-400" />
            <span>Lead Widget</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('settings')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
              tab === 'settings' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Settings className="h-4 w-4" />
            <span>White-Label Settings</span>
          </button>
        </div>
      </div>

      {scanError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          <div className="flex items-center gap-2.5">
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

      {tab === 'leads' ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <Code2 className="h-5 w-5 text-indigo-400" />
                  <h1 className="text-xl font-bold text-white">Embeddable Agency Lead-Gen Widget</h1>
                </div>
                <p className="mt-1 text-sm text-slate-400">
                  Paste this snippet on your agency homepage or landing page to capture warm client audit leads.
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const embedCode = `<div id="siteshield-audit-widget" data-widget="${publicWidgetId}"></div>\n<script src="${siteOrigin}/widget.js" async></script>`;
                  try {
                    await navigator.clipboard.writeText(embedCode);
                    setWidgetCopied(true);
                    setTimeout(() => setWidgetCopied(false), 2000);
                  } catch {
                    // Ignore clipboard error
                  }
                }}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-500"
              >
                {widgetCopied ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Embed Code Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Embed Snippet</span>
                  </>
                )}
              </button>
            </div>

            <pre className="mt-4 overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs text-indigo-200">
              <code>{`<div id="siteshield-audit-widget" data-widget="${publicWidgetId}"></div>\n<script src="${siteOrigin}/widget.js" async></script>`}</code>
            </pre>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-6">
            <h2 className="text-lg font-bold text-white">Captured Leads ({leads.length})</h2>
            <p className="mt-1 text-xs text-slate-400">
              Prospects who ran an audit via your embedded widget appear here automatically.
            </p>

            {leadsLoading ? (
              <div className="flex items-center gap-2 py-8 text-sm text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
                <span>Loading captured leads...</span>
              </div>
            ) : leadsError ? (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{leadsError}</span>
              </div>
            ) : leads.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-slate-800 bg-slate-950/50 p-8 text-center text-sm text-slate-400">
                No widget leads captured yet. Embed the snippet above or test{' '}
                <a
                  href={`/embed?widget=${encodeURIComponent(publicWidgetId)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-indigo-400 hover:underline"
                >
                  your live widget
                </a>
                .
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="pb-3 pr-4">Work Email</th>
                      <th className="pb-3 pr-4">Audited Domain</th>
                      <th className="pb-3 pr-4">Score</th>
                      <th className="pb-3 pr-4">Date</th>
                      <th className="pb-3 text-right">Report</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {leads.map((lead) => (
                      <tr key={lead.id} className="hover:bg-slate-800/30">
                        <td className="py-3 pr-4 font-medium text-white">{lead.leadEmail}</td>
                        <td className="py-3 pr-4 font-mono text-slate-300">{lead.hostname}</td>
                        <td className={`py-3 pr-4 font-bold ${scoreTone(lead.score).text}`}>
                          {lead.score}/100
                        </td>
                        <td className="py-3 pr-4 text-slate-400">
                          {new Date(lead.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 text-right">
                          <a
                            href={`/r/${encodeURIComponent(lead.publicId)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-indigo-400 hover:text-indigo-300"
                          >
                            <span>Open</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : tab === 'reports' ? (
        sites.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center">
            <Globe className="mx-auto h-10 w-10 text-slate-600" />
            <h1 className="mt-4 text-lg font-semibold text-white">No scanned sites yet</h1>
            <p className="mt-1 text-sm text-slate-400">Enter any URL above to run your first live compliance audit.</p>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Monitored Sites Sidebar */}
            <aside className="space-y-3 lg:col-span-4">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Monitored Sites &amp; History
                </h2>
                <span className="text-xs text-slate-500">{sites.length} reports</span>
              </div>

              <div className="max-h-[720px] space-y-2.5 overflow-y-auto pr-1">
                {sites.map((site) => {
                  const isActive = activeReport?.id === site.id;
                  const tone = scoreTone(site.overallScore);
                  return (
                    <div
                      key={site.id}
                      className={`group rounded-2xl border p-4 transition ${
                        isActive
                          ? 'border-indigo-500/60 bg-slate-900 shadow-lg shadow-indigo-950/30'
                          : 'border-slate-800/90 bg-slate-900/40 hover:border-slate-700 hover:bg-slate-900/80'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectSite(site.id)}
                        className="w-full rounded-xl text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-white">{site.hostname}</div>
                            <div className="mt-0.5 truncate text-xs text-slate-400">{site.url}</div>
                          </div>
                          <div className={`shrink-0 rounded-xl border px-2.5 py-1 text-sm font-bold ${tone.ring} ${tone.text}`}>
                            {site.overallScore}
                          </div>
                        </div>
                      </button>

                      <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {new Date(site.scannedAt).toLocaleDateString()}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-rose-400">{site.counts?.critical ?? 0} crit</span>
                          <span className="text-amber-400">{site.counts?.warning ?? 0} warn</span>
                          <button
                            type="button"
                            title="Delete report"
                            aria-label={`Delete ${site.hostname} report`}
                            onClick={() => onDeleteSite(site.id)}
                            className="rounded-md p-1 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </aside>

            {/* Detailed Report View */}
            {activeReport && (
              <section className="space-y-6 lg:col-span-8">
                {/* Report Header Card */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h1 className="truncate text-2xl font-bold text-white">{activeReport.hostname}</h1>
                        {/^https?:\/\//i.test(activeReport.url || '') && (
                          <a
                            href={activeReport.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-slate-400 hover:text-indigo-400"
                            title="Open live URL"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        )}
                      </div>
                      <p className="mt-1 truncate text-sm text-slate-400">{activeReport.pageTitle}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                        <span className="rounded-md bg-slate-800 px-2 py-1 font-mono text-slate-300">
                          HTTP {activeReport.httpStatus}
                        </span>
                        <span className="rounded-md bg-slate-800 px-2 py-1 font-mono text-slate-300">
                          {activeReport.responseTimeMs} ms
                        </span>
                        <span
                          className={`rounded-md px-2 py-1 font-medium ${
                            activeReport.isHttps
                              ? 'bg-emerald-500/10 text-emerald-400'
                              : 'bg-rose-500/10 text-rose-400'
                          }`}
                        >
                          {activeReport.isHttps ? 'HTTPS Secured' : 'No HTTPS'}
                        </span>
                        <span>Scanned {new Date(activeReport.scannedAt).toLocaleString()}</span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-4">
                      <div className="text-right">
                        <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Overall</div>
                        <div className={`text-4xl font-extrabold ${scoreTone(activeReport.overallScore).text}`}>
                          {activeReport.overallScore}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* White-Label Export Actions */}
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: settings.brandColor }}
                      />
                      <span>
                        White-labeled as <strong className="text-slate-200">{settings.agencyName}</strong>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={async () => {
                          const shareUrl = `${window.location.origin}/r/${encodeURIComponent(activeReport.publicId || activeReport.id)}`;
                          try {
                            await navigator.clipboard.writeText(shareUrl);
                            setShareCopied(true);
                            setTimeout(() => setShareCopied(false), 2000);
                          } catch {
                            // Ignore clipboard error
                          }
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
                        title="Copy public shareable audit link"
                      >
                        {shareCopied ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span>Link Copied!</span>
                          </>
                        ) : (
                          <>
                            <Share2 className="h-3.5 w-3.5" />
                            <span>Copy Share Link</span>
                          </>
                        )}
                      </button>
                      {isScalePlan ? (
                        <button
                          type="button"
                          onClick={() => downloadSitesCsv(sites)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                          title="Download all monitored sites and scores as CSV"
                        >
                          <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-400" />
                          <span>Export CSV</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onCheckout('scale')}
                          disabled={checkoutLoadingPlan === 'scale'}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/60 px-3.5 py-2 text-xs font-semibold text-slate-300 transition hover:bg-slate-700"
                          title="Bulk CSV export requires the Scale plan"
                        >
                          <Lock className="h-3.5 w-3.5 text-amber-400" />
                          <span>Export CSV (Scale)</span>
                        </button>
                      )}

                      {!isFreePlan ? (
                        <>
                          <button
                            type="button"
                            onClick={() => printWhiteLabelReport(activeReport, settings)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            <span>Print / Save PDF</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => downloadWhiteLabelReport(activeReport, settings)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>Download White-Label HTML</span>
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => printWhiteLabelReport(activeReport, settings, { isSamplePreview: true })}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                            title="Preview a watermarked sample white-label PDF report"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            <span>Sample White-Label Preview</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onCheckout('pro')}
                            disabled={checkoutLoadingPlan === 'pro'}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
                          >
                            <Lock className="h-3.5 w-3.5" />
                            <span>{checkoutLoadingPlan === 'pro' ? 'Redirecting...' : 'Unlock White-Label PDF/HTML ($49/mo)'}</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Category Gauges */}
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <ScoreGauge label="Accessibility" score={activeReport.scores?.accessibility ?? 0} icon={Accessibility} />
                  <ScoreGauge label="Security" score={activeReport.scores?.security ?? 0} icon={Shield} />
                  <ScoreGauge label="Technical SEO" score={activeReport.scores?.seo ?? 0} icon={Search} />
                  <ScoreGauge label="Privacy / GDPR" score={activeReport.scores?.privacy ?? 0} icon={Lock} />
                </div>

                {/* Deep Technical Telemetry */}
                {activeReport.telemetry && (
                  <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:grid-cols-3 lg:grid-cols-6">
                    <div>
                      <div className="text-[11px] font-medium text-slate-400">HTML Size</div>
                      <div className="mt-0.5 text-sm font-bold text-white">{activeReport.telemetry.htmlSizeKb} KB</div>
                    </div>
                    <div>
                      <div className="text-[11px] font-medium text-slate-400">Word Count</div>
                      <div className="mt-0.5 text-sm font-bold text-white">{activeReport.telemetry.wordCount}</div>
                    </div>
                    <div>
                      <div className="text-[11px] font-medium text-slate-400">Images</div>
                      <div className="mt-0.5 text-sm font-bold text-white">{activeReport.telemetry.totalImages}</div>
                    </div>
                    <div>
                      <div className="text-[11px] font-medium text-slate-400">Links (Int / Ext)</div>
                      <div className="mt-0.5 text-sm font-bold text-white">
                        {activeReport.telemetry.internalLinks} / {activeReport.telemetry.externalLinks}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] font-medium text-slate-400">Headings (H1/H2/H3)</div>
                      <div className="mt-0.5 text-sm font-bold text-white">
                        {activeReport.telemetry.headingCounts?.h1 ?? 0} / {activeReport.telemetry.headingCounts?.h2 ?? 0} /{' '}
                        {activeReport.telemetry.headingCounts?.h3 ?? 0}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] font-medium text-slate-400">Schema.org / Redirects</div>
                      <div className="mt-0.5 text-sm font-bold text-white">
                        {activeReport.telemetry.hasStructuredData ? 'JSON-LD' : 'None'} ·{' '}
                        {activeReport.telemetry.redirectCount ?? 0} redir
                      </div>
                    </div>
                  </div>
                )}

                {/* SiteShield 90+ Verified Embeddable Badge */}
                {(() => {
                  const isVerified90 = (activeReport.overallScore ?? 0) >= 90;
                  const badgeSnippet = `<a href="${siteOrigin}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:10px;background:#0f172a;border:1px solid #10b981;color:#ecfdf5;font-family:system-ui,-apple-system,sans-serif;font-size:12px;font-weight:600;text-decoration:none;"><span style="display:inline-block;width:8px;height:8px;border-radius:9999px;background:#10b981;"></span>Audited by SiteShield Pro — 90+ Verified</a>`;

                  return (
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Award className={`h-4 w-4 ${isVerified90 ? 'text-emerald-400' : 'text-amber-400'}`} />
                            <h2 className="text-sm font-bold text-white">SiteShield 90+ Verified Badge</h2>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                                isVerified90
                                  ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                                  : 'border border-amber-500/30 bg-amber-500/10 text-amber-300'
                              }`}
                            >
                              {isVerified90 ? 'Eligible (90+)' : `Preview (${activeReport.overallScore}/100)`}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400">
                            {isVerified90
                              ? 'This domain scored 90+! Embed this verified trust badge in your client footer.'
                              : `Score is ${activeReport.overallScore}/100 (90+ required for live verification). Preview the badge below and re-scan after fixing issues.`}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          {/* Live Badge Preview */}
                          <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/60 bg-slate-950 px-3.5 py-2 text-xs font-semibold text-emerald-50 shadow-sm">
                            <span className="h-2 w-2 rounded-full bg-emerald-400" />
                            <span>Audited by SiteShield Pro — 90+ Verified</span>
                          </div>

                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(badgeSnippet);
                                setBadgeCopied(true);
                                setTimeout(() => setBadgeCopied(false), 2000);
                              } catch {
                                // Ignore clipboard failure
                              }
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
                          >
                            {badgeCopied ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                <span>Copied HTML!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                <span>Copy HTML Badge</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Issue Filters */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/50 p-3.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { id: 'all', label: `All (${activeReport.issues?.length ?? 0})` },
                      { id: 'critical', label: `Critical (${activeReport.counts?.critical ?? 0})` },
                      { id: 'warning', label: `Warnings (${activeReport.counts?.warning ?? 0})` },
                      { id: 'pass', label: `Passed (${activeReport.counts?.pass ?? 0})` },
                    ].map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSeverityFilter(item.id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          severityFilter === item.id
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>

                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    aria-label="Filter by audit category"
                    className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="all">All Categories</option>
                    <option value="accessibility">Accessibility</option>
                    <option value="security">Security</option>
                    <option value="seo">Technical SEO</option>
                    <option value="privacy">Privacy &amp; GDPR</option>
                  </select>
                </div>

                {/* Issues List */}
                <div className="space-y-3">
                  {filteredIssues.length === 0 ? (
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-8 text-center text-sm text-slate-400">
                      No findings match the selected filter.
                    </div>
                  ) : (
                    filteredIssues.map((issue) => {
                      const isCritical = issue.severity === 'critical';
                      const isWarning = issue.severity === 'warning';
                      return (
                        <div
                          key={issue.id}
                          className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 transition hover:border-slate-700"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="flex items-start gap-3">
                              {isCritical ? (
                                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                              ) : isWarning ? (
                                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                              ) : (
                                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                              )}
                              <div>
                                <h3 className="text-sm font-semibold text-white sm:text-base">{issue.title}</h3>
                                <p className="mt-1 text-sm text-slate-400">{issue.description}</p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                                {issue.category}
                              </span>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                                  isCritical
                                    ? 'bg-rose-500/15 text-rose-300'
                                    : isWarning
                                      ? 'bg-amber-500/15 text-amber-300'
                                      : 'bg-emerald-500/15 text-emerald-300'
                                }`}
                              >
                                {issue.severity}
                              </span>
                            </div>
                          </div>

                          <div className="mt-3.5 rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5 text-xs text-slate-300">
                            <span className="font-semibold text-indigo-400">Fix: </span>
                            {issue.fix}
                          </div>

                          {issue.evidence && (
                            <div className="mt-2 truncate font-mono text-[11px] text-slate-500">
                              Evidence: {issue.evidence}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            )}
          </div>
        )
      ) : (
        /* White-Label Settings Tab */
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSettingsSubmit}
            className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-7"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold text-white">White-Label Agency Branding</h1>
                <p className="mt-1 text-sm text-slate-400">
                  Customize how exported HTML &amp; PDF client reports appear to your clients.
                </p>
              </div>
              {isFreePlan && (
                <button
                  type="button"
                  onClick={() => onCheckout('pro')}
                  disabled={checkoutLoadingPlan === 'pro'}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>{checkoutLoadingPlan === 'pro' ? 'Redirecting...' : 'Upgrade to Pro ($49/mo)'}</span>
                </button>
              )}
            </div>

            {isFreePlan && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
                Customizing white-label branding requires the <strong>Pro ($49/mo)</strong> or{' '}
                <strong>Scale ($149/mo)</strong> plan.
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label htmlFor="agencyName" className="block text-sm font-medium text-slate-300">
                  Agency Name
                </label>
                <input
                  id="agencyName"
                  type="text"
                  disabled={isFreePlan}
                  value={formSettings.agencyName || ''}
                  onChange={(e) => setFormSettings({ ...formSettings, agencyName: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                />
              </div>

              <div>
                <label htmlFor="contactEmail" className="block text-sm font-medium text-slate-300">
                  Client Support / Audit Email
                </label>
                <input
                  id="contactEmail"
                  type="email"
                  disabled={isFreePlan}
                  value={formSettings.contactEmail || ''}
                  onChange={(e) => setFormSettings({ ...formSettings, contactEmail: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                />
              </div>

              <div>
                <label htmlFor="customDomain" className="block text-sm font-medium text-slate-300">
                  Custom Reporting Domain {!isScalePlan && <span className="text-xs text-amber-400">(Scale plan)</span>}
                </label>
                <input
                  id="customDomain"
                  type="text"
                  disabled={!isScalePlan}
                  value={formSettings.customDomain || ''}
                  onChange={(e) => setFormSettings({ ...formSettings, customDomain: e.target.value })}
                  placeholder="reports.youragency.com"
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                />
              </div>

              <div>
                <label htmlFor="brandColor" className="block text-sm font-medium text-slate-300">
                  Brand Accent Color
                </label>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <input
                    id="brandColor"
                    type="color"
                    disabled={isFreePlan}
                    value={formSettings.brandColor || '#6366f1'}
                    onChange={(e) => setFormSettings({ ...formSettings, brandColor: e.target.value })}
                    className="h-10 w-12 cursor-pointer rounded-lg border border-slate-700 bg-slate-950 p-1 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                  {BRAND_PRESETS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      disabled={isFreePlan}
                      aria-label={`Select color ${hex}`}
                      onClick={() => setFormSettings({ ...formSettings, brandColor: hex })}
                      className={`h-7 w-7 rounded-full border-2 transition disabled:cursor-not-allowed disabled:opacity-50 ${
                        formSettings.brandColor === hex ? 'scale-110 border-white' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: hex }}
                      title={hex}
                    />
                  ))}
                  <span className="font-mono text-xs text-slate-400">{formSettings.brandColor}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <button
                type="submit"
                disabled={savingSettings || isFreePlan}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {savingSettings ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                <span>Save White-Label Settings</span>
              </button>
              {settingsSavedMsg && <span className="text-sm font-medium text-emerald-400">{settingsSavedMsg}</span>}
              {settingsErrorMsg && <span className="text-sm font-medium text-rose-400">{settingsErrorMsg}</span>}
            </div>
          </form>

          {/* Live Preview + Plan Card */}
          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Report Header Preview
              </div>
              <div
                className="mt-4 rounded-xl p-5 text-white shadow-lg"
                style={{ backgroundColor: formSettings.brandColor || '#6366f1' }}
              >
                <div className="text-[10px] font-bold uppercase tracking-widest opacity-85">
                  {formSettings.agencyName || 'Your Agency'} — Compliance Audit
                </div>
                <div className="mt-1 text-xl font-extrabold">client-website.com</div>
                <div className="mt-1 text-xs opacity-90">Contact: {formSettings.contactEmail || 'you@agency.com'}</div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Active Subscription</div>
                  <div className="mt-1 flex items-center gap-2 text-lg font-bold text-white">
                    <Sparkles className="h-4 w-4 text-indigo-400" />
                    <span className="uppercase">{settings.plan || 'free'} Plan</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenLicenseModal}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                >
                  <KeyRound className="h-3.5 w-3.5 text-indigo-400" />
                  <span>Switch Key</span>
                </button>
              </div>
              <div className="mt-2 flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs">
                <span className="text-slate-400">Workspace Key</span>
                <span className="font-mono font-semibold text-slate-200">{workspaceKey || 'default'}</span>
              </div>
              <p className="mt-2 text-xs text-slate-400">
                Switch plans anytime to unlock higher monthly audit quotas, custom reporting domains, and unlimited client monitoring.
              </p>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {['free', 'pro', 'scale'].map((p) => {
                  const active = settings.plan === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      disabled={active || checkoutLoadingPlan === p}
                      onClick={() => {
                        if (p === 'free' && settings.plan !== 'free') {
                          if (!window.confirm('Downgrade this workspace back to the Free plan (3 audits/month)?')) {
                            return;
                          }
                        }
                        onCheckout(p);
                      }}
                      className={`rounded-xl py-2 text-xs font-semibold uppercase transition ${
                        active
                          ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      {checkoutLoadingPlan === p ? '...' : p}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
