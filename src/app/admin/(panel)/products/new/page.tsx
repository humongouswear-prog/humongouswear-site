import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ProductForm } from "@/components/admin/ProductForm";
import { listCategories, listSizeGuides } from "@/lib/admin/data";

export const metadata = { title: "New product" };

export default async function NewProductPage() {
  const [t, categories, guides] = await Promise.all([getTranslations("admin.product"), listCategories(), listSizeGuides()]);
  return (
    <>
      <Link href="/admin/products" className="link inline-flex min-h-11 items-center text-meta">
        {t("back")}
      </Link>
      <h1 className="mt-2 mb-8 text-h2 font-extralight">{t("newTitle")}</h1>
      <ProductForm product={null} categories={categories} guides={guides} />
    </>
  );
}
