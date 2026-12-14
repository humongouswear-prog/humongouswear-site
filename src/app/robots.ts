import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Private or per-customer pages (brief §10). The pages also carry noindex.
      disallow: ["/admin", "/api/", "/en/checkout", "/ar/checkout", "/en/order/", "/ar/order/", "/en/bag", "/ar/bag"],
    },
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
