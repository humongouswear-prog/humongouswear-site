import { getTranslations } from "next-intl/server";
import { HomepageForm } from "@/components/admin/ContentForms";
import { listProductsAdmin } from "@/lib/admin/data";
import { getSettings } from "@/lib/data/settings";

export const metadata = { title: "Homepage" };

export default async function HomepageAdmin() {
  const [t, settings, products] = await Promise.all([getTranslations("admin.homepage"), getSettings(), listProductsAdmin()]);
  return (
    <>
      <h1 className="mb-8 text-h2 font-extralight">{t("title")}</h1>
      <HomepageForm home={settings.home} products={products.filter((p) => p.isActive).map((p) => ({ slug: p.slug, name: p.name.en }))} />
    </>
  );
}
