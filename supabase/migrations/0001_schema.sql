-- Humongous store schema (brief §8). Run in the Supabase SQL editor or with `supabase db push`.
-- Money is numeric(8,3) in JOD. Every bilingual field has _en and _ar columns.

create extension if not exists pgcrypto;

-- ───────────────────────── Catalogue ─────────────────────────
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_en text not null,
  name_ar text not null,
  sort int not null default 0,
  is_active boolean not null default true
);

create table public.size_guides (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  unit text not null default 'cm',
  -- [{ "size": "S", "chest": 46, "length": 70, "shoulder": null }, ...]
  rows jsonb not null default '[]'::jsonb,
  fit_note_en text,
  fit_note_ar text
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  category_id uuid not null references public.categories(id),
  name_en text not null,
  name_ar text not null,
  description_en text not null default '',
  description_ar text not null default '',
  details_en text not null default '',
  details_ar text not null default '',
  fit_en text not null default '',
  fit_ar text not null default '',
  care_en text not null default '',
  care_ar text not null default '',
  price_jod numeric(8,3) not null check (price_jod >= 0),
  compare_at_jod numeric(8,3) check (compare_at_jod is null or compare_at_jod >= 0),
  size_guide_id uuid references public.size_guides(id),
  is_active boolean not null default true,
  is_featured boolean not null default false,
  sort int not null default 0,
  seo_title_en text,
  seo_title_ar text,
  seo_description_en text,
  seo_description_ar text,
  created_at timestamptz not null default now()
);
create index on public.products (category_id) where is_active;

create table public.product_colors (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  slug text not null,
  name_en text not null,
  name_ar text not null,
  hex text not null check (hex ~ '^#[0-9A-Fa-f]{6}$'),
  sort int not null default 0,
  unique (product_id, slug)
);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  color_id uuid references public.product_colors(id) on delete cascade,
  url text not null,
  alt_en text not null default '',
  alt_ar text not null default '',
  sort int not null default 0
);

create table public.variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  color_id uuid not null references public.product_colors(id) on delete cascade,
  size text not null,
  sku text not null unique,
  stock int not null default 0 check (stock >= 0),
  is_active boolean not null default true,
  unique (color_id, size)
);

-- ───────────────────────── Orders ─────────────────────────
create type public.order_status as enum ('new', 'confirmed', 'out_for_delivery', 'delivered', 'cancelled');
create type public.payment_method as enum ('cod', 'cliq');
create type public.payment_status as enum ('unpaid', 'awaiting_verification', 'paid');

create sequence public.order_number_seq start 1001;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  public_id text not null unique default encode(gen_random_bytes(9), 'hex'),
  number int not null unique default nextval('public.order_number_seq'),
  status public.order_status not null default 'new',
  payment_method public.payment_method not null,
  payment_status public.payment_status not null default 'unpaid',
  cliq_reference text,
  cliq_proof_url text,
  customer_name text not null,
  phone text not null,
  email text,
  governorate text not null,
  area text not null,
  address text not null,
  notes text,
  subtotal numeric(8,3) not null,
  delivery_fee numeric(8,3) not null,
  total numeric(8,3) not null,
  locale text not null default 'en' check (locale in ('en', 'ar')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.orders (status, created_at desc);
create index on public.orders (phone);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  variant_id uuid not null references public.variants(id),
  product_name text not null,
  color_name text not null,
  size text not null,
  unit_price numeric(8,3) not null,
  qty int not null check (qty > 0)
);

create table public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status public.order_status,
  note text,
  created_at timestamptz not null default now()
);

create table public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.variants(id),
  delta int not null,
  reason text not null check (reason in ('order', 'cancel', 'restock', 'damage', 'correction')),
  order_id uuid references public.orders(id),
  created_at timestamptz not null default now()
);

-- ───────────────────────── Content & settings ─────────────────────────
create table public.settings (
  key text primary key,
  value jsonb not null
);

create table public.instagram_posts (
  id uuid primary key default gen_random_uuid(),
  permalink text not null,
  image_url text not null,
  caption text,
  sort int not null default 0
);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact text not null,
  message text not null,
  created_at timestamptz not null default now(),
  handled boolean not null default false
);

create table public.admins (
  email text primary key
);

-- ───────────────────────── Row Level Security ─────────────────────────
-- The public (anon) role reads only active catalogue rows, public settings and Instagram posts.
-- Orders and contact messages are written by server actions using the service role, which bypasses RLS.
-- Admin access uses an authenticated session whose email is in public.admins.

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where email = auth.jwt() ->> 'email');
$$;

alter table public.categories enable row level security;
alter table public.size_guides enable row level security;
alter table public.products enable row level security;
alter table public.product_colors enable row level security;
alter table public.product_images enable row level security;
alter table public.variants enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_events enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.settings enable row level security;
alter table public.instagram_posts enable row level security;
alter table public.contact_messages enable row level security;
alter table public.admins enable row level security;

create policy "public reads active categories" on public.categories for select using (is_active);
create policy "public reads size guides" on public.size_guides for select using (true);
create policy "public reads active products" on public.products for select using (is_active);
create policy "public reads colours of active products" on public.product_colors for select
  using (exists (select 1 from public.products p where p.id = product_id and p.is_active));
create policy "public reads images of active products" on public.product_images for select
  using (exists (select 1 from public.products p where p.id = product_id and p.is_active));
create policy "public reads active variants" on public.variants for select
  using (is_active and exists (select 1 from public.products p where p.id = product_id and p.is_active));
create policy "public reads public settings" on public.settings for select
  using (key in ('whatsapp', 'cliq_alias', 'delivery_fee', 'announcement', 'delivery_eta'));
create policy "public reads instagram posts" on public.instagram_posts for select using (true);

-- Admins can do everything on every table.
do $$
declare t text;
begin
  foreach t in array array['categories','size_guides','products','product_colors','product_images','variants',
    'orders','order_items','order_events','inventory_movements','settings','instagram_posts','contact_messages','admins']
  loop
    execute format('create policy "admins manage %1$s" on public.%1$I for all using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;
