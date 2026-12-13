"use client";

import { createContext, useCallback, useContext } from "react";
import { waLink } from "@/lib/whatsapp";

type SiteSettings = { whatsapp: string; cliqAlias: string };
const Ctx = createContext<SiteSettings>({ whatsapp: "962797233886", cliqAlias: "HUMONGOUS" });

/** Owner-editable settings that client components need (from the settings table). */
export function SiteSettingsProvider({ value, children }: { value: SiteSettings; children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useSiteSettings = () => useContext(Ctx);

/** waLink bound to the current WhatsApp number. */
export function useWaLink() {
  const { whatsapp } = useSiteSettings();
  return useCallback((message?: string) => waLink(message, whatsapp), [whatsapp]);
}
