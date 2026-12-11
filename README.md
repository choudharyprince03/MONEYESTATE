# MoneyEstate — Gurugram Real Estate Advisory

**MoneyEstate** is a fast, mobile-first real estate portal and admin CRM built for **Director Vikas Singh** (Sector 39, Gurugram). It runs on a **₹0/month commercial-safe stack** with zero server maintenance.

---

## What It Includes

1. **Public Property Portal**
   - **Home (`/`)**: Quick Buy/Rent + Sector search, Featured Gurugram properties, popular sectors, client testimonials, and a callback form.
   - **Listings (`/listings`)**: Shareable URL-synced filters (Buy/Rent, Sector, Max Budget, BHK, Sort).
   - **Property Detail (`/property/:slug`)**: Photo gallery with fullscreen lightbox, Indian price formatting (`₹7.50 Cr`, `₹1.35 Lakh / mo`), RERA ID, specs, amenities, WhatsApp share, and a sticky mobile Call / WhatsApp / Visit bar.
   - **Sell / Lease Property (`/sell`)**, **Services (`/services`)**, and **Contact (`/contact`)** with Sector 39 office details and lazy-loaded map.
2. **Mobile-First Owner Admin CRM (`/admin`)**
   - **Properties Tab**: Add/edit properties, upload photos (automatically resized & compressed to WebP in the browser), publish/unpublish, mark sold, and 2-step delete.
   - **Leads Tab**: View incoming inquiries, update status (`NEW` → `CONTACTED` → `VISIT` → `CLOSED` / `LOST`), save follow-up notes, 1-tap Call/WhatsApp, and export CSV.
   - **Settings Tab**: Update office phone, WhatsApp, address, hours, and remove all 5 demo sample listings in one tap.

---

## Verified ₹0-Cost Stack

| Component | Service | Monthly Cost |
| :--- | :--- | :--- |
| Frontend | Vite + React + TypeScript + Tailwind CSS | ₹0 |
| Hosting & Edge SEO | Cloudflare Pages + Pages Functions | ₹0 |
| Database, Auth & Photos | Supabase Free Tier (Postgres + RLS + Storage) | ₹0 |
| Keep-Alive Ping | GitHub Actions Cron (every 3 days) | ₹0 |
| Lead Email Alerts | Web3Forms Free Tier | ₹0 |
| Direct Messaging | Click-to-WhatsApp (`wa.me`) | ₹0 |

---

## Running Locally in 2 Commands

You do **not** need a Supabase account to run or test the app locally:

```bash
npm install
npm run dev
```

`npm run dev` automatically starts a local mock Supabase server on port `54321` (seeded with DLF Almeda + 5 sample Gurugram listings) alongside Vite.

- **Public Site**: `http://localhost:5173`
- **Admin Login**: `http://localhost:5173/admin/login`
  - **Email**: `admin@moneyestate.in`
  - **Password**: `MoneyEstate@2026`

---

## Running Quality & Test Checks

```bash
npx tsc --noEmit      # Strict TypeScript check
npm run lint          # ESLint (0 warnings allowed)
npm test              # Vitest unit & edge function tests
npm run build         # Production build into dist/
npx playwright test   # End-to-end browser tests
```

---

## Step-by-Step Go-Live Checklist

1. **Create a Free Supabase Project**
   - Sign up at [supabase.com](https://supabase.com) and create a new project (e.g., Mumbai `ap-south-1`).
   - Open **SQL Editor**, paste and run `supabase/migrations/0001_init.sql`.
   - Then paste and run `supabase/seed.sql` (adds DLF Almeda, 5 sample listings, testimonials, and default settings).
2. **Create Vikas's Admin Login**
   - In Supabase Dashboard → **Authentication → Users → Add User**, create Vikas's email + strong password.
   - Copy the new User **UUID** and run in SQL Editor:
     ```sql
     INSERT INTO public.admin_users (user_id, email)
     VALUES ('PASTE-USER-UUID-HERE', 'vikas@moneyestate.in');
     ```
3. **Get a Free Web3Forms Key (Lead Email Alerts)**
   - Visit [web3forms.com](https://web3forms.com), enter Vikas's email, and copy the free Access Key.
4. **Deploy (Cloudflare Pages or Vercel)**
   - *Vercel:* import the repo; `vercel.json` already handles page refreshes and deep links. Add the variables below under **Settings → Environment Variables** for Production **and** Preview, then redeploy. Without `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` a deployed build cannot reach the database. Note: social-share meta tags, the sitemap and `/api/notify-lead` live in `functions/` and only run on Cloudflare Pages; on Vercel the site works, but those three are skipped (lead email falls back to Web3Forms).
   - Connect this GitHub repository in **Cloudflare Dashboard → Workers & Pages → Create → Pages**.
   - Build command: `npm run build` | Output directory: `dist`.
   - *Cloudflare:* add Environment Variables (Production & Preview):
     - `VITE_SUPABASE_URL` = your Supabase Project URL
     - `VITE_SUPABASE_ANON_KEY` = your Supabase `anon` public key (never `service_role`)
     - `VITE_WEB3FORMS_ACCESS_KEY` = your Web3Forms key
     - `VITE_SITE_URL` = your Cloudflare Pages URL (or custom domain)
5. **Allow customer sign-ups.** In Supabase → **Authentication → URL Configuration** set *Site URL* to your deployed address and add it (plus `/**`) to *Redirect URLs*. With *Confirm email* on, new customers get a confirmation email first (Supabase's built-in sender is rate-limited; add custom SMTP for real traffic).
6. **Enable 3-Day Supabase Keep-Alive**
   - In GitHub Repo → **Settings → Secrets and variables → Actions**, add:
     - `SUPABASE_URL`
     - `SUPABASE_ANON_KEY`
   - This keeps the free Supabase database from pausing during quiet weeks.
7. **Attach Custom Domain (Optional)**
   - In Cloudflare Pages → **Custom domains**, add `moneyestate.in` and update `VITE_SITE_URL`.

---

## Owner Quick Guide (Using `/admin` on Your Phone)

- **Add or Edit a Property**: Open `/admin` → **Properties** → tap **+ Add Property**. Upload photos from your phone (they are automatically compressed), enter the price in rupees (a live preview shows `₹7.50 Cr` or `₹1.35 Lakh / mo`), and tap **Publish Property**.
- **Manage Inquiries**: Tap the **Leads** tab to see new inquiries, tap **Call** or **WhatsApp** directly, update status, or tap **Export CSV** for a spreadsheet backup.
- **Go Live Without Demo Data**: When ready, open the **Settings** tab and tap **Remove All Sample Listings** (with 2-step confirmation) to clear the 5 sample properties in one tap.
