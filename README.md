# Keriartistry Hairs — React + Vite + Supabase

## Stack
- React + Vite (JavaScript)
- React Router
- Zustand persisted cart
- Supabase Auth, PostgreSQL, Row Level Security and Storage
- Netlify hosting
- WhatsApp order handoff: +2348068121400

## Local development
```bash
yarn install
cp .env.example .env
# Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
yarn dev
```

## Netlify environment variables

Keep `.env` local and untracked. Use Netlify environment variables for deployed environments:

- Build: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_WHATSAPP_NUMBER` are public storefront settings. Never put a private key in a `VITE_` variable.
- Functions: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_SESSION_SECRET`, and `KERIARTISTRY_ADMIN_PASSWORD_HASH`.

If `.env` was ever committed, treat its private values as exposed. Change the admin password and generate its replacement hash with `node scripts/hash-admin-password.mjs` in a private terminal. Replace the session secret with a fresh, cryptographically random value; this signs out existing admin sessions. Replace and revoke any exposed Supabase service-role credential. If replacing a legacy Supabase key pair, update `VITE_SUPABASE_ANON_KEY` along with the server-side key so the storefront keeps working. Removing `.env` from the current tree does not remove it from previous commits; coordinate any history cleanup with the repository owner.

## Supabase setup (required before admin CMS works)
1. Create a new Supabase project.
2. Open SQL Editor and run the complete `supabase/schema.sql` file.
3. In Supabase Authentication settings, disable public user sign-ups. Admin access is invitation/provisioning only.
4. In Authentication > Users, create/invite the single account `sales@keriartistry.com.ng`. Set a strong password and complete email verification.
5. In SQL Editor, run:
```sql
insert into public.store_admins(user_id)
select id from auth.users
where lower(email) = 'sales@keriartistry.com.ng'
on conflict (user_id) do nothing;
```
6. In Project Settings > API, copy the Project URL and anon/publishable key into `.env`.
7. Restart the dev server.

The dashboard enforces the exact email in the UI and also checks server-side membership through `public.is_keriartistry_admin()`. Database RLS and Supabase Storage policies independently enforce admin privileges. Never expose the Supabase service-role key in the frontend or Netlify `VITE_` variables.

## Admin
Visit `/admin` and sign in using only `sales@keriartistry.com.ng`.
The dashboard supports:
- Product create/edit/delete, category, pricing, stock, publish/feature flags, tags and multiple product images
- Supabase Storage uploads to the `store-media` bucket (8MB maximum per image)
- Homepage hero headline, subtitle, hero image, story text and story image
- Order status updates
- Review approval/hiding
- WhatsApp number, business email, delivery information and announcement text

## Database tables
- `categories`
- `products`
- `product_images`
- `orders`
- `reviews`
- `store_admins`
- `store_settings`

The SQL also creates `store-media` Storage bucket, RLS policies, a narrow public order-creation RPC and a reference+phone order-tracking RPC.

## Important operational notes
- The SQL seeds the three products supplied by the client and temporary sample images. Replace sample images with approved client photography in the admin.
- Customers can browse active products and approved reviews. Only the authorized admin can manage products, images, orders, reviews and settings.
- The WhatsApp checkout saves the order before opening WhatsApp. Delivery charges are confirmed by the sales team.
- After changing Supabase settings or environment variables, redeploy/restart the app.
- Before launch, test a real admin login, product create/edit, image upload, order placement, order status update and customer tracking using test data.
