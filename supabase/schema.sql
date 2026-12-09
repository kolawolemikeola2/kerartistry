-- Keriartistry Hairs CMS + storefront schema
-- Run the complete file in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.categories (
 id uuid primary key default gen_random_uuid(), name text not null unique, slug text not null unique,
 description text, is_active boolean not null default true, created_at timestamptz not null default now()
);
create table if not exists public.products (
 id uuid primary key default gen_random_uuid(), slug text not null unique, name text not null, short_name text,
 description text, category_id uuid references public.categories(id) on delete set null,
 price numeric(12,2) not null check(price >= 0), compare_at_price numeric(12,2),
 length text, weight text, closure text, guarantee text, stock_quantity integer not null default 0 check(stock_quantity >= 0),
 is_active boolean not null default true, is_featured boolean not null default false, tag text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.products add column if not exists tag text;

create table if not exists public.product_images (
 id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade,
 image_url text not null, alt_text text, sort_order integer not null default 0, created_at timestamptz not null default now()
);
create table if not exists public.orders (
 id uuid primary key default gen_random_uuid(), order_reference text not null unique,
 customer_name text not null, customer_phone text not null, customer_email text,
 delivery_address text not null, delivery_state text not null, delivery_note text,
 items jsonb not null, subtotal numeric(12,2) not null check(subtotal >= 0),
 delivery_fee numeric(12,2) not null default 0 check(delivery_fee >= 0), total numeric(12,2) not null check(total >= 0),
 status text not null default 'pending_confirmation' check(status in ('pending_confirmation','confirmed','processing','shipped','delivered','cancelled')),
 payment_method text not null default 'whatsapp', admin_note text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.reviews (
 id uuid primary key default gen_random_uuid(), product_id uuid references public.products(id) on delete set null,
 customer_name text not null, rating integer not null check(rating between 1 and 5), review_text text not null,
 is_approved boolean not null default false, created_at timestamptz not null default now()
);
create table if not exists public.store_settings (
 key text primary key, value text not null default '', updated_at timestamptz not null default now()
);
alter table public.store_settings add column if not exists created_at timestamptz not null default now();
alter table public.store_settings add column if not exists updated_at timestamptz not null default now();

create index if not exists orders_created_at_idx on public.orders(created_at desc);
create index if not exists orders_status_idx on public.orders(status);
create index if not exists products_active_idx on public.products(is_active);
create index if not exists product_images_product_idx on public.product_images(product_id, sort_order);


alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.orders enable row level security;
alter table public.reviews enable row level security;
alter table public.store_settings enable row level security;

-- Public catalogue access.
drop policy if exists "Public can view active categories" on public.categories;
create policy "Public can view active categories" on public.categories for select to anon, authenticated using (is_active = true);
drop policy if exists "Public can view active products" on public.products;
create policy "Public can view active products" on public.products for select to anon, authenticated using (is_active = true);
drop policy if exists "Public can view images for active products" on public.product_images;
create policy "Public can view images for active products" on public.product_images for select to anon, authenticated using (exists(select 1 from public.products p where p.id=product_id and p.is_active=true));
drop policy if exists "Public can view approved reviews" on public.reviews;
create policy "Public can view approved reviews" on public.reviews for select to anon, authenticated using (is_approved = true);
drop policy if exists "Public can read store settings" on public.store_settings;
create policy "Public can read store settings" on public.store_settings for select to anon, authenticated using (key in ('hero_title','hero_subtitle','hero_eyebrow','hero_image_url','story_image_url','story_slideshow_images','story_title','story_text','owner_corner_enabled','owner_corner_title','owner_name','owner_bio','owner_signature','owner_image_url','announcement_text','business_email','whatsapp_number','delivery_information'));

-- Admin writes are performed only by authenticated Netlify Functions using the server-only service-role key.

-- Storage: one public-read bucket for storefront images, admin-only writes.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('store-media','store-media',true,8388608,array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do update set public=true, file_size_limit=8388608, allowed_mime_types=array['image/jpeg','image/png','image/webp','image/avif'];
drop policy if exists "Public can view store media" on storage.objects;
create policy "Public can view store media" on storage.objects for select to anon, authenticated using (bucket_id='store-media');
-- Storage writes are performed only by the authenticated Netlify server function.

-- Secure order creation and minimal order tracking for customers.
create or replace function public.create_store_order(
 p_order_reference text, p_customer_name text, p_customer_phone text, p_customer_email text,
 p_delivery_address text, p_delivery_state text, p_delivery_note text, p_items jsonb, p_subtotal numeric
) returns text language plpgsql security definer set search_path=public as $$
begin
 if length(trim(p_customer_name))<2 or length(trim(p_customer_phone))<7 or length(trim(p_delivery_address))<5 then
   raise exception 'Please provide valid customer and delivery details';
 end if;
 if jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)=0 or p_subtotal<=0 then
   raise exception 'Order must contain products';
 end if;
 insert into public.orders(order_reference,customer_name,customer_phone,customer_email,delivery_address,delivery_state,delivery_note,items,subtotal,total,status,payment_method)
 values(p_order_reference,trim(p_customer_name),trim(p_customer_phone),nullif(trim(p_customer_email),''),trim(p_delivery_address),trim(p_delivery_state),nullif(trim(p_delivery_note),''),p_items,p_subtotal,p_subtotal,'pending_confirmation','whatsapp');
 return p_order_reference;
end $$;
revoke all on function public.create_store_order(text,text,text,text,text,text,text,jsonb,numeric) from public;
grant execute on function public.create_store_order(text,text,text,text,text,text,text,jsonb,numeric) to anon, authenticated;
create or replace function public.track_customer_order(p_order_reference text,p_customer_phone text)
returns table(order_reference text,status text,created_at timestamptz)
language sql security definer set search_path=public as $$
 select o.order_reference,o.status,o.created_at from public.orders o
 where upper(o.order_reference)=upper(trim(p_order_reference))
 and regexp_replace(o.customer_phone,'[^0-9]','','g')=regexp_replace(trim(p_customer_phone),'[^0-9]','','g') limit 1
$$;
revoke all on function public.track_customer_order(text,text) from public;
grant execute on function public.track_customer_order(text,text) to anon, authenticated;

-- Initial catalogue categories and products are seeded only if they do not already exist.
insert into public.categories(name,slug) values
 ('Vietnamese Hair','vietnamese-hair'),('Raw Donor Hair','raw-donor-hair'),('Bone Straight','bone-straight'),
 ('Brazilian Hair','brazilian-hair'),('European Hair','european-hair'),('Peruvian Hair','peruvian-hair'),
 ('Chinese Hair','chinese-hair'),('Closures & Frontals','closures-frontals')
on conflict (slug) do nothing;


insert into public.products(slug,name,short_name,description,category_id,price,length,weight,closure,guarantee,stock_quantity,is_active,is_featured,tag)
select 'vietnamese-super-double-drawn-bounce','Vietnamese Super Double Drawn Raw Donor Bounce','Raw Donor Bounce','Premium Vietnamese super double drawn raw donor bounce hair, selected for fullness, movement and a beautiful finish.',c.id,565000,'22 inches','350g',null,'5+ years guaranteed',0,true,true,'BESTSELLER'
from public.categories c where c.slug='vietnamese-hair'
on conflict(slug) do nothing;
insert into public.products(slug,name,short_name,description,category_id,price,length,weight,closure,guarantee,stock_quantity,is_active,is_featured,tag)
select 'vietnamese-layered-raw-donor-bounce','Vietnamese Super Double Drawn Layered Raw Donor Bounce','Layered Raw Donor Bounce','A beautifully layered Vietnamese raw donor bounce set, paired with a 5×5 closure for a complete look.',c.id,495000,'20 inches','350g paired','5×5 closure','Lifetime guaranteed',0,true,true,'PREMIUM'
from public.categories c where c.slug='vietnamese-hair'
on conflict(slug) do nothing;
insert into public.products(slug,name,short_name,description,category_id,price,length,weight,closure,guarantee,stock_quantity,is_active,is_featured,tag)
select 'raw-donor-straight-2x6-closure','Raw Donor Straight Hair with 2×6 Closure','Raw Donor Straight','Raw donor straight hair paired with a 2×6 closure. Contact our team to confirm current availability and details.',c.id,195000,'10 inches','Please confirm','2×6 closure','Please confirm with our team',0,true,false,'NEW ARRIVAL'
from public.categories c where c.slug='raw-donor-hair'
on conflict(slug) do nothing;


insert into public.product_images(product_id,image_url,alt_text,sort_order)
select p.id, v.url, p.name, 0
from public.products p
join (values
 ('vietnamese-super-double-drawn-bounce','https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=1000&q=85'),
 ('vietnamese-layered-raw-donor-bounce','https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=1000&q=85'),
 ('raw-donor-straight-2x6-closure','https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1000&q=85')
) as v(slug,url) on v.slug=p.slug
where not exists(select 1 from public.product_images pi where pi.product_id=p.id);

insert into public.store_settings(key,value) values
 ('hero_eyebrow','THE KERIARTISTRY EDIT'),
 ('hero_title','Beauty that speaks for itself.'),
 ('hero_subtitle','Exceptional human hair, thoughtfully selected for the woman who knows her worth.'),
 ('story_title','More than hair. It’s how you feel.'),
 ('story_text','At Keriartistry Hairs, we believe great hair should feel as beautiful as it looks.'),
 ('whatsapp_number','2348068121400'),
 ('business_email','sales@keriartistry.com.ng'),
 ('delivery_information','Nationwide delivery across Nigeria. Delivery fee is confirmed by our team.')
on conflict(key) do nothing;

-- CUSTOM ADMIN AUTHENTICATION (NO SUPABASE AUTH)
-- The only admin identity is enforced by Netlify Functions: sales@keriartistry.com.ng
-- Do not create Supabase Auth users or store passwords in this database.
-- Admin writes use SUPABASE_SERVICE_ROLE_KEY on Netlify server functions only.

-- Explicitly ensure browser roles cannot directly mutate CMS data.
revoke insert, update, delete on public.products, public.product_images, public.categories, public.orders, public.reviews, public.store_settings from anon, authenticated;
-- Public order creation/tracking remains available only through the narrowly scoped RPC functions above.
