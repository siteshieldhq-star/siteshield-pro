export const FIX_GUIDES = {
  '/fix/webflow-csp-header': {
    path: '/fix/webflow-csp-header',
    type: 'fix',
    badge: 'Webflow Security Fix',
    title: 'How to Fix Missing CSP Header in Webflow',
    seoTitle: 'How to Fix Missing CSP Header in Webflow (Copy-Paste Guide) — SiteShield Pro',
    seoDescription:
      'Step-by-step guide to adding a Content-Security-Policy (CSP) header to Webflow using Cloudflare Transform Rules or meta tags, plus a live CSP scanner.',
    subtitle:
      'Webflow hosting does not expose raw HTTP response headers natively. Use Cloudflare Transform Rules (recommended) or a baseline meta CSP tag in Custom Code to protect client sites from XSS.',
    placeholder: 'https://your-webflow-site.com',
    ctaLabel: 'Test Webflow CSP',
    checklist: [
      'Allow Webflow CDN (cdn.prod.website-files.com) for scripts & assets',
      'Whitelist Google Fonts & Google Tag Manager without breaking analytics',
      'Verify Content-Security-Policy header is detected in live HTTP scan',
      'Export white-label PDF proof for your Webflow care-plan client',
    ],
    snippets: [
      {
        title: 'Option A: Webflow Head Code (Client-Side Meta Fallback)',
        description: 'For a quick baseline in Webflow Project Settings → Custom Code → Head Code (note: HTTP response header scanners require Option B below):',
        code: `<meta http-equiv="Content-Security-Policy" content="default-src 'self' https://cdn.prod.website-files.com; script-src 'self' 'unsafe-inline' https://cdn.prod.website-files.com https://www.googletagmanager.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: https:; font-src 'self' https://fonts.gstatic.com;">`,
      },
      {
        title: 'Option B: Cloudflare Response Header Transform Rule',
        description: 'Set HTTP Response Header Name = Content-Security-Policy in Cloudflare Rules:',
        code: `default-src 'self' https://cdn.prod.website-files.com; script-src 'self' 'unsafe-inline' https://cdn.prod.website-files.com https://www.googletagmanager.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: https:; font-src 'self' https://fonts.gstatic.com; frame-ancestors 'self';`,
      },
    ],
  },
  '/fix/wordpress-hsts-headers': {
    path: '/fix/wordpress-hsts-headers',
    type: 'fix',
    badge: 'WordPress Security Fix',
    title: 'How to Fix Missing HSTS & Security Headers in WordPress',
    seoTitle: 'How to Fix Missing HSTS & Security Headers in WordPress (Nginx & Apache) — SiteShield Pro',
    seoDescription:
      'Copy-paste Nginx, Apache .htaccess, and WordPress snippets to enable Strict-Transport-Security (HSTS) and pass client security audits.',
    subtitle:
      '55% of audited agency websites lack Strict-Transport-Security (HSTS). Add these battle-tested headers to your Nginx server block or Apache .htaccess in under 2 minutes.',
    placeholder: 'https://your-wordpress-site.com',
    ctaLabel: 'Check WordPress HSTS',
    checklist: [
      'Enforces HTTPS connections for 1 year (max-age=31536000)',
      'Protects subdomains with includeSubDomains',
      'Pairs with X-Content-Type-Options: nosniff & Referrer-Policy',
      'Verify live headers instantly with SiteShield Pro',
    ],
    snippets: [
      {
        title: 'Nginx server { } Block',
        description: 'Add inside your WordPress Nginx virtual host configuration and reload Nginx:',
        code: `add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-Frame-Options "SAMEORIGIN" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;`,
      },
      {
        title: 'Apache .htaccess',
        description: 'Add to the top of your WordPress root .htaccess file (requires mod_headers):',
        code: `<IfModule mod_headers.c>
  Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains; preload"
  Header always set X-Content-Type-Options "nosniff"
  Header always set X-Frame-Options "SAMEORIGIN"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
</IfModule>`,
      },
    ],
  },
  '/fix/shopify-wcag-alt-text': {
    path: '/fix/shopify-wcag-alt-text',
    type: 'fix',
    badge: 'Shopify WCAG Fix',
    title: 'How to Fix Missing Image Alt Text in Shopify',
    seoTitle: 'How to Fix Missing Image Alt Text in Shopify for WCAG 2.2 Compliance — SiteShield Pro',
    seoDescription:
      'Audit your Shopify store for missing img alt attributes and fix Liquid templates to pass WCAG 2.2 accessibility checks.',
    subtitle:
      'Missing product and hero image alt attributes violate WCAG 1.1.1 and hurt Google Image SEO. Use this Liquid fallback pattern so no Shopify image ever ships without an alt attribute.',
    placeholder: 'https://your-shopify-store.com',
    ctaLabel: 'Scan Shopify Alt Text',
    checklist: [
      'Scans every <img> tag on the storefront for missing alt attributes',
      'Provides Liquid fallback to product/section title when alt is blank',
      'Marks decorative divider icons with alt="" for screen readers',
      'Generates a WCAG compliance report for e-commerce clients',
    ],
    snippets: [
      {
        title: 'Shopify Liquid Image Tag with Safe Fallback',
        description: 'Update product-card.liquid or image snippets in your theme:',
        code: `{{ image | image_url: width: 1200 | image_tag:
  loading: 'lazy',
  alt: image.alt | default: product.title | escape
}}`,
      },
      {
        title: 'Decorative Icon / SVG Pattern',
        description: 'Ensure purely decorative theme graphics are hidden from screen readers:',
        code: `<img src="{{ 'divider.svg' | asset_url }}" alt="" role="presentation" />`,
      },
    ],
  },
  '/fix/missing-form-labels-wcag': {
    path: '/fix/missing-form-labels-wcag',
    type: 'fix',
    badge: 'WCAG 2.2 AA Fix',
    title: 'How to Fix Missing Form Labels for WCAG 2.2 & EAA',
    seoTitle: 'How to Fix Missing Form Labels for WCAG 2.2 AA & EAA Compliance — SiteShield Pro',
    seoDescription:
      'Detect unlabeled inputs across lead-gen forms and fix them with accessible label and aria-label HTML patterns.',
    subtitle:
      '25% of agency websites fail basic form label checks—especially newsletter and contact forms that rely only on placeholder text. Fix them cleanly with semantic labels.',
    placeholder: 'https://example.com/contact',
    ctaLabel: 'Scan Form Labels',
    checklist: [
      'Detects <input>, <select>, and <textarea> missing <label> or aria-label',
      'Replaces placeholder-only patterns with accessible labels',
      'Supports visually hidden .sr-only labels for minimal UI designs',
      'Helps meet European Accessibility Act (EAA) & ADA standards',
    ],
    snippets: [
      {
        title: 'Explicit <label for="..."> Association',
        description: 'Recommended pattern for all contact, checkout, and lead-gen inputs:',
        code: `<label for="work-email">Work Email</label>
<input id="work-email" type="email" name="email" placeholder="alex@company.com" required />`,
      },
      {
        title: 'Compact Search / Newsletter Bar with aria-label',
        description: 'When space does not allow a visible label, add aria-label:',
        code: `<input type="search" name="q" aria-label="Search site articles" placeholder="Search..." />`,
      },
    ],
  },
  '/fix/gdpr-cookie-consent-checklist': {
    path: '/fix/gdpr-cookie-consent-checklist',
    type: 'fix',
    badge: 'GDPR & Privacy Guide',
    title: 'GDPR Cookie Consent & Privacy Policy Checklist',
    seoTitle: 'GDPR Cookie Consent & Privacy Policy Checklist for Agencies — SiteShield Pro',
    seoDescription:
      'Verify privacy policy links, cookie consent indicators, and HTTPS privacy headers on client websites with an automated scan.',
    subtitle:
      'Before launching any EU/UK client site, verify that a Privacy Policy link is visible in the footer, a Cookie Consent / CMP indicator is present, and HTTPS + Referrer-Policy headers are configured.',
    placeholder: 'https://client-eu-site.com',
    ctaLabel: 'Scan GDPR Readiness',
    checklist: [
      'Detects discoverable Privacy Policy / GDPR notice links',
      'Checks for Cookie Consent / CMP indicators in HTML',
      'Verifies HTTPS transport & Referrer-Policy privacy header',
      'Generates client-ready compliance summary reports',
    ],
    snippets: [
      {
        title: 'Google Consent Mode v2 (Default Denied)',
        description: 'Place before gtag.js / Google Tag Manager in <head>:',
        code: `<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('consent', 'default', {
    'ad_storage': 'denied',
    'ad_user_data': 'denied',
    'ad_personalization': 'denied',
    'analytics_storage': 'denied'
  });
</script>`,
      },
    ],
  },
  '/fix/missing-meta-description-seo': {
    path: '/fix/missing-meta-description-seo',
    type: 'fix',
    badge: 'Technical SEO Fix',
    title: 'How to Fix Missing or Short Meta Descriptions',
    seoTitle: 'How to Fix Missing or Short Meta Descriptions for Technical SEO — SiteShield Pro',
    seoDescription:
      'Check every landing page for optimal 110–160 character meta descriptions and boost organic search click-through rates.',
    subtitle:
      'Pages without a concise 110–160 character meta description let search engines guess random snippets. Audit your URL and drop in a clean, conversion-focused meta tag.',
    placeholder: 'https://example.com',
    ctaLabel: 'Check Meta Description',
    checklist: [
      'Verifies <meta name="description"> presence in <head>',
      'Checks optimal character length (110–160 characters)',
      'Validates matching Open Graph og:description for social shares',
      'Audits <title> length and H1 hierarchy simultaneously',
    ],
    snippets: [
      {
        title: 'Optimal Meta Description & OG Snippet',
        description: 'Place inside your page <head>:',
        code: `<meta name="description" content="Get a 3-second WCAG accessibility, security header, GDPR, and technical SEO audit with white-label PDF reports for your agency clients." />
<meta property="og:description" content="Get a 3-second WCAG accessibility, security header, GDPR, and technical SEO audit with white-label PDF reports." />`,
      },
    ],
  },
  '/fix/canonical-tag-duplicate-seo': {
    path: '/fix/canonical-tag-duplicate-seo',
    type: 'fix',
    badge: 'Technical SEO Fix',
    title: 'How to Fix Missing Canonical Tags & Duplicate URLs',
    seoTitle: 'How to Fix Missing Canonical Tags & Duplicate Content in Technical SEO — SiteShield Pro',
    seoDescription:
      'Detect missing rel="canonical" tags across client websites and prevent duplicate URL indexing issues.',
    subtitle:
      'UTM parameters, trailing slashes, and www/non-www variants split your link equity unless a self-referencing rel="canonical" tag tells Google which URL is authoritative.',
    placeholder: 'https://example.com/blog',
    ctaLabel: 'Check Canonical Tag',
    checklist: [
      'Detects <link rel="canonical" href="..."> in document <head>',
      'Ensures canonical URL uses HTTPS and absolute path',
      'Prevents UTM/query-string duplicate indexing',
      'Verifies indexability alongside robots meta directives',
    ],
    snippets: [
      {
        title: 'Self-Referencing Canonical Tag',
        description: 'Include one absolute canonical link per indexable page:',
        code: `<link rel="canonical" href="https://example.com/your-page-slug" />`,
      },
    ],
  },
  '/fix/x-frame-options-clickjacking': {
    path: '/fix/x-frame-options-clickjacking',
    type: 'fix',
    badge: 'Security Header Fix',
    title: 'How to Fix Missing X-Frame-Options & Clickjacking',
    seoTitle: 'How to Fix Missing X-Frame-Options & Clickjacking Protection — SiteShield Pro',
    seoDescription:
      'Add X-Frame-Options SAMEORIGIN and CSP frame-ancestors headers on Nginx, Apache, and Cloudflare in 2 minutes.',
    subtitle:
      'Without X-Frame-Options or CSP frame-ancestors, attackers can embed your client’s login or checkout page inside an invisible iframe to hijack clicks.',
    placeholder: 'https://example.com',
    ctaLabel: 'Check Clickjacking Protection',
    checklist: [
      'Checks X-Frame-Options (DENY or SAMEORIGIN)',
      'Checks modern CSP frame-ancestors directive',
      'Protects admin panels, forms, and checkout flows',
      'Verifies fix live with an automated scan',
    ],
    snippets: [
      {
        title: 'Nginx / Express Header Config',
        description: 'Send both X-Frame-Options and CSP frame-ancestors for full browser coverage:',
        code: `add_header X-Frame-Options "SAMEORIGIN" always;
add_header Content-Security-Policy "frame-ancestors 'self';" always;`,
      },
    ],
  },
  '/alternatives/seoptimer-alternative': {
    path: '/alternatives/seoptimer-alternative',
    type: 'alternative',
    badge: 'Agency Comparison',
    title: 'SiteShield Pro vs SEOptimer: The Modern 4-Pillar Agency Alternative',
    seoTitle: 'Best SEOptimer Alternative for Agencies (4-Pillar Security, WCAG, GDPR & SEO) — SiteShield Pro',
    seoDescription:
      'Compare SiteShield Pro vs SEOptimer: why agencies switch for CSP/HSTS security headers, WCAG accessibility, GDPR checks, and $49/mo white-label reports.',
    subtitle:
      'SEOptimer focuses mainly on legacy SEO checklists. SiteShield Pro combines Technical SEO with Security Headers (CSP/HSTS), WCAG 2.2 Accessibility, and GDPR Privacy in one white-label report.',
    placeholder: 'https://your-client-site.com',
    ctaLabel: 'Try SiteShield Pro Free',
    checklist: [
      '4-Pillar Coverage: WCAG Accessibility + Security Headers + GDPR + SEO',
      'White-Label HTML & Print-Ready PDF Reports at $49/mo',
      'Embeddable Agency Lead-Gen Widget included',
      'Shareable public /r/:id report links with custom branding',
    ],
    comparisonRows: [
      { feature: 'WCAG Accessibility Audit (Alt, Form Labels, ARIA)', siteshield: 'Included', competitor: 'Limited' },
      { feature: 'Security Headers (CSP, HSTS, X-Frame-Options)', siteshield: 'Deep Check + Fix Snippets', competitor: 'Basic' },
      { feature: 'GDPR & Cookie Consent Indicators', siteshield: 'Included', competitor: 'Not Included' },
      { feature: 'White-Label PDF & HTML Reports', siteshield: '$49/mo (Pro)', competitor: '$59+/mo' },
      { feature: 'Embeddable Lead-Gen Widget', siteshield: 'Included', competitor: 'Higher Tiers Only' },
    ],
  },
  '/alternatives/mywebaudit-alternative': {
    path: '/alternatives/mywebaudit-alternative',
    type: 'alternative',
    badge: 'Agency Comparison',
    title: 'SiteShield Pro vs MyWebAudit: Faster Audits, Transparent $49/mo Pricing',
    seoTitle: 'Best MyWebAudit Alternative for Web Agencies ($49/mo White-Label) — SiteShield Pro',
    seoDescription:
      'Compare SiteShield Pro vs MyWebAudit: fast automated 4-pillar audits, embeddable lead widget, and instant white-label HTML/PDF reports.',
    subtitle:
      'Stop paying $100+/mo or manually filling out audit questionnaires. SiteShield Pro runs a fast automated 4-pillar scan and generates client-ready white-label reports immediately.',
    placeholder: 'https://your-client-site.com',
    ctaLabel: 'Run Live Audit',
    checklist: [
      'Fast automated live URL scan (no manual checklist filling)',
      'Transparent $49/mo Pro & $149/mo Scale pricing',
      'Shareable /r/:id public links & 90+ Verified Embed Badge',
      'Built-in Lead Widget + Captured Leads CRM table',
    ],
    comparisonRows: [
      { feature: 'Automated Live Scan', siteshield: 'Yes (Zero Manual Work)', competitor: 'Semi-Manual Points' },
      { feature: '4-Pillar Score (A11y, Security, Privacy, SEO)', siteshield: 'Included', competitor: 'Add-ons / Templates' },
      { feature: 'Starting White-Label Price', siteshield: '$49/mo', competitor: '$79–$149/mo' },
      { feature: 'Shareable Public Report URL (/r/:id)', siteshield: 'Included', competitor: 'Included' },
      { feature: '90+ Verified Trust Badge', siteshield: 'Included', competitor: 'Not Included' },
    ],
  },
};
