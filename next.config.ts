import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    // Product photos uploaded in the admin live in Supabase Storage.
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" }],
  },
  // Loaded from node_modules at runtime (WASM / native sockets), not bundled.
  serverExternalPackages: ["@electric-sql/pglite", "postgres", "harfbuzzjs"],
  // The temporary preview (no DATABASE_URL) builds its database from these files at runtime.
  outputFileTracingIncludes: { "/*": ["./supabase/migrations/*.sql"] },
  // Tailwind CSS is small: inlining it removes the one render-blocking request on first visits.
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // The site is never framed; this blocks clickjacking on checkout and the admin.
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
    ];
  },
  experimental: { serverActions: { bodySizeLimit: "12mb" }, inlineCss: true },
};

export default withNextIntl(nextConfig);
