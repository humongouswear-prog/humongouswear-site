#!/usr/bin/env node
/**
 * After a deploy: checks the live site answers correctly. Reads only; places no orders.
 *
 *   npm run smoke -- https://humongouswear.com
 *   npm run smoke                         (uses NEXT_PUBLIC_SITE_URL, else http://localhost:3000)
 */
import { existsSync } from "node:fs";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const base = (process.argv[2] || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
const live = base.startsWith("https://");
let failed = 0;
const ok = (m) => console.log(`  ✓ ${m}`);
const fail = (m) => (failed++, console.log(`  ✗ ${m}`));

async function get(path, opts = {}) {
  const res = await fetch(base + path, { redirect: "manual", ...opts });
  const type = res.headers.get("content-type") ?? "";
  const body = type.startsWith("text") || type.includes("xml") || type.includes("json") ? await res.text() : "";
  return { res, body, type };
}

console.log(`Checking ${base}\n`);

const pages = [
  ["/en", "Home (English)"],
  ["/ar", "Home (Arabic)"],
  ["/en/shop", "Shop"],
  ["/ar/shop", "Shop (Arabic)"],
  ["/en/size-guide", "Size guide"],
  ["/en/about", "About"],
  ["/en/contact", "Contact"],
  ["/en/delivery-returns", "Delivery and exchanges"],
  ["/en/privacy", "Privacy"],
  ["/en/terms", "Terms"],
  ["/en/bag", "Bag"],
  ["/en/checkout", "Checkout"],
];
for (const [path, name] of pages) {
  try {
    const { res, body } = await get(path);
    if (res.status !== 200) fail(`${name} ${path} answered ${res.status}`);
    else if ((body.match(/<h1[\s>]/g) ?? []).length !== 1) fail(`${name} ${path} should have exactly one main heading`);
    else if (live && !body.includes(`<link rel="canonical" href="${base}`) && !["/en/bag", "/en/checkout"].includes(path))
      fail(`${name} ${path} canonical link doesn't point at ${base}: is NEXT_PUBLIC_SITE_URL right?`);
    else ok(`${name} ${path}`);
  } catch (e) {
    fail(`${name} ${path}: ${e.message}`);
  }
}

try {
  const { res, body } = await get("/en/shop");
  const product = body.match(/href="(\/en\/product\/[^"?#]+)/)?.[1];
  if (res.status !== 200 || !product) fail("No product links on the shop page");
  else {
    const p = await get(product);
    p.res.status === 200 && p.body.includes('"@type":"Product"') ? ok(`Product page ${product} with product data`) : fail(`Product page ${product} answered ${p.res.status} or has no product data`);
    const og = await get(`${product}/opengraph-image`);
    og.res.status === 200 && og.type.startsWith("image/") ? ok("Product share image") : fail(`Product share image answered ${og.res.status}`);
  }
} catch (e) {
  fail(`Product check: ${e.message}`);
}

for (const [path, check, name] of [
  ["/", (r) => [307, 308].includes(r.res.status) && /\/(en|ar)/.test(r.res.headers.get("location") ?? ""), "/ sends visitors to a language"],
  ["/en/opengraph-image", (r) => r.res.status === 200 && r.type.startsWith("image/"), "Site share image"],
  ["/robots.txt", (r) => r.res.status === 200 && r.body.includes("Disallow: /admin") && r.body.includes(`${base}/sitemap.xml`), "robots.txt blocks /admin and names the sitemap"],
  ["/sitemap.xml", (r) => r.res.status === 200 && r.body.includes(`${base}/ar/shop`), "sitemap.xml lists both languages"],
  ["/en/does-not-exist", (r) => r.res.status === 404, "Unknown pages answer 404"],
  ["/admin", (r) => [302, 303, 307, 308].includes(r.res.status) || r.body.includes("type=\"email\""), "Admin asks for sign-in"],
  ["/api/cron/instagram-token", (r) => r.res.status === 401, "Instagram cron refuses calls without the secret"],
]) {
  try {
    (await check(await get(path))) ? ok(name) : fail(`${name}: failed at ${path}`);
  } catch (e) {
    fail(`${name}: ${e.message}`);
  }
}

try {
  const { res } = await get("/en");
  const missing = ["x-content-type-options", "referrer-policy", "x-frame-options", "strict-transport-security"].filter((h) => !res.headers.get(h));
  missing.length ? fail(`Security headers missing: ${missing.join(", ")}`) : ok("Security headers");
  res.headers.get("x-powered-by") ? fail("X-Powered-By header is shown") : ok("No X-Powered-By header");
} catch (e) {
  fail(`Headers: ${e.message}`);
}

console.log(failed ? `\n✗ ${failed} problem(s)\n` : "\n✓ All good\n");
process.exit(failed ? 1 : 0);
