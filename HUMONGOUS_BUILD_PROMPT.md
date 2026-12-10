# Humongous: e-commerce website build brief for Claude Code

> How to use: create an empty project folder, put the `brand-assets/` folder from this package inside it, open Claude Code there and say:
> **"Read HUMONGOUS_BUILD_PROMPT.md and build the site phase by phase. Stop after each phase and show me."**
> If the frontend-design skill is available, Claude Code should load it before writing any UI.

---

## 0. Your role

You are a senior product designer, e-commerce strategist and full-stack engineer. You are building the official online store for **Humongous**, a workout apparel brand from Jordan. The finished product must feel like a premium, independent brand with a recognisable identity. It must not look like a Shopify theme or any template. Choices should come from the brand itself: a calm purple hippo surfacing from the water, the name "humongous" set in a thin typeface, and a slogan about small steps.

Work in phases (section 12). After each phase, run the site, take screenshots at 390px and 1440px in English and in Arabic, review them against this brief, and fix what's off before moving on.

---

## 1. Brand facts (source of truth)

| | |
|---|---|
| Name | Humongous (always lowercase in the wordmark: `humongous`) |
| Slogan | Small steps, bigger goals. |
| Arabic slogan (to be confirmed by owner) | خطوات صغيرة، أهداف أكبر. |
| Origin | Jordan. Products are made in Jordan. |
| Instagram | @humongous.wear: https://instagram.com/humongous.wear |
| WhatsApp | +962 79 723 3886, link `https://wa.me/962797233886` |
| Email | Humongous.wear@gmail.com |
| CliQ alias | `HUMONGOUS` |
| Currency | Jordanian Dinar, shown as `30 JOD` in English and `30 د.أ` in Arabic |
| Delivery | All governorates of Jordan, one flat fee (amount is editable in the admin; seed `3 JOD`) |
| Payment | Cash on delivery and CliQ. No card processor at launch. |
| Mascot | Purple hippo face peeking above a line, as if half-submerged in water |

**Voice:** calm, encouraging, confident, never loud. Short sentences. Gym motivation without shouting. Example: "Built for the days you show up anyway."

**Future range:** today the store sells tops only. Bottoms, bags, gloves and other workout gear come later, so the catalogue and navigation must scale without a redesign.

---

## 2. Brand assets (in `/brand-assets`)

| File | Use |
|---|---|
| `logo-1-wordmark-outline.svg` | Hippo outline + wordmark, for dark backgrounds |
| `logo-2-wordmark-black.svg` | Solid black hippo + wordmark, the primary logo on white |
| `logo-3-wordmark-purple-outlined.svg` | Purple hippo with black outline + wordmark |
| `logo-4-wordmark-purple-flat.svg` | Flat purple hippo + wordmark |
| `logo-5…8-hu-*.svg` | Large-hippo lockups. **The artboard crops the wordmark after "hu"**, so use only the hippo from these (crop the SVG viewBox to the hippo) or ask the owner for uncropped files |
| `hippo-on-purple.png` | Square avatar (hippo on lilac), for favicon and OG fallback |

Rules:
- Convert the SVGs into clean React components (`<Hippo variant="solid|outline|purple" />`, `<Wordmark />`). Strip the Illustrator page background and set `viewBox` tight to the artwork.
- Never stretch, recolour outside the palette, rotate or mirror the hippo. **Do not mirror the logo in RTL.**
- The wordmark is part of the logo, so never retype it in a font.

---

## 3. Design system

### 3.1 Concept: "the waterline"

The hippo in the logo sits behind a horizontal line with only its eyes, ears and snout above it, the way a hippo surfaces from a river. A large animal shows only a small part of itself. That is the slogan in visual form: small steps above the surface, a bigger goal underneath.

The site's one signature device is a **waterline**: a single 1.5px horizontal rule that the hippo and key content sit on, rise above, or are cropped by. Use it once per page in a meaningful place. It is the brand's equivalent of a signature, not decoration.

