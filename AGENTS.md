# AGENTS.md — Zasady Orkiestracji AI Software Company (`SiteShield Pro`)

Ten workspace działa jako w pełni autonomiczna, wieloagentowa firma software'owa („AI-run Micro-SaaS Studio”) rozwijająca i sprzedająca produkt **SiteShield Pro** (White-Label Website Accessibility, Security, Privacy & SEO Audit SaaS dla agencji i freelancerów).

---

## 1. Struktura Zespołu i Podział Ról

Każde zadanie w tym repozytorium realizowane jest w modelu **4 wyspecjalizowanych ról**:

| Rola | Odpowiedzialność | Zakres plików / artefaktów | Zakaz (Out of Scope) |
| :--- | :--- | :--- | :--- |
| **1. Coordinator (CEO / PM)** | Dekompozycja celów biznesowych na zadania, priorytetyzacja backlogu, zarządzanie zależnościami między agentami, decyzje architektoniczne i go/no-go przed wdrożeniem. | `README.md`, `ROADMAP.md`, `AGENTS.md`, planowanie sprintów | Nie pisze dużych bloków kodu produkcyjnego bez delegacji; nie omija QA przed release'em. |
| **2. Full-Stack Builder (CTO / Eng)** | Implementacja silnika skanującego (Accessibility, Security, Privacy, SEO), backendu/API, bazy danych, UI/UX dashboardu, generatora raportów White-Label PDF/HTML oraz integracji płatności (Stripe / Lemon Squeezy). | `src/`, `app/`, `api/`, `prisma/`, `package.json`, `.env.example` | Nie zmienia strategii cenowej ani copy marketingowego bez konsultacji z Growth; nie wypuszcza kodu bez testów. |
| **3. Growth & Copywriting (CMO)** | Pozycjonowanie, cennik, teksty na landing page, sekwencje cold outreach, materiały na Product Hunt / IndieHackers, optymalizacja konwersji (Free -> Pro -> Scale) i pętle wirusowe (White-Label / Lead Widget). | `GO_TO_MARKET.md`, copy na landing page, szablony maili i raportów | Nie modyfikuje logiki backendowej ani konfiguracji płatności bez Builder'a. |
| **4. QA & Security Reviewer (QA Lead)** | Weryfikacja poprawności skanera (brak false-positives), testy end-to-end (rejestracja -> audyt -> eksport PDF -> webhook płatności), audyt bezpieczeństwa własnej aplikacji (SSRF przy skanowaniu obcych URL-i, rate limiting, walidacja webhooków). | `tests/`, raporty z testów, checklisty bezpieczeństwa | Nie dodaje nowych funkcji produktowych; ma prawo zablokować deploy przy wykryciu regresji lub luki krytycznej. |

---

## 2. Protokół Przepływu Pracy (Workflow Loop)

Każda nowa funkcja lub kampania przechodzi przez 5-etapowy cykl:

1. **Brief (Coordinator):** Zdefiniowanie celu (np. *„Dodaj eksport White-Label PDF dla planu Pro”*), kryteriów akceptacji (DoD) oraz wpływu na MRR.
2. **Specyfikacja & Copy (Builder + Growth):**
   * Builder określa kontrakt API i schemat danych.
   * Growth dostarcza mikro-copy UI, komunikaty upgrade'u (paywall) oraz nagłówki raportu.
3. **Implementacja (Builder):** Pisanie czystego, modularnego kodu w małych, weryfikowalnych przyrostach. Obowiązkowa obsługa błędów i walidacja wejścia (szczególnie ochrona przed SSRF dla URL-i podawanych przez użytkowników).
4. **Weryfikacja (QA):**
   * Testy jednostkowe i integracyjne (skanowanie przykładowych domen, limity planów Free/Pro/Scale, sygnatury webhooków Stripe/Lemon Squeezy).
   * Sprawdzenie responsywności UI i poprawności renderowania PDF.
5. **Release & Dystrybucja (Coordinator + Growth):** Deploy na produkcję + natychmiastowe wykorzystanie nowej funkcji w outreachu i komunikacji z użytkownikami (zgodnie z `GO_TO_MARKET.md`).

---

## 3. Standardy Jakości i Bezpieczeństwa (Non-Negotiables)

* **Bezpieczeństwo skanera (SSRF Protection):** Ponieważ SiteShield Pro pobiera i analizuje dowolne adresy URL podane przez użytkowników, Builder i QA muszą bezwzględnie blokować zapytania do adresów prywatnych (`127.0.0.1`, `10.0.0.0/8`, `169.254.169.254`, `localhost`) oraz wymuszać timeouty.
* **Integralność płatności (Billing Gate):** Uprawnienia planów (`free`: 3 audyty/mc, `pro`: 50 audytów/mc + White-Label, `scale`: nielimitowane + custom domain) muszą być weryfikowane **po stronie serwera**, nigdy wyłącznie w UI. Webhooki płatności muszą weryfikować podpis kryptograficzny.
* **Zero Fluff w komunikacji:** Każda zmiana w produkcie powinna odpowiadać na pytanie: *„Jak to pomaga agencji szybciej zamknąć klienta lub nam szybciej skonwertować użytkownika na $49/$149?”*.
* **Zasada Dowodu (Evidence-First):** Żaden agent nie raportuje zadania jako ukończonego bez podania konkretnych ścieżek plików, wyników uruchomionych testów lub komend weryfikujących działanie.

---

## 4. Definicja Sukcesu Operacyjnego (KPIs)

| Obszar | Metryka główna | Cel początkowy (14 dni) |
| :--- | :--- | :--- |
| **Produkt (Builder + QA)** | Czas generowania pełnego audytu 4-filarowego + PDF | `< 15 sekund`, `0` błędów krytycznych |
| **Wzrost (Growth)** | Konwersja Free -> Płatny plan (Pro / Scale) | `10` płacących klientów (`$490–$1,490 MRR`) |
| **Niezawodność (QA)** | Skuteczność skanowania popularnych CMS (WordPress, Webflow, Shopify) | `> 98%` poprawnie obsłużonych URL-i |
