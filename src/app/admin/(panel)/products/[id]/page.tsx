import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ColourEditor } from "@/components/admin/ColourEditor";
import { ProductForm } from "@/components/admin/ProductForm";
import { getProductAdmin, listCategories, listSizeGuides } from "@/lib/admin/data";

export async function generateMetadata({ params }: PageProps<"/admin/products/[id]">) {
  const data = await getProductAdmin((await params).id);
  return { title: data?.product.nameEn ?? "Product" };
}

export default async function EditProductPage({ params }: PageProps<"/admin/products/[id]">) {
  const { id } = await params;
  const [data, categories, guides, t] = await Promise.all([getProductAdmin(id), listCategories(), listSizeGuides(), getTranslations("admin.product")]);
  if (!data) notFound();
  return (
    <>
      <Link href="/admin/products" className="link inline-flex min-h-11 items-center text-meta">
        {t("back")}
      </Link>
      <div className="mt-2 mb-8 flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="text-h2 font-extralight">{data.product.nameEn}</h1>
        <a href={`/en/product/${data.product.slug}`} target="_blank" rel="noopener" className="link text-meta">
          /{data.product.slug}
        </a>
      </div>
      <div className="flex flex-col gap-16">
        <ColourEditor productId={data.product.id} colours={data.colours} />
        <ProductForm product={data.product} categories={categories} guides={guides} />
      </div>
    </>
  );
}