The second identity move is **scale irony**. The word "humongous" is set in a whisper-thin weight at enormous size. Headlines are large and light, never heavy and condensed. Most sportswear sites use black backgrounds, heavy italic caps and neon accents, so this light, airy confidence is how Humongous stands apart.

**Spend boldness in one place per page.** Everything around the signature moment stays quiet: generous white space, a strict grid, and no decorative gradients, glows, badges or stickers.

### 3.2 Colour tokens

| Token | Hex | Role |
|---|---|---|
| `--ink` | `#000000` | True black. Text, primary buttons, the waterline. Do not substitute #111 or another tinted near-black |
| `--paper` | `#FFFFFF` | The dominant background (about 80% of every page) |
| `--hippo` | `#8F5197` | Brand purple from the logo. Used for the hippo, the active state, selected swatches and focus rings. Use it sparingly |
| `--lilac` | `#8B7AA8` | Soft purple from the brand avatar. Used for full-bleed brand moments (one band per page at most) and the Instagram section |
| `--mist` | `#EEEBF3` | Very pale lilac. Product image backgrounds, input fills, size-guide table stripes |
| `--stone` | `#706D6E` | Grey from the logo linework. Secondary text, meta and borders (the owner chose grey linework for prints) |

Contrast: body text is always `--ink` on `--paper`/`--mist`. Text that sits on `--lilac` is white at 20px or larger, or black. Check every pairing against WCAG AA.

Product colour swatches (data, not theme): sage green `#9CAF88`, black `#000000`, light gray `#C9C9C9`, dark gray `#4A4A4A`. These are approximations; replace them with values sampled from product photos.

### 3.3 Typography

- **Readex Pro** (Google Fonts, variable weight 160–700, Latin + Arabic in one family). It is geometric and open like the wordmark and covers both scripts, so English and Arabic share one voice. Self-host it with `next/font`.
- Weights: **200** for display and headlines (to echo the thin wordmark), **400** for body, **500** for buttons, prices and UI labels. Never use 700+ for headlines.
- Scale (1.333 modular, fluid with `clamp()`): 14 / 16 / 18 / 24 / 32 / 42 / 56 / 75 / 100 / up to 18vw for the hero wordmark moment.
- Body copy is 16–18px with line-height 1.6 (Arabic 1.8) and a maximum line length of 65ch.
- Display tracking is −0.02em for Latin and 0 for Arabic (never letter-space Arabic).
- Headlines and buttons are in sentence case. **Do not set labels in all caps or add tracked-out "eyebrow" labels above headings.** Do not emphasise one word of a headline in another colour or italic.
- Prices use tabular figures. Arabic pages use Western digits (0–9) for prices, sizes and phone numbers, which is common in Jordanian commerce and avoids order errors.

### 3.4 Layout

- 12-column grid, max width 1440px, side margins `clamp(20px, 5vw, 80px)`.
- Product photography is large: 4:5 portrait, on `--mist`, no rounded corners. UI elements (buttons, inputs, chips) use a 999px pill radius. That contrast is deliberate: the photography is architectural and the controls are soft like the hippo.
- Sections are separated by space, not boxes. Avoid card grids with shadows.
- Use CSS logical properties throughout (`margin-inline-start`, `inset-inline-end`, `text-align: start`) so RTL works without separate stylesheets.

**Homepage wireframe (desktop):**

