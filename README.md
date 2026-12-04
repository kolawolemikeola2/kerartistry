# Keriartistry Hairs

React + Vite storefront foundation for Keriartistry Hairs.

## Stack
- React + Vite (JavaScript)
- React Router
- Zustand persisted cart
- Supabase client and initial PostgreSQL schema
- WhatsApp order handoff

## Run locally

```bash
yarn install
cp .env.example .env
# Fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
yarn dev
```

## Supabase setup
1. Create a new Supabase project.
2. Open SQL Editor and run `supabase/schema.sql`.
3. Copy the Project URL and anon/publishable key into `.env`.
4. Create the first admin account in Supabase Authentication.
5. Add that user's UUID to `public.store_admins` using the SQL comment at the bottom of the schema.

**Security note:** The initial schema deliberately does not allow direct anonymous reads or writes of customer orders. The storefront uses the narrowly scoped `create_store_order` RPC to create an order, while `track_customer_order` only returns the matching reference, status and date when both reference and phone number match. The admin area is a login foundation only; role checks and admin-only data policies must be completed before production use.

## Current implementation status
- Storefront homepage, collections, product listing and product details
- Zustand cart persisted in browser storage
- Checkout form and WhatsApp order message composition
- Supabase client configuration
- Initial database schema and customer order tracking RPC
- Admin sign-in screen and dashboard shell

## Before production
- Connect live Supabase project and test the order RPC end-to-end.
- Implement secure admin role checks and admin-only RLS policies.
- Replace temporary editorial image URLs with approved Keriartistry product photography.
- Add inventory validation, image uploads, order management, review moderation, delivery fee rules, privacy/terms and SEO metadata.
- Verify customer phone normalization and order tracking on real test orders.


### JSX runtime
Vite is configured with the automatic JSX runtime. React is also explicitly imported in JSX modules for compatibility with classic JSX transforms.
