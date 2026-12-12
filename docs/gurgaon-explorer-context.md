# Gurgaon Flat Finder (`/explore`) — Feature Context

**Added:** 2026-12-13  
**Project:** MoneyEstate (`Vite + React 18 + TypeScript + Tailwind 3 + Supabase + MapLibre GL`)  
**Inspiration:** `flat-finder.pages.dev`, adapted for a real Gurugram brokerage (Director Vikas Singh) to convert high-intent buyers into WhatsApp & site-visit leads at ₹0/month map cost.

---

## 1. What Was Built

### Routes & Navigation
- **`/explore`** (`src/screens/Explore.tsx`) — Lazy-loaded dedicated page rendered outside `<Layout>` (so `<Footer />` and `Layout`'s `motion.main` transform don't interfere with `100dvh` fixed drawers/sheets; renders `<Navbar />` directly).
- **`/gurgaon-finder`** (`src/App.tsx`) — Redirects to `/explore`.
- **Navigation & Homepage:**
  - `Explore` added to `NAV_LINKS` (`src/components/layout/Navbar.tsx`) and `Footer.tsx`.
  - `ExplorerTeaserSection` (`src/components/explorer/ExplorerTeaserSection.tsx`) added to `src/screens/Home.tsx` (lightweight, zero `maplibre-gl` import on `/`).

### Core Capabilities (`/explore`)
1. **Interactive MapLibre GL Map (`src/components/explorer/MapCanvas.tsx`):**
   - Dynamically imports `maplibre-gl ^6.22.0`, its CSS, and `maplibre-gl/dist/maplibre-gl-worker.mjs?url` (`maplibre.setWorkerUrl(...)`) so `/` main bundle stays untouched.
   - Free vector basemap (OpenFreeMap / CARTO Positron) with light/dark style switching via `useMode()`.
   - Clustered WebGL layer below zoom `11.8` and starting-price pills at `>= 11.8`, with emerald active-inventory highlights and focus ring (`ring-2 ring-accent ring-offset-2 ring-offset-surface`).
2. **Gurgaon Filters & Presets (`src/components/explorer/FilterBar.tsx`, `src/lib/explorer/filterEngine.ts`):**
   - Buy / Rent toggle (`SegmentedControl`), corridor & sector filters, budget slider (Buy floor ₹0.8 Cr / Rent floor ₹25K), BHK, minimum bedroom size (`smallest_bedroom_sqft`), HRERA/possession status, verified-only toggle, and 8 sort keys (`active_first`, `commute_cyber_city_asc`, `smallest_bedroom_desc`, `rent_yield_desc`, `active_units_desc`, `price_asc`, `price_desc`, `psf_asc`).
   - Same-row `society_configs` matching (`configs.some(...)`) so BHK, budget, and bedroom size match on the same unit configuration.
   - 6 one-tap presets: `cyber_city_20`, `family_3bhk_real`, `low_waterlogging`, `dwarka_exp_growth`, `high_rent_yield`, `active_inventory`.
   - Full URL query-param sync (`parseExplorerUrl` / `serializeExplorerUrl`) for **Shareable Family Board** links.
3. **Society Reality Card (`src/components/explorer/SocietyRealityDrawer.tsx`, `src/lib/explorer/costMath.ts`):**
   - **Carpet vs. Super & Bedroom Verdict:** `getBedroomVerdict()` + `getCarpetEfficiencyPct()`.
   - **All-In Cost, EMI & Net Rent Yield Calculator:** Urban Gurugram (MCG) stamp duty (5% Female / 6% Joint / 7% Male), OC-gated GST (`0%` only when `ready_to_move` AND `oc_status === 'received'`, `5%` otherwise with OC warning), monthly maintenance, EMI, and net rent yield.
   - **HRERA / OC & Reality Checks:** Honest `hrera_id: null` fallback (`"Registered — verify tower HRERA via MoneyEstate Desk"`), monsoon waterlogging risk + note, AQI zone note, 5-point commute matrix (`cyber_city`, `golf_course_rd`, `rapid_metro`, `igi_airport`, `nh48`), and **MoneyEstate Desk Take** (`broker_note`).
   - **Live Inventory Cross-Link:** `matchLiveProperties()` matches published rows from `public.properties` by sector or society name and links directly to `/property/:slug`.
4. **Compare, Shortlist & Lead Funnel:**
   - `CompareDrawer.tsx` — Side-by-side comparison of 2–3 societies with per-metric winner tags and combined WhatsApp CTA.
   - `ShortlistDock.tsx` + `LeadDrawer.tsx` — Guest `localStorage` + signed-in Supabase `shortlists` sync, pre-filled WhatsApp messages (`src/lib/explorer/whatsappBuilder.ts` + `buildWhatsAppUrl`), and `zod`-validated `submitSocietyLead()` (`anon` INSERT-only without `.select()`, plus `notifyLead()`).
   - `MobileBottomSheet.tsx` — `< 768px` 3-snap draggable bottom sheet with integrated shortlist bar in header.