```
┌───────────────────────────────────────────────────────────────┐
│ [hippo] humongous          Shop  About  Contact   EN|ع  Bag(1)│
├───────────────────────────────────────────────────────────────┤
│                                                               │
│     ┌───────────── full-bleed product photo ─────────────┐    │
│     │  (athlete in the black tank, natural light)        │    │
│     │                                                    │    │
│     │                                         ◠ ◠  (ears)│    │
│ ────┴──────────────────────────────────── (•) (•) ───────┴─── │  ← the waterline, hippo eyes peek over it
│  h u m o n g o u s   (wordmark, ~90vw wide, weight 200)       │
│  Small steps, bigger goals.            [ Shop the drop ]      │
├───────────────────────────────────────────────────────────────┤
│  The first drop: the muscle tank                              │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐          │
│  │  sage    │ │  black   │ │ lt gray  │ │ dk gray  │  4:5     │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘          │
│  Muscle tank · 30 JOD   (colour swatches under each)          │
├───────────────────────────────────────────────────────────────┤
│  Split: large lifestyle photo  |  short brand story (3 lines) │
│                                |  Made in Jordan. Read more   │
├──────────────── lilac band (only colour band) ────────────────┤
│  @humongous.wear  · 6-post Instagram grid · Follow us         │
├───────────────────────────────────────────────────────────────┤
│  Order on WhatsApp · Cash on delivery · CliQ · All of Jordan  │
├───────────────────────────────────────────────────────────────┤
│  Footer: hippo, slogan, links, Instagram, WhatsApp, email     │
└───────────────────────────────────────────────────────────────┘
```

Mobile: the photo fills about 70svh, the waterline crosses it at the bottom, the wordmark spans the full width below, and a sticky bottom bar shows "Shop the drop" plus a WhatsApp icon.

Alignment: left-aligned (start-aligned) everywhere except the hero wordmark, which is set full-bleed. Nothing is centred just to fill space.

### 3.5 Motion

Motion is quiet and purposeful. Use Framer Motion (or CSS) and respect `prefers-reduced-motion` everywhere.

1. **The one orchestrated moment (homepage load, about 1.2s):** the waterline draws from start to end, the hippo rises from below the line until its eyes clear it (ease-out, slight overshoot, then settle), and the wordmark fades in. It plays once per session and is skipped under reduced motion.
2. **Responses to the shopper** (welcome everywhere):
   - Choosing a colour cross-fades the gallery (200ms) and updates the URL (`?color=black`).
   - Choosing a size fills its pill with ink.
   - Add to bag: the button shows "Added" and the bag count ticks up. The bag drawer slides in from the inline end and from the left in RTL.
   - Page transitions: a 150ms fade with no slide.
   - Gallery: swipe on mobile; on desktop, images scroll and a sticky info column follows.
3. **Not allowed:** a fade-and-slide-up entrance on every section, parallax everywhere, hover-zoom on every card, marquees, cursor followers, auto-playing carousels.

### 3.6 Avoid list (generic-template tells)

Tracked all-caps eyebrows · `01 / 02 / 03` numbering on non-sequences · `→` appended to every button · identical rounded cards with soft shadows · gradient washes · tinted near-black instead of black · monospace "data" labels · stock fitness clichés ("NO PAIN NO GAIN", "BEAST MODE") · hero stats ("10K+ happy customers") · fake reviews or testimonials. Show reviews only when they are real and only from the database.

---

## 4. Copy guidelines

- Write plainly and specifically. Buttons say exactly what happens: "Add to bag", "Place order", "Order on WhatsApp", "Copy CliQ alias". The same action keeps the same name throughout the flow ("Place order" → toast "Order placed").
- Errors give direction: "Choose a size to add this to your bag." / "Enter a Jordanian mobile number, like 079 123 4567."
- Empty states invite action: Bag empty → "Your bag is empty. The first drop is waiting." + "Shop the drop".
- All copy lives in `messages/en.json` and `messages/ar.json`. **Arabic must be written as natural Jordanian-friendly Modern Standard Arabic, not machine-literal.** Mark every Arabic string in a review list for the owner to approve.
- Product copy for the muscle tank (draft for the owner to approve): "Drop armholes, crew neck, a fabric that moves with you. Cut and sewn in Jordan. Built for the days you show up anyway."

---

## 5. Pages and features

### 5.1 Global
- Header: hippo + wordmark (it shrinks to the hippo only on scroll), Shop (with a category dropdown), About, Contact, a language switch (`EN | ع`), and Bag with a count.
- Footer: hippo on the waterline, slogan, links (Shop, Size guide, Delivery & returns, About, Contact, Privacy, Terms), Instagram, WhatsApp, email, "Made in Jordan".
- Floating WhatsApp button (bottom inline-end) on every page except checkout. Its message is prefilled with the page's context.
- Announcement bar (optional, editable in admin): e.g. "Delivery to all of Jordan for 3 JOD".

