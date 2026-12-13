"use client";

import Image from "next/image";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import {
  deleteColour,
  deleteImage,
  reorderImages,
  saveColour,
  updateImageAlt,
  uploadColourImages,
  type ActionState,
} from "@/lib/admin/actions";
import type { AdminColour } from "@/lib/admin/data";
import { ActionMessage, ConfirmSubmit, Field, inputCls, SubmitButton } from "./ui";

function ColourFields({ productId, colour, onDone }: { productId: string; colour?: AdminColour; onDone?: () => void }) {
  const t = useTranslations("admin.product");
  const [state, action] = useActionState(saveColour, {} as ActionState);
  const [hex, setHex] = useState(colour?.hex ?? "#8F5197");
  const fe = state.fieldErrors ?? {};
  const id = colour?.id ?? "new";
  useEffect(() => {
    if (state.ok && !colour) onDone?.();
  }, [state.at, state.ok, colour, onDone]);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="colourId" value={colour?.id ?? ""} />
      <input type="hidden" name="sort" value={colour?.sort ?? 99} />
      <Field label={`${t("colourName")} (${t("english")})`} name={`nameEn-${id}`} error={fe.nameEn}>
        <input id={`nameEn-${id}`} name="nameEn" defaultValue={colour?.nameEn} required className={inputCls} />
      </Field>
      <Field label={`${t("colourName")} (${t("arabic")})`} name={`nameAr-${id}`} error={fe.nameAr}>
        <input id={`nameAr-${id}`} name="nameAr" defaultValue={colour?.nameAr} required dir="rtl" lang="ar" className={inputCls} />
      </Field>
      <Field label={t("hex")} name={`hex-${id}`} error={fe.hex}>
        <span className="flex items-center gap-2">
          <input
            id={`hex-${id}`}
            type="color"
            value={hex}
            onChange={(e) => setHex(e.target.value.toUpperCase())}
            className="size-12 shrink-0 cursor-pointer rounded-[10px] border-[1.5px] border-mist bg-paper p-1"
          />
          <input name="hex" value={hex} onChange={(e) => setHex(e.target.value)} dir="ltr" aria-label={t("hex")} className={`${inputCls} w-28 font-mono uppercase`} />
        </span>
      </Field>
      <Field label={t("backPrint")} name={`backPrint-${id}`} hint={t("backPrintHint")} error={fe.backPrint} className="sm:col-span-3">
        <input id={`backPrint-${id}`} name="backPrint" defaultValue={colour?.backPrint} maxLength={160} className={inputCls} />
      </Field>
      <div className="flex items-center gap-4 sm:col-span-3">
        <SubmitButton className="btn btn-secondary">{colour ? t("saveColour") : t("addColour")}</SubmitButton>
        <ActionMessage state={state} />
      </div>
    </form>
  );
}

