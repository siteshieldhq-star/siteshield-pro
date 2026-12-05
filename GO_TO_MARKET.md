# SiteShield Pro — Go-To-Market & Growth Playbook

> **Cel:** Zdobyć pierwszych **10 płacących klientów ($490–$1,490 MRR)** w 14 dni od startu, wykorzystując model **„Free Audit Hook”** (darmowy audyt jako koń trojański w sprzedaży usług agencyjnych).

---

## 1. Pozycjonowanie i Ideal Customer Profile (ICP)

### Pozycjonowanie (Value Proposition)
* **One-liner:** *White-label website audits (Accessibility, Security, Privacy & SEO) that help web agencies close $1,500+ retainer deals in 60 seconds.*
* **Kategoria:** Sales Enablement & Client Reporting Micro-SaaS dla agencji webowych i freelancerów.
* **Główny ból klienta (Pain Point):** Agencje tracą godziny na ręczne przeklikiwanie Lighthouse, sprawdzanie nagłówków bezpieczeństwa, RODO/cookies i WCAG przed rozmową sprzedażową — albo wysyłają brzydkie raporty z darmowych narzędzi z cudzym logo.
* **Obietnica ROI:** Wygeneruj raport White-Label z Twoim logo w 60 sekund, wyślij go potencjalnemu klientowi jako „darmowy przegląd techniczny” i zamień zimnego leada w płatny projekt naprawczy ($500–$3,000) lub miesięczny retainer ($300+/mo). **1 zamknięty klient zwraca koszt SiteShield Pro na 2 lata.**

### Ideal Customer Profile (ICP)

| Segment | Wielkość / Przychód | Główna motywacja | Dlaczego kupują szybko |
| :--- | :--- | :--- | :--- |
| **Małe agencje Web / WordPress / Shopify** | 2–15 osób, $10k–$80k MRR | Potrzebują powtarzalnego lejka na „maintenance retainers” i audyty przed sprzedażą redesignu | Chcą profesjonalnego raportu PDF/HTML pod własną marką bez budowania własnych narzędzi |
| **Freelancerzy Webflow / WordPress / Next.js** | Solo, $3k–$15k/mo | Wyróżnienie się na tle konkurencji na Upwork, LinkedIn i w cold mailach | Raport z konkretną listą błędów (WCAG/GDPR/SSL/SEO) natychmiast buduje autorytet eksperta |
| **Konsultanci CRO & SEO** | 1–5 osób | Szybki pre-audit techniczny jako lead magnet na landing page lub w outreachu | Łączy 4 obszary (Accessibility + Security + Privacy + SEO) w jednym czytelnym wyniku |

**Kluczowe triggery zakupowe (Buying Triggers):**
1. Nowy wymóg **European Accessibility Act (EAA)** (obowiązujący od 2025/2026) — klienci boją się kar za brak WCAG 2.1 AA.
2. Rosnąca presja na **GDPR / Cookie Consent** oraz nagłówki bezpieczeństwa (CSP, HSTS).
3. Agencja właśnie straciła klienta lub szuka sposobu na dosprzedaż (upsell) pakietów opieki technicznej obecnym klientom.

---

## 2. Strategia Cenowa i Monetyzacja

Model **Product-Led Sales**: darmowy plan służy jako bezpłatne narzędzie do przetestowania jakości audytu, a limity i **White-Label** wymuszają naturalny upgrade przy pierwszym kliencie.

