"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { formatPrice } from "@/lib/format";
import { useWaLink } from "@/components/SiteSettings";
import type { BagItem } from "@/lib/orders/actions";
import { TankArt } from "@/components/product/TankArt";
import { WhatsAppIcon } from "@/components/brand/icons";
import { useBag } from "./BagProvider";
import { useBagSnapshot } from "./useBagSnapshot";

export function LineThumb({ item }: { item: BagItem }) {
  return (
    <div className="relative aspect-[4/5] w-20 shrink-0 overflow-hidden bg-mist">
      {item.image ? (
        <Image src={item.image} alt="" fill sizes="80px" className="object-cover" />
      ) : (
        <TankArt color={item.hex} className="absolute inset-x-[12%] bottom-[8%] h-[80%] w-[76%]" />
      )}
    </div>
  );
}

/** Totals for a bag, shared with the checkout summary. */
export function useBagTotals(items: Map<string, BagItem>, fee: number | null) {
  const { lines } = useBag();
  const subtotal = lines.reduce((n, l) => n + (items.get(l.variantId)?.priceJod ?? 0) * l.qty, 0);
  return { subtotal, fee: fee ?? 0, total: subtotal + (fee ?? 0) };
}

/** The bag as a WhatsApp order message. `intro` swaps the opening line (e.g. for orders outside Jordan). */
export function useBagWhatsApp(items: Map<string, BagItem>, intro?: string) {
  const t = useTranslations("bag");
  const locale = useLocale() as Locale;
  const { lines } = useBag();
  const price = (n: number) => formatPrice(n, locale);
  const shown = lines.filter((l) => items.has(l.variantId));
  const subtotal = shown.reduce((n, l) => n + items.get(l.variantId)!.priceJod * l.qty, 0);
  return [
    intro ?? t("waIntro"),
    ...shown.map((l) => {
      const i = items.get(l.variantId)!;
      return t("waLine", { product: i.name, color: i.colorName, size: i.size, qty: l.qty, price: price(i.priceJod * l.qty) });
    }),
    t("waSubtotal", { subtotal: price(subtotal) }),
  ].join("\n");
}

export function BagContents({ onNavigate, active = true }: { onNavigate?: () => void; active?: boolean }) {
  const t = useTranslations("bag");
  const waLink = useWaLink();
  const locale = useLocale() as Locale;
  const { lines, setQty, removeLine, ready } = useBag();
  const { items, fees, loading, adjusted, dismissAdjusted } = useBagSnapshot(active);
  const { subtotal } = useBagTotals(items, null);
  const price = (n: number) => formatPrice(n, locale);
  const waMessage = useBagWhatsApp(items); // before any early return: hooks run in the same order every render

  if (ready && lines.length === 0 && !adjusted) {
    return (
      <div className="pt-4">
        <p className="text-lead">{t("empty")}</p>
        <Link href="/shop" className="btn btn-primary mt-6" onClick={onNavigate}>
          {t("shop")}
        </Link>
      </div>
    );
  }


  return (
    <div>
      {adjusted && (
        <p className="mb-6 bg-mist px-4 py-3 text-meta" role="status">
          {t("adjusted")}{" "}
          <button type="button" className="link ms-1" onClick={dismissAdjusted}>
            OK
          </button>
        </p>
      )}

      {lines.length === 0 ? (
        <div>
          <p className="text-lead">{t("empty")}</p>
          <Link href="/shop" className="btn btn-primary mt-6" onClick={onNavigate}>
            {t("shop")}
          </Link>
        </div>
      ) : (
        <>
          <ul className="divide-y divide-mist border-y border-mist" aria-busy={loading}>
            {lines.map((l) => {
              const i = items.get(l.variantId);
              if (!i) {
                return (
                  <li key={l.variantId} className="py-5 text-stone">
                    {t("loading")}
                  </li>
                );
              }
              const label = `${i.name}, ${i.colorName}, ${i.size}`;
              return (
                <li key={l.variantId} className="flex gap-4 py-5">
                  <Link
                    href={{ pathname: `/product/${i.productSlug}`, query: { color: i.colorSlug } }}
                    onClick={onNavigate}
                    tabIndex={-1}
                    aria-hidden="true"
                  >
                    <LineThumb item={i} />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-baseline justify-between gap-3">
                      <Link
                        href={{ pathname: `/product/${i.productSlug}`, query: { color: i.colorSlug } }}
                        onClick={onNavigate}
                        className="hover:text-hippo"
                      >
                        {i.name}
                      </Link>
                      <p className="tabular font-medium whitespace-nowrap">{price(i.priceJod * l.qty)}</p>
                    </div>
                    <p className="text-meta text-stone">{t("lineMeta", { color: i.colorName, size: i.size })}</p>
                    <div className="mt-auto flex items-center justify-between gap-3 pt-3">
                      <div className="inline-flex items-center rounded-full border-[1.5px] border-mist">
                        <button
                          type="button"
                          className="inline-flex size-11 items-center justify-center disabled:text-stone/50"
                          onClick={() => setQty(l.variantId, l.qty - 1)}
                          disabled={l.qty <= 1}
                          aria-label={`${t("remove")} 1, ${label}`}
                        >
                          −
                        </button>
                        <output className="tabular w-6 text-center font-medium" aria-live="polite">
                          {l.qty}
                        </output>
                        <button
                          type="button"
                          className="inline-flex size-11 items-center justify-center disabled:text-stone/50"
                          onClick={() => setQty(l.variantId, Math.min(i.stock, l.qty + 1))}
                          disabled={l.qty >= i.stock}
                          aria-label={`+1, ${label}`}
                          title={l.qty >= i.stock ? t("maxReached") : undefined}
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        className="link min-h-11 text-meta text-stone"
                        onClick={() => removeLine(l.variantId)}
                        aria-label={t("removeItem", { item: label })}
                      >
                        {t("remove")}
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <dl className="tabular mt-6 space-y-2">
            <div className="flex justify-between border-t-[1.5px] border-ink pt-3 text-lead font-medium">
              <dt>{t("subtotal")}</dt>
              <dd>{price(subtotal)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-stone">{t("delivery")}</dt>
              <dd className="text-end text-stone">{fees ? t("deliveryByArea", { amman: price(fees.amman), fee: price(fees.other) }) : "–"}</dd>
            </div>
          </dl>

          <div className="mt-8 flex flex-col gap-3">
            <Link href="/checkout" className="btn btn-primary w-full" onClick={onNavigate}>
              {t("checkout")}
            </Link>
            <a href={waLink(waMessage)} target="_blank" rel="noopener" className="btn btn-secondary w-full">
              <WhatsAppIcon className="size-5" />
              {t("sendWhatsApp")}
            </a>
          </div>
        </>
      )}
    </div>
  );
}
