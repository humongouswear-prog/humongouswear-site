# Connecting the Instagram feed

The homepage shows the latest posts from @humongous.wear. Until the feed is connected, it shows the
posts added in **Admin → Instagram posts**, and those stay as the backup if Instagram ever fails.

@humongous.wear is a Business/Creator account, which the API needs.

## One-time setup (about 20 minutes)

1. Go to developers.facebook.com, sign in, and create an app of type **Business**.
2. Add the product **Instagram** and choose **API setup with Instagram login**.
3. Under **Generate access tokens**, add the @humongous.wear account and sign in to it.
   Generate a token. This is already a long-lived token (60 days).
4. Put the token in Vercel → Project → Settings → Environment variables as `INSTAGRAM_ACCESS_TOKEN`.
5. Add `CRON_SECRET` there too: any long random string (for example from a password generator).
6. Redeploy. Within an hour the homepage shows the real posts, and the admin's Instagram page says
   the live feed is on.

The app can stay in development mode: it only reads your own account.

## Keeping it working

Tokens expire after 60 days. Every Monday at 04:00 UTC, Vercel calls `/api/cron/instagram-token`
(set in `vercel.json`), which swaps the token for a fresh one and saves it in the database.
Nothing to do by hand, as long as the site keeps running. If the feed ever stops (for example after
changing the Instagram password), generate a new token as in step 3 and replace the env variable.

The feed is cached for an hour, so a new post can take up to an hour to appear.