| Funkcja / Limit | **Free ($0/mo)** | **Pro Agency ($49/mo)** *(Most Popular)* | **Scale White-Label ($149/mo)** |
| :--- | :---: | :---: | :---: |
| **Audyty miesięcznie** | 3 audyty / mc | 50 audytów / mc | Nielimitowane audyty |
| **4-filarowy skan** *(Accessibility, Security, Privacy, SEO)* | ✅ Pełny skan | ✅ Pełny skan | ✅ Pełny skan |
| **Eksport raportu** | Podgląd online + watermark SiteShield | PDF / HTML bez watermarku | PDF / HTML + własna domena (`audit.twojaagencja.pl`) |
| **White-Label (Logo & Kolory marki)** | ❌ | ✅ Logo agencji + dane kontaktowe | ✅ Pełny White-Label + własne CTA w raporcie |
| **Lead Capture Widget (Embed na stronę)** | ❌ | 1 widget | Nielimitowane widgety + Webhook / Zapier |
| **Harmonogram monitoringu** | ❌ | Tygodniowy alert dla 10 domen | Codzienny monitoring dla 100 domen |
| **Użytkownicy (Team Seats)** | 1 | 3 | 10 + API Access |

* **Annual Discount:** 2 miesiące gratis przy płatności rocznej ($490/rok za Pro, $1,490/rok za Scale) — natychmiastowy zastrzyk gotówki (cashflow).
* **Psychologia ceny:** Przy $49/mo agencja potrzebuje **jednego** zlecenia za $150, żeby wyjść 3x na plus.

---

## 3. Dokładna konfiguracja płatności: Stripe vs Lemon Squeezy

> [!TIP]
> **Rekomendacja:** Jeśli sprzedajesz globalnie (USA + EU) jako jednoosobowa firma / mały zespół w PL i nie chcesz ręcznie rozliczać podatku VAT MOSS / Sales Tax w 50 krajach, wybierz **Lemon Squeezy** (Merchant of Record — wystawia faktury i odprowadza VAT/GST za Ciebie). Jeśli masz już firmę podpiętą pod **Stripe** i używasz Stripe Tax, użyj Stripe.

### Wariant A: Lemon Squeezy (Najszybszy start — Merchant of Record)
1. **Konto i weryfikacja:** Załóż konto na `lemonsqueezy.com`, dodaj dane firmy/JDG, numer konta bankowego (payouts w USD/EUR/PLN) i przejdź weryfikację sklepu (zazwyczaj 24–48h — wymagany działający landing page z Pricingiem, Regulaminem i Polityką Prywatności).
2. **Utwórz 2 produkty subskrypcyjne:**
   * `SiteShield Pro — Pro Agency`: Monthly `$49.00` + Yearly `$490.00` (włącz 7-day free trial opcjonalnie lub brak triala przy istniejącym planie Free).
   * `SiteShield Pro — Scale White-Label`: Monthly `$149.00` + Yearly `$1,490.00`.
3. **Checkout Overlay / Redirect:** Skopiuj Checkout URL dla każdego wariantu i podepnij pod przyciski `Upgrade to Pro` / `Upgrade to Scale` przekazując `?checkout[custom][user_id]=USER_ID&checkout[email]=USER_EMAIL`.
4. **Webhooki (`Settings -> Webhooks`):**
   * Endpoint: `https://twojadomena.com/api/webhooks/lemonsqueezy`
   * Zaznacz zdarzenia: `subscription_created`, `subscription_updated`, `subscription_cancelled`, `subscription_payment_success`, `subscription_payment_failed`.
   * Zapisz `Signing Secret` w `.env` jako `LEMONSQUEEZY_WEBHOOK_SECRET` i weryfikuj podpis HMAC-SHA256.
5. **Customer Portal:** Włącz link do wbudowanego Customer Portal, aby klienci mogli sami pobierać faktury VAT i zmieniać karty.

### Wariant B: Stripe (Pełna kontrola i najniższe prowizje)
1. **Produkty i Ceny (`Stripe Dashboard -> Product catalog`):**
   * Utwórz produkt `Pro Agency` -> dodaj dwie ceny recurring: `$49/month` oraz `$490/year`.
   * Utwórz produkt `Scale White-Label` -> dodaj dwie ceny recurring: `$149/month` oraz `$1,490/year`.
   * Włącz **Stripe Tax** (automatyczne naliczanie VAT dla klientów z UE i zbieranie numeru NIP/VAT ID na checkoucie).
