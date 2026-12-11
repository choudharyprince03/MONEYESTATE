# MoneyEstate — Architecture & Production Plan

**Client:** MoneyEstate (Gurugram Real Estate Consultancy — Director: Vikas Singh, Sector 39, Gurugram)  
**Goal:** Rebuild from a static Vite + React + Tailwind JS template into a **₹0-cost, production TypeScript + Supabase + Cloudflare Pages** web application.

---

## 1. ₹0-Cost Stack & Commercial-Use Justification

| Layer | Choice | Cost | Commercial-Use & Architecture Justification |
| :--- | :--- | :--- | :--- |
| **Frontend** | Vite 5 + React 18 + TypeScript + Tailwind CSS | ₹0 | MIT-licensed, zero runtime server cost, static SPA bundle with 0ms system UI font stack and manual vendor chunking for 95+ Mobile Lighthouse Performance. |
| **Hosting & Edge SEO** | Cloudflare Pages + Pages Functions (`functions/`) | ₹0 | Unlimited bandwidth, global edge CDN, automatic SSL, commercial use permitted on Free tier (unlike Vercel Hobby). Edge functions (`functions/property/[slug].ts`, `functions/sitemap.xml.ts`, `functions/api/notify-lead.ts`) inject Open Graph/Twitter meta + `RealEstateListing` JSON-LD for WhatsApp/crawler previews and serve dynamic XML sitemaps. |
| **Database, Auth & Storage** | Supabase Free Tier | ₹0 | PostgreSQL with Row-Level Security (RLS), Email/Password Auth + `admin_users` / `public.is_admin()` RBAC, 500 MB DB + 1 GB Storage (`property-photos`). |
| **DB Keep-Alive** | GitHub Actions Cron (every 3 days) | ₹0 | Prevents Supabase Free project auto-pausing after 7 days of inactivity via lightweight health ping (`.github/workflows/supabase-keepalive.yml`). |
| **Image Optimization** | Client-side Canvas WebP Compressor | ₹0 | Resizes uploaded property photos to max 1600px width and compresses to WebP (quality 0.80, JPEG fallback) before upload — avoids paid image CDNs and fits 1 GB Storage. |
| **Lead Notifications** | Web3Forms (or Resend Free) | ₹0 | Sends instant email alerts to Director Vikas Singh on new property/contact leads without backend SMTP servers. |
| **Direct Lead Channel** | Click-to-WhatsApp (`wa.me`) | ₹0 | Pre-filled property/sector inquiry links directly to Director's WhatsApp — zero WhatsApp Business API per-message fees. |

---

## 2. Data Model & RBAC (Supabase PostgreSQL)

- **RBAC (`admin_users` + `public.is_admin()`):** `public.admin_users` maps authenticated `auth.users(id)` to admin privileges; `public.is_admin()` (`SECURITY DEFINER`, `SET search_path = public`) gates all admin reads/writes across `properties`, `leads`, `testimonials`, `site_settings`, and `property-photos` storage without recursive RLS checks.

1. **`properties`**
   - `id` (uuid PK), `slug` (unique text), `title`, `status` (`DRAFT` | `PUBLISHED` | `SOLD`)
   - `transaction_type` (`BUY` | `RENT`), `property_type` (`RESIDENTIAL` | `COMMERCIAL` | `PLOT` | `BUILDER_FLOOR`)
   - `price_amount` (bigint), `sector` (text), `location` (text)
   - `bedrooms` (int), `bathrooms` (int), `area_size` (numeric), `area_unit` (`sq.yd` | `sq.ft`)
   - `possession_status` (text), `rera_id` (text nullable), `description` (text)
   - `amenities` (text[]), `images` (text[]), `video_url` (text nullable), `featured` (boolean), `is_sample` (boolean)
   - `created_at`, `updated_at`
2. **`leads`**
   - `id` (uuid PK), `name`, `phone`, `message` (text default `''`)
   - `source` (`HOME_PAGE` | `PROPERTY_PAGE` | `VISIT_REQUEST` | `CONTACT_PAGE` | `SELL_PAGE` | `SERVICES_PAGE`)
   - `property_id` (uuid FK nullable), `property_title` (text nullable)
   - `status` (`NEW` | `CONTACTED` | `VISIT` | `CLOSED` | `LOST`), `notes` (text default `''`), `honeypot` (text default `''`)
   - `created_at`, `updated_at`
   - *Security:* `REVOKE SELECT, UPDATE, DELETE ON public.leads FROM anon`; 5/hr per-phone rate-limit trigger (`enforce_lead_rate_limit`).
3. **`testimonials`**
   - `id` (uuid PK), `client_name`, `client_location`, `review`, `rating` (1–5), `is_published` (boolean), `created_at`