5. **Admin Integration (`/admin`):**
   - `src/components/admin/SocietiesTab.tsx` in `src/screens/admin/AdminDashboard.tsx` — Search/filter societies and update `has_active_inventory`, `active_units_count`, `moneyestate_verified`, and `broker_note`.
   - `src/components/admin/LeadsTab.tsx` — Sub-toggle between `Property Leads` and `Society Explorer` (`society_leads`) with status updates, private notes, Call/WhatsApp, and CSV export.

---

## 2. Database, Data & Mock Setup

- **Migration:** `supabase/migrations/0002_gurgaon_explorer.sql`
  - Tables: `societies`, `society_configs`, `shortlists`, `society_leads`.
  - Reuses `public.admin_users`, `public.is_admin()`, and `public.set_updated_at()` from `0001_init.sql`.
  - `society_leads`: `anon` `INSERT`-only RLS (`honeypot = ''`, `status = 'new'`, `notes = ''`, payload size bounds) + `SECURITY DEFINER` 5/hr/phone rate-limit trigger (`enforce_society_lead_rate_limit`).
- **Seed Data & Fallback:**
  - `src/data/gurgaonSocieties.json` — 42 curated Gurugram societies (7 per corridor across Golf Course Road, Golf Course Ext Rd, Dwarka Expressway, Sohna Road, SPR, New Gurgaon), 12 sample `has_active_inventory: true` flags, 20 `moneyestate_verified: true` flags, and `hrera_id: null` until tower-verified.
  - `src/lib/explorer/fallbackSeed.ts` + `explorerApi.ts` — Dynamically loads `gurgaonSocieties.json` only if Supabase fails or tables aren't migrated yet.
  - `scripts/local-supabase-mock.mjs` — Emulates `societies`, `society_configs`, `shortlists`, and `society_leads` locally for `npm run dev` and Playwright.
- **Data Ops Guide:** `docs/gurgaon-explorer-import.md`.

---

## 3. Key Files Reference

| Area | Files |
| :--- | :--- |
| Types | `src/types/explorer.ts`, `src/types/database.ts` |
| Logic & API | `src/lib/explorer/costMath.ts`, `filterEngine.ts`, `whatsappBuilder.ts`, `explorerApi.ts`, `fallbackSeed.ts` |
| UI Components | `src/screens/Explore.tsx`, `src/components/explorer/{MapCanvas,FilterBar,SocietyCard,SocietyRealityDrawer,CompareDrawer,ShortlistDock,LeadDrawer,MobileBottomSheet,ExplorerTeaserSection}.tsx` |
| App & Admin | `src/App.tsx`, `src/index.css`, `src/screens/Home.tsx`, `src/components/layout/{Navbar,Footer}.tsx`, `src/screens/admin/AdminDashboard.tsx`, `src/components/admin/{SocietiesTab,LeadsTab}.tsx` |
| DB & Data | `supabase/migrations/0002_gurgaon_explorer.sql`, `src/data/gurgaonSocieties.json`, `docs/gurgaon-explorer-import.md`, `scripts/local-supabase-mock.mjs` |
| Tests | `src/lib/explorer/__tests__/explorer.test.ts` (10 tests), `e2e/explore.spec.ts` (2 E2E specs) |

---

## 4. Verification Status (2026-12-13)

- `npm run lint` (`eslint . --max-warnings 0`): **0 errors, 0 warnings**
- `npm run test` (Vitest): **55/55 passed** (7 files)
- `npm run build` (`tsc --noEmit && vite build`): **Passed** (`/` entry chunk excludes `Explore`, `gurgaonSocieties`, and `maplibre-gl`)
- `npx playwright test`: **13/13 passed** (desktop light/dark + mobile `390x844` + `/gurgaon-finder` redirect)

---

## 5. Pre-Launch Owner Checklist

1. Run `supabase/migrations/0002_gurgaon_explorer.sql` in production Supabase and upsert `src/data/gurgaonSocieties.json` (see `docs/gurgaon-explorer-import.md`).
2. Audit and replace the 12 sample `has_active_inventory` and 20 `moneyestate_verified` flags via `/admin` → **Societies** before public promotion.
3. Confirm `site_settings.whatsapp` is updated from placeholder `919811000000` and `VITE_SITE_URL` is configured in Vercel for Shareable Family Board links.
4. Add tower-verified HARERA Gurugram IDs (`hrera_id`) incrementally via `/admin` → **Societies**.