function Photos({ productId, colour }: { productId: string; colour: AdminColour }) {
  const t = useTranslations("admin.product");
  const [order, setOrder] = useState(colour.images);
  const [dragId, setDragId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [, start] = useTransition();
  const [upState, upload] = useActionState(uploadColourImages, {} as ActionState);
  const fileForm = useRef<HTMLFormElement>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => setOrder(colour.images), [colour.images]);
  useEffect(() => setUploading(false), [upState.at]);

  const commit = (next: typeof order) => {
    setOrder(next);
    start(() => reorderImages(colour.id, next.map((i) => i.id)));
  };
  const move = (from: number, to: number) => {
    if (to < 0 || to >= order.length || from === to) return;
    const next = [...order];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item!);
    commit(next);
  };

  return (
    <div className="mt-6">
      <h4 className="font-medium">{t("photos")}</h4>
      <p className="mt-1 text-meta text-stone">{t("photosHint")}</p>
      {order.length === 0 && <p className="mt-3 text-meta">{t("noPhotos")}</p>}
      <ol className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {order.map((img, i) => (
          <li
            key={img.id}
            draggable
            onDragStart={() => setDragId(img.id)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              const from = order.findIndex((x) => x.id === dragId);
              if (from >= 0) move(from, i);
              setDragId(null);
            }}
            className={`flex flex-col gap-2 ${dragId === img.id ? "opacity-40" : ""}`}
          >
            <div className="relative aspect-[4/5] cursor-grab overflow-hidden bg-mist">
              <Image src={img.url} alt={img.altEn} fill sizes="200px" className="object-cover" />
              {i === 0 && <span className="absolute start-2 top-2 rounded-full bg-paper px-2 text-meta">1</span>}
            </div>
            <div className="flex items-center justify-between">
              <span className="flex">
                <button type="button" className="inline-flex size-11 items-center justify-center disabled:opacity-30" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={t("moveUp")}>
                  <svg viewBox="0 0 24 24" className="flip-rtl size-5" aria-hidden="true"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
                </button>
                <button type="button" className="inline-flex size-11 items-center justify-center disabled:opacity-30" onClick={() => move(i, i + 1)} disabled={i === order.length - 1} aria-label={t("moveDown")}>
                  <svg viewBox="0 0 24 24" className="flip-rtl size-5" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
                </button>
              </span>
              {confirming === img.id ? (
                <span className="flex gap-3 text-meta">
                  <button type="button" className="link min-h-11 text-hippo" onClick={() => { setOrder(order.filter((x) => x.id !== img.id)); start(() => deleteImage(img.id)); }}>
                    {t("remove")}
                  </button>
                  <button type="button" className="link min-h-11" onClick={() => setConfirming(null)}>×</button>
                </span>
              ) : (
                <button type="button" className="link min-h-11 text-meta text-stone" onClick={() => setConfirming(img.id)}>
                  {t("remove")}
                </button>
              )}
            </div>
            <label className="text-meta text-stone" htmlFor={`alt-${img.id}`}>{t("alt")}</label>
            <input
              id={`alt-${img.id}`}
              defaultValue={img.altEn}
              placeholder="English"
              className={`${inputCls} min-h-10 text-meta`}
              onBlur={(e) => e.target.value !== img.altEn && start(() => updateImageAlt(img.id, e.target.value, (document.getElementById(`altar-${img.id}`) as HTMLInputElement).value))}
            />
            <input
              id={`altar-${img.id}`}
              defaultValue={img.altAr}
              placeholder="العربية"
              dir="rtl"
              lang="ar"
              aria-label={`${t("alt")} (${t("arabic")})`}
              className={`${inputCls} min-h-10 text-meta`}
              onBlur={(e) => e.target.value !== img.altAr && start(() => updateImageAlt(img.id, (document.getElementById(`alt-${img.id}`) as HTMLInputElement).value, e.target.value))}
            />
          </li>
        ))}
      </ol>
      <form ref={fileForm} action={upload} className="mt-4 flex flex-wrap items-center gap-4">
        <input type="hidden" name="productId" value={productId} />
        <input type="hidden" name="colourId" value={colour.id} />
        <label className="btn btn-secondary cursor-pointer">
          {uploading ? t("uploading") : t("upload")}
          <input
            type="file"
            name="images"
            accept="image/png,image/jpeg,image/webp,image/heic"
            multiple
            className="sr-only"
            onChange={() => {
              setUploading(true);
              fileForm.current?.requestSubmit();
            }}
          />
        </label>
        <ActionMessage state={upState} />
      </form>
    </div>
  );
}

export function ColourEditor({ productId, colours }: { productId: string; colours: AdminColour[] }) {
  const t = useTranslations("admin.product");
  const [adding, setAdding] = useState(colours.length === 0);
  const [delState, del] = useActionState(deleteColour, {} as ActionState);
  return (
    <section className="flex flex-col gap-6">
      <div>
        <h2 className="text-h4 font-extralight">{t("colours")}</h2>
        <p className="mt-1 text-meta text-stone">{t("coloursHint")}</p>
      </div>
      <ActionMessage state={delState} />
      {colours.map((c) => (
        <details key={c.id} className="group rounded-[14px] border-[1.5px] border-mist" open={colours.length === 1}>
          <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-5">
            <span className="size-6 rounded-full ring-1 ring-stone/30" style={{ background: c.hex }} aria-hidden="true" />
            <span className="flex-1 font-medium">{c.nameEn}</span>
            <span className="text-meta text-stone">{c.images.length} {t("photos").toLowerCase()}</span>
            <svg viewBox="0 0 24 24" className="size-5 transition-transform group-open:rotate-180" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
          </summary>
          <div className="border-t border-mist px-5 py-6">
            <ColourFields productId={productId} colour={c} />
            <Photos productId={productId} colour={c} />
            <form action={del} className="mt-6 border-t border-mist pt-4">
              <input type="hidden" name="colourId" value={c.id} />
              <ConfirmSubmit
                label={t("deleteColour")}
                question={t("deleteColourConfirm", { name: c.nameEn })}
                confirmLabel={t("deleteColour")}
                className="link min-h-11 text-meta text-stone"
              />
            </form>
          </div>
        </details>
      ))}
      {adding ? (
        <div className="rounded-[14px] border-[1.5px] border-dashed border-stone/50 px-5 py-6">
          <ColourFields productId={productId} onDone={() => setAdding(false)} />
        </div>
      ) : (
        <button type="button" className="btn btn-secondary self-start" onClick={() => setAdding(true)}>
          {t("addColour")}
        </button>
      )}
    </section>
  );
}
