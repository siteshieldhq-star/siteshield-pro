import { lookup } from 'node:dns/promises';
import net from 'node:net';
import * as cheerio from 'cheerio';

const REQUEST_TIMEOUT_MS = 12000;
const MAX_REDIRECTS = 5;
const MAX_BODY_BYTES = 2 * 1024 * 1024; // 2MB

/**
 * Checks whether an IPv4 octet tuple [a, b, c, d] is private, loopback, or reserved.
 */
function isPrivateIpv4Octets([a, b, c]) {
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 192 && b === 0 && c === 2) return true; // TEST-NET-1
  if (a === 198 && (b === 18 || b === 19)) return true; // Benchmarking 198.18.0.0/15
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a >= 224) return true; // Multicast / reserved
  return false;
}

function expandIpv6(ip) {
  let normalizedIp = ip;
  const lastColon = normalizedIp.lastIndexOf(':');
  if (lastColon !== -1) {
    const tailSegment = normalizedIp.slice(lastColon + 1);
    if (net.isIPv4(tailSegment)) {
      const [a, b, c, d] = tailSegment.split('.').map(Number);
      const hi = ((a << 8) | b).toString(16);
      const lo = ((c << 8) | d).toString(16);
      normalizedIp = `${normalizedIp.slice(0, lastColon + 1)}${hi}:${lo}`;
    }
  }

  const [head, tail] = normalizedIp.split('::');
  const headParts = head ? head.split(':').filter(Boolean) : [];
  const tailParts = tail ? tail.split(':').filter(Boolean) : [];
  if (normalizedIp.includes('::')) {
    const missing = 8 - (headParts.length + tailParts.length);
    if (missing < 0) return null;
    const expanded = [...headParts, ...Array(missing).fill('0'), ...tailParts];
    return expanded.map((h) => h.padStart(4, '0')).join(':');
  }
  const parts = normalizedIp.split(':');
  if (parts.length !== 8) return null;
  return parts.map((h) => h.padStart(4, '0')).join(':');
}

/**
 * Checks whether an IPv4 or IPv6 address belongs to a private, loopback, or reserved range.
 * @param {string} ip
 * @returns {boolean}
 */
function isPrivateOrReservedIp(ip) {
  if (!ip) return true;
  const normalized = ip.toLowerCase().replace(/^\[|\]$/g, '');

  // Reject IPv6 zone IDs (e.g. fe80::1%eth0)
  if (normalized.includes('%')) {
    return true;
  }

  if (normalized === '::1' || normalized === '::') {
    return true;
  }

  // Handle IPv4-mapped IPv6 addresses (e.g. ::ffff:127.0.0.1 or ::ffff:7f00:1)
  if (normalized.startsWith('::ffff:')) {
    const mapped = normalized.slice(7);
    if (net.isIPv4(mapped)) {
      return isPrivateIpv4Octets(mapped.split('.').map(Number));
    }
    if (/^[0-9a-f]{1,4}:[0-9a-f]{1,4}$/.test(mapped)) {
      const [hiHex, loHex] = mapped.split(':');
      const hi = parseInt(hiHex, 16);
      const lo = parseInt(loHex, 16);
      return isPrivateIpv4Octets([(hi >> 8) & 0xff, hi & 0xff, (lo >> 8) & 0xff, lo & 0xff]);
    }
  }

  // IPv6 loopback/unspecified (including uncompressed 0:0:0:0:0:0:0:1), unique local, link-local, multicast
  if (net.isIPv6(normalized)) {
    const full = expandIpv6(normalized);
    if (
      full === '0000:0000:0000:0000:0000:0000:0000:0001' ||
      full === '0000:0000:0000:0000:0000:0000:0000:0000'
    ) {
      return true;
    }
    if (full && full.startsWith('0000:0000:0000:0000:0000:ffff:')) {
      const tail = full.slice(30);
      const [hiHex, loHex] = tail.split(':');
      const hi = parseInt(hiHex, 16);
      const lo = parseInt(loHex, 16);
      return isPrivateIpv4Octets([(hi >> 8) & 0xff, hi & 0xff, (lo >> 8) & 0xff, lo & 0xff]);
    }
    if (normalized.startsWith('fc') || normalized.startsWith('fd') || normalized.startsWith('ff')) {
      return true;
    }
    const firstHextet = parseInt(normalized.split(':')[0] || '0', 16);
    if (firstHextet >= 0xfe80 && firstHextet <= 0xfebf) {
      return true;
    }
    return false;
  }

  if (!net.isIPv4(normalized)) {
    return false;
  }

  return isPrivateIpv4Octets(normalized.split('.').map(Number));
}

