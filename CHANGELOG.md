# Changelog

All notable changes to the MoneyEstate project will be documented in this file.

## [1.1.0-apple-design] - 2026-12-11

### Added
- Apple WWDC *Designing Fluid Interfaces* & *UI Typography* foundation (`src/lib/spring.ts`, `src/lib/__tests__/spring.test.ts`): interruptible `SpringAnimator` damped harmonic oscillator, `VelocityTracker`, `project()`, `rubberband()`, and SSR-safe `prefersReducedMotion()`.
- Fluid UI primitives: spring-driven `SegmentedControl` (`src/components/ui/SegmentedControl.tsx`) and 1:1 Pointer Events drag-to-dismiss `FluidSheetModal` (`src/components/ui/FluidSheetModal.tsx`).
- Playwright E2E suite `e2e/apple-fluid.spec.ts` verifying `SegmentedControl`, `PhotoGallery` Lightbox, `RequestVisitModal` (`FluidSheetModal`), and `prefers-reduced-motion` zero-overflow rendering.

### Changed
- Redesigned global design tokens, optical typography scale (`.apple-display`, `.apple-title-1`, `.apple-title-2`, `.apple-eyebrow`), translucent materials (`.apple-glass-nav`, `.apple-glass-bar`, `.apple-glass-pill`), Bento `.apple-card` surfaces, `.apple-input` fields, and tactile `.apple-press` / `.apple-card-press` interactions in `src/index.css` and `tailwind.config.js` with `prefers-reduced-motion`, `prefers-reduced-transparency`, and `prefers-contrast: more` accessibility support.
- Upgraded `Navbar`, `Footer`, `LeadCaptureForm`, `RequestVisitModal`, `PhotoGallery` (1:1 Pointer Events swipe/drag carousel + frosted dark-glass Lightbox), `PropertyCard`, `FilterBar`, `StickyContactBar`, all public screens (`Home`, `Listings`, `SingleProperty`, `SellProperty`, `Services`, `Contact`, `NotFound`), and the Admin CRM (`AdminLogin`, `AdminDashboard`, `PropertiesTab`, `PropertyFormModal`, `LeadsTab`, `SettingsTab`) to the Apple daylight design language (`#F5F5F7` canvas, `#1D1D1F` / `#515154` / `#0066CC` WCAG AA ink hierarchy, `>= 44px` tap targets).

## [1.0.0-wave4] - 2026-12-10

### Added
- Playwright E2E suite (`playwright.config.ts`, `e2e/critical-flows.spec.ts`) covering lead capture to Admin CRM visibility, property publish/unpublish lifecycle, auth & RLS security boundaries, and 360px/768px/1280px responsive layout checks.
- Edge Function Vitest unit tests (`src/lib/__tests__/edgeFunctions.test.ts`) verifying dynamic OG/Twitter tags, `RealEstateListing` JSON-LD injection, 404 fallback, and XML sitemap generation.
- Plain-language `README.md` with 2-command local setup, ₹0 stack table, Go-Live Checklist, and phone owner guide.

### Fixed
- Lighthouse Mobile CLS & Accessibility polish across `SingleProperty.tsx` (full-height loading skeleton), `Home.tsx` (`role="img"` on star rating), `Listings.tsx` (heading order `h1 -> h2 -> h3`), `SellProperty.tsx`, `LeadCaptureForm.tsx`, `Footer.tsx`, and `Navbar.tsx` (WCAG AA contrast).

## [1.0.0-wave3] - 2026-12-10

### Added
- Vendor chunk splitting (`manualChunks` in `vite.config.ts`) eliminating Vite >500 kB chunk warnings.
- Public screens: `Home`, `Listings` (URL-synced filters), `SingleProperty` (JSON-LD + sticky mobile contact bar + similar listings), `SellProperty`, `Services`, `Contact` (lazy Google Map + floating WhatsApp), and `NotFound`.
- Property UI components: `PropertyCard`, `FilterBar`, `PhotoGallery` (with keyboard-accessible Lightbox), `StickyContactBar`.
- Admin portal (code-split via `React.lazy`): `AdminLogin`, `ProtectedRoute`, `AdminDashboard` with `PropertiesTab`, `PropertyFormModal` (WebP photo upload + live Indian price preview), `LeadsTab` (status updates, notes, RFC-4180 CSV export), and `SettingsTab` (singleton settings + sample data cleanup).
- CSV export utility (`src/lib/csv.ts`) with formula-injection protection and unit tests (`src/lib/__tests__/csv.test.ts`).
- Wired all public and lazy-loaded admin routes in `src/App.tsx`.

### Removed
- Unused template leftovers (`src/constants/`, `src/assets/profile-pictures/`, legacy `.jsx` screens/components/layout).

## [1.0.0-wave2] - 2026-12-10

### Added
- Supabase API layer (`src/lib/api.ts`) and non-blocking lead alert dispatcher (`src/lib/notifyLead.ts`).
- `AuthContext`, `SettingsContext`, `LeadCaptureForm`, `RequestVisitModal`, `DocumentHead`, and layout components (`Navbar`, `Footer`, `Layout`, `ErrorBoundary`, `ScrollToTop`).
- Local dev orchestrator (`scripts/dev.mjs`) starting `scripts/local-supabase-mock.mjs` automatically when targeting localhost.
- Supabase schema (`0001_init.sql`), seed data (`seed.sql`, `seed.json`), Cloudflare Pages functions (`functions/`), and 3-day keep-alive GitHub Action.

## [1.0.0-wave1] - 2026-12-10

### Added
- Strict TypeScript configuration (`tsconfig.json`, `tsconfig.node.json`) and Vitest setup (`vitest.config.ts`).
- Offline-ready architectural SVG placeholders (`public/photos/sample-1.svg` to `sample-5.svg`) and compressed `public/photos/dlf-almeda-1.jpg` (<200 KB).
- Core domain types in `src/types/database.ts`, formatters, filters, validators, Canvas WebP image compressor, Supabase client, and unit tests.
- Project documentation (`PLAN.md`, `.env.example`, `CHANGELOG.md`).

### Changed
- Renamed package to `moneyestate`, removed `mongodb` and `cors`, added `@supabase/supabase-js` and `zod`.
- Simplified `src/index.css` and `tailwind.config.js` to a single clean light theme with system UI font stack.

### Removed
- Oversized assets (`public/photos/image1.png`, `src/assets/video2.mp4`, `src/assets/code.jpg`, `public/vids/`).
- Legacy template files (`vercel.json`, `src/components/Pricing.jsx`, `src/components/Workflow.jsx`, `src/screens/Testimonials.jsx`, `src/main.jsx`, `src/App.jsx`, `vite.config.js`).

## Known Issues
- None
