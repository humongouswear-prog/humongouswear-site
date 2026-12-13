"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { usePathname } from "@/i18n/navigation";
import { WhatsAppIcon } from "@/components/brand/icons";
import { useWaLink } from "@/components/SiteSettings";

/** Floating WhatsApp button, bottom inline-end, on every page except checkout. */
export function WhatsAppFab() {
  const t = useTranslations("whatsapp");
  const waLink = useWaLink();
  const pathname = usePathname();
  const [url, setUrl] = useState("");

  const [pastHero, setPastHero] = useState(false);

  useEffect(() => setUrl(window.location.href), [pathname]);

  // On the homepage the hero has its own call to action, so the button waits until it scrolls away.
  useEffect(() => {
    if (pathname !== "/") return;
    const onScroll = () => setPastHero(window.scrollY > window.innerHeight * 0.6);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  if (pathname.startsWith("/checkout")) return null;

  return (
    <a
      href={waLink(t("general", { url }))}
      aria-label={t("fab")}
      className={`${pathname === "/" ? `max-md:hidden ${pastHero ? "" : "md:hidden "}` : ""}fixed end-[var(--margin)] bottom-[max(20px,env(safe-area-inset-bottom))] z-30 inline-flex size-14 items-center justify-center rounded-full bg-ink text-paper transition-colors hover:bg-hippo`}
    >
      <WhatsAppIcon className="size-6" />
    </a>
  );
}
