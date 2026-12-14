import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "ar"],
  defaultLocale: "en",
  // English is the default. Arabic is suggested (never forced) from Accept-Language,
  // and the shopper's choice is remembered in our own cookie (see src/proxy.ts).
  localeDetection: false,
  localeCookie: false,
});

export type Locale = (typeof routing.locales)[number];
export const LOCALE_COOKIE = "hum_locale";
