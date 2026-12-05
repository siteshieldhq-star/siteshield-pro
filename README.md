# SiteShield Pro — White-Label Client Website Audit SaaS

**SiteShield Pro** is a B2B Micro-SaaS built for web agencies, WordPress/Webflow/Shopify freelancers, and SEO/CRO consultants. It turns any client or prospect URL into a 4-pillar audit (**Accessibility / WCAG, Security Headers, Technical SEO, Privacy / GDPR**) and generates a **White-Label HTML/PDF Report** branded with your agency's name and colors.

---

## Quick Start

```powershell
# 1. Install dependencies (if not already installed)
npm install

# 2. Run in development mode (API on :3001 + Vite on :5173)
npm run dev

# 3. Or build & run in production mode (serves everything on :3000)
npm run build
npm start
```

Open `http://localhost:3000` (production) or `http://localhost:5173` (dev).

---

## Environment Variables

Copy `.env.example` to `.env` and configure:
- `PORT` — HTTP port (default `3000`)
- `STRIPE_CHECKOUT_URL` — Optional Stripe / Lemon Squeezy checkout URL for live payments

---

## Project Structure

- `server/index.mjs` — Express API (`/api/health`, `/api/scan`, `/api/sites`, `/api/settings`, `/api/checkout`) + security headers + static `dist/` serving
- `server/scanner.mjs` — Real HTML/header audit engine with SSRF protection (blocks private/loopback/IPv6-mapped IPs and validates redirect hops) and 2MB response cap
- `server/store.mjs` — JSON persistence (`data/db.json`) + monthly plan quota enforcement (`free`: 3/mo, `pro`: 50/mo, `scale`: unlimited)
- `src/` — React + Vite + Tailwind v4 frontend (Landing Page, ROI Calculator, Pricing, Agency Dashboard, White-Label Report Export)
- `GO_TO_MARKET.md` — 14-day launch plan to first 10 paying customers, Stripe/Lemon Squeezy setup, and cold outreach templates
- `AGENTS.md` — AI-run software company orchestration rules for this workspace