4. **`site_settings`**
   - Singleton row (`id = 1`): `business_name`, `director_name`, `phone`, `whatsapp`, `email`, `office_address`, `business_hours`, `rera_note`, `updated_at`

---

## 3. Screen List

- **Public Screens**
  - `/` — Home (Hero, Featured Listings, Gurugram Sectors, Services Overview, Testimonials, Callback Form)
  - `/listings` — Searchable & Filterable Property Catalog (URL-synced filters: Buy/Rent, Sector, Max Budget, Bedrooms, Sort)
  - `/property/:slug` — Property Detail (Photo gallery + Lightbox, Indian price formatting, specs, RERA ID, inquiry form + sticky mobile Contact Bar)
  - `/services` — Advisory Services (Buying, Selling, Leasing, Pre-Launch, Documentation & Registry, Renovation)
  - `/sell` — List / Sell Your Property Lead Capture
  - `/contact` — Office Location (Sector 39, Gurugram), Direct Contact, Lazy Map & Inquiry Form
- **Admin Screens** (Protected via Supabase Auth + `ProtectedRoute`, code-split via `React.lazy`)
  - `/admin/login` — Owner Sign-In
  - `/admin` — 3-Tab Mobile CRM (`Properties`, `Leads` with CSV export, `Settings` with 1-tap sample cleanup)

---

## 4. Wave Task Breakdown

| Task | Owner | Size | Dependencies | Acceptance Criteria |
| :--- | :--- | :--- | :--- | :--- |
| **T1** | Foundation | `<=30m` | None | Oversized assets removed/compressed (`dlf-almeda-1.jpg` < 200 KB, offline `sample-1..5.svg`); strict `tsconfig.json`, ESLint (`--max-warnings 0`), light-only Tailwind, `PLAN.md`, `CHANGELOG.md`, `.env.example`. |
| **T2** | Foundation | `<=30m` | T1 | `src/types/database.ts`, Indian price/area/WhatsApp formatters, URL-synced filters, Zod validators, Canvas WebP compressor, Supabase client, and Vitest unit tests pass (`tsc`, `lint`, `test`, `build`). |
| **T3** | Backend | `<=30m` | None | `supabase/migrations/0001_init.sql` (5 tables, `is_admin()`, strict RLS, `REVOKE` on `leads`, 5/hr rate-limit trigger, `property-photos` bucket) and `seed.sql` / `seed.json` (DLF Almeda + 5 samples). |
| **T4** | Backend | `<=30m` | T3 | `scripts/local-supabase-mock.mjs` (full PostgREST + Auth + RLS + Storage mock), Cloudflare Pages Functions (`property/[slug].ts`, `sitemap.xml.ts`, `api/notify-lead.ts`), `_redirects`, `robots.txt`, `wrangler.toml`, keep-alive cron. |
| **T5** | Foundation | `<=30m` | T2, T3 | `src/lib/api.ts` (no `.select()` on `leads.insert()`), `notifyLead.ts`, `AuthContext`, `SettingsContext`, `LeadCaptureForm`, `RequestVisitModal`, `DocumentHead`, `Navbar`/`Footer`/`Layout`/`ErrorBoundary`, `scripts/dev.mjs`. |
| **T6** | Public UI | `<=30m` | T5 | `PropertyCard`, `FilterBar`, `PhotoGallery` (keyboard Lightbox), `StickyContactBar`, and all public screens (`Home`, `Listings`, `SingleProperty`, `SellProperty`, `Services`, `Contact`, `NotFound`) with loading/empty/error states. |
| **T7** | Backend | `<=30m` | T5 | `src/lib/csv.ts` (RFC-4180 + formula-injection safety + tests), `ProtectedRoute`, `AdminLogin`, `AdminDashboard` (3-tab mobile CRM), `PropertiesTab`, `PropertyFormModal` (WebP upload + live price preview), `LeadsTab`, `SettingsTab`. |
| **T8** | Foundation | `<=30m` | T6, T7 | All public and lazy-loaded `/admin` routes wired in `src/App.tsx`; unused template leftovers deleted; `vite.config.ts` manual vendor chunks produce zero >500 kB warnings. |
| **T9** | E2E | `<=30m` | T4, T8 | `playwright.config.ts` (self-contained mock + Vite), `e2e/critical-flows.spec.ts` (4 critical flows + responsive 360/768/1280 checks), and `src/lib/__tests__/edgeFunctions.test.ts` all pass. |
| **T10** | Foundation | `<=30m` | T8, T9 | Plain-language `README.md` (2-command local run, ₹0 stack, Go-Live Checklist, phone owner guide), polished `PLAN.md` & `CHANGELOG.md`, and passing Final Gate (including Lighthouse Mobile Perf >=90, A11y >=95). |
