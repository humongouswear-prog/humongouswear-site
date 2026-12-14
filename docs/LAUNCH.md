# Launch checklist

For whoever puts the site live. Takes about an hour. Every step says how to check it worked.
Commands run from the project folder; Node 20.6 or newer.

## 1. Supabase (database, admin sign-in, photos)

1. Create a project at supabase.com. Region: **Frankfurt (eu-central-1)**, next to the Vercel region
   in `vercel.json`. Save the database password somewhere safe.
2. Copy `.env.example` to `.env.local` and fill in from the Supabase dashboard:
   - Project settings → API: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
     `SUPABASE_SERVICE_ROLE_KEY` (keep this one secret; never paste it in chat or email).
   - Connect → **Transaction pooler** (port 6543) → `DATABASE_URL`, with the password filled in.
3. Create the tables, order functions and photo buckets:
   ```bash
   npm run db:migrate
   ```
   It runs each file in `supabase/migrations/` once. Run it again any time; it only applies what's new.
   (If someone already pasted the files into the SQL editor, the script explains how to record them.)
4. Authentication → Providers: **Email** on. Authentication → URL configuration:
   - Site URL: `https://humongouswear.com`
   - Redirect URLs: `https://humongouswear.com/admin/auth/callback` (and the `*.vercel.app` address while testing)
5. Authentication → Emails → SMTP (recommended): Supabase's built-in sender allows only a few sign-in
   emails an hour. Use Resend's SMTP details (step 3) so sign-in links always arrive.
6. Admins: Humongous.wear@gmail.com is already on the list. To add someone, SQL editor:
   `insert into admins (email) values ('name@example.com');`

## 2. Vercel (hosting)

**Before Supabase exists: browse-only preview.** Add one environment variable on Vercel,
`PREVIEW_WITHOUT_DATABASE` = `1` (plus `NEXT_PUBLIC_SITE_URL`), and deploy. The shop, product
pages, photos, size guide and policies all work, from a fresh copy of the starting data in each server.
Nothing can be saved: checkout and the contact form say ordering opens soon and point to WhatsApp,
and the admin can't sign in. When Supabase is ready, add its variables, **delete**
`PREVIEW_WITHOUT_DATABASE`, and redeploy.

1. Put the project in a private GitHub repository: step by step in `docs/GITHUB.md` (`.env.local` and `.data/` are git-ignored; keep it that way).
2. vercel.com → Add New → Project → import the repository. Framework: Next.js; no other settings.
3. Project → Settings → Environment Variables: add every variable from `.env.local`, for Production
   and Preview. Set `NEXT_PUBLIC_SITE_URL` to the final `https://` address, no trailing slash.
   Generate `CRON_SECRET` with `openssl rand -hex 32` (or any 32+ random characters).
4. Deploy. The build reads the live database, so the catalogue is in the first build.

## 3. Email (order and contact notifications)

1. resend.com → add and verify the domain (it gives DNS records to add at the domain registrar).
2. Create an API key → `RESEND_API_KEY` on Vercel. Set `RESEND_FROM`, e.g.
   `Humongous <orders@humongouswear.com>`. `OWNER_EMAIL` is where notifications go.
3. Without a verified domain, Resend only delivers to the address you signed up with.

## 4. Domain

0. Register `humongouswear.com` (the owner's choice, 2026-12-10) at any registrar, or buy it inside
   Vercel (Domains → Buy), which also sets up the DNS for you.
1. Vercel → Project → Settings → Domains → add `humongouswear.com` and `www.humongouswear.com`
   (redirecting to the bare domain; `NEXT_PUBLIC_SITE_URL` is `https://humongouswear.com`).
2. Add the DNS records Vercel shows, at the registrar. HTTPS is automatic.
3. Redeploy after changing `NEXT_PUBLIC_SITE_URL`: canonical links and the sitemap are built from it.

## 5. Check before telling anyone

```bash
npm run preflight
```
Settings, database, security and Supabase sign-in. ✗ must be fixed; ⚠ worth reading. Run it with the
production values in `.env.local`.

```bash
npm run smoke -- https://humongouswear.com
```
Every page, product data, share images, robots, sitemap, 404, admin and security headers. Read-only.

Then by hand, on a phone:
- [ ] Place a cash order. It appears under Admin → Today, the owner gets the email, stock goes down by one.
- [ ] Cancel it in the admin. Stock goes back up.
- [ ] Place a CliQ order with a screenshot. The screenshot opens from the order page.
- [ ] Sign in to `/admin` with the emailed link, on the phone the owner will use.
- [ ] Upload a product photo in the admin; it shows on the product page.
- [ ] Contact form message arrives by email and under Admin → Messages.
- [ ] Share a product link in WhatsApp: the preview shows the photo, name and price.

## 6. After launch

- Google Search Console: add the domain, submit `https://humongouswear.com/sitemap.xml`.
- Instagram feed: `docs/INSTAGRAM.md`. Until then the homepage shows posts added in the admin.
- Supabase free projects pause after a week with no traffic; a live shop won't hit this, but check
  Supabase → Usage in the first weeks. Turn on daily backups if the plan allows.
- Open items needing the owner's decision: `docs/OPEN_ITEMS.md`. Arabic copy for review:
  `docs/ARABIC_REVIEW.md`.

## Changing the database later

Add a new numbered file to `supabase/migrations/` (e.g. `0005_….sql`), test it locally (the dev server
applies it on start), then `npm run db:migrate` against production **before** deploying code that needs it.
`npm run db:migrate -- --status` lists what's applied and pending without changing anything.
