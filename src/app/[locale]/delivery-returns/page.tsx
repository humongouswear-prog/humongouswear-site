import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { LegalPage, legalMetadata } from "@/components/legal/LegalPage";

export async function generateMetadata({ params }: PageProps<"/[locale]/delivery-returns">): Promise<Metadata> {
  return legalMetadata("delivery", (await params).locale as Locale);
}

export default async function Page({ params }: PageProps<"/[locale]/delivery-returns">) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);
  return <LegalPage page="delivery" locale={locale} />;
}
