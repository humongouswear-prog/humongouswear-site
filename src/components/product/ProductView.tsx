"use client";

import Image from "next/image";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/i18n/routing";
import type { Size, SizeGuide } from "@/lib/data/types";
import { formatPrice } from "@/lib/format";
import { useWaLink } from "@/components/SiteSettings";
import { useBag } from "@/components/bag/BagProvider";
import { Drawer } from "@/components/ui/Drawer";
import { WhatsAppIcon } from "@/components/brand/icons";
import { TankArt } from "./TankArt";
import { SizeGuideContent } from "./SizeGuideContent";

export type ProductViewData = {
  slug: string;
  name: string;
  priceJod: number;
  description: string;
  sections: { title: string; body: string }[];
  colors: { slug: string; name: string; hex: string; backPrint: string; images: { url: string; alt: string }[] }[];
  variants: { id: string; color: string; size: Size; stock: number }[];
  sizes: Size[];
  sizeGuide: SizeGuide | null;
  madeInJordan: boolean;
  initialColor: string;
};

const VIEWS = ["front", "back", "detail", "onBody"] as const;

/* ───────────────────────── Gallery ───────────────────────── */

type Slide = { image: { url: string; alt: string } | null; view: (typeof VIEWS)[number] };

function SlideArt({ slide, hex, large, half, lead }: { slide: Slide; hex: string; large?: boolean; half?: boolean; lead?: boolean }) {
  const t = useTranslations("product");
  if (slide.image) {
    return (
      <Image
        src={slide.image.url}
        alt={slide.image.alt}
        fill
        sizes={large ? "100vw" : half ? "(min-width: 768px) 29vw, 100vw" : "(min-width: 768px) 58vw, 100vw"}
        className={large ? "object-contain" : "object-cover"}
        // The first photo is the largest thing on the page: fetch it straight away, not when laid out.
        preload={lead}
      />
    );
  }
  const art: Record<Slide["view"], string> = {
    front: "absolute inset-x-[14%] bottom-[8%] h-[78%] w-[72%]",
    back: "absolute inset-x-[14%] bottom-[8%] h-[78%] w-[72%] opacity-90",
    detail: "absolute -start-[40%] -top-[10%] h-[180%] w-[180%]",
    onBody: "absolute inset-x-[26%] bottom-[14%] h-[54%] w-[48%]",
  };
  return (
    <>
      <TankArt color={hex} className={art[slide.view]} />
      <p className="absolute start-4 top-4 text-meta text-ink">
        {t("placeholderView", { view: t(`views.${slide.view}`) })}
      </p>
    </>
  );
}

function Gallery({ color, label }: { color: ProductViewData["colors"][number]; label: string }) {
  const t = useTranslations("product");
  const slides: Slide[] = color.images.length
    ? color.images.map((image, i) => ({ image, view: VIEWS[i % VIEWS.length]! }))
    : VIEWS.map((view) => ({ image: null, view }));
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState<number | null>(null);
  const track = useRef<HTMLUListElement>(null);
  const zoomRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = zoomRef.current;
    if (!d) return;
    if (zoom !== null && !d.open) d.showModal();
    if (zoom === null && d.open) d.close();
  }, [zoom]);

  const onScroll = () => {
    const el = track.current;
    if (!el) return;
    setIndex(Math.round(Math.abs(el.scrollLeft) / el.clientWidth));
  };

  return (
    <section aria-label={label} className="fade-200">
      {/* Mobile: swipe. Desktop: images stack and scroll beside the sticky info column. */}
      <ul
        ref={track}
        onScroll={onScroll}
        className="-mx-[var(--margin)] flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-2 md:gap-2 md:overflow-visible"
      >
        {slides.map((s, i) => {
          // Desktop grid: the first photo goes full width only when the rest then pair up evenly.
          const wide = i === 0 && slides.length % 2 === 1;
          return (
          <li key={i} className={`w-full shrink-0 snap-start ${wide ? "md:col-span-2" : ""}`}>
            <button
              type="button"
              onClick={() => setZoom(i)}
              className="relative block aspect-[4/5] w-full cursor-zoom-in overflow-hidden bg-mist"
              // While a slide is a labelled placeholder, its visible label must be part of the button name.
              aria-label={
                s.image ? t("zoom", { n: i + 1 }) : `${t("placeholderView", { view: t(`views.${s.view}`) })}. ${t("zoom", { n: i + 1 })}`
              }
            >
              <SlideArt slide={s} hex={color.hex} half={!wide} lead={i === 0} />
            </button>
          </li>
          );
        })}
      </ul>
      <p className="tabular mt-3 text-meta text-stone md:hidden" aria-live="polite">
        {t("photoOf", { n: index + 1, total: slides.length })}
      </p>

      <dialog
        ref={zoomRef}
        className="zoom"
        aria-label={zoom !== null ? t("zoom", { n: zoom + 1 }) : undefined}
        onClose={() => setZoom(null)}
        onClick={() => setZoom(null)}
      >
        {zoom !== null && slides[zoom] && (
          <div className="relative h-full w-full bg-mist">
            <SlideArt slide={slides[zoom]} hex={color.hex} large />
            <button
              type="button"
              className="absolute end-4 top-4 inline-flex size-11 items-center justify-center rounded-full bg-paper"
              aria-label={t("closeZoom")}
              autoFocus
            >
              <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
                <path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="1.5" fill="none" />
              </svg>
            </button>
          </div>
        )}
      </dialog>
    </section>
  );
}

