# Running the Humongous shop

Everything you do day to day happens in the admin at **`<your site>/admin`**. It works on your phone,
in English or Arabic (switch at the bottom of the menu).

## Signing in

1. Go to `/admin` and enter **Humongous.wear@gmail.com**.
2. Open the email "sign-in link" **on the same phone or computer** and tap it. You stay signed in.
3. No email after a minute? Check spam, then send a new link. Links work once and expire.

Only emails on the admin list can sign in. To add a helper, ask your developer to add their email.

## Every day: the Today page

Today shows what needs you, in order:

- **New orders**: tap one to open it.
- **CliQ payments to check**: orders paid by CliQ that you haven't matched to a payment yet.
- **Low stock**: sizes with 3 or fewer left.
- **Messages to answer** from the contact form.

You also get an email for every order and every contact message.

## Handling an order

Each order goes **New → Confirmed → Out for delivery → Delivered**. Move it on with the button at the
bottom of the order.

**Cash on delivery**
1. Tap **WhatsApp customer**: a message is ready with the order details. Confirm the address and time.
2. When they reply, mark it **Confirmed**.
3. **Print packing slip**, pack it, and mark **Out for delivery** when the driver takes it.
4. Mark **Delivered** when the cash is in.

**CliQ**
1. Open your bank app and find a transfer for the order total. The order shows the customer's reference
   and their payment screenshot, if they added one.
2. When the money is there, tap **Mark CliQ payment received**. Then continue as above.
3. The shop won't let you send out an unpaid CliQ order by mistake. If you really want to (say they'll pay
   on arrival), add a note and tap **Send out anyway**.

**Orders from outside Jordan** arrive on WhatsApp, not in the admin. The site says "worldwide shipping", and
shoppers abroad send their bag from the checkout page. Their message lists the items and asks for their city and
country. Reply with the shipping cost, delivery time and how to pay.

**Cancelling**: **Cancel order** puts the items back into stock. It can't be undone, so only cancel when
you're sure.

Find any order with the search on the Orders page: order number (like 1042) or phone number.

## Stock

**Stock** lists every colour and size. Change the number, pick a reason (**Restock**, **Damaged**,
**Correction**) and **Save**. Every change is kept under "Recent changes", including orders and
cancellations, so you can always see why a number moved.

- Orders take stock automatically the moment they're placed. Two people can never buy the last one.
- At 0 the size shows as sold out on the site. There's no "only 2 left!" pressure on the site; low stock
  is only shown to you.
- **Download CSV** opens the stock list in Excel or Google Sheets.

## Products and photos

**Products → a product** (or **New product**):

- **Name, description, details, fit, care**: in English and Arabic. Both show on the site, so fill both.
- **Price (JOD)**. "Was price" is optional and shows the old price crossed out; only use it for a real sale.
- **On sale**: untick to hide a product without deleting it.
- **Web address**: leave it once it's live; changing it breaks links people have shared.
- **Colours**: add a colour with its name in both languages and pick the shade. Sizes S, M and L are
  added for you; set their stock on the Stock page.
- **Photos** (per colour): portrait (4:5), at least 2000px tall. The first photo is the main one; drag or
  use the arrows to reorder. If the colour has words printed on the back, type them exactly as printed in
  **Words printed on the back**: they show under the colour picker. Write a short description of each photo ("Black tank, front, on a model"):
  it's read aloud to blind shoppers and helps Google.

Until a colour has photos, the site shows a drawn tank in that colour with a label.

## The homepage

**More → Homepage**:
- **Hero photo**: the big photo at the top. Landscape, at least 2400px wide. The hippo and the name sit
  in the lower part, so pick a photo that's calm there.
- **Story photo**: portrait 4:5.
- **Featured product**: shown in the "First drop" row.

**More → Instagram posts**: until the live feed is connected, paste the link to a post and upload its
image (up to 9). Once your developer connects the feed, it updates on its own.

## Settings

**More → Settings**:
- **WhatsApp number** used by every WhatsApp button (international format, like 962797233886).
- **CliQ alias** shown at checkout.
- **Delivery fee in Amman**, **delivery fee for the other governorates** and **delivery time** (in both languages). These update the checkout, the delivery
  page and the terms automatically.
- **Announcement bar**: the thin line at the very top. Leave the text empty to show the delivery fee.

## Messages

**More → Messages**: contact form messages, newest first. Each has a button to answer by WhatsApp or
email. Tap **Mark answered** when done so it leaves the Today page.

## Approving the Arabic wording

**More → Wording review** lists every Arabic line on the site beside its English.

- Tick **Approve** when a line is right. It saves straight away; the count at the top shows your progress.
- If you'd say it differently, tap **Suggest different wording**, write it, and **Save wording**. Your developer
  updates the site from these (the **With your wording** filter shows them all).
- Words in {curly brackets} are filled in by the site (a price, a name). Leave them as they are.
- If a line you approved is reworded later, it comes back under **To review** so you can check it again.

## If something looks wrong

- A page shows "Something went wrong on our side": try again; if it keeps happening, send your developer
  the page address and the time.
- Text you'd like changed (any wording on the site): it lives in two files your developer edits,
  `messages/en.json` and `messages/ar.json`. To approve or reword Arabic lines yourself, use **More → Wording review**.
- Things still waiting for your decision are listed in `docs/OPEN_ITEMS.md`.
