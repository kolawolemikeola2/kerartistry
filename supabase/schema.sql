-- Keriartistry Hairs initial database schema.
-- Run this in Supabase SQL Editor after creating the project.
create extension if not exists pgcrypto;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  short_name text,
  description text,
  category_id uuid references public.categories(id) on delete set null,
  price numeric(12,2) not null check (price >= 0),
  compare_at_price numeric(12,2) check (compare_at_price is null or compare_at_price >= 0),
  length text,
  weight text,
  closure text,
  guarantee text,
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  is_active boolean not null default true,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  image_url text not null,
  alt_text text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_reference text not null unique,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  delivery_address text not null,
  delivery_state text not null,
  delivery_note text,
  items jsonb not null,
  subtotal numeric(12,2) not null check (subtotal >= 0),
  delivery_fee numeric(12,2) not null default 0 check (delivery_fee >= 0),
  total numeric(12,2) not null check (total >= 0),
  status text not null default 'pending_confirmation' check (status in ('pending_confirmation','confirmed','processing','shipped','delivered','cancelled')),
  payment_method text not null default 'whatsapp',
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  customer_name text not null,
  rating integer not null check (rating between 1 and 5),
  review_text text not null,
  is_approved boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists orders_reference_idx on public.orders(order_reference);
create index if not exists orders_created_at_idx on public.orders(created_at desc);
create index if not exists orders_status_idx on public.orders(status);
create index if not exists products_active_idx on public.products(is_active);

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.orders enable row level security;
alter table public.reviews enable row level security;

-- Public visitors can only read active catalogue data and approved reviews.
create policy "Public can view active categories" on public.categories for select using (is_active = true);
create policy "Public can view active products" on public.products for select using (is_active = true);
create policy "Public can view images for active products" on public.product_images for select using (exists (select 1 from public.products p where p.id = product_id and p.is_active = true));
create policy "Public can view approved reviews" on public.reviews for select using (is_approved = true);

-- Order creation and tracking use narrowly scoped database functions below.
-- Direct anonymous access to orders is intentionally NOT granted.

create or replace function public.create_store_order(
  p_order_reference text,
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_delivery_address text,
  p_delivery_state text,
  p_delivery_note text,
  p_items jsonb,
  p_subtotal numeric
) returns text
language plpgsql security definer set search_path = public
as $$
begin
  if length(trim(p_customer_name)) < 2 or length(trim(p_customer_phone)) < 7 or length(trim(p_delivery_address)) < 5 then
    raise exception 'Please provide valid customer and delivery details';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or p_subtotal <= 0 then
    raise exception 'Order must contain products';
  end if;
  insert into public.orders (
    order_reference, customer_name, customer_phone, customer_email,
    delivery_address, delivery_state, delivery_note, items, subtotal, total, status, payment_method
  ) values (
    p_order_reference, trim(p_customer_name), trim(p_customer_phone), nullif(trim(p_customer_email), ''),
    trim(p_delivery_address), trim(p_delivery_state), nullif(trim(p_delivery_note), ''),
    p_items, p_subtotal, p_subtotal, 'pending_confirmation', 'whatsapp'
  );
  return p_order_reference;
end;
$$;
revoke all on function public.create_store_order(text,text,text,text,text,text,text,jsonb,numeric) from public;
grant execute on function public.create_store_order(text,text,text,text,text,text,text,jsonb,numeric) to anon, authenticated;

create or replace function public.track_customer_order(p_order_reference text, p_customer_phone text)
returns table(order_reference text, status text, created_at timestamptz)
language sql security definer set search_path = public
as $$
  select o.order_reference, o.status, o.created_at
  from public.orders o
  where upper(o.order_reference) = upper(trim(p_order_reference))
    and regexp_replace(o.customer_phone, '[^0-9]', '', 'g') = regexp_replace(trim(p_customer_phone), '[^0-9]', '', 'g')
  limit 1;
$$;
revoke all on function public.track_customer_order(text,text) from public;
grant execute on function public.track_customer_order(text,text) to anon, authenticated;

-- Admins are authenticated users whose UUID is listed in this table.
create table if not exists public.store_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.store_admins enable row level security;
create policy "Admins can view their own admin record" on public.store_admins for select to authenticated using (auth.uid() = user_id);

-- After creating your first admin user in Supabase Auth, run:
-- insert into public.store_admins (user_id) values ('YOUR_AUTH_USER_UUID');
-- Next milestone: add admin-only RLS policies for product/order/category/review writes.
