"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { saveProduct, deleteProduct, type ActionState } from "@/lib/admin/actions";
import type { ProductAdmin } from "@/lib/admin/data";
import { ActionMessage, ConfirmSubmit, Field, inputCls, SubmitButton, Toggle } from "./ui";

type P = ProductAdmin["product"];

const BILINGUAL = [
  ["name", "name", "input"],
  ["description", "description", "textarea"],
  ["details", "details", "textarea"],
  ["fit", "fit", "textarea"],
  ["care", "care", "textarea"],
  ["seoTitle", "seoTitle", "input"],
  ["seoDescription", "seoDescription", "textarea"],
] as const;

/** English and Arabic side by side on wide screens, stacked on a phone (brief §6). */
export function ProductForm({
  product,
  categories,
  guides,
}: {
  product: P | null;
  categories: { id: string; nameEn: string }[];
  guides: { id: string; name: string }[];
}) {
  const t = useTranslations("admin.product");
  const [state, action] = useActionState(saveProduct, {} as ActionState);
  const [delState, del] = useActionState(deleteProduct, {} as ActionState);
  const fe = state.fieldErrors ?? {};
  const v = (k: keyof P) => (product ? String(product[k] ?? "") : "");

  return (
    <>
      <form action={action} className="flex flex-col gap-10" noValidate>
        {product && <input type="hidden" name="id" value={product.id} />}

        <section className="flex flex-col gap-6">
          <h2 className="text-h4 font-extralight">{t("basics")}</h2>
          <div className="grid gap-6 sm:grid-cols-2">
            <Field label={t("category")} name="categoryId" error={fe.categoryId}>
              <select id="categoryId" name="categoryId" defaultValue={v("categoryId") || categories[0]?.id} className={inputCls}>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nameEn}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("slug")} name="slug" hint={t("slugHint")} error={fe.slug}>
              <input id="slug" name="slug" defaultValue={v("slug")} dir="ltr" required pattern="[a-z0-9-]+" className={`${inputCls} text-start`} aria-invalid={!!fe.slug} />
            </Field>
            <Field label={t("price")} name="priceJod" error={fe.priceJod}>
              <input id="priceJod" name="priceJod" defaultValue={product ? String(product.priceJod) : ""} inputMode="decimal" dir="ltr" required className={`${inputCls} text-start`} aria-invalid={!!fe.priceJod} />
            </Field>
            <Field label={t("compareAt")} name="compareAtJod" error={fe.compareAtJod}>
              <input id="compareAtJod" name="compareAtJod" defaultValue={product?.compareAtJod != null ? String(product.compareAtJod) : ""} inputMode="decimal" dir="ltr" className={`${inputCls} text-start`} />
            </Field>
            <Field label={t("sizeGuide")} name="sizeGuideId">
              <select id="sizeGuideId" name="sizeGuideId" defaultValue={v("sizeGuideId")} className={inputCls}>
                <option value="">{t("noGuide")}</option>
                {guides.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("sort")} name="sort">
              <input id="sort" name="sort" type="number" defaultValue={product ? String(product.sort) : "0"} className={inputCls} />
            </Field>
          </div>
          <div className="flex flex-wrap gap-x-8">
            <Toggle name="isActive" label={t("isActive")} defaultChecked={product ? product.isActive : false} />
            <Toggle name="isFeatured" label={t("isFeatured")} defaultChecked={product?.isFeatured} />
            <Toggle name="madeInJordan" label={t("madeInJordan")} defaultChecked={product ? product.madeInJordan : true} />
          </div>
        </section>

        <section className="flex flex-col gap-6">
          <div className="hidden grid-cols-2 gap-6 md:grid" aria-hidden="true">
            <h2 className="text-h4 font-extralight">{t("english")}</h2>
            <h2 className="text-h4 font-extralight">{t("arabic")}</h2>
          </div>
          {BILINGUAL.map(([field, label, kind]) => (
            <div key={field} className="grid gap-4 md:grid-cols-2 md:gap-6">
              {(["En", "Ar"] as const).map((lang) => {
                const name = `${field}${lang}`;
                const common = {
                  id: name,
                  name,
                  defaultValue: v(name as keyof P),
                  dir: lang === "Ar" ? "rtl" : "ltr",
                  lang: lang === "Ar" ? "ar" : "en",
                  className: `${inputCls} ${kind === "textarea" ? "py-3" : ""}`,
                  "aria-invalid": !!fe[name],
                } as const;
                return (
                  <Field key={name} label={`${t(label)} (${lang === "En" ? t("english") : t("arabic")})`} name={name} error={fe[name]}>
                    {kind === "textarea" ? <textarea rows={field === "description" ? 4 : 3} {...common} /> : <input {...common} />}
                  </Field>
                );
              })}
            </div>
          ))}
        </section>

        <div className="sticky bottom-20 z-10 -mx-5 flex items-center gap-4 border-t border-mist bg-paper/95 px-5 py-3 backdrop-blur md:bottom-0 md:mx-0 md:px-0">
          <SubmitButton pendingLabel={t("saving")}>{product ? t("save") : t("create")}</SubmitButton>
          <ActionMessage state={state} />
        </div>
      </form>

      {product && (
        <form action={del} className="mt-16 border-t border-mist pt-6">
          <input type="hidden" name="productId" value={product.id} />
          <ConfirmSubmit
            label={t("deleteProduct")}
            question={t("deleteProductConfirm", { name: product.nameEn })}
            confirmLabel={t("deleteProduct")}
            className="link min-h-11 text-meta text-stone"
          />
          <ActionMessage state={delState} />
        </form>
      )}
    </>
  );
}