2. **Checkout Session (`POST /api/checkout`):**
   * Twórz sesję z `mode: 'subscription'`, `allow_promotion_codes: true`, `tax_id_collection: { enabled: true }`, `client_reference_id: userId`.
3. **Customer Portal (`Billing -> Customer Portal`):**
   * Aktywuj możliwość zmiany planu (upgrade/downgrade z proporcjonalnym rozliczeniem — proration), anulowania i pobierania faktur.
4. **Webhook (`Developers -> Webhooks`):**
   * Endpoint: `https://twojadomena.com/api/webhooks/stripe`
   * Zdarzenia: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`.
   * Zapisz `STRIPE_WEBHOOK_SECRET` i aktualizuj pole `plan` (`free` | `pro` | `scale`) w bazie użytkowników.

---

## 4. 14-Dniowy Plan Startowy: Od 0 do pierwszych 10 klientów ($490–$1,490 MRR)

**Zasada naczelna:** Nie buduj nowych funkcji przez 14 dni. 100% czasu idzie w dystrybucję, audyty na żywo i rozmowy z agencjami.

### Tydzień 1: Walidacja, Proof & Pierwsze Płatności (Dni 1–7)
* **Dzień 1 — Setup & „Dogfooding”:**
  * Wygeneruj 5 wzorcowych raportów White-Label dla znanych stron lub lokalnych firm.
  * Przygotuj 60-sekundowe nagranie Loom pokazujące: *wpisujesz URL -> pobierasz brandowany raport -> wysyłasz do klienta*.
  * Podepnij Stripe/Lemon Squeezy i przetestuj pełną ścieżkę płatności.
* **Dzień 2 — Lista 100 Targetów (ICP):**
  * Zbuduj listę 50 małych agencji WordPress/Webflow (Clutch, Google Maps, LinkedIn) i 50 aktywnych freelancerów (Twitter/X, grupy Webflow/WordPress, Upwork).
  * Zrób szybki skan ich **własnych** stron agencyjnych (często agencje mają błędy WCAG/SSL na własnej stronie — to idealny haczyk!).
* **Dzień 3–4 — Pierwsza fala Cold Outreach (50 wiadomości):**
  * Wyślij po 25 spersonalizowanych maili + 25 DM-ów na LinkedIn dziennie z **gotowym linkiem/PDF-em do audytu ich strony** (Szablon #1 i #2 poniżej).
  * Cel: min. 15 odpowiedzi i 5 darmowych kont testowych.
* **Dzień 5 — Grupy branżowe & Społeczności (Zero-spam value drop):**
  * Opublikuj w 3–5 społecznościach (r/web_design, r/freelance, grupy Webflow/WordPress na FB/Slacku/Discordzie) post typu: *„Zbudowałem narzędzie, które w 30s robi audyt WCAG + Security + Privacy + SEO — dajcie URL w komentarzu, wygeneruję Wam darmowy raport PDF dla Waszego klienta”*.
* **Dzień 6–7 — Follow-up & Pierwsza konwersja:**
  * Wykonaj follow-up do osób, które pobrały raport lub założyły konto Free.
  * Zaproponuj **Founder's Deal** pierwszym 5 użytkownikom: *„Jeśli wykupisz Pro dziś ($49/mo), dorzucam 1-on-1 setup Twojego brandingu + szablon oferty sprzedażowej dla Twoich klientów”*. **Cel końca Tygodnia 1: 2–3 płacących klientów.**

### Tydzień 2: Launch Publiczny, Skalowanie Outreachu & Domknięcie 10 Klientów (Dni 8–14)
* **Dzień 8 — Druga fala Outreach (50 kolejnych agencji):**
  * Zmień kąt na **European Accessibility Act (EAA) / WCAG 2.1 + Privacy** (Szablon #3 — pilność prawna).
* **Dzień 9 — Launch na IndieHackers + Reddit (`r/SaaS`, `r/entrepreneur`):**
  * Opublikuj historię budowania i pokaz konkretnych liczb (ile błędów znaleziono na 100 stronach agencji).
* **Dzień 10 — Launch na Product Hunt:**
  * Start o 00:01 PST (09:01 czasu polskiego).
  * Wyślij wiadomość do dotychczasowych testerów i znajomych z branży o wsparcie w pierwszych 4 godzinach.
  * Aktywnie odpowiadaj na każdy komentarz i generuj audyty na żywo dla komentujących.
* **Dzień 11–12 — Konwersja ruchu z Launchu:**
  * Każdemu nowemu użytkownikowi Free, który wygeneruje min. 1 audyt, wyślij krótkiego, osobistego maila (nie automatycznego newslettera) z pytaniem, dla jakiego klienta robił audyt i propozycją odblokowania White-Label.
* **Dzień 13 — Upsell do Scale ($149/mo):**
  * Zidentyfikuj 2–3 najbardziej aktywne agencje z planu Pro i zaproponuj im przejście na Scale (własna domena `audit.agencja.pl` + nielimitowane audyty + embed widget na ich stronę główną jako generator leadów).
* **Dzień 14 — Retrospekcja i pętla wzrostu:**
  * Zbierz 3 krótkie opinie (testimonials) od pierwszych płacących agencji i wrzuć je na landing page nad linią zgięcia.
  * **Cel końca Dnia 14:** 10 płacących klientów = **$490–$1,490 MRR**.

---

## 5. Szablony Cold Outreach (Gotowe do wysyłki)

> **Zasada:** Nigdy nie sprzedawaj narzędzia w pierwszym zdaniu. Sprzedawaj **wynik audytu** konkretnej strony (agencji lub jej klienta).

### Szablon 1: Cold Email — „Audyt strony agencji” (Haczyk na własne błędy + upsell dla ich klientów)
**Temat:** `Quick accessibility & security check for {{agency_name}}` *(lub `Found 4 issues on {{agency_domain}}`)*

```text
Hi {{first_name}},

