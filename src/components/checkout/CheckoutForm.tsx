"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { formatPrice } from "@/lib/format";
import { GOVERNORATES } from "@/lib/orders/schema";
import { placeOrder, type CheckoutState } from "@/lib/orders/actions";
import { useBag } from "@/components/bag/BagProvider";
import { useBagSnapshot } from "@/components/bag/useBagSnapshot";
import { LineThumb, useBagTotals, useBagWhatsApp } from "@/components/bag/BagContents";
import { useWaLink } from "@/components/SiteSettings";

const initial: CheckoutState = { status: "idle" };

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-meta text-stone">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-meta text-hippo">
          {error}
        </p>
      )}
    </div>
  );
}

const inputCls =
  "min-h-12 w-full rounded-[10px] border-[1.5px] border-mist bg-paper px-4 text-body outline-none transition-colors focus:border-ink aria-[invalid=true]:border-hippo";

export function CheckoutForm({ cliqAlias }: { cliqAlias: string }) {
  const t = useTranslations("checkout");
  const tBag = useTranslations("bag");
  const locale = useLocale() as Locale;
  const { lines, ready } = useBag();
  const [state, action, pending] = useActionState(placeOrder, initial);
  const [refresh, setRefresh] = useState(0);
  const { items, fees, loading, adjusted } = useBagSnapshot(true, refresh);
  const v = state.values ?? {};
  const [governorate, setGovernorate] = useState(v.governorate ?? "");
  useEffect(() => setGovernorate(state.values?.governorate ?? ""), [state.values?.governorate]);
  // Same rule as place_order in the database: Amman has its own fee.
  const fee = !fees || !governorate ? null : governorate === "Amman" ? fees.amman : fees.other;
  const { subtotal, total } = useBagTotals(items, fee);
  const waLink = useWaLink();
  const abroadMessage = useBagWhatsApp(items, tBag("waIntroAbroad"));
  const [payment, setPayment] = useState<"cod" | "cliq">("cod");
  const [copied, setCopied] = useState(false);
  const errorRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const price = (n: number) => formatPrice(n, locale);
  const fe = state.fieldErrors ?? {};
  const err = (k: string) => (fe[k] ? t(`errors.${fe[k]}`) : undefined);
  const describe = (k: string, hint = false) => (fe[k] ? `${k}-error` : hint ? `${k}-hint` : undefined);

  // After a failed submit: re-check stock, then move focus to the first problem.
  useEffect(() => {
    if (state.status !== "error") return;
    if (state.soldOutVariant) setRefresh((n) => n + 1);
    const first = Object.keys(state.fieldErrors ?? {})[0];
    const el = first ? formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`) : null;
    (el ?? errorRef.current)?.focus();
  }, [state]);

  if (ready && lines.length === 0 && !adjusted) {
    return (
      <div className="max-w-[640px]">
        <h1 className="text-h1 font-extralight">{t("title")}</h1>
        <p className="mt-8 text-lead">{t("emptyBag")}</p>
        <Link href="/shop" className="btn btn-primary mt-6">
          {tBag("shop")}
        </Link>
      </div>
    );
  }

  const shown = lines.filter((l) => items.has(l.variantId));

  return (
    <div className="grid-12 gap-y-10 md:gap-y-12">
      <h1 className="col-span-full text-h1 font-extralight">{t("title")}</h1>
      <div className="col-span-full max-md:order-2 md:col-span-7">

        {state.formError && (
          <div ref={errorRef} tabIndex={-1} role="alert" className="mb-8 bg-mist px-4 py-3 outline-none">
            {t(`errors.${state.formError.key}`, state.formError.values ?? {})}
          </div>
        )}
        {state.fieldErrors && !state.formError && (
          <p role="alert" className="sr-only">
            {t("errors.summary")}
          </p>
        )}

        <form ref={formRef} action={action} noValidate className="flex flex-col gap-12">
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="lines" value={JSON.stringify(lines)} />
          {/* Honeypot, hidden from people and assistive tech */}
          <div aria-hidden="true" className="absolute -start-[9999px] size-px overflow-hidden">
            <label>
              Company <input type="text" name="company" tabIndex={-1} autoComplete="off" />
            </label>
          </div>

          <fieldset className="flex flex-col gap-6">
            <legend className="mb-6 text-h4 font-extralight">{t("contact")}</legend>
            <Field id="name" label={t("name")} error={err("name")}>
              <input id="name" name="name" defaultValue={v.name} autoComplete="name" required className={inputCls}
                aria-invalid={!!fe.name} aria-describedby={describe("name")} />
            </Field>
            <Field id="phone" label={t("phone")} hint={t("phoneHint")} error={err("phone")}>
              <input id="phone" name="phone" defaultValue={v.phone} type="tel" inputMode="tel" autoComplete="tel" required dir="ltr"
                className={`${inputCls} text-start`} aria-invalid={!!fe.phone} aria-describedby={describe("phone", true)} />
            </Field>
            <Field id="email" label={t("email")} hint={t("emailHint")} error={err("email")}>
              <input id="email" name="email" defaultValue={v.email} type="email" autoComplete="email" dir="ltr" className={`${inputCls} text-start`}
                aria-invalid={!!fe.email} aria-describedby={describe("email", true)} />
            </Field>
          </fieldset>

          <fieldset className="flex flex-col gap-6">
            <legend className="mb-6 text-h4 font-extralight">{t("delivery")}</legend>
            {/* Checkout is for Jordan (governorates, cash or CliQ); orders abroad are quoted on WhatsApp. */}
            <p className="-mt-2 text-meta text-stone">
              {t.rich("abroad", {
                link: (chunks) => (
                  <a href={waLink(abroadMessage)} target="_blank" rel="noopener" className="link text-ink">
                    {chunks}
                  </a>
                ),
              })}
            </p>
            <Field id="governorate" label={t("governorate")} error={err("governorate")}>
              <select id="governorate" name="governorate" required defaultValue={v.governorate ?? ""} key={v.governorate ?? ""} className={`${inputCls} appearance-none`}
                aria-invalid={!!fe.governorate} aria-describedby={describe("governorate")} onChange={(e) => setGovernorate(e.target.value)}>
                <option value="" disabled>
                  {t("chooseGovernorate")}
                </option>
                {GOVERNORATES.map((g) => (
                  <option key={g} value={g}>
                    {t(`governorates.${g}`)}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="area" label={t("area")} error={err("area")}>
              <input id="area" name="area" defaultValue={v.area} autoComplete="address-level3" required className={inputCls}
                aria-invalid={!!fe.area} aria-describedby={describe("area")} />
            </Field>
            <Field id="address" label={t("address")} hint={t("addressHint")} error={err("address")}>
              <input id="address" name="address" defaultValue={v.address} autoComplete="street-address" required className={inputCls}
                aria-invalid={!!fe.address} aria-describedby={describe("address", true)} />
            </Field>
            <Field id="notes" label={t("notes")} hint={t("notesHint")} error={err("notes")}>
              <textarea id="notes" name="notes" defaultValue={v.notes} rows={3} maxLength={300} className={`${inputCls} py-3`}
                aria-invalid={!!fe.notes} aria-describedby={describe("notes", true)} />
            </Field>
          </fieldset>

          <fieldset>
            <legend className="mb-6 text-h4 font-extralight">{t("payment")}</legend>
            <div className="flex flex-col gap-3">
              {(["cod", "cliq"] as const).map((m) => (
                <label
                  key={m}
                  className={`flex cursor-pointer gap-4 rounded-[10px] border-[1.5px] p-4 transition-colors ${
                    payment === m ? "border-ink" : "border-mist hover:border-stone"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value={m}
                    checked={payment === m}
                    onChange={() => setPayment(m)}
                    className="mt-1 size-5 accent-hippo"
                  />
                  <span>
                    <span className="block font-medium">{t(m)}</span>
                    <span className="block text-meta text-stone">{t(`${m}Body`)}</span>
                  </span>
                </label>
              ))}
            </div>

            {payment === "cliq" && (
              <div className="mt-6 flex flex-col gap-6 bg-mist p-5">
                <dl className="grid gap-4 sm:grid-cols-2">
                  <div>
                  <dt className="text-meta text-stone">{t("cliqAlias")}</dt>
                  <dd className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
                    <bdi dir="ltr" className="text-lead font-medium">
                      {cliqAlias}
                    </bdi>
                    <button
                      type="button"
                      className="link min-h-11 text-meta"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(cliqAlias);
                          setCopied(true);
                          window.setTimeout(() => setCopied(false), 2000);
                        } catch {
                          /* clipboard blocked: the alias is visible to copy by hand */
                        }
                      }}
                    >
                      <span aria-live="polite">{copied ? t("copied") : t("copyAlias")}</span>
                    </button>
                  </dd>
                  </div>
                  <div>
                    <dt className="text-meta text-stone">{t("cliqAmount")}</dt>
                    <dd className="tabular mt-1 text-lead font-medium">{fee === null ? t("chooseForTotal") : price(total)}</dd>
                  </div>
                </dl>
                <ol className="list-decimal space-y-2 ps-5">
                  <li>{t("cliqStep1")}</li>
                  <li>{t("cliqStep2", { total: fee === null ? t("theTotal") : price(total), alias: cliqAlias })}</li>
                  <li>{t("cliqStep3")}</li>
                </ol>
                <Field id="cliqReference" label={t("cliqReference")} error={err("cliqReference")}>
                  <input id="cliqReference" name="cliqReference" defaultValue={v.cliqReference} dir="ltr" className={`${inputCls} text-start`}
                    aria-invalid={!!fe.cliqReference} aria-describedby={describe("cliqReference")} />
                </Field>
                <Field id="cliqProof" label={t("cliqProof")} hint={t("cliqProofHint")} error={err("cliqProof")}>
                  <input id="cliqProof" name="cliqProof" type="file" accept="image/png,image/jpeg,image/webp,image/heic"
                    className="text-meta file:me-4 file:rounded-full file:border-[1.5px] file:border-ink file:bg-paper file:px-4 file:py-2"
                    aria-invalid={!!fe.cliqProof} aria-describedby={describe("cliqProof", true)} />
                </Field>
              </div>
            )}
          </fieldset>

          <div>
            <button type="submit" className="btn btn-primary w-full md:w-auto md:min-w-[280px]" disabled={pending || loading || shown.length === 0} aria-disabled={pending}>
              {pending ? t("placing") : fee === null ? t("placeOrder") : t("placeOrderTotal", { total: price(total) })}
            </button>
            <p className="mt-3 text-meta text-stone">
              {t.rich("legal", {
                link: (c) => (
                  <Link href="/terms" target="_blank" className="link">
                    {c}
                  </Link>
                ),
              })}
            </p>
          </div>
        </form>
      </div>

      <aside className="col-span-full max-md:order-1 md:col-span-4 md:col-start-9" aria-labelledby="summary-title">
        <div className="md:sticky md:top-[calc(var(--header-h)+24px)]">
          <h2 id="summary-title" className="text-h4 font-extralight">
            {t("summary")}
          </h2>
          {adjusted && (
            <p className="mt-4 bg-mist px-4 py-3 text-meta" role="status">
              {tBag("adjusted")}
            </p>
          )}
          <ul className="mt-6 divide-y divide-mist border-y border-mist" aria-busy={loading}>
            {shown.map((l) => {
              const i = items.get(l.variantId)!;
              return (
                <li key={l.variantId} className="flex gap-4 py-4">
                  <LineThumb item={i} />
                  <div className="flex min-w-0 flex-1 justify-between gap-3">
                    <div>
                      <p>{i.name}</p>
                      <p className="text-meta text-stone">{tBag("lineMeta", { color: i.colorName, size: i.size })}</p>
                      <p className="tabular text-meta text-stone">× {l.qty}</p>
                    </div>
                    <p className="tabular whitespace-nowrap">{price(i.priceJod * l.qty)}</p>
                  </div>
                </li>
              );
            })}
          </ul>
          <dl className="tabular mt-6 space-y-2">
            <div className="flex justify-between">
              <dt className="text-stone">{tBag("subtotal")}</dt>
              <dd>{price(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-stone">{tBag("delivery")}</dt>
              <dd>{fee === null ? "–" : price(fee)}</dd>
            </div>
            <div className="flex justify-between border-t-[1.5px] border-ink pt-3 text-lead font-medium">
              <dt>{tBag("total")}</dt>
              <dd>{fee === null ? "–" : price(total)}</dd>
            </div>
            {fee === null && <p className="text-meta text-stone">{t("chooseForTotal")}</p>}
          </dl>
          <Link href="/bag" className="link mt-6 inline-block text-meta">
            {tBag("viewBag")}
          </Link>
        </div>
      </aside>
    </div>
  );
}
