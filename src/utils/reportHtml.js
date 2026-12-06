function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function scoreColor(score) {
  if (score >= 85) return '#10b981';
  if (score >= 65) return '#f59e0b';
  return '#ef4444';
}

function severityBadge(severity) {
  if (severity === 'critical') {
    return '<span style="background:#fee2e2;color:#b91c1c;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;text-transform:uppercase;">Critical</span>';
  }
  if (severity === 'warning') {
    return '<span style="background:#fef3c7;color:#b45309;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;text-transform:uppercase;">Warning</span>';
  }
  return '<span style="background:#d1fae5;color:#047857;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;text-transform:uppercase;">Pass</span>';
}

export function buildWhiteLabelReportHtml(report, settings, options = {}) {
  const rawColor = typeof settings?.brandColor === 'string' ? settings.brandColor.trim() : '';
  const brandColor = /^#[0-9a-fA-F]{6}$/.test(rawColor) ? rawColor.toLowerCase() : '#6366f1';
  const agencyName = escapeHtml(settings?.agencyName || 'SiteShield Pro');
  const contactEmail = escapeHtml(settings?.contactEmail || 'support@siteshield.pro');
  const customDomain = settings?.customDomain ? escapeHtml(settings.customDomain) : '';
  const isSamplePreview = Boolean(options?.isSamplePreview);
  const scannedDate = new Date(report.scannedAt).toLocaleString();

  const categories = [
    { key: 'accessibility', label: 'Accessibility (WCAG)' },
    { key: 'security', label: 'Security Headers' },
    { key: 'seo', label: 'Technical SEO' },
    { key: 'privacy', label: 'Privacy & GDPR' },
  ];

  const categoryCards = categories
    .map((cat) => {
      const val = Number(report.scores?.[cat.key] ?? 0);
      return `
        <div style="border:1px solid #e2e8f0;border-radius:12px;padding:16px;background:#ffffff;">
          <div style="font-size:12px;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;">${escapeHtml(cat.label)}</div>
          <div style="font-size:28px;font-weight:800;color:${scoreColor(val)};margin-top:6px;">${escapeHtml(val)}<span style="font-size:14px;color:#94a3b8;font-weight:500;">/100</span></div>
        </div>
      `;
    })
    .join('');

  const issueRows = (report.issues || [])
    .map(
      (issue) => `
      <div style="border:1px solid #e2e8f0;border-radius:10px;padding:16px;margin-bottom:12px;background:#ffffff;page-break-inside:avoid;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
          <div style="font-weight:700;font-size:15px;color:#0f172a;">${escapeHtml(issue.title)}</div>
          <div style="display:flex;gap:8px;align-items:center;">
            <span style="font-size:11px;color:#475569;text-transform:uppercase;font-weight:600;">${escapeHtml(issue.category)}</span>
            ${severityBadge(issue.severity)}
          </div>
        </div>
        <p style="margin:8px 0 6px;font-size:13px;color:#334155;line-height:1.5;">${escapeHtml(issue.description)}</p>
        <div style="background:#f8fafc;border-left:3px solid ${escapeHtml(brandColor)};padding:8px 12px;border-radius:4px;font-size:12px;color:#1e293b;margin-top:8px;">
          <strong>Recommended Fix:</strong> ${escapeHtml(issue.fix)}
        </div>
        ${
          issue.evidence
            ? `<div style="margin-top:8px;font-size:11px;color:#64748b;font-family:monospace;word-break:break-all;">Evidence: ${escapeHtml(issue.evidence)}</div>`
            : ''
        }
      </div>
    `
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Website Audit Report — ${escapeHtml(report.hostname)} | ${agencyName}</title>
  <style>
    @media print {
      body { background: #ffffff !important; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body style="margin:0;padding:32px 20px;background:#f1f5f9;font-family:Inter,system-ui,-apple-system,sans-serif;color:#0f172a;">
  <div style="max-width:900px;margin:0 auto;">
    ${
      isSamplePreview
        ? `<div style="background:#fef3c7;border:1px solid #f59e0b;color:#92400e;padding:10px 16px;border-radius:10px;font-size:12px;font-weight:700;text-align:center;margin-bottom:16px;">SAMPLE PREVIEW — Upgrade to Pro ($49/mo) to export unwatermarked client reports</div>`
        : ''
    }
    <div style="background:${escapeHtml(brandColor)};color:#ffffff;padding:28px 32px;border-radius:16px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:16px;">
      <div>
        <div style="font-size:12px;text-transform:uppercase;letter-spacing:0.08em;opacity:0.88;font-weight:700;">${agencyName} — Website Compliance &amp; SEO Audit</div>
        <h1 style="margin:6px 0 4px;font-size:26px;font-weight:800;">${escapeHtml(report.hostname)}</h1>
        <div style="font-size:13px;opacity:0.9;">URL: ${escapeHtml(report.url)} &bull; Scanned: ${escapeHtml(scannedDate)}</div>
      </div>
      <div style="background:rgba(255,255,255,0.16);padding:14px 22px;border-radius:12px;text-align:center;">
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.06em;opacity:0.9;">Overall Score</div>
        <div style="font-size:36px;font-weight:800;line-height:1.1;">${escapeHtml(report.overallScore)}</div>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px;margin:20px 0;">
      ${categoryCards}
    </div>

    <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:14px 18px;margin-bottom:20px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;font-size:13px;color:#334155;">
      <span><strong>HTTP Status:</strong> ${escapeHtml(report.httpStatus)}</span>
      <span><strong>Response Time:</strong> ${escapeHtml(report.responseTimeMs)} ms</span>
      <span><strong>HTTPS:</strong> ${report.isHttps ? 'Enabled' : 'Disabled'}</span>
      <span><strong>Findings:</strong> ${escapeHtml(report.counts?.critical ?? 0)} Critical, ${escapeHtml(report.counts?.warning ?? 0)} Warnings, ${escapeHtml(report.counts?.pass ?? 0)} Passed</span>
    </div>

    <h2 style="font-size:18px;font-weight:700;margin:24px 0 12px;">Prioritized Audit Findings</h2>
    ${issueRows}

    <div style="margin-top:28px;padding-top:16px;border-top:1px solid #cbd5e1;font-size:12px;color:#64748b;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
      <span>Prepared exclusively by <strong>${agencyName}</strong>${customDomain ? ` &bull; ${customDomain}` : ''}</span>
      <span>Questions? Contact <a href="mailto:${contactEmail}" style="color:${escapeHtml(brandColor)};">${contactEmail}</a></span>
    </div>
  </div>
</body>
</html>`;
}

export function downloadWhiteLabelReport(report, settings) {
  const html = buildWhiteLabelReportHtml(report, settings);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `audit-${report.hostname}-${new Date(report.scannedAt).toISOString().slice(0, 10)}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function printWhiteLabelReport(report, settings, options = {}) {
  const html = buildWhiteLabelReportHtml(report, settings, options);
  const win = window.open('', '_blank', 'width=980,height=800');
  if (!win) {
    downloadWhiteLabelReport(report, settings);
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => {
    if (!win.closed) {
      win.print();
    }
  }, 300);
}
