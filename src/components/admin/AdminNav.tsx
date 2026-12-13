"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { setAdminLocale, signOut } from "@/lib/admin/actions";

const PRIMARY = [
  { href: "/admin", key: "today", icon: "M4 11l8-7 8 7v9H4z" },
  { href: "/admin/orders", key: "orders", icon: "M5 4h14v16H5zM8 8h8M8 12h8M8 16h5" },
  { href: "/admin/products", key: "products", icon: "M7 4l-3 4v12h16V8l-3-4zM9 4c0 2 1.3 3 3 3s3-1 3-3" },
  { href: "/admin/inventory", key: "inventory", icon: "M4 6h16M4 12h16M4 18h16M9 4v16M15 4v16" },
] as const;
export const SECONDARY = [
  { href: "/admin/messages", key: "messages" },
  { href: "/admin/review", key: "review" },
  { href: "/admin/categories", key: "categories" },
  { href: "/admin/homepage", key: "homepage" },
  { href: "/admin/instagram", key: "instagram" },
  { href: "/admin/settings", key: "settings" },
] as const;

const isActive = (path: string, href: string) => (href === "/admin" ? path === "/admin" : path === href || path.startsWith(`${href}/`));

export function LanguageToggle() {
  const t = useTranslations("admin.nav");
  const locale = useLocale();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="link min-h-11 text-meta"
      lang={locale === "ar" ? "en" : "ar"}
      disabled={pending}
      onClick={() =>
        start(async () => {
          await setAdminLocale(locale === "ar" ? "en" : "ar");
          router.refresh();
        })
      }
    >
      {t("language")}
    </button>
  );
}

export function AdminNav({ email }: { email: string }) {
  const t = useTranslations("admin.nav");
  const path = usePathname();
  const moreActive = SECONDARY.some((s) => isActive(path, s.href)) || path === "/admin/more";

  return (
    <>
      {/* Desktop: a quiet sidebar */}
      <nav aria-label="Admin" className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-e border-mist px-6 py-8 md:flex">
        <ul className="flex flex-col gap-1">
          {[...PRIMARY, ...SECONDARY].map((item, i) => (
            <li key={item.href} className={i === PRIMARY.length ? "mt-6" : ""}>
              <Link
                href={item.href}
                aria-current={isActive(path, item.href) ? "page" : undefined}
                className="flex min-h-11 items-center rounded-[10px] px-3 hover:bg-mist aria-[current=page]:bg-mist aria-[current=page]:font-medium"
              >
                {t(item.key)}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-auto flex flex-col items-start gap-1 text-meta text-stone">
          <span className="block w-full truncate" title={email} dir="ltr" style={{ textAlign: "start" }}>{email}</span>
          <a href="/en" className="link min-h-11 inline-flex items-center" target="_blank" rel="noopener">
            {t("viewSite")}
          </a>
          <LanguageToggle />
          <form action={signOut}>
            <button type="submit" className="link min-h-11">
              {t("signOut")}
            </button>
          </form>
        </div>
      </nav>

      {/* Mobile: thumb-reach tab bar */}
      <nav aria-label="Admin" className="fixed inset-x-0 bottom-0 z-40 border-t border-mist bg-paper pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="grid grid-cols-5">
          {[...PRIMARY, { href: "/admin/more", key: "more", icon: "M5 12h.01M12 12h.01M19 12h.01" } as const].map((item) => {
            const active = item.key === "more" ? moreActive : isActive(path, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className="flex min-h-16 flex-col items-center justify-center gap-1 text-[12px] text-stone aria-[current=page]:text-hippo"
                >
                  <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
                    <path d={item.icon} fill="none" stroke="currentColor" strokeWidth={item.key === "more" ? 3 : 1.5} strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {t(item.key)}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
