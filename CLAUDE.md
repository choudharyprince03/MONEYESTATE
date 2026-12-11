# MoneyEstate

Before building or changing UI, read DESIGN.md.

- Stack: Vite + React 18 + TypeScript + Tailwind 3 + Supabase. Hosting: Vercel (production) / Cloudflare Pages (functions in `functions/`).
- Run locally with `npm run dev` (starts a local Supabase mock; no accounts needed).
- Before pushing: `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, `npx playwright test`.
- Vite only exposes `VITE_*` variables to the browser. Never put a service-role key in any variable.