/**
 * Validates and normalizes a target URL, blocking SSRF to private or local hosts.
 * @param {string} rawUrl
 * @returns {Promise<URL>}
 */
export async function validateTargetUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    throw new Error('Please provide a valid website URL.');
  }

  let candidate = rawUrl.trim();
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error('Invalid URL format. Example: https://example.com');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only HTTP and HTTPS protocols are supported.');
  }

  if (parsed.port !== '' && parsed.port !== '80' && parsed.port !== '443') {
    throw new Error('Only standard HTTP (80) and HTTPS (443) ports are allowed.');
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    throw new Error('Scanning local or internal hostnames is blocked for security.');
  }

  if (net.isIP(hostname) && isPrivateOrReservedIp(hostname)) {
    throw new Error('Scanning private or loopback IP addresses is blocked for security.');
  }

  try {
    const records = await lookup(hostname, { all: true });
    if (!records.length || records.some((r) => isPrivateOrReservedIp(r.address))) {
      throw new Error('Target hostname resolves to a private or restricted IP address.');
    }
  } catch (err) {
    if (err.message.includes('private') || err.message.includes('restricted')) {
      throw err;
    }
    throw new Error(`Could not resolve DNS for "${hostname}".`);
  }

  return parsed;
}

/**
 * Helper to create a standardized audit finding.
 */
function makeIssue({ id, category, severity, title, description, fix, evidence = '' }) {
  return { id, category, severity, title, description, fix, evidence };
}

/**
 * Computes a bounded 0-100 score from category deductions.
 */
function computeCategoryScore(issues) {
  let score = 100;
  for (const item of issues) {
    if (item.severity === 'critical') score -= 24;
    else if (item.severity === 'warning') score -= 11;
  }
  return Math.max(0, Math.min(100, Math.round(score)));
}

/**
 * Reads a fetch Response body up to MAX_BODY_BYTES to prevent OOM on huge payloads.
 */
async function readBoundedBody(response) {
  const contentLength = response.headers.get('content-length');
  if (contentLength && Number(contentLength) > MAX_BODY_BYTES) {
    await response.body?.cancel().catch(() => {});
    throw new Error('Response body exceeds maximum allowed size (2MB).');
  }

  if (!response.body) {
    const text = await response.text();
    if (Buffer.byteLength(text, 'utf8') > MAX_BODY_BYTES) {
      throw new Error('Response body exceeds maximum allowed size (2MB).');
    }
    return text;
  }

  const reader = response.body.getReader();
  const chunks = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => {});
        throw new Error('Response body exceeds maximum allowed size (2MB).');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const combined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(combined);
}

/**
 * Runs a full Accessibility, Security, SEO & Privacy audit on a target URL.
 * @param {string} rawUrl
 */