/* ───────────────────────── Product view ───────────────────────── */

export function ProductView({ data }: { data: ProductViewData }) {
  const t = useTranslations("product");
  const tNav = useTranslations("nav");
  const waLink = useWaLink();
  const locale = useLocale() as Locale;
  const { addLine, setOpen: setBagOpen } = useBag();
  const uid = useId();

  const [colorSlug, setColorSlug] = useState(data.initialColor);
  const [size, setSize] = useState<Size | null>(null);
  const [qty, setQty] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const sizeGroup = useRef<HTMLDivElement>(null);

  const color = data.colors.find((c) => c.slug === colorSlug) ?? data.colors[0]!;
  const variantFor = useCallback(
    (sz: Size) => data.variants.find((v) => v.color === color.slug && v.size === sz),
    [data.variants, color.slug],
  );
  const variant = size ? variantFor(size) : undefined;
  const maxQty = variant ? variant.stock : 10;

  const chooseColor = (slug: string) => {
    setColorSlug(slug);
    setAdded(false);
    // Keep the size if it's still in stock in the new colour.
    const v = size && data.variants.find((x) => x.color === slug && x.size === size);
    if (!v || v.stock === 0) setSize(null);
    const url = new URL(window.location.href);
    url.searchParams.set("color", slug);
    window.history.replaceState(null, "", url);
  };

  useEffect(() => setQty((q) => Math.min(Math.max(1, q), Math.max(1, maxQty))), [maxQty]);

  const requireSize = (message: string) => {
    if (variant) return true;
    setError(message);
    sizeGroup.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
    return false;
  };

  const addToBag = () => {
    if (!requireSize(t("chooseSize")) || !variant) return;
    const n = addLine(variant.id, qty, variant.stock);
    if (n === 0) {
      setError(t("maxInBag", { count: variant.stock }));
      return;
    }
    setError(null);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 2000);
    window.setTimeout(() => setBagOpen(true), 350);
  };

  const orderOnWhatsApp = () => {
    if (!requireSize(t("chooseSizeWa")) || !size) return;
    const message = t("waOrder", {
      product: data.name,
      color: color.name,
      size,
      qty,
      price: formatPrice(data.priceJod * qty, locale),
      url: window.location.href,
    });
    window.open(waLink(message), "_blank", "noopener");
  };

  const errorId = `${uid}-size-error`;

  return (
    <div className="grid-12 gap-y-8">
      <div className="col-span-12 md:col-span-7">
        <Gallery key={color.slug} color={color} label={t("gallery", { name: data.name, color: color.name })} />
      </div>

      <div className="col-span-12 md:sticky md:top-[calc(var(--header-h)+24px)] md:col-span-5 md:col-start-8 md:self-start lg:col-span-4 lg:col-start-9">
        <h1 className="text-h2">{data.name}</h1>
        <p className="tabular mt-3 text-h5 font-medium">{formatPrice(data.priceJod, locale)}</p>

        {/* Colour */}
        <fieldset className="mt-8">
          <legend className="text-meta text-stone">{t("colourValue", { name: color.name })}</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {data.colors.map((c) => {
              const active = c.slug === color.slug;
              const soldOut = data.variants.filter((v) => v.color === c.slug).every((v) => v.stock === 0);
              return (
                <button
                  key={c.slug}
                  type="button"
                  onClick={() => chooseColor(c.slug)}
                  aria-pressed={active}
                  aria-label={soldOut ? `${c.name}, ${t("soldOut")}` : c.name}
                  title={c.name}
                  className={`inline-flex size-11 items-center justify-center rounded-full ring-offset-2 transition-shadow ${
                    active ? "ring-[1.5px] ring-hippo" : "hover:ring-1 hover:ring-stone"
                  }`}
                >
                  <span
                    className={`size-8 rounded-full ${soldOut ? "opacity-40" : ""}`}
                    style={{ background: c.hex, boxShadow: "inset 0 0 0 1px rgb(0 0 0 / .14)" }}
                  />
                </button>
              );
            })}
          </div>
          {color.backPrint && (
            <p className="mt-3 text-meta text-stone">
              {t.rich("backPrint", {
                print: () => (
                  // Printed in English on the garment: keep it left-to-right inside Arabic text.
                  <bdi lang="en" className="text-ink">
                    {color.backPrint}
                  </bdi>
                ),
              })}
            </p>
          )}
        </fieldset>

        {/* Size */}
        <div className="mt-8">
          <div className="flex items-baseline justify-between">
            <p id={`${uid}-size-label`} className="text-meta text-stone">
              {t("size")}
            </p>
            <button type="button" onClick={() => setGuideOpen(true)} className="link min-h-11 text-meta" aria-haspopup="dialog">
              {t("sizeGuide")}
            </button>
          </div>
          <div
            ref={sizeGroup}
            role="group"
            aria-labelledby={`${uid}-size-label`}
            aria-describedby={error ? errorId : undefined}
            className="mt-2 flex flex-wrap gap-2"
          >
            {data.sizes.map((sz) => {
              const v = variantFor(sz);
              const out = !v || v.stock === 0;
              const active = size === sz;
              return (
                <button
                  key={sz}
                  type="button"
                  disabled={out}
                  aria-pressed={active}
                  aria-label={out ? t("sizeSoldOut", { size: sz }) : sz}
                  onClick={() => {
                    setSize(sz);
                    setError(null);
                    setAdded(false);
                  }}
                  className={`inline-flex h-12 min-w-14 items-center justify-center rounded-full border-[1.5px] px-4 font-medium transition-colors ${
                    active
                      ? "border-ink bg-ink text-paper"
                      : out
                        ? "cursor-not-allowed border-mist text-stone line-through"
                        : "border-mist hover:border-ink"
                  }`}
                >
                  {sz}
                </button>
              );
            })}
          </div>
          <div className="mt-3 min-h-6 text-meta" aria-live="polite">
            {error ? (
              <p id={errorId} className="text-ink">
                {error}
              </p>
            ) : variant && variant.stock <= 3 ? (
              <p className="text-stone">{t("onlyLeft", { count: variant.stock })}</p>
            ) : null}
          </div>
        </div>

        {/* Quantity */}
        <div className="mt-4 flex items-center gap-4">
          <p className="text-meta text-stone" id={`${uid}-qty`}>
            {t("quantity")}
          </p>
          <div className="inline-flex items-center rounded-full border-[1.5px] border-mist" role="group" aria-labelledby={`${uid}-qty`}>
            <button
              type="button"
              className="inline-flex size-11 items-center justify-center rounded-full disabled:text-stone/50"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              disabled={qty <= 1}
              aria-label={t("decrease")}
            >
              −
            </button>
            <output className="tabular w-8 text-center font-medium" aria-live="polite">
              {qty}
            </output>
            <button
              type="button"
              className="inline-flex size-11 items-center justify-center rounded-full disabled:text-stone/50"
              onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
              disabled={qty >= maxQty}
              aria-label={t("increase")}
            >
              +
            </button>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-8 flex flex-col gap-3">
          <button type="button" onClick={addToBag} className="btn btn-primary w-full" aria-live="polite">
            {added ? t("added") : t("addToBag")}
          </button>
          <button type="button" onClick={orderOnWhatsApp} className="btn btn-secondary w-full">
            <WhatsAppIcon className="size-5" />
            {t("orderWhatsApp")}
          </button>
        </div>

        <p className="measure mt-8 text-lead">{data.description}</p>

        <div className="mt-8 border-t border-mist">
          {data.sections.map((s) => (
            <details key={s.title} className="group border-b border-mist">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
                {s.title}
                <svg viewBox="0 0 12 12" aria-hidden="true" className="size-3 shrink-0 transition-transform group-open:rotate-180">
                  <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.25" />
                </svg>
              </summary>
              <p className="measure pb-5 text-stone">{s.body}</p>
            </details>
          ))}
        </div>
        {data.madeInJordan && <p className="mt-6 text-meta text-stone">{t("madeIn")}</p>}
      </div>

      <Drawer open={guideOpen} onClose={() => setGuideOpen(false)} label={t("sizeGuide")} closeLabel={tNav("close")}>
        <h2 className="text-h3">{t("sizeGuide")}</h2>
        <div className="mt-6">
          <SizeGuideContent guide={data.sizeGuide} productName={data.name} />
        </div>
      </Drawer>
    </div>
  );
}

