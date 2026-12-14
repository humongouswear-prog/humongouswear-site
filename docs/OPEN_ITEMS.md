# Open items for the owner (brief §13)

Placeholders are in use until each is answered. Nothing below has been decided silently.

| # | Question | Placeholder in use | Needed by |
|---|---|---|---|
| 1 | Delivery fee and delivery time | **Answered 2026-12-10**: 2 JOD in Amman, 3 JOD to the other governorates (migration 0009; both editable in Admin, Settings). Delivery time still the default "1–3 working days" | Phase 4 |
| 2 | Size guide: **chest and length received 2026-12-09** (S 46/70, M 48/72, L 50/74). Still needed: shoulder width, and confirm the fit note. **Deferred 2026-12-10**: owner will come back to it | Shoulder column hidden until supplied | Phase 3 |
| 3 | Stock split per size | **Answered 2026-12-10**: sage 9/8/9, dark gray 9/8/9, black 8/8/9, light gray 7/5/8 (S/M/L), set by migration `0007_opening_stock.sql` | Before launch |
| 4 | Is each printed design (heart, star, quote tanks) its own product, or a design option? | **Answered 2026-12-10**: colours are as shown in the product photos, one back print per colour. One "Muscle tank" product; the print shows under the colour picker | Before launch |
| 5 | Real product and on-body photos (**owner keeps the current photos for now, 2026-12-10; will update them in the admin if needed**) (4:5, ≥2000px tall, light background) | **Hanger photos received 2026-12-10** (front, back, and a print close-up cropped from the back) for all four colours, about 800px wide. Still needed: **higher-resolution print close-ups (owner sending)**, on-body photos, homepage hero and story photos | Phase 2 |
| 6 | Exchange/return policy; confirmation before dispatching COD orders | **Updated 2026-12-10**: size exchanges only, within 24 hours of delivery, unworn and in original condition; no refunds; COD orders confirmed on WhatsApp before dispatch | Phase 6 |
| 7 | Domain name | **`humongouswear.com` chosen by the owner 2026-12-10** (owner registers it before launch; set `NEXT_PUBLIC_SITE_URL=https://humongouswear.com`). Checked 2026-12-10: humongous.jo and humongous.com.jo unregistered at the .jo registry; humongous.com taken (GoDaddy, since 1995); humongous.jo.com is not registrable (a subdomain of jo.com, owned by someone else); humongouswear.com and wearhumongous.com unregistered. Instagram: **Business/Creator account confirmed 2026-12-09**; feed ready, needs a token (`docs/INSTAGRAM.md`) | Phase 8 |
| 8 | Arabic copy approval (slogan and all UI strings) | **Done 2026-12-10**: owner reviewed every line in Admin → More → Wording review and the suggestions are applied. Lines reworded later come back there for approval | Ongoing |
| 9 | Brand story in the owner's words | **Answered 2026-12-10**: owner keeps the About page story as it is (brief's draft plus the owner's hippo paragraph) | Done |

## Added in phase 4

- **Resend account** for order emails (free). Until a sending domain is verified, emails can only go to the address the Resend account was opened with, so open it with Humongous.wear@gmail.com.
- **Delivery fee**: answered 2026-12-10, 2 JOD in Amman and 3 JOD elsewhere. Checkout shows the fee once the shopper picks a governorate; the database (`place_order`) charges it, never the browser.
- **Terms page**: checkout says "By placing your order you agree to our terms" but there is no terms page yet. Needs the owner's exchange and returns policy.

## Added in phase 5

- **Admin emails**: answered 2026-12-10, only Humongous.wear@gmail.com. (More can be added to the `admins` table later.)
- **Low-stock threshold**: the Today screen flags any size with 3 or fewer left. Real stock is in (2026-12-10), so nothing shows as low yet. **Answered 2026-12-10**: keep the warning at 3.
- **Supabase project**: needed before launch (see `docs/SUPABASE.md`). Until then everything runs on the local database.

## Added in phase 6

- **Legal text review**: **approved by the owner 2026-12-10**; the "Draft for the owner to review" line is removed. These pages were written from the owner's decisions, not by a lawyer: worth a professional read if the business grows.
- **Exchange delivery cost**: who pays the delivery for an exchange (and for replacing a faulty item)? The pages don't say yet. **Deferred 2026-12-10**: owner will come back to it.
- **Faulty items**: **answered 2026-12-10**: damaged, faulty or wrong items must be reported within 24 hours of delivery, with a photo.
- **About photo**: the About page uses the homepage story photo (Admin → Homepage). Does the owner want a separate one?

## Added in phase 7

- **Domain**: canonical links, hreflang, the sitemap and share images all use `NEXT_PUBLIC_SITE_URL`. Set it to the real domain on Vercel before launch, or search engines will see the wrong address.
- **Search Console**: once live, submit `/sitemap.xml` in Google Search Console (phase 8 checklist).

## Added after phase 8

- **Photos on the live site**: the muscle tank photos are in the local database only. After launch, upload the files in `brand-assets/product-photos/muscle-tank/` in Admin → Products → Muscle tank (per colour: front, back, print), with the descriptions shown in the local admin. When the higher-resolution close-ups arrive, they replace the `*-print.webp` files.
- **Swatch colours** now come from the photos (migration `0006_sampled_swatches.sql`): sage #A6BAA0, black #1F1F21, light gray #C9C6C4, dark gray #545052. Re-sample if the final photos are lit differently.
- **Worldwide shipping (2026-12-10)**: the site now says "worldwide shipping". Checkout stays for Jordan (governorate, cash on delivery or CliQ); shoppers abroad send their bag on WhatsApp from checkout or the bag, and the owner quotes shipping and payment by message. Product data for Google still lists Jordan delivery only, since that's what can be ordered online. If international orders grow, a full international checkout (countries, shipping rates, card payment) is the next step.