I was checking out {{agency_name}}’s portfolio — really clean work on {{recent_project_or_niche}}.

Out of curiosity, I ran a quick automated scan on {{agency_domain}} across Accessibility (WCAG), Security Headers, Privacy/GDPR, and SEO. It flagged {{issue_count}} quick wins (like missing {{specific_issue_e.g., CSP header / alt tags / cookie consent gap}}).

Here’s the full white-label PDF report (no sign-up needed): [LINK_TO_REPORT]

The reason I’m reaching out: we built SiteShield Pro so agencies like yours can generate this exact 4-pillar audit with YOUR own logo in 60 seconds — and send it to prospects to close $1,000+ maintenance retainers or redesigns.

Want me to set up a free white-label sample with {{agency_name}}’s logo so you can test it on your next sales call?

Best,
{{your_name}}
Founder, SiteShield Pro
```

### Szablon 2: LinkedIn DM — Krótki „Permission-Based” Hook (Dla freelancerów Webflow / WordPress / Shopify)
```text
Hey {{first_name}}, love the Webflow/WP sites you’re shipping lately.

Quick question: when you pitch a new client for a redesign or monthly care plan, how are you currently showing them what’s broken on their old site (WCAG, security headers, GDPR, SEO)?

I built a tool (SiteShield Pro) that turns any URL into a branded PDF audit under your name in 60 seconds. Happy to generate a free sample report for one of your prospects' sites right now so you can see if it helps you close them — just drop me a URL!
```

### Szablon 3: Cold Email — Kąt „Compliance / EAA & Retainers” (Dla agencji z klientami z UE/UK/US)
**Temat:** `Turning WCAG & GDPR compliance into $500/mo retainers`

```text
Hi {{first_name}},

With accessibility enforcement (EAA / ADA) and privacy audits ramping up, most business owners have no idea their website is exposed — until an agency shows them a clear, visual breakdown.

