# Connecting Supabase

## Without Supabase (development)

The site runs fully on your machine with no account: it uses PGlite, a real Postgres that runs inside
Node, and stores it in `.data/pglite`. The same migrations in `supabase/migrations/` run on first start,
so the catalogue, orders, stock and admin all behave as they will in production.
Uploaded images go to `.data/uploads`.

- To reset everything (orders, stock, uploads), stop the dev server and delete the `.data/pglite`
  and `.data/uploads` folders.
- Only one process can open `.data/pglite`. A lock file (`.data/pglite.lock`) stops a second dev server
  from opening it and corrupting it.
- Admin sign-in: with no Supabase keys, `/admin/login` shows a dev-only "Sign in" button for the first
  email in the `admins` table. It never appears on Vercel or in production.

## Going live

1. Create a free project at supabase.com.
2. In the SQL editor, run the files in `supabase/migrations/` in order:
   `0001_schema.sql`, `0002_seed.sql`, `0003_orders.sql` (order placement and cancelling) and
   `0004_storage.sql` (the public `product-images` and private `cliq-proofs` buckets) and
   `0005_back_print.sql` (the words printed on the back of each colour), `0006_sampled_swatches.sql` and
   `0007_opening_stock.sql` (the owner's opening stock), `0008_copy_reviews.sql` (Admin → Wording review) and
   `0009_amman_delivery_fee.sql` (2 JOD delivery in Amman, 3 JOD elsewhere),
   `0010_product_photos.sql` (the product photos) and `0011_tank_fabric_and_fit.sql` (fabric and fit text) and
   `0012_cutout_sports_bra.sql` (the sports bra, as a hidden draft). Or run `npm run db:migrate`,
   which does all of them in order (see docs/LAUNCH.md).
3. Copy `.env.example` to `.env.local` (and to Vercel's environment variables) and fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
     (Project settings → API). The newer names also work: `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for the
     publishable key and `SUPABASE_SECRET_KEY` for the secret key.
   - `DATABASE_URL`: Project settings → Database → Connection string → **Transaction pooler** (port 6543),
     with your database password filled in. The site reads and writes through this.
4. Magic-link sign-in: Authentication → URL configuration. Set the Site URL to the live domain and add
   `https://<your domain>/admin/auth/callback` (and `http://localhost:3000/admin/auth/callback` for testing)
   to the redirect URLs.
5. Admins are the emails in the `admins` table (seeded with Humongous.wear@gmail.com). To add someone:
   `insert into admins (email) values ('name@example.com');`
6. Restart the site.

On Vercel the site refuses to start without `DATABASE_URL`, so orders can never land in a temporary file.

Row Level Security: the public key can only read active categories, products, colours, images, variants,
size guides, public settings and Instagram posts. Orders are written only by the server, through the
`place_order` function, which re-reads prices, checks and decrements stock in one transaction, and rolls
back if any line is short. `cancel_order` puts stock back and logs it.

## Order emails

Set `RESEND_API_KEY` (free at resend.com) and the owner gets an email for every order, with a one-tap
WhatsApp link to the customer. Until a domain is verified in Resend, emails come from `onboarding@resend.dev`
and can only go to the email you signed up to Resend with. Without the key, the email is skipped and logged.
