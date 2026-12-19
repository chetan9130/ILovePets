-- ============================================================================
-- ILovePets — Complete Supabase (PostgreSQL) Schema
-- Run this SQL in your Supabase SQL Editor (or via psql / supabase db push)
-- before running: node backend/scripts/migrateMongoToSupabase.js
-- ============================================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. Users
CREATE TABLE IF NOT EXISTS public.users (
  id TEXT PRIMARY KEY,
  email TEXT,
  phone TEXT,
  first_name TEXT,
  last_name TEXT,
  role TEXT DEFAULT 'user',
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_users_email ON public.users (lower(email));
CREATE INDEX IF NOT EXISTS idx_users_phone ON public.users (phone);
CREATE INDEX IF NOT EXISTS idx_users_data_gin ON public.users USING GIN (data);

-- 2. Admins
CREATE TABLE IF NOT EXISTS public.admins (
  id TEXT PRIMARY KEY,
  email TEXT,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_admins_email ON public.admins (lower(email));

-- 3. Vendors
CREATE TABLE IF NOT EXISTS public.vendors (
  id TEXT PRIMARY KEY,
  email TEXT,
  name TEXT,
  shop_name TEXT,
  status TEXT,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_vendors_email ON public.vendors (lower(email));

-- 4. Sellers (legacy compatibility)
CREATE TABLE IF NOT EXISTS public.sellers (
  id TEXT PRIMARY KEY,
  email TEXT,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Agents
CREATE TABLE IF NOT EXISTS public.agents (
  id TEXT PRIMARY KEY,
  email TEXT,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_agents_email ON public.agents (lower(email));

-- 6. Delivery Partners
CREATE TABLE IF NOT EXISTS public.delivery_partners (
  id TEXT PRIMARY KEY,
  email TEXT,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_delivery_partners_email ON public.delivery_partners (lower(email));

-- 7. Vets
CREATE TABLE IF NOT EXISTS public.vets (
  id TEXT PRIMARY KEY,
  email TEXT,
  name TEXT,
  status TEXT,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_vets_email ON public.vets (lower(email));

-- 8. Vet Slots
CREATE TABLE IF NOT EXISTS public.vet_slots (
  id TEXT PRIMARY KEY,
  vet_id TEXT,
  date TEXT,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_vet_slots_vet_id ON public.vet_slots (vet_id);

-- 9. Products
CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY,
  vendor_id TEXT,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  stock INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  image_url TEXT DEFAULT '',
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products (category);
CREATE INDEX IF NOT EXISTS idx_products_vendor_id ON public.products (vendor_id);
CREATE INDEX IF NOT EXISTS idx_products_is_active ON public.products (is_active);
CREATE INDEX IF NOT EXISTS idx_products_data_gin ON public.products USING GIN (data);

-- 10. Pets
CREATE TABLE IF NOT EXISTS public.pets (
  id TEXT PRIMARY KEY,
  owner_id TEXT,
  name TEXT,
  type TEXT,
  breed TEXT,
  is_for_adoption BOOLEAN DEFAULT FALSE,
  posted_for_breeding BOOLEAN DEFAULT FALSE,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_pets_owner_id ON public.pets (owner_id);
CREATE INDEX IF NOT EXISTS idx_pets_type ON public.pets (type);

-- 11. Orders
CREATE TABLE IF NOT EXISTS public.orders (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  vendor_id TEXT,
  agent_id TEXT,
  delivery_partner_id TEXT,
  status TEXT,
  payment_status TEXT,
  total_amount NUMERIC(12, 2) DEFAULT 0,
  tracking_number TEXT,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders (user_id);
CREATE INDEX IF NOT EXISTS idx_orders_vendor_id ON public.orders (vendor_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders (status);
CREATE INDEX IF NOT EXISTS idx_orders_data_gin ON public.orders USING GIN (data);

-- 12. Appointments
CREATE TABLE IF NOT EXISTS public.appointments (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  vet_id TEXT,
  status TEXT,
  date TEXT,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_appointments_user_id ON public.appointments (user_id);
CREATE INDEX IF NOT EXISTS idx_appointments_vet_id ON public.appointments (vet_id);

-- 13. Payments
CREATE TABLE IF NOT EXISTS public.payments (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  order_id TEXT,
  status TEXT,
  currency TEXT DEFAULT 'USD',
  amount NUMERIC(12, 2) DEFAULT 0,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_payments_user_id ON public.payments (user_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments (status);

-- 14. Returns
CREATE TABLE IF NOT EXISTS public.returns (
  id TEXT PRIMARY KEY,
  order_id TEXT,
  user_id TEXT,
  vendor_id TEXT,
  status TEXT,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_returns_order_id ON public.returns (order_id);
CREATE INDEX IF NOT EXISTS idx_returns_user_id ON public.returns (user_id);
CREATE INDEX IF NOT EXISTS idx_returns_vendor_id ON public.returns (vendor_id);

-- 15. Settlements
CREATE TABLE IF NOT EXISTS public.settlements (
  id TEXT PRIMARY KEY,
  provider_id TEXT,
  status TEXT,
  currency TEXT DEFAULT 'USD',
  amount NUMERIC(12, 2) DEFAULT 0,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_settlements_provider_id ON public.settlements (provider_id);

-- 16. Ledgers
CREATE TABLE IF NOT EXISTS public.ledgers (
  id TEXT PRIMARY KEY,
  provider_id TEXT,
  entry_type TEXT,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ledgers_provider_id ON public.ledgers (provider_id);

-- 17. Commission Configs
CREATE TABLE IF NOT EXISTS public.commission_configs (
  id TEXT PRIMARY KEY,
  service_type TEXT,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 18. Provider Payment Accounts
CREATE TABLE IF NOT EXISTS public.provider_payment_accounts (
  id TEXT PRIMARY KEY,
  provider_id TEXT,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_provider_payment_accounts_provider_id ON public.provider_payment_accounts (provider_id);

-- 19. Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id TEXT PRIMARY KEY,
  recipient_id TEXT,
  recipient_role TEXT,
  is_read BOOLEAN DEFAULT FALSE,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON public.notifications (recipient_id, recipient_role);

-- 20. Push Tokens
CREATE TABLE IF NOT EXISTS public.push_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  token TEXT,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_push_tokens_user_id ON public.push_tokens (user_id);

-- 21. Content Categories (ILovePets Editorial / Breeds / Blogs)
CREATE TABLE IF NOT EXISTS public.content_categories (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  species TEXT DEFAULT 'general',
  content_type TEXT DEFAULT 'article',
  display_order INTEGER DEFAULT 0,
  article_count INTEGER DEFAULT 0,
  cover_image TEXT DEFAULT '',
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_content_categories_slug ON public.content_categories (slug);

-- 22. Articles (ILovePets Breed Guides, Blog Posts, Rescue Stories, Policies)
CREATE TABLE IF NOT EXISTS public.articles (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  category_slug TEXT NOT NULL,
  category_name TEXT NOT NULL,
  species TEXT DEFAULT 'general',
  content_type TEXT DEFAULT 'article',
  status TEXT DEFAULT 'published',
  featured BOOLEAN DEFAULT FALSE,
  is_hub_page BOOLEAN DEFAULT FALSE,
  views INTEGER DEFAULT 0,
  published_at TIMESTAMPTZ DEFAULT NOW(),
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_articles_slug ON public.articles (slug);
CREATE INDEX IF NOT EXISTS idx_articles_category_slug ON public.articles (category_slug);
CREATE INDEX IF NOT EXISTS idx_articles_status ON public.articles (status);
CREATE INDEX IF NOT EXISTS idx_articles_species ON public.articles (species);
CREATE INDEX IF NOT EXISTS idx_articles_data_gin ON public.articles USING GIN (data);

-- 23. Media Assets (637 Cloudinary Assets with SHA-256 Deduplication)
CREATE TABLE IF NOT EXISTS public.media_assets (
  id TEXT PRIMARY KEY,
  sha256 TEXT UNIQUE NOT NULL,
  original_url TEXT NOT NULL,
  cloudinary_url TEXT NOT NULL,
  cloudinary_public_id TEXT NOT NULL,
  wp_media_id INTEGER,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_media_assets_sha256 ON public.media_assets (sha256);
CREATE INDEX IF NOT EXISTS idx_media_assets_original_url ON public.media_assets (original_url);

-- Attach updated_at triggers to all tables
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'users','admins','vendors','sellers','agents','delivery_partners',
    'vets','vet_slots','products','pets','orders','appointments',
    'payments','returns','settlements','ledgers','commission_configs',
    'provider_payment_accounts','notifications','push_tokens',
    'content_categories','articles','media_assets'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      tbl, tbl
    );
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
  END LOOP;
END $$;

-- Public read-only policies for public catalog/editorial tables (backend service_role bypasses RLS)
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['articles','content_categories','media_assets','products','pets','vets']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Public read %I" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Public read %I" ON public.%I FOR SELECT USING (true);', tbl, tbl);
  END LOOP;
END $$;