Instead of spending 45 minutes stitching together Lighthouse, SSL checkers, and cookie scanners before a discovery call, SiteShield Pro runs all 4 checks (Accessibility, Security, Privacy, SEO) in one click and outputs a client-ready PDF with your agency's branding.

Agencies use it to:
1. Land discovery calls by sending a "Free Site Health Check" to cold leads.
2. Upsell existing clients into $300–$800/mo maintenance retainers.

You can run 3 full audits for free at [LINK] — or reply with a client URL and I’ll send back a white-labeled sample for you to use today.

Cheers,
{{your_name}}
```

---

## 6. Copy na Launch: Product Hunt & IndieHackers

### Product Hunt Launch Copy

* **Product Name:** SiteShield Pro
* **Tagline (max 60 znaków):** `White-label WCAG, security & SEO audits for web agencies` *(56 znaków)*
* **Topics:** `SaaS`, `Developer Tools`, `Marketing`, `Design Tools`, `Productivity`
* **Description (First Comment / Maker Comment):**

```markdown
Hey Product Hunt! 👋

I’m [Twoje Imię], maker of **SiteShield Pro**.

**The Problem:**
Every web agency and freelancer knows the pain of preparing for a client discovery call. You run Lighthouse for SEO/performance, open another tab to check SSL & security headers, manually inspect GDPR cookie banners, and guess at WCAG accessibility issues — then paste screenshots into a Google Doc.

**The Solution:**
SiteShield Pro combines **Accessibility (WCAG), Security, Privacy, and SEO** into a single 60-second scan — and turns it into a **white-label report with your agency’s logo**.

Agencies use it in two ways:
1. **Trojan Horse Sales:** Send a free branded audit to a cold prospect -> show them exact, fixable issues -> close a $1,500+ fix or monthly care retainer.
2. **Client Retention:** Prove ongoing value to existing maintenance clients with scheduled monitoring.

**Pricing:**
- **Free ($0/mo):** 3 audits/mo to test the engine.
- **Pro Agency ($49/mo):** 50 audits/mo + White-Label PDF/HTML + Lead Capture Widget.
- **Scale ($149/mo):** Unlimited audits + custom domain (`audit.youragency.com`) + API.

🎁 **Product Hunt Special:** Use code `PHLAUNCH25` for 25% off your first 3 months on Pro or Scale.

Drop a URL in the comments and I’ll run a live audit for you right now! Would love your brutal feedback. 🚀
```

### IndieHackers Launch Post

* **Title:** `I built a white-label 4-pillar audit tool (Accessibility, Security, Privacy, SEO) to help web agencies close retainers — here is our launch playbook`
* **Body:**

```markdown
Hey IH!

For the last few weeks, I’ve been building **SiteShield Pro** — a micro-SaaS specifically designed for web agencies and freelance WordPress/Webflow/Shopify developers.

**Why this niche?**
General SEO audit tools are a bloodbath (Ahrefs, Semrush, etc.). Instead of competing on deep keyword research, I focused on **sales enablement for agencies**. 

When an agency pitches a local business or mid-market company, the client doesn't care about "canonical tag ratios." They care about:
1. *Am I going to get sued/fined for Accessibility (ADA/EAA) or Privacy (GDPR)?*
2. *Is my site secure?*
3. *Why am I losing traffic?*

SiteShield Pro scans all 4 pillars in 60 seconds and outputs a clean, client-ready **White-Label report** that agencies can put their own logo on.

**Monetization:**
- $0 Free (3 audits/mo)
- $49/mo Pro Agency (50 audits/mo + white-label)
- $149/mo Scale (Unlimited + custom domain + embeddable lead widget)

**Goal for the next 14 days:**
Get our first 10 paying agencies ($490–$1,490 MRR) using a "Free Audit Hook" cold outreach strategy — literally sending prospects a finished report of their own site before asking for anything.

Check it out here: [LINK]
If you run an agency or freelance, drop your site below and I’ll run a scan for you. Feedback on the pricing and positioning is super welcome!
```