### 5.2 Homepage
As wireframed in 3.4. Sections: hero waterline moment → first drop (product row) → brand story split → Instagram band (lilac) → how ordering works (COD, CliQ, WhatsApp, delivery) → footer. Each section is managed from the admin (hero image, featured products, story text).

### 5.3 Shop `/[locale]/shop` and `/[locale]/shop/[category]`
- Categories are database-driven: **Tops** (live), plus **Bottoms** and **Accessories** (bags, gloves). Categories with no active products are hidden from navigation, so the shop never shows empty shelves.
- Filters: category, colour, size (only sizes in stock), and price sort. Use a chip bar on mobile and a quiet row on desktop, with filters reflected in the URL.
- Product tile: 4:5 image (on hover it swaps to a second image on desktop; on mobile the first image only), name, price, and colour dots. A sold-out variant shows "Sold out" in stone, with no red badges.
- Show "Only 2 left" only when stock is 3 or fewer. Be honest and don't fake scarcity.

### 5.4 Product page `/[locale]/product/[slug]`
- Left: a large gallery per colour (4–6 images, 4:5, with zoom on tap/click). Right: a sticky info column with name, price, colour selector (swatch + name), size pills (out-of-stock sizes struck through and disabled), the **Size guide** link, quantity, **Add to bag** (primary, ink), **Order on WhatsApp** (secondary, outlined), short description, an accordion (Details & fabric · Fit · Care · Delivery & payment), and "Made in Jordan".
- **Size guide** opens a drawer: a measurement table (chest, length, shoulder in cm) for S/M/L, a "How to measure" illustration drawn as simple line art in the hippo's line style, a fit note ("Relaxed muscle fit. Size down for a closer fit."), and a link: "Not sure? Ask us on WhatsApp". **The owner must supply the real measurements**; until then, show a clearly marked placeholder table in development only.
- "Order on WhatsApp" opens `https://wa.me/962797233886?text=` with an encoded message in the current language:
  `Hi Humongous! I'd like to order: Muscle tank – Black – Size M – Qty 1 (30 JOD). [product URL]`
- "Pairs well with" row (once more products exist).
- JSON-LD `Product` with `offers` per variant, availability and price in JOD.

### 5.5 Bag (drawer + `/bag` page)
Line items with image, colour, size, quantity stepper (limited by stock), remove, subtotal, delivery (flat fee), and total. Buttons: "Checkout" and "Send bag on WhatsApp" (which sends the full bag as a formatted message). The bag persists in localStorage (wrapped in try/catch) and is validated against live stock on open.