export async function scanWebsite(rawUrl) {
  let currentUrl = await validateTargetUrl(rawUrl);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const startedAt = performance.now();

  let response;
  let html = '';
  let redirectCountUsed = 0;
  try {
    for (let redirectCount = 0; redirectCount <= MAX_REDIRECTS; redirectCount += 1) {
      redirectCountUsed = redirectCount;
      response = await fetch(currentUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 SiteShieldPro/1.0',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        await response.body?.cancel().catch(() => {});
        if (!location) {
          break;
        }
        if (redirectCount >= MAX_REDIRECTS) {
          throw new Error(`Too many redirects (exceeded ${MAX_REDIRECTS}).`);
        }
        const resolvedNext = new URL(location, currentUrl).toString();
        currentUrl = await validateTargetUrl(resolvedNext);
        continue;
      }

      break;
    }

    html = await readBoundedBody(response);
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error(`Request timed out after ${REQUEST_TIMEOUT_MS / 1000}s while fetching ${currentUrl.hostname}.`);
    }
    if (
      err.message.includes('blocked') ||
      err.message.includes('private') ||
      err.message.includes('restricted') ||
      err.message.includes('protocol') ||
      err.message.includes('Too many redirects') ||
      err.message.includes('2MB')
    ) {
      throw err;
    }
    throw new Error(`Failed to fetch ${currentUrl.hostname}: ${err.message}`);
  } finally {
    clearTimeout(timeoutId);
  }

  const responseTimeMs = Math.round(performance.now() - startedAt);
  const finalUrl = currentUrl.toString();
  const finalParsed = new URL(finalUrl);
  const isHttps = finalParsed.protocol === 'https:';
  const headers = response.headers;
  const $ = cheerio.load(html || '');

  // Detect Cloudflare / WAF bot challenge pages so we never score a challenge screen as a real site
  const rawTitleCheck = $('title').first().text().trim();
  const cfMitigated = headers.get('cf-mitigated');
  const isWafChallenge =
    (response.status === 403 || response.status === 429 || response.status === 503) &&
    (cfMitigated === 'challenge' ||
      /just a moment|attention required|checking your browser|enable javascript and cookies/i.test(rawTitleCheck) ||
      /cf-browser-verification|challenge-platform|__cf_chl_opt/i.test(html));

  if (isWafChallenge) {
    throw new Error(
      `Target site (${finalParsed.hostname}) blocked automated scanning with a Cloudflare/WAF bot challenge (HTTP ${response.status}). Try scanning a direct page or staging URL without bot protection.`
    );
  }

  const issues = [];

  // ==========================================
  // 1. SECURITY CHECKS
  // ==========================================
  if (isHttps) {
    issues.push(
      makeIssue({
        id: 'sec-https',
        category: 'security',
        severity: 'pass',
        title: 'HTTPS Encryption Active',
        description: 'The site serves content over an encrypted HTTPS connection.',
        fix: 'No action needed. Ensure HTTP traffic permanently redirects (301) to HTTPS.',
        evidence: finalUrl,
      })
    );
  } else {
    issues.push(
      makeIssue({
        id: 'sec-https',
        category: 'security',
        severity: 'critical',
        title: 'Site Not Served Over HTTPS',
        description: 'Serving pages over unencrypted HTTP exposes visitor data and hurts SEO rankings.',
        fix: 'Install an SSL/TLS certificate (e.g., Let’s Encrypt) and redirect all HTTP requests to HTTPS.',
        evidence: finalUrl,
      })
    );
  }

  const securityHeaders = [
    {
      key: 'strict-transport-security',
      label: 'Strict-Transport-Security (HSTS)',
      severity: 'warning',
      fix: 'Add header: Strict-Transport-Security: max-age=31536000; includeSubDomains; preload',
    },
    {
      key: 'content-security-policy',
      label: 'Content-Security-Policy (CSP)',
      severity: 'critical',
      fix: "Configure a Content-Security-Policy header (e.g., default-src 'self';) to mitigate XSS and data injection.",
    },
    {
      key: 'x-frame-options',
      label: 'X-Frame-Options',
      severity: 'warning',
      fix: 'Add header: X-Frame-Options: SAMEORIGIN (or use CSP frame-ancestors) to prevent clickjacking.',
    },
    {
      key: 'x-content-type-options',
      label: 'X-Content-Type-Options',
      severity: 'warning',
      fix: 'Add header: X-Content-Type-Options: nosniff to prevent MIME-type sniffing attacks.',
    },
    {
      key: 'referrer-policy',
      label: 'Referrer-Policy',
      severity: 'warning',
      fix: 'Add header: Referrer-Policy: strict-origin-when-cross-origin to protect user URL privacy.',
    },
    {
      key: 'permissions-policy',
      label: 'Permissions-Policy',
      severity: 'warning',
      fix: 'Add header: Permissions-Policy: camera=(), microphone=(), geolocation=() to restrict browser APIs.',
    },
  ];

  const headerStatus = {};
  for (const h of securityHeaders) {
    const val = headers.get(h.key);
    headerStatus[h.key] = val || null;
    if (val) {
      issues.push(
        makeIssue({
          id: `sec-${h.key}`,
          category: 'security',
          severity: 'pass',
          title: `${h.label} Present`,
          description: `Security header "${h.key}" is configured.`,
          fix: 'Verify policy directives remain up to date.',
          evidence: val.slice(0, 140),
        })
      );
    } else {
      issues.push(
        makeIssue({
          id: `sec-${h.key}`,
          category: 'security',
          severity: h.severity,
          title: `Missing ${h.label}`,
          description: `The "${h.key}" response header was not detected.`,
          fix: h.fix,
          evidence: 'Header absent in HTTP response',
        })
      );
    }
  }

  // ==========================================
  // 2. ACCESSIBILITY (WCAG BASICS)
  // ==========================================
  const htmlLang = $('html').attr('lang')?.trim();
  if (htmlLang) {
    issues.push(
      makeIssue({
        id: 'a11y-lang',
        category: 'accessibility',
        severity: 'pass',
        title: 'HTML Language Attribute Defined',
        description: 'Screen readers use the lang attribute to select the correct pronunciation rules.',
        fix: 'No action needed.',
        evidence: `<html lang="${htmlLang}">`,
      })
    );
  } else {
    issues.push(
      makeIssue({
        id: 'a11y-lang',
        category: 'accessibility',
        severity: 'critical',
        title: 'Missing <html lang> Attribute',
        description: 'The root <html> element has no lang attribute, impairing screen reader synthesis.',
        fix: 'Add a valid BCP 47 language code to the root tag, e.g., <html lang="en">.',
        evidence: '<html> missing lang',
      })
    );
  }

  const pageTitle = $('head > title').first().text().trim();
  if (pageTitle) {
    issues.push(
      makeIssue({
        id: 'a11y-title',
        category: 'accessibility',
        severity: 'pass',
        title: 'Document <title> Present',
        description: 'A descriptive page title helps assistive technology and search engines identify the page.',
        fix: 'Keep titles concise (50–60 characters) and unique per page.',
        evidence: pageTitle.slice(0, 100),
      })
    );
  } else {
    issues.push(
      makeIssue({
        id: 'a11y-title',
        category: 'accessibility',
        severity: 'critical',
        title: 'Missing Document <title>',
        description: 'Pages without a <title> fail WCAG 2.4.2 and provide poor context in browser tabs.',
        fix: 'Add a unique, descriptive <title> element inside <head>.',
        evidence: 'No <title> found',
      })
    );
  }

  const h1Count = $('h1').length;
  if (h1Count === 1) {
    issues.push(
      makeIssue({
        id: 'a11y-h1',
        category: 'accessibility',
        severity: 'pass',
        title: 'Single Main <h1> Heading',
        description: 'Page contains exactly one <h1> heading for clear landmark navigation.',
        fix: 'No action needed.',
        evidence: $('h1').first().text().trim().slice(0, 100) || '<h1> present',
      })
    );
  } else if (h1Count === 0) {
    issues.push(
      makeIssue({
        id: 'a11y-h1',
        category: 'accessibility',
        severity: 'critical',
        title: 'Missing <h1> Heading',
        description: 'No <h1> element was found on the page.',
        fix: 'Add a single descriptive <h1> representing the primary topic of the page.',
        evidence: '0 <h1> elements found',
      })
    );
  } else {
    issues.push(
      makeIssue({
        id: 'a11y-h1',
        category: 'accessibility',
        severity: 'warning',
        title: `Multiple <h1> Headings (${h1Count})`,
        description: 'Having multiple <h1> tags can confuse screen reader outline navigation.',
        fix: 'Use one primary <h1> per page and demote secondary section titles to <h2> or <h3>.',
        evidence: `${h1Count} <h1> elements detected`,
      })
    );
  }

  const totalImages = $('img').length;
  const imagesMissingAlt = $('img').filter((_, el) => $(el).attr('alt') === undefined).length;
  if (totalImages === 0 || imagesMissingAlt === 0) {
    issues.push(
      makeIssue({
        id: 'a11y-img-alt',
        category: 'accessibility',
        severity: 'pass',
        title: 'All Images Have alt Attributes',
        description: totalImages === 0 ? 'No <img> elements detected on this page.' : `All ${totalImages} images include alt attributes.`,
        fix: 'Use empty alt="" for purely decorative images and descriptive text for informative ones.',
        evidence: `${totalImages} images checked`,
      })
    );
  } else {
    issues.push(
      makeIssue({
        id: 'a11y-img-alt',
        category: 'accessibility',
        severity: 'critical',
        title: `${imagesMissingAlt} Image(s) Missing alt Attribute`,
        description: 'Images without alt attributes cannot be interpreted by screen readers (WCAG 1.1.1).',
        fix: 'Add descriptive alt="..." text to informative images, or alt="" for decorative graphics.',
        evidence: `${imagesMissingAlt} of ${totalImages} <img> tags lack alt`,
      })
    );
  }

  // Buttons & links without accessible text
  let emptyControls = 0;
  $('a, button').each((_, el) => {
    const $el = $(el);
    const text = $el.text().replace(/\s+/g, ' ').trim();
    const ariaLabel = $el.attr('aria-label')?.trim();
    const ariaLabelledBy = $el.attr('aria-labelledby')?.trim();
    const titleAttr = $el.attr('title')?.trim();
    const imgAlt = $el.find('img[alt]').attr('alt')?.trim();
    const svgTitle = $el.find('svg title').text().trim();

    if (!text && !ariaLabel && !ariaLabelledBy && !titleAttr && !imgAlt && !svgTitle) {
      emptyControls += 1;
    }
  });

  if (emptyControls === 0) {
    issues.push(
      makeIssue({
        id: 'a11y-controls',
        category: 'accessibility',
        severity: 'pass',
        title: 'Interactive Links & Buttons Have Accessible Names',
        description: 'All detected <a> and <button> elements expose readable text or ARIA labels.',
        fix: 'No action needed.',
        evidence: `${$('a, button').length} interactive elements checked`,
      })
    );
  } else {
    issues.push(
      makeIssue({
        id: 'a11y-controls',
        category: 'accessibility',
        severity: 'warning',
        title: `${emptyControls} Link(s) or Button(s) Lack Accessible Text`,
        description: 'Icon-only buttons or empty links without aria-label are announced ambiguously by screen readers.',
        fix: 'Add visible text, an aria-label="...", or visually-hidden text inside icon-only buttons and links.',
        evidence: `${emptyControls} empty <a>/<button> elements`,
      })
    );
  }

  // Form inputs without labels
  const labelForIds = new Set();
  $('label[for]').each((_, el) => {
    const forId = $(el).attr('for')?.trim();
    if (forId) labelForIds.add(forId);
  });

  let unlabeledInputs = 0;
  let totalInputs = 0;
  $('input, select, textarea').each((_, el) => {
    const $el = $(el);
    const type = ($el.attr('type') || '').toLowerCase();
    if (['hidden', 'submit', 'button', 'reset', 'image'].includes(type)) return;
    totalInputs += 1;

    const id = $el.attr('id')?.trim();
    const hasForLabel = id ? labelForIds.has(id) : false;
    const hasWrappingLabel = $el.closest('label').length > 0;
    const hasAria = Boolean($el.attr('aria-label')?.trim() || $el.attr('aria-labelledby')?.trim());
    const hasTitle = Boolean($el.attr('title')?.trim());

    if (!hasForLabel && !hasWrappingLabel && !hasAria && !hasTitle) {
      unlabeledInputs += 1;
    }
  });

  if (unlabeledInputs === 0) {
    issues.push(
      makeIssue({
        id: 'a11y-form-labels',
        category: 'accessibility',
        severity: 'pass',
        title: 'Form Controls Properly Labeled',
        description: totalInputs === 0 ? 'No form input controls detected.' : `All ${totalInputs} form controls have associated labels or ARIA attributes.`,
        fix: 'No action needed.',
        evidence: `${totalInputs} form inputs checked`,
      })
    );
  } else {
    issues.push(
      makeIssue({
        id: 'a11y-form-labels',
        category: 'accessibility',
        severity: 'critical',
        title: `${unlabeledInputs} Form Input(s) Missing Labels`,
        description: 'Unlabeled inputs prevent assistive technology users from knowing what data to enter.',
        fix: 'Associate a <label for="inputId"> or provide an aria-label attribute on each input.',
        evidence: `${unlabeledInputs} of ${totalInputs} inputs unlabeled`,
      })
    );
  }

  const viewportMeta = $('meta[name="viewport"]').attr('content')?.trim() || '';
  if (!viewportMeta) {
    issues.push(
      makeIssue({
        id: 'a11y-viewport',
        category: 'accessibility',
        severity: 'warning',
        title: 'Missing Responsive Viewport Meta Tag',
        description: 'Without a viewport meta tag, mobile browsers render desktop layouts zoomed out.',
        fix: 'Add <meta name="viewport" content="width=device-width, initial-scale=1.0"> inside <head>.',
        evidence: 'No meta[name="viewport"]',
      })
    );
  } else if (/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(\.0)?/i.test(viewportMeta)) {
    issues.push(
      makeIssue({
        id: 'a11y-viewport',
        category: 'accessibility',
        severity: 'warning',
        title: 'Pinch-to-Zoom Disabled in Viewport Meta',
        description: 'Preventing zoom violates WCAG 1.4.4 (Resize Text) for low-vision users.',
        fix: 'Remove user-scalable=no and maximum-scale=1 from your viewport meta tag.',
        evidence: viewportMeta,
      })
    );
  } else {
    issues.push(
      makeIssue({
        id: 'a11y-viewport',
        category: 'accessibility',
        severity: 'pass',
        title: 'Mobile-Friendly Viewport Configured',
        description: 'Viewport meta tag allows responsive scaling without blocking user zoom.',
        fix: 'No action needed.',
        evidence: viewportMeta,
      })
    );
  }

  // ==========================================
  // 3. SEO CHECKS
  // ==========================================
  const metaDesc = $('meta[name="description"]').attr('content')?.trim() || '';
  if (!metaDesc) {
    issues.push(
      makeIssue({
        id: 'seo-meta-desc',
        category: 'seo',
        severity: 'critical',
        title: 'Missing Meta Description',
        description: 'Search engines rely on meta descriptions for SERP snippets and click-through rate.',
        fix: 'Add <meta name="description" content="Concise 120-160 character summary..."> inside <head>.',
        evidence: 'No meta[name="description"]',
      })
    );
  } else if (metaDesc.length < 50 || metaDesc.length > 165) {
    issues.push(
      makeIssue({
        id: 'seo-meta-desc',
        category: 'seo',
        severity: 'warning',
        title: `Meta Description Length Suboptimal (${metaDesc.length} chars)`,
        description: 'Ideal meta descriptions are 50–160 characters to avoid truncation in search results.',
        fix: 'Adjust meta description length to between 120 and 155 characters.',
        evidence: metaDesc.slice(0, 120),
      })
    );
  } else {
    issues.push(
      makeIssue({
        id: 'seo-meta-desc',
        category: 'seo',
        severity: 'pass',
        title: 'Meta Description Optimal',
        description: `Meta description is present and well-sized (${metaDesc.length} characters).`,
        fix: 'No action needed.',
        evidence: metaDesc,
      })
    );
  }

  const canonical = $('link[rel="canonical"]').attr('href')?.trim() || '';
  if (canonical) {
    issues.push(
      makeIssue({
        id: 'seo-canonical',
        category: 'seo',
        severity: 'pass',
        title: 'Canonical URL Tag Present',
        description: 'Helps search engines consolidate duplicate URLs and preserve link equity.',
        fix: 'No action needed.',
        evidence: canonical,
      })
    );
  } else {
    issues.push(
      makeIssue({
        id: 'seo-canonical',
        category: 'seo',
        severity: 'warning',
        title: 'Missing Canonical Link Tag',
        description: 'Without rel="canonical", query parameters or trailing slashes can cause duplicate content issues.',
        fix: `Add <link rel="canonical" href="${finalUrl}"> inside <head>.`,
        evidence: 'No link[rel="canonical"]',
      })
    );
  }

  const ogTitle = $('meta[property="og:title"]').attr('content')?.trim() || '';
  const ogDesc = $('meta[property="og:description"]').attr('content')?.trim() || '';
  if (ogTitle && ogDesc) {
    issues.push(
      makeIssue({
        id: 'seo-opengraph',
        category: 'seo',
        severity: 'pass',
        title: 'OpenGraph Social Tags Configured',
        description: 'og:title and og:description are present for rich link previews on LinkedIn, X, and Slack.',
        fix: 'Also include og:image (1200x630) for maximum social engagement.',
        evidence: `og:title="${ogTitle.slice(0, 60)}"`,
      })
    );
  } else {
    issues.push(
      makeIssue({
        id: 'seo-opengraph',
        category: 'seo',
        severity: 'warning',
        title: 'Incomplete OpenGraph Metadata',
        description: 'Missing og:title or og:description results in plain, low-CTR social media shares.',
        fix: 'Add <meta property="og:title" ...> and <meta property="og:description" ...> in <head>.',
        evidence: `og:title=${Boolean(ogTitle)}, og:description=${Boolean(ogDesc)}`,
      })
    );
  }

  // Heading hierarchy check (detect skipped levels like h1 -> h3 without h2)
  const headingLevels = [];
  $('h1, h2, h3, h4, h5, h6').each((_, el) => {
    headingLevels.push(Number(el.tagName.slice(1)));
  });
  let hasHeadingSkip = false;
  for (let i = 1; i < headingLevels.length; i += 1) {
    if (headingLevels[i] - headingLevels[i - 1] > 1) {
      hasHeadingSkip = true;
      break;
    }
  }
  if (headingLevels.length === 0) {
    issues.push(
      makeIssue({
        id: 'seo-headings',
        category: 'seo',
        severity: 'warning',
        title: 'No Semantic Headings Found',
        description: 'Search engines use H1–H6 headings to understand content hierarchy.',
        fix: 'Structure page sections using sequential <h1>, <h2>, and <h3> tags.',
        evidence: '0 headings',
      })
    );
  } else if (hasHeadingSkip) {
    issues.push(
      makeIssue({
        id: 'seo-headings',
        category: 'seo',
        severity: 'warning',
        title: 'Skipped Heading Hierarchy Level',
        description: 'Heading levels jump (e.g. <h1> directly to <h3>), weakening document outline.',
        fix: 'Ensure heading levels descend sequentially without skipping intermediate levels.',
        evidence: headingLevels.slice(0, 12).map((l) => `H${l}`).join(' → '),
      })
    );
  } else {
    issues.push(
      makeIssue({
        id: 'seo-headings',
        category: 'seo',
        severity: 'pass',
        title: 'Clean Heading Structure',
        description: `Detected ${headingLevels.length} headings in logical hierarchical order.`,
        fix: 'No action needed.',
        evidence: headingLevels.slice(0, 10).map((l) => `H${l}`).join(' → '),
      })
    );
  }

  // ==========================================
  // 4. PRIVACY & GDPR CHECKS
  // ==========================================
  const privacyRegex = /privacy|datenschutz|polityka\s*prywatno|gdpr|legal\/privacy|confidentialit/i;
  let privacyLinkFound = '';
  $('a[href]').each((_, el) => {
    if (privacyLinkFound) return;
    const href = $(el).attr('href') || '';
    const text = $(el).text() || '';
    if (privacyRegex.test(href) || privacyRegex.test(text)) {
      privacyLinkFound = href || text.trim();
    }
  });

  if (privacyLinkFound) {
    issues.push(
      makeIssue({
        id: 'priv-policy',
        category: 'privacy',
        severity: 'pass',
        title: 'Privacy Policy Link Detected',
        description: 'A link to a privacy policy or GDPR notice was found on the page.',
        fix: 'Ensure the policy lists data processors, retention periods, and user rights.',
        evidence: privacyLinkFound.slice(0, 120),
      })
    );
  } else {
    issues.push(
      makeIssue({
        id: 'priv-policy',
        category: 'privacy',
        severity: 'critical',
        title: 'No Privacy Policy Link Detected',
        description: 'GDPR, CCPA, and ePrivacy laws require a clearly accessible Privacy Policy link.',
        fix: 'Add a visible "Privacy Policy" link in your global footer pointing to your legal notice.',
        evidence: 'No matching <a> link found',
      })
    );
  }

  const bodyTextAndHtml = html.toLowerCase();
  const hasCookieConsentSignals =
    /cookie\s*(consent|banner|policy|settings|preferences|notice)|accept\s*cookies|onetrust|cookiebot|complianz|cookieyes|tarteaucitron|consent-banner/.test(
      bodyTextAndHtml
    );

  if (hasCookieConsentSignals) {
    issues.push(
      makeIssue({
        id: 'priv-cookies',
        category: 'privacy',
        severity: 'pass',
        title: 'Cookie / Consent Mechanism Detected',
        description: 'Page contains cookie notice or consent management platform (CMP) indicators.',
        fix: 'Verify non-essential tracking scripts remain blocked until explicit user opt-in.',
        evidence: 'Cookie/consent keywords or CMP script found',
      })
    );
  } else {
    issues.push(
      makeIssue({
        id: 'priv-cookies',
        category: 'privacy',
        severity: 'warning',
        title: 'No Cookie Consent Banner Indicators',
        description: 'No cookie policy or consent management mechanism was detected in the initial HTML.',
        fix: 'If using analytics, ads, or third-party embeds, deploy a GDPR-compliant Cookie Consent banner.',
        evidence: 'No consent keywords or CMP detected',
      })
    );
  }

  // ==========================================
  // 5. DEEP TECHNICAL & STRUCTURE CHECKS
  // ==========================================
  // Mixed content check on HTTPS pages
  if (isHttps) {
    const insecureAssets = [];
    $('img[src^="http://"], script[src^="http://"], link[href^="http://"]').each((_, el) => {
      const ref = $(el).attr('src') || $(el).attr('href');
      if (ref) insecureAssets.push(ref);
    });
    if (insecureAssets.length > 0) {
      issues.push(
        makeIssue({
          id: 'sec-mixed-content',
          category: 'security',
          severity: 'critical',
          title: `${insecureAssets.length} Insecure HTTP Asset(s) on HTTPS Page`,
          description: 'Loading scripts, stylesheets, or images over plain HTTP causes mixed-content browser warnings.',
          fix: 'Update all asset URLs to https:// or protocol-relative paths.',
          evidence: insecureAssets.slice(0, 3).join(', '),
        })
      );
    }
  }

  // Accessibility: <main> landmark & skip link
  const hasMainLandmark = $('main, [role="main"]').length > 0;
  issues.push(
    makeIssue({
      id: 'a11y-landmark-main',
      category: 'accessibility',
      severity: hasMainLandmark ? 'pass' : 'warning',
      title: hasMainLandmark ? '<main> Landmark Present' : 'Missing <main> Semantic Landmark',
      description: 'Screen reader users rely on <main> to jump directly to primary page content.',
      fix: hasMainLandmark ? 'No action needed.' : 'Wrap your primary page content inside a <main> element.',
      evidence: hasMainLandmark ? '<main> detected' : '0 <main> landmarks found',
    })
  );

  // SEO: Title length check
  if (pageTitle) {
    if (pageTitle.length < 20 || pageTitle.length > 65) {
      issues.push(
        makeIssue({
          id: 'seo-title-length',
          category: 'seo',
          severity: 'warning',
          title: `Page <title> Length Suboptimal (${pageTitle.length} chars)`,
          description: 'Search engines typically display 30–60 characters cleanly in search results.',
          fix: 'Adjust <title> to 30–60 characters with primary keywords near the front.',
          evidence: pageTitle.slice(0, 90),
        })
      );
    }
  }

  // SEO: Robots noindex check
  const robotsMeta = $('meta[name="robots"]').attr('content') || '';
  if (/noindex/i.test(robotsMeta)) {
    issues.push(
      makeIssue({
        id: 'seo-robots-noindex',
        category: 'seo',
        severity: 'critical',
        title: 'Page Blocked From Search Indexing (noindex)',
        description: 'A meta robots="noindex" directive prevents Google from indexing this page.',
        fix: 'Remove "noindex" from <meta name="robots"> if this page should rank in search.',
        evidence: robotsMeta,
      })
    );
  }

  // SEO: Structured Data (Schema.org JSON-LD)
  const jsonLdScripts = $('script[type="application/ld+json"]');
  const hasStructuredData = jsonLdScripts.length > 0;
  issues.push(
    makeIssue({
      id: 'seo-structured-data',
      category: 'seo',
      severity: hasStructuredData ? 'pass' : 'warning',
      title: hasStructuredData ? 'Structured Data (JSON-LD) Present' : 'Missing Schema.org Structured Data',
      description: 'JSON-LD structured data enables rich snippets and entity recognition in Google Search.',
      fix: hasStructuredData
        ? 'Validate schema periodically with Google Rich Results Test.'
        : 'Add a <script type="application/ld+json"> block (Organization, WebSite, or Product schema).',
      evidence: hasStructuredData ? `${jsonLdScripts.length} JSON-LD block(s) found` : '0 application/ld+json blocks',
    })
  );

  // Compute technical telemetry
  const bodyText = $('body').text().replace(/\s+/g, ' ').trim();
  const wordCount = bodyText ? bodyText.split(' ').length : 0;
  const htmlSizeKb = Math.round((Buffer.byteLength(html || '', 'utf8') / 1024) * 10) / 10;
  let internalLinks = 0;
  let externalLinks = 0;
  $('a[href]').each((_, el) => {
    const href = ($(el).attr('href') || '').trim();
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
    try {
      const resolved = new URL(href, finalUrl);
      if (resolved.hostname === finalParsed.hostname) internalLinks += 1;
      else externalLinks += 1;
    } catch {
      // ignore malformed href
    }
  });
  const telemetry = {
    htmlSizeKb,
    wordCount,
    totalImages: $('img').length,
    internalLinks,
    externalLinks,
    redirectCount: redirectCountUsed,
    hasStructuredData,
    headingCounts: {
      h1: $('h1').length,
      h2: $('h2').length,
      h3: $('h3').length,
    },
  };

  // ==========================================
  // SCORING & SUMMARY
  // ==========================================
  const byCategory = {
    accessibility: issues.filter((i) => i.category === 'accessibility'),
    security: issues.filter((i) => i.category === 'security'),
    seo: issues.filter((i) => i.category === 'seo'),
    privacy: issues.filter((i) => i.category === 'privacy'),
  };

  const scores = {
    accessibility: computeCategoryScore(byCategory.accessibility),
    security: computeCategoryScore(byCategory.security),
    seo: computeCategoryScore(byCategory.seo),
    privacy: computeCategoryScore(byCategory.privacy),
  };

  const overallScore = Math.round(
    scores.accessibility * 0.3 +
      scores.security * 0.3 +
      scores.seo * 0.25 +
      scores.privacy * 0.15
  );

  const severityOrder = { critical: 0, warning: 1, pass: 2 };
  issues.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  const counts = {
    critical: issues.filter((i) => i.severity === 'critical').length,
    warning: issues.filter((i) => i.severity === 'warning').length,
    pass: issues.filter((i) => i.severity === 'pass').length,
  };

  return {
    id: `${finalParsed.hostname}-${Date.now()}`,
    url: finalUrl,
    hostname: finalParsed.hostname,
    scannedAt: new Date().toISOString(),
    httpStatus: response.status,
    responseTimeMs,
    isHttps,
    pageTitle: pageTitle || finalParsed.hostname,
    overallScore,
    scores,
    counts,
    headers: headerStatus,
    telemetry,
    issues,
  };
}
