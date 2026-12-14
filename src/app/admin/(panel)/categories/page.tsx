import { getTranslations } from "next-intl/server";
import { CategoriesForm } from "@/components/admin/ContentForms";
import { listCategories } from "@/lib/admin/data";

export const metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const [t, categories] = await Promise.all([getTranslations("admin.categories"), listCategories()]);
  return (
    <>
      <h1 className="text-h2 font-extralight">{t("title")}</h1>
      <p className="mt-2 mb-8 max-w-[60ch] text-stone">{t("hint")}</p>
      <CategoriesForm categories={categories} />
    </>
  );
}