### 5.6 Checkout `/checkout` (single page, no account required)
1. **Contact:** full name and mobile (Jordanian format validation: `07[789]XXXXXXX`, normalised to `+9627…`). Email is optional.
2. **Delivery:** governorate (select from the 12: Amman, Irbid, Zarqa, Balqa, Mafraq, Jerash, Ajloun, Madaba, Karak, Tafilah, Ma'an, Aqaba), area/neighbourhood, street and building details, and a notes field ("Nearest landmark helps the driver").
3. **Payment** (two large radio cards):
   - **Cash on delivery**: "Pay the driver when your order arrives."
   - **CliQ**: reveals the alias `HUMONGOUS` with a "Copy CliQ alias" button, the exact total to send, and the steps: open your bank app → CliQ → send to alias → upload the confirmation screenshot (optional) or enter the transaction reference. The order is created as `awaiting_payment` and the admin confirms it manually.
4. **Summary:** items, delivery, total, and "Place order".
- Server-side: re-check prices and stock, create the order inside a transaction, and decrement stock atomically. If stock ran out, return a clear error naming the variant.
- Rate-limit order creation by IP and phone, and add a honeypot field. Don't use a CAPTCHA unless abuse appears.

### 5.7 Order confirmation `/order/[publicId]`
Order number (short, readable, e.g. `HUM-1042`), summary, payment instructions again for CliQ, and expected delivery ("1–3 working days", editable). Buttons: "Message us about this order" (WhatsApp, prefilled with the order number) and "Follow @humongous.wear". The hippo sits on the waterline with a small celebratory rise animation (reduced-motion safe).

Notify the owner of each new order: an email to Humongous.wear@gmail.com (via Resend, free tier) containing the order details and a one-tap `wa.me` link to the customer's number.

### 5.8 About `/about`
The brand story (the owner will supply it; draft placeholder below), a large photo, the meaning of the hippo and the slogan, "Made in Jordan", and the values. Draft:
> Humongous started with a simple idea: big goals are built from small, repeated steps. Like the hippo that shows only its eyes above the water, most of the work is unseen. We make workout wear in Jordan for people who keep showing up.

### 5.9 Contact `/contact`
WhatsApp (primary), Instagram DM, email, a short form (name, phone/email, message, which is stored in the database and emailed to the owner), and an FAQ (delivery times, COD, CliQ, exchanges, sizing).

### 5.10 Utility pages
Delivery & returns, Privacy policy, Terms (placeholder legal text marked for the owner to review), and a 404 page with the hippo fully submerged (only the ears above the waterline): "This page went under. Back to the shop."

### 5.11 Instagram integration
- **Primary:** Instagram API with Instagram Login (the account must be a Business or Creator account). A server route fetches the latest 6–9 posts (image, permalink, caption) with a long-lived token stored in an env var. Cache with ISR, revalidate every 1 hour, and refresh the token on a schedule (Vercel cron) before it expires.
- **Fallback (works on day 1):** an admin screen where the owner pastes post URLs and uploads the image, so the grid works without API approval. The site uses the API feed if configured, otherwise the manual list.
- A "Follow @humongous.wear" link everywhere relevant, and `og:` / `instagram` `sameAs` in the Organization JSON-LD.

### 5.12 WhatsApp integration summary
Floating button, product "Order on WhatsApp", bag "Send bag on WhatsApp", order confirmation "Message us about this order", and the admin's one-tap reply to customers. All messages are built from templates in the message files (EN/AR), URL-encoded, and use number `962797233886`.

---

## 6. Bilingual (English + Arabic, RTL)

- `next-intl` with locale routes `/en/...` and `/ar/...`. The default is English, and it auto-suggests Arabic from `Accept-Language` without forcing a redirect. The choice is remembered in a cookie.
- `<html lang="ar" dir="rtl">` on Arabic pages. Layout mirrors via logical properties. Don't mirror the logo, the photos or the WhatsApp/Instagram icons. Do mirror directional icons such as arrows/chevrons.
- Product names, descriptions, categories, size-guide notes and SEO fields have `_en` and `_ar` columns, and the admin edits both side by side.
- Arabic slugs are not needed. Use the same slugs in both locales and set `hreflang` alternates.
- Test every page at 390px in Arabic: truncation, number direction in mixed strings (phone numbers, `30 JOD`), and form validation messages.

---

## 7. Technical stack

| Layer | Choice |
|---|---|
| Framework | Next.js (latest stable, App Router), TypeScript strict |
| Styling | Tailwind CSS with the tokens from section 3 defined as CSS variables; no UI kit look (shadcn primitives allowed only if fully restyled) |
| Motion | Framer Motion (`motion`) |
| Database / auth / storage | Supabase (Postgres, Row Level Security, Auth for admin only, Storage for product images) |
| Images | `next/image`, AVIF/WebP, blur placeholders, upload resized to max 2400px |
| Email | Resend (order + contact notifications) |
| Hosting | Vercel (free tier to start); custom domain later (placeholder `humongous.jo`) |
| Validation | Zod on every server action and API route |
| i18n | next-intl |
| Analytics | Vercel Analytics + optional Meta Pixel (off until the owner adds an ID; consent-friendly) |

Environment variables go in `.env.example`: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `OWNER_EMAIL`, `INSTAGRAM_ACCESS_TOKEN`, `META_PIXEL_ID`. Store business settings (WhatsApp number, CliQ alias, delivery fee) in the database `settings` table so the owner can change them without a deploy.

---

## 8. Data model (Supabase / Postgres)

```
categories(id, slug, name_en, name_ar, sort, is_active)
products(id, slug, category_id, name_en, name_ar, description_en, description_ar,
         details_en, details_ar, care_en, care_ar, price_jod numeric(8,3),
         compare_at_jod, size_guide_id, is_active, is_featured, seo_title_en/ar,
         seo_description_en/ar, created_at)
product_colors(id, product_id, name_en, name_ar, hex, sort)
product_images(id, product_id, color_id, url, alt_en, alt_ar, sort)
variants(id, product_id, color_id, size, sku unique, stock int check (stock >= 0), is_active)
size_guides(id, name, unit, rows jsonb, fit_note_en, fit_note_ar)
orders(id, public_id, number serial, status, payment_method ('cod'|'cliq'),
       payment_status ('unpaid'|'awaiting_verification'|'paid'),
       cliq_reference, cliq_proof_url, customer_name, phone, email,
       governorate, area, address, notes, subtotal, delivery_fee, total,
       locale, created_at, updated_at)
order_items(id, order_id, variant_id, product_name, color_name, size, unit_price, qty)
order_events(id, order_id, status, note, created_at)       -- audit trail
inventory_movements(id, variant_id, delta, reason, order_id, created_at)
settings(key primary key, value jsonb)  -- whatsapp, cliq_alias, delivery_fee, announcement, delivery_eta
instagram_posts(id, permalink, image_url, caption, sort)  -- manual fallback
contact_messages(id, name, contact, message, created_at, handled)
```

- Use RLS: the public role can read only active catalogue rows and can only create orders through a server action using the service role. Admin tables require an authenticated admin.
- Stock decrement and order creation happen in one Postgres function (`place_order`) to avoid overselling. Cancelling an order restores stock and writes an `inventory_movements` row.
- Order status flow: `new → confirmed → out_for_delivery → delivered`, with `cancelled` possible before delivery. A CliQ order cannot move to `out_for_delivery` until `payment_status = paid`, unless the admin overrides it with a note.

**Seed data (real first drop):**
- Category: Tops (`tops`), active. Bottoms and Accessories inactive.
- Product: **Muscle tank** (`muscle-tank`), 30.000 JOD, crew neck, drop armholes, polyester/spandex, made in Jordan.
- Colours: sage green, black, light gray, dark gray.
- Sizes: S, M, L. **Stock: 3 per size per colour (9 per colour, 36 units total)**. Confirm the split per size with the owner (section 13).
- The current tank graphics (e.g. "Move like everything is gonna work out." on sage green, the hand-drawn heart and star designs on black) may become separate products. Seed them as one product for now and ask the owner.

---

## 9. Admin dashboard `/admin` (owner-friendly, mobile-first)

The owner will manage the store mostly from a phone. Keep it simple and fast, in English with an Arabic toggle.

- **Login:** Supabase magic link to Humongous.wear@gmail.com. Only emails in an `admins` allow-list can sign in.
- **Today screen:** new orders, CliQ payments waiting for verification, low-stock variants (≤ 3), and today's revenue.
- **Orders:** list with status filters and search by number or phone. The order detail has a status buttons timeline, "Mark CliQ payment received", a CliQ screenshot preview, one-tap "WhatsApp customer" (prefilled: "Hi [name], your Humongous order HUM-1042 is confirmed and will arrive within 1–3 days."), and a printable packing slip/delivery label (A6, with name, phone, governorate, address, COD amount to collect).
- **Products:** create and edit with EN/AR fields side by side, drag-to-reorder images per colour, colour hex picker, size-guide picker, and active/featured toggles.
- **Inventory:** a variant matrix (colour × size) with inline-editable stock, which logs a movement with a reason (restock, damage, correction). Export CSV.
- **Categories, Homepage content** (hero image, featured products, story text), **Instagram fallback posts**, **Settings** (WhatsApp, CliQ alias, delivery fee, ETA text, announcement bar).
- Every change goes through server actions with Zod validation and confirmation for destructive actions.

---

## 10. SEO and performance

- Per-page `generateMetadata` with titles like "Muscle tank, black | Humongous". Descriptions in EN and AR.
- `hreflang` en/ar + `x-default`, canonical URLs, `sitemap.xml` (products, categories, pages, both locales), `robots.txt` (disallow `/admin`, `/checkout`, `/order`).
- JSON-LD: `Organization` (logo, sameAs Instagram, contactPoint WhatsApp), `WebSite`, `Product` + `Offer` (JOD, availability per variant), `BreadcrumbList`, and `FAQPage` on Contact.
- Dynamic OG images (`next/og`) showing the product photo, the hippo on the waterline, and the name and price.
- Image alt text in both languages from the database.
- Targets: Lighthouse ≥ 95 performance, 100 accessibility, 100 SEO, 100 best practices on mobile; LCP < 2.0s on 4G; CLS < 0.05. Preload the hero image and the Readex Pro subset.
- Semantic HTML, a single `h1` per page, and descriptive link text.

---

## 11. Accessibility and quality floor

Keyboard-operable everywhere (drawers trap focus and close on Esc) · visible focus ring (2px `--hippo` + 2px offset) · minimum 44×44px touch targets · colour swatches have text names (never colour alone) · form errors linked with `aria-describedby` · `prefers-reduced-motion` honoured · tested with VoiceOver in EN and AR · no layout shift when fonts load.

---

## 12. Build phases (stop and show me after each)

1. **Foundation:** project setup, tokens, fonts, logo components, layout shell, header and footer, EN/AR routing with RTL, and the 404 page. *Show:* screenshots of the shell in both languages at mobile and desktop.
2. **Homepage:** the waterline hero and load animation, the product row, the story split, the lilac Instagram band (manual fallback data), and the ordering band. *Show:* screenshots plus a short screen recording of the load moment.
3. **Catalogue:** Supabase schema and seed, shop, categories, filters, the product page, the size guide drawer, and WhatsApp ordering.
4. **Bag and checkout:** COD and CliQ flows, the `place_order` function, confirmation page, and email notifications. Include tests for stock race conditions (two buyers, last unit).
5. **Admin:** today screen, orders, products, inventory, settings, Instagram fallback, and packing slip.
6. **About, Contact and legal pages,** plus the Instagram API feed.
7. **SEO and performance pass:** metadata, JSON-LD, sitemap, OG images, Lighthouse fixes, and an accessibility audit.
8. **Launch checklist:** env vars, Vercel deploy, domain, an owner walkthrough README written for a non-developer ("How to add a product", "How to confirm a CliQ payment", "How to restock").

At each phase, self-critique against section 3: is there exactly one memorable moment on this page? Did any generic-template tell slip in? Remove one accessory before showing me.

---

## 13. Open items: ask the owner before deciding

Ask about these when the phase that needs them begins. Use clearly marked placeholders until then and never invent them silently.

1. **Delivery fee amount** (seeded at 3 JOD) and delivery time to show (seeded "1–3 working days").
2. **Size guide measurements** for S/M/L (chest width, body length, shoulder, in cm) and fit advice.
3. **Stock split per size** (assumed 3 S / 3 M / 3 L per colour).
4. **Product structure:** is each printed design (heart, star, quote tanks) its own product, or a "design" option on one tank?
5. **Photography:** real product and on-body photos (4:5, minimum 2000px tall, consistent light background). Until then, use clearly labelled placeholder frames, never stock photos of other brands.
6. **Exchange/return policy** wording, and whether COD orders get a confirmation call before dispatch.
7. **Domain name** and whether a Business/Creator Instagram account is available for the API feed.
8. **Arabic copy approval:** slogan translation and all UI strings.
9. **Brand story** in the owner's own words for the About page.
