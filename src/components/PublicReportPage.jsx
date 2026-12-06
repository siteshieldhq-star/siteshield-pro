import { useEffect, useState } from 'react';
import {
  Accessibility,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Lock,
  Mail,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

function scoreTone(score) {
  if (score >= 85) return { text: 'text-emerald-400', bar: 'bg-emerald-500' };
  if (score >= 65) return { text: 'text-amber-400', bar: 'bg-amber-500' };
  return { text: 'text-rose-400', bar: 'bg-rose-500' };
}

function ScoreGauge({ label, score, icon: Icon }) {
  const tone = scoreTone(score);
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
      <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
        <span>{label}</span>
        <Icon className="h-4 w-4 text-slate-500" />
      </div>
      <div className="mt-3 flex items-baseline gap-1.5">
        <span className={`text-3xl font-extrabold ${tone.text}`}>{score}</span>
        <span className="text-xs text-slate-500">/100</span>
      </div>
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
        <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${score}%` }} />
      </div>
    </div>
  );
}

export default function PublicReportPage({ reportId, onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);

    fetch(`/api/public/reports/${encodeURIComponent(reportId)}`)
      .then(async (res) => {
        if (!res.ok) {
          throw new Error('Not found');
        }
        return res.json();
      })
      .then((json) => {
        if (!active) return;
        setData(json);
        if (json?.report?.hostname) {
          document.title = `${json.report.hostname} (${json.report.overallScore}/100) — Audit Report | SiteShield Pro`;
        }
      })
      .catch(() => {
        if (!active) return;
        setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reportId]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-sm text-slate-400">
        <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-indigo-400" />
        Loading public audit report...
      </div>
    );
  }

  if (notFound || !data?.report) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <ShieldCheck className="mx-auto h-12 w-12 text-slate-600" />
        <h1 className="mt-4 text-2xl font-bold text-white">Audit Report Not Found</h1>
        <p className="mt-2 text-sm text-slate-400">
          This share link may have expired or been removed by the workspace owner.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
        >
          <span>Run a Free Website Audit</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  const { report, branding } = data;
  const isWhiteLabel = branding?.plan && branding.plan !== 'free';
  const accentColor = branding?.brandColor || '#6366f1';

  const severityOrder = { critical: 0, warning: 1, pass: 2 };
  const sortedIssues = [...(report.issues || [])].sort(
    (a, b) => (severityOrder[a.severity] ?? 3) - (severityOrder[b.severity] ?? 3)
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      {/* Free Plan Viral CTA Banner */}
      {!isWhiteLabel && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-indigo-500/30 bg-gradient-to-r from-indigo-950/80 via-slate-900 to-slate-900 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-indigo-400" />
            <div>
              <div className="text-sm font-bold text-white">
                Powered by SiteShield Pro — Audit your own website free
              </div>
              <p className="mt-0.5 text-xs text-slate-300">
                Get your 4-pillar Accessibility, Security, Privacy &amp; SEO score in 3 seconds.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
          >
            <span>Audit Your Website Free</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* White-Label Agency Header */}
      {isWhiteLabel && (
        <div
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 px-5 py-4"
          style={{ borderLeftWidth: '4px', borderLeftColor: accentColor }}
        >
          <div className="flex items-center gap-3">
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: accentColor }} />
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Prepared By
              </div>
              <div className="text-base font-bold text-white">{branding.agencyName}</div>
            </div>
          </div>
          {branding.contactEmail && (
            <a
              href={`mailto:${branding.contactEmail}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
            >
              <Mail className="h-3.5 w-3.5 text-indigo-400" />
              <span>{branding.contactEmail}</span>
            </a>
          )}
        </div>
      )}

      {/* Main Report Summary Card */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-2xl font-bold text-white sm:text-3xl">{report.hostname}</h1>
              {/^https?:\/\//i.test(report.url || '') && (
                <a
                  href={report.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-slate-400 hover:text-indigo-400"
                  title="Open live URL"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </div>
            <p className="mt-1 truncate text-sm text-slate-400">{report.pageTitle}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2.5 text-xs text-slate-400">
              <span className="rounded-md bg-slate-800 px-2 py-1 font-mono text-slate-300">
                HTTP {report.httpStatus}
              </span>
              <span className="rounded-md bg-slate-800 px-2 py-1 font-mono text-slate-300">
                {report.responseTimeMs} ms
              </span>
              <span
                className={`rounded-md px-2 py-1 font-medium ${
                  report.isHttps
                    ? 'bg-emerald-500/10 text-emerald-400'
                    : 'bg-rose-500/10 text-rose-400'
                }`}
              >
                {report.isHttps ? 'HTTPS Secured' : 'No HTTPS'}
              </span>
              <span>Scanned {new Date(report.scannedAt).toLocaleString()}</span>
            </div>
          </div>

          <div className="shrink-0 text-left sm:text-right">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Overall Score</div>
            <div className={`text-5xl font-extrabold ${scoreTone(report.overallScore).text}`}>
              {report.overallScore}
              <span className="text-lg font-medium text-slate-500">/100</span>
            </div>
            <div className="mt-1 flex items-center gap-2 text-xs sm:justify-end">
              <span className="text-rose-400">{report.counts?.critical ?? 0} critical</span>
              <span className="text-slate-600">·</span>
              <span className="text-amber-400">{report.counts?.warning ?? 0} warnings</span>
              <span className="text-slate-600">·</span>
              <span className="text-emerald-400">{report.counts?.pass ?? 0} passed</span>
            </div>
          </div>
        </div>
      </div>

      {/* 4-Pillar Gauges */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <ScoreGauge label="Accessibility" score={report.scores?.accessibility ?? 0} icon={Accessibility} />
        <ScoreGauge label="Security" score={report.scores?.security ?? 0} icon={Shield} />
        <ScoreGauge label="Technical SEO" score={report.scores?.seo ?? 0} icon={Search} />
        <ScoreGauge label="Privacy / GDPR" score={report.scores?.privacy ?? 0} icon={Lock} />
      </div>

      {/* Prioritized Issues */}
      <div className="space-y-3">
        <h2 className="text-lg font-bold text-white">Prioritized Audit Findings</h2>
        {sortedIssues.map((issue) => {
          const isCritical = issue.severity === 'critical';
          const isWarning = issue.severity === 'warning';
          return (
            <div
              key={issue.id}
              className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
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
            </div>
          );
        })}
      </div>

      {isWhiteLabel && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-5 text-xs text-slate-400">
          <span>
            Prepared exclusively by <strong className="text-slate-200">{branding.agencyName}</strong>
            {branding.customDomain ? ` · ${branding.customDomain}` : ''}
          </span>
          {branding.contactEmail && (
            <a href={`mailto:${branding.contactEmail}`} className="text-indigo-400 hover:underline">
              {branding.contactEmail}
            </a>
          )}
        </div>
      )}
    </div>
  );
}
