"use client";

import { Suspense, useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { Logo } from "@/components/brand/Logo";
import { Drawer } from "@/components/ui/Drawer";
import { useBag } from "@/components/bag/BagProvider";
import { BagDrawer } from "@/components/bag/BagDrawer";
import { LanguageSwitch } from "./LanguageSwitch";

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 12 12"
      aria-hidden="true"
      className={`size-3 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
    >
      <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.25" />
    </svg>
  );
}

type NavCategory = { slug: string; name: string };

function ShopMenu({ categories }: { categories: NavCategory[] }) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        ref.current?.querySelector("button")?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex min-h-11 items-center gap-1.5 hover:text-hippo aria-expanded:text-hippo"
      >
        {t("nav.shop")}
        <Chevron open={open} />
      </button>
      <ul
        id={id}
        hidden={!open}
        className="absolute start-0 top-full z-10 min-w-52 border-t-[1.5px] border-ink bg-paper py-3"
      >
        <li>
          <Link href="/shop" className="block py-2 pe-6 hover:text-hippo">
            {t("nav.shopAll")}
          </Link>
        </li>
        {categories.map((c) => (
          <li key={c.slug}>
            <Link href={`/shop/${c.slug}`} className="block py-2 pe-6 hover:text-hippo">
              {c.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Header({ categories }: { categories: NavCategory[] }) {
  const t = useTranslations();
  const { count, setOpen: setBagOpen } = useBag();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setMenuOpen(false), [pathname]);

  const bagLabel = t("nav.bagWithCount", { count });

  return (
    <header
      className={`sticky top-0 z-40 bg-paper transition-[box-shadow] duration-300 ${
        scrolled ? "shadow-[0_1px_0_var(--mist)]" : ""
      }`}
    >
      <div className="site flex h-[var(--header-h)] items-center justify-between gap-6">
        <Link href="/" aria-label={t("brand.logoLabel")} className="flex min-h-11 items-center">
          <Logo compact={scrolled} />
        </Link>

        <nav aria-label={t("nav.primary")} className="hidden flex-1 md:block">
          <ul className="flex items-center gap-8 ps-8">
            <li>
              <ShopMenu categories={categories} />
            </li>
            <li>
              <Link href="/about" className="inline-flex min-h-11 items-center hover:text-hippo">
                {t("nav.about")}
              </Link>
            </li>
            <li>
              <Link href="/contact" className="inline-flex min-h-11 items-center hover:text-hippo">
                {t("nav.contact")}
              </Link>
            </li>
          </ul>
        </nav>

        <div className="flex items-center gap-5">
          <Suspense fallback={null}>
            <LanguageSwitch className="hidden md:flex" />
          </Suspense>
          <Link
            href="/bag"
            aria-label={bagLabel}
            onClick={(e) => {
              // With JS the bag opens as a drawer; the link still works without it.
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
              e.preventDefault();
              setBagOpen(true);
            }}
            className="inline-flex min-h-11 items-center gap-1.5 font-medium hover:text-hippo"
          >
            <span>{t("nav.bag")}</span>
            <span className="tabular" aria-hidden="true">
              ({count})
            </span>
          </Link>
          <button
            type="button"
            className="-me-2 inline-flex min-h-11 items-center px-2 md:hidden"
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            {t("nav.menu")}
          </button>
        </div>
      </div>

      <Drawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        label={t("nav.menu")}
        closeLabel={t("nav.close")}
      >
        <nav aria-label={t("nav.primary")}>
          <ul className="flex flex-col text-h4 font-extralight">
            <li>
              <Link href="/shop" className="block py-2">
                {t("nav.shop")}
              </Link>
              <ul className="mb-3 flex flex-col text-lead font-normal">
                {categories.map((c) => (
                  <li key={c.slug}>
                    <Link href={`/shop/${c.slug}`} className="block py-2 text-stone hover:text-ink">
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
            <li>
              <Link href="/about" className="block py-2">
                {t("nav.about")}
              </Link>
            </li>
            <li>
              <Link href="/contact" className="block py-2">
                {t("nav.contact")}
              </Link>
            </li>
          </ul>
        </nav>
        <Suspense fallback={null}>
          <LanguageSwitch className="mt-10" />
        </Suspense>
      </Drawer>
      <BagDrawer />
    </header>
  );
}
