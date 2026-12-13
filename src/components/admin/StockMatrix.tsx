"use client";

import { useActionState, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { saveStock, type ActionState } from "@/lib/admin/actions";
import type { InventoryProduct } from "@/lib/admin/data";
import { ActionMessage, SubmitButton } from "./ui";

/** Colour × size grid of stock numbers. Changed cells are highlighted until saved. */
export function StockMatrix({ products }: { products: InventoryProduct[] }) {
  const t = useTranslations("admin.inventory");
  const [state, action] = useActionState(saveStock, {} as ActionState);
  const [dirty, setDirty] = useState<Record<string, boolean>>({});
  const [formKey, setFormKey] = useState(0);
  const tp = useTranslations("admin.products");
  useEffect(() => {
    if (state.ok !== "inventory.saved") return;
    // Saved: clear highlights and remount inputs with the fresh server values.
    setDirty({});
    setFormKey((k) => k + 1);
  }, [state.at, state.ok]);

  return (
    <form key={formKey} action={action} className="flex flex-col gap-10">
      {products.map((p) => (
        <section key={p.id}>
          <h2 className="text-h4 font-extralight">
            {p.name}
            {!p.isActive && <span className="ms-3 text-meta text-stone">{tp("hidden")}</span>}
          </h2>
          <div className="-mx-5 mt-4 overflow-x-auto px-5 md:mx-0 md:px-0">
            <table className="tabular w-full min-w-[320px] border-collapse">
              <thead>
                <tr className="border-b-[1.5px] border-ink text-start">
                  <th scope="col" className="py-2 text-start font-medium" />
                  {p.sizes.map((s) => (
                    <th key={s} scope="col" className="w-20 py-2 text-center font-medium">{s}</th>
                  ))}
                  <th scope="col" className="w-16 py-2 text-end font-medium text-stone">{t("total")}</th>
                </tr>
              </thead>
              <tbody>
                {p.colours.map((c) => (
                  <tr key={c.id} className="border-b border-mist">
                    <th scope="row" className="py-2 pe-3 text-start font-normal">
                      <span className="flex items-center gap-2">
                        <span className="size-4 shrink-0 rounded-full ring-1 ring-stone/30" style={{ background: c.hex }} aria-hidden="true" />
                        {c.name}
                      </span>
                    </th>
                    {p.sizes.map((s) => {
                      const v = c.variants[s];
                      return (
                        <td key={s} className="px-1 py-2 text-center">
                          {v ? (
                            <input
                              name={`stock:${v.id}`}
                              defaultValue={v.stock}
                              inputMode="numeric"
                              pattern="[0-9]*"
                              aria-label={`${c.name} ${s}`}
                              title={v.sku}
                              onChange={(e) => setDirty((d) => ({ ...d, [v.id]: e.target.value !== String(v.stock) }))}
                              className={`h-11 w-16 rounded-[10px] border-[1.5px] text-center outline-none focus:border-ink ${
                                dirty[v.id] ? "border-hippo bg-mist" : v.stock === 0 ? "border-mist text-hippo" : "border-mist"
                              }`}
                            />
                          ) : (
                            <span className="text-stone">–</span>
                          )}
                        </td>
                      );
                    })}
                    <td className="py-2 text-end text-stone">{Object.values(c.variants).reduce((n, v) => n + v.stock, 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}

      <div className="sticky bottom-20 z-10 -mx-5 flex flex-wrap items-center gap-4 border-t border-mist bg-paper/95 px-5 py-3 backdrop-blur md:bottom-0 md:mx-0 md:px-0">
        <label htmlFor="reason" className="text-meta text-stone">{t("reason")}</label>
        <select id="reason" name="reason" defaultValue="restock" className="min-h-11 rounded-[10px] border-[1.5px] border-mist bg-paper px-3">
          {(["restock", "damage", "correction"] as const).map((r) => (
            <option key={r} value={r}>{t(`reasons.${r}`)}</option>
          ))}
        </select>
        <SubmitButton>{t("save")}</SubmitButton>
        <ActionMessage state={state} />
      </div>
    </form>
  );
}
