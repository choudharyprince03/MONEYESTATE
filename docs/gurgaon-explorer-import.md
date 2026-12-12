# MoneyEstate — Gurgaon Society Data Operations & V2 Enrichment Notes

This pack powers MoneyEstate's dedicated Gurgaon Society Explorer (`/explore`). The SQL schema lives at `supabase/migrations/0002_gurgaon_explorer.sql` (extending `0001_init.sql` and reusing `public.admin_users`, `public.is_admin()`, and `public.set_updated_at()`).

---

## 1. Important Note on Seed Data & Sample Brokerage Flags

- All **42 societies** in `src/data/gurgaonSocieties.json` are real Gurugram residential developments across the 6 major corridors, with sector-verified WGS84 coordinates (`lat` / `lng`), realistic 2025–2026 market pricing bands, bedroom size estimates, and corridor-grounded reality notes.
- **Brokerage Inventory Flags (`has_active_inventory: true`, `active_units_count`):** Currently **12 societies** across corridors are marked `has_active_inventory: true` as **sample brokerage highlights** for demo/staging. **Before going live**, the owner should review and update `has_active_inventory`, `active_units_count`, and `broker_note` to reflect actual live mandates/resale stock on hand.
- **Verification Flags (`moneyestate_verified`):** Currently **20 societies** are marked `moneyestate_verified: true` (including the 12 active-inventory samples) and **22** are `false` so the `ver=1` ("MoneyEstate Verified") filter separates verified desk picks from baseline coverage. Update this flag as the owner verifies each project in person.
- **HRERA IDs (`hrera_id: null`):** Rather than publishing unverified placeholder IDs, `hrera_id` is intentionally `null` in the seed dataset while `hrera_status` reflects the project's registration/exemption tier (`registered`, `completed`, `exempt_pre_rera`). Fill in verified tower-specific HARERA Gurugram numbers from [haryanarera.gov.in](https://haryanarera.gov.in) before displaying copyable registration IDs.

---

## 2. How the Owner Can Update Societies (Zero-Code Workflows)

### Option A: Integrated MoneyEstate Admin Panel (`/admin` → `Societies` & `Leads` Tabs)
The fastest daily workflow for the owner on phone or desktop (protected by existing `ProtectedRoute` + `public.admin_users` / `public.is_admin()`):
1. Sign in at `/admin/login` with an account listed in `public.admin_users`.
2. Open the **`Societies`** tab in `AdminDashboard`:
   - Search any society by name or sector.
   - Toggle `has_active_inventory`, adjust `active_units_count`, toggle `moneyestate_verified`, and edit `broker_note` → **Save** (`updated_at` updates automatically via `public.set_updated_at()`).
3. Open the **`Leads`** tab (`Society Explorer Leads`) to review incoming `society_leads` alongside property inquiries, with 1-tap WhatsApp / Call actions and status updates (`new` → `contacted` → `site_visit_scheduled` → `closed`).

### Option B: Direct Supabase Dashboard Table Editor (Backup)
1. Open **Supabase Project → Table Editor → `societies`**.
2. Search by `name` or `sector` and edit `has_active_inventory`, `active_units_count`, `hrera_id`, or `broker_note` inline.

### Option C: Bulk Update via Google Sheet / CSV → Supabase
Maintain one master Google Sheet with two tabs (`societies` and `society_configs`) matching the column headers in `0002_gurgaon_explorer.sql`:
1. Keep `id` (slug, e.g. `dlf-camellias-sector-42`) as the stable primary key so re-imports never create duplicates.
2. Export tab as `.csv`:
   - Array columns (`highlights`, `amenities`) use Postgres array literal format `{item1,item2}`.
   - `commute_mins` uses valid JSON with all 5 numeric keys, e.g. `{"cyber_city":10,"golf_course_rd":1,"rapid_metro":3,"igi_airport":22,"nh48":12}`.
3. **Import / Upsert:**
   - **New rows:** Supabase Table Editor → **Insert → Import data from CSV**.
   - **Upsert existing rows (recommended):** Run a 1-command Node/Bun seed script (`upsert` on `id` for `societies`, and upsert on `(society_id, bhk)` unique constraint for `society_configs`) using `SUPABASE_SERVICE_ROLE_KEY` locally or in a private script. Never expose `service_role` in `VITE_*` frontend env vars.

### Option D: Instant Lead Notifications (`society_leads`)
- Public visitors submit leads via `society_leads` (`anon` has `INSERT`-only access without `.select()`, protected by `honeypot = ''` and the 5/hour/phone rate-limit trigger `enforce_society_lead_rate_limit()`).
- Submissions trigger MoneyEstate's existing `notifyLead()` helper (`src/lib/notifyLead.ts`) AND can optionally trigger a **Supabase Database Webhook** on `INSERT` into `public.society_leads` for email/WhatsApp/Telegram desk alerts.

---

## 3. Public Data Layers for V2 (No TOS-Violating Scraping)

Do **not** scrape 99acres, Magicbricks, Housing.com, or Google Maps (violates TOS and breaks frequently). Instead, enrich V2 cleanly with open/official datasets:

1. **OpenStreetMap (Overpass API / Geofabrik India Extracts — ODbL License)**
   - Compute real walking/driving distances to **Rapid Metro / DMRC Yellow Line stations**, top schools (DPS, Heritage, Pathways, Shri Ram), hospitals (Medanta, Artemis, Fortis, Paras), and neighbourhood parks.
   - Extract exact society boundary polygons for building-footprint rendering on MapLibre.
2. **HRERA Gurugram (Official Haryana RERA Portal)**
   - Verify and populate official `hrera_id` registration numbers, approved tower counts, quarterly progress status, and Occupation Certificate (`oc_status`) milestones directly from public HRERA records.
3. **CPCB / OpenAQ Air Quality Stations (Government Open Data)**
   - Pull seasonal PM2.5 averages from Gurugram's 4 official CPCB stations (**Vikas Sadan, Sector 51, Teri Gram, Gwal Pahari**) to enrich `aqi_zone_note` badges.
4. **GMDA Monsoon Waterlogging Advisories & Open Elevation DEM (SRTM / Copernicus 30m)**
   - Map low-lying drainage bowls (Hero Honda Chowk, Subhash Chowk, Sector 47–57/69 pockets) vs. higher-elevation ridge sectors to keep `waterlogging_risk` objective and defensible.
5. **Haryana Revenue / Jamabandi Circle Rates & Stamp Duty Schedule**
   - Keep the All-In Cost calculator accurate with official Haryana stamp duty slabs (5% female / 6% joint / 7% male in urban Gurugram municipal limits + registration fee) and sector circle rates.
