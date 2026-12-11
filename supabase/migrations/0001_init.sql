-- MoneyEstate initial schema, strict RLS, triggers, and storage policies

-- Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Admin users table
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Helper to check admin membership without recursive RLS issues
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users
    WHERE user_id = auth.uid()
  );
$$;

-- 2. Properties table
CREATE TABLE IF NOT EXISTS public.properties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 5 AND 160),
  status text NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED', 'SOLD')),
  transaction_type text NOT NULL DEFAULT 'BUY' CHECK (transaction_type IN ('BUY', 'RENT')),
  property_type text NOT NULL DEFAULT 'RESIDENTIAL' CHECK (property_type IN ('RESIDENTIAL', 'COMMERCIAL', 'PLOT', 'BUILDER_FLOOR')),
  price_amount bigint NOT NULL CHECK (price_amount > 0),
  sector text NOT NULL,
  location text NOT NULL,
  bedrooms int NOT NULL DEFAULT 0 CHECK (bedrooms BETWEEN 0 AND 20),
  bathrooms int NOT NULL DEFAULT 0 CHECK (bathrooms BETWEEN 0 AND 20),
  area_size numeric NOT NULL CHECK (area_size > 0),
  area_unit text NOT NULL DEFAULT 'sq.yd' CHECK (area_unit IN ('sq.yd', 'sq.ft')),
  possession_status text NOT NULL DEFAULT 'Ready to Move',
  rera_id text,
  description text NOT NULL CHECK (char_length(trim(description)) >= 10),
  amenities text[] NOT NULL DEFAULT '{}',
  images text[] NOT NULL DEFAULT '{}',
  video_url text,
  featured boolean NOT NULL DEFAULT false,
  is_sample boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_properties_status_featured_created
  ON public.properties (status, featured DESC, created_at DESC);

-- 3. Leads table
CREATE TABLE IF NOT EXISTS public.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 120),
  phone text NOT NULL CHECK (phone ~ '^[0-9+\-\s()]{10,20}$'),
  message text NOT NULL DEFAULT '' CHECK (char_length(message) <= 2000),
  source text NOT NULL CHECK (source IN ('HOME_PAGE', 'PROPERTY_PAGE', 'VISIT_REQUEST', 'CONTACT_PAGE', 'SELL_PAGE', 'SERVICES_PAGE')),
  property_id uuid REFERENCES public.properties(id) ON DELETE SET NULL,
  property_title text,
  status text NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW', 'CONTACTED', 'VISIT', 'CLOSED', 'LOST')),
  notes text NOT NULL DEFAULT '',
  honeypot text NOT NULL DEFAULT '' CHECK (honeypot = ''),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_leads_created_at
  ON public.leads (created_at DESC);

-- 4. Testimonials table
CREATE TABLE IF NOT EXISTS public.testimonials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_name text NOT NULL,
  client_location text NOT NULL,
  review text NOT NULL,
  rating int NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Site settings singleton table
CREATE TABLE IF NOT EXISTS public.site_settings (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  business_name text,
  director_name text,
  phone text,
  whatsapp text,
  email text,
  office_address text,
  business_hours text,
  rera_note text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_properties_updated_at ON public.properties;
CREATE TRIGGER trg_properties_updated_at
  BEFORE UPDATE ON public.properties
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_leads_updated_at ON public.leads;
CREATE TRIGGER trg_leads_updated_at
  BEFORE UPDATE ON public.leads
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_site_settings_updated_at ON public.site_settings;
CREATE TRIGGER trg_site_settings_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Rate-limit trigger on public.leads BEFORE INSERT
-- SECURITY DEFINER so it can count recent leads even when anon has no SELECT privilege
CREATE OR REPLACE FUNCTION public.enforce_lead_rate_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  normalized_phone text;
  recent_count int;
BEGIN
  normalized_phone := regexp_replace(NEW.phone, '[^0-9]', '', 'g');

  SELECT count(*)
  INTO recent_count
  FROM public.leads
  WHERE regexp_replace(phone, '[^0-9]', '', 'g') = normalized_phone
    AND created_at >= now() - interval '1 hour';

  IF recent_count >= 5 THEN
    RAISE EXCEPTION 'Rate limit exceeded' USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_leads_rate_limit ON public.leads;
CREATE TRIGGER trg_leads_rate_limit
  BEFORE INSERT ON public.leads
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_lead_rate_limit();

-- Enable Row Level Security on all 5 tables
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

-- Table grants for leads: explicitly revoke SELECT/UPDATE/DELETE from anon
REVOKE SELECT, UPDATE, DELETE ON public.leads FROM anon;
GRANT INSERT ON public.leads TO anon;

-- RLS Policies: admin_users
DROP POLICY IF EXISTS "admin_users_select_own_or_admin" ON public.admin_users;
CREATE POLICY "admin_users_select_own_or_admin"
  ON public.admin_users
  FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

-- RLS Policies: properties
DROP POLICY IF EXISTS "properties_public_select_published" ON public.properties;
CREATE POLICY "properties_public_select_published"
  ON public.properties
  FOR SELECT
  USING (status = 'PUBLISHED');

DROP POLICY IF EXISTS "properties_admin_all" ON public.properties;
CREATE POLICY "properties_admin_all"
  ON public.properties
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- RLS Policies: leads
DROP POLICY IF EXISTS "leads_public_insert" ON public.leads;
CREATE POLICY "leads_public_insert"
  ON public.leads
  FOR INSERT
  WITH CHECK (honeypot = '' AND status = 'NEW' AND notes = '');

DROP POLICY IF EXISTS "leads_admin_all" ON public.leads;
CREATE POLICY "leads_admin_all"
  ON public.leads
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- RLS Policies: testimonials
DROP POLICY IF EXISTS "testimonials_public_select_published" ON public.testimonials;
CREATE POLICY "testimonials_public_select_published"
  ON public.testimonials
  FOR SELECT
  USING (is_published = true);

DROP POLICY IF EXISTS "testimonials_admin_all" ON public.testimonials;
CREATE POLICY "testimonials_admin_all"
  ON public.testimonials
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- RLS Policies: site_settings
DROP POLICY IF EXISTS "site_settings_public_select" ON public.site_settings;
CREATE POLICY "site_settings_public_select"
  ON public.site_settings
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "site_settings_admin_all" ON public.site_settings;
CREATE POLICY "site_settings_admin_all"
  ON public.site_settings
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Storage bucket: property-photos
INSERT INTO storage.buckets (id, name, public)
VALUES ('property-photos', 'property-photos', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "property_photos_public_select" ON storage.objects;
CREATE POLICY "property_photos_public_select"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'property-photos');

DROP POLICY IF EXISTS "property_photos_admin_insert" ON storage.objects;
CREATE POLICY "property_photos_admin_insert"
  ON storage.objects
  FOR INSERT
  WITH CHECK (bucket_id = 'property-photos' AND public.is_admin());

DROP POLICY IF EXISTS "property_photos_admin_update" ON storage.objects;
CREATE POLICY "property_photos_admin_update"
  ON storage.objects
  FOR UPDATE
  USING (bucket_id = 'property-photos' AND public.is_admin())
  WITH CHECK (bucket_id = 'property-photos' AND public.is_admin());

DROP POLICY IF EXISTS "property_photos_admin_delete" ON storage.objects;
CREATE POLICY "property_photos_admin_delete"
  ON storage.objects
  FOR DELETE
  USING (bucket_id = 'property-photos' AND public.is_admin());
