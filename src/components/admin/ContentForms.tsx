"use client";

import Image from "next/image";
import { useActionState, useTransition } from "react";
import { useTranslations } from "next-intl";
import {
  addInstagramPost,
  moveInstagramPost,
  removeInstagramPost,
  saveCategory,
  saveHomepage,
  saveSettings,
  type ActionState,
} from "@/lib/admin/actions";
import type { StoreSettings } from "@/lib/data/settings";
import { ActionMessage, Field, inputCls, SubmitButton, Toggle } from "./ui";

/* ───────────── Categories ───────────── */

type Cat = { id: string; slug: string; nameEn: string; nameAr: string; sort: number; isActive: boolean; products: number };

function CategoryRow({ cat }: { cat?: Cat }) {
  const t = useTranslations("admin");
  const [state, action] = useActionState(saveCategory, {} as ActionState);
  const fe = state.fieldErrors ?? {};
  const id = cat?.id ?? "new";
  return (
    <form action={action} className="grid gap-4 py-5 sm:grid-cols-[1fr_1fr_1fr_80px] sm:items-end">
      <input type="hidden" name="id" value={cat?.id ?? ""} />
      <Field label={`${t("product.name")} (${t("product.english")})`} name={`cn-en-${id}`} error={fe.nameEn}>
        <input id={`cn-en-${id}`} name="nameEn" defaultValue={cat?.nameEn} required className={inputCls} />
      </Field>
      <Field label={`${t("product.name")} (${t("product.arabic")})`} name={`cn-ar-${id}`} error={fe.nameAr}>
        <input id={`cn-ar-${id}`} name="nameAr" defaultValue={cat?.nameAr} required dir="rtl" lang="ar" className={inputCls} />
      </Field>
      <Field label={t("product.slug")} name={`cs-${id}`} error={fe.slug}>
        <input id={`cs-${id}`} name="slug" defaultValue={cat?.slug} required dir="ltr" className={`${inputCls} text-start`} />
      </Field>
      <Field label={t("product.sort")} name={`co-${id}`}>
        <input id={`co-${id}`} name="sort" type="number" defaultValue={cat?.sort ?? 0} className={inputCls} />
      </Field>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-4">
        <Toggle name="isActive" label={t("categories.isActive")} defaultChecked={cat ? cat.isActive : true} />
        {cat && <span className="text-meta text-stone">{t("products.title")}: {cat.products}</span>}
        <SubmitButton className="btn btn-secondary">{cat ? t("categories.save") : t("categories.add")}</SubmitButton>
        <ActionMessage state={state} />
      </div>
    </form>
  );
}

export function CategoriesForm({ categories }: { categories: Cat[] }) {
  return (
    <div className="divide-y divide-mist border-y border-mist">
      {categories.map((c) => (
        <CategoryRow key={c.id} cat={c} />
      ))}
      <CategoryRow key={`new-${categories.length}`} />
    </div>
  );
}

/* ───────────── Settings ───────────── */

export function SettingsForm({ settings }: { settings: StoreSettings }) {
  const t = useTranslations("admin.settings");
  const [state, action] = useActionState(saveSettings, {} as ActionState);
  const fe = state.fieldErrors ?? {};
  const ltr = `${inputCls} text-start`;
  return (
    <form action={action} className="flex max-w-[640px] flex-col gap-10">
      <fieldset className="flex flex-col gap-6">
        <legend className="mb-4 text-h4 font-extralight">{t("contact")}</legend>
        <Field label={t("whatsapp")} name="whatsapp" hint={t("whatsappHint")} error={fe.whatsapp}>
          <input id="whatsapp" name="whatsapp" defaultValue={settings.whatsapp} inputMode="tel" dir="ltr" className={ltr} aria-invalid={!!fe.whatsapp} />
        </Field>
        <Field label={t("cliqAlias")} name="cliqAlias" error={fe.cliqAlias}>
          <input id="cliqAlias" name="cliqAlias" defaultValue={settings.cliqAlias} dir="ltr" className={ltr} />
        </Field>
      </fieldset>
      <fieldset className="flex flex-col gap-6">
        <legend className="mb-4 text-h4 font-extralight">{t("delivery")}</legend>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field label={t("feeAmman")} name="feeAmman" error={fe.feeAmman}>
            <input id="feeAmman" name="feeAmman" defaultValue={String(settings.deliveryFeeAmmanJod)} inputMode="decimal" dir="ltr" className={ltr} aria-invalid={!!fe.feeAmman} />
          </Field>
          <Field label={t("fee")} name="fee" error={fe.fee}>
            <input id="fee" name="fee" defaultValue={String(settings.deliveryFeeJod)} inputMode="decimal" dir="ltr" className={ltr} aria-invalid={!!fe.fee} />
          </Field>
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field label={t("etaEn")} name="etaEn" error={fe.etaEn}>
            <input id="etaEn" name="etaEn" defaultValue={settings.deliveryEta.en} className={inputCls} />
          </Field>
          <Field label={t("etaAr")} name="etaAr" error={fe.etaAr}>
            <input id="etaAr" name="etaAr" defaultValue={settings.deliveryEta.ar} dir="rtl" lang="ar" className={inputCls} />
          </Field>
        </div>
      </fieldset>
      <fieldset className="flex flex-col gap-6">
        <legend className="mb-4 text-h4 font-extralight">{t("announcement")}</legend>
        <Toggle name="announcementOn" label={t("announcementOn")} defaultChecked={settings.announcement.enabled} />
        <div className="grid gap-6 sm:grid-cols-2">
          <Field label={t("announcementEn")} name="announcementEn" hint={t("announcementHint")}>
            <input id="announcementEn" name="announcementEn" defaultValue={settings.announcement.text?.en ?? ""} maxLength={140} className={inputCls} />
          </Field>
          <Field label={t("announcementAr")} name="announcementAr">
            <input id="announcementAr" name="announcementAr" defaultValue={settings.announcement.text?.ar ?? ""} maxLength={140} dir="rtl" lang="ar" className={inputCls} />
          </Field>
        </div>
      </fieldset>
      <div className="flex items-center gap-4">
        <SubmitButton>{t("save")}</SubmitButton>
        <ActionMessage state={state} />
      </div>
    </form>
  );
}

/* ───────────── Homepage ───────────── */

type HomeImage = StoreSettings["home"]["heroImage"];

function ImageSlot({ slot, label, hint, image, error }: { slot: "heroImage" | "storyImage"; label: string; hint: string; image: HomeImage; error?: string }) {
  const t = useTranslations("admin");
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-2 text-h4 font-extralight">{label}</legend>
      <p className="text-meta text-stone">{hint}</p>
      {image ? (
        <div className={`relative w-full max-w-[420px] overflow-hidden bg-mist ${slot === "heroImage" ? "aspect-[16/9]" : "aspect-[4/5] max-w-[260px]"}`}>
          <Image src={image.url} alt={image.alt.en} fill sizes="420px" className="object-cover" />
        </div>
      ) : (
        <p className="text-meta">{t("homepage.none")}</p>
      )}
      <Field label={image ? t("homepage.replace") : t("product.upload")} name={slot} error={error}>
        <input id={slot} name={slot} type="file" accept="image/png,image/jpeg,image/webp,image/heic" className="text-meta file:me-4 file:rounded-full file:border-[1.5px] file:border-ink file:bg-paper file:px-4 file:py-2" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`${t("product.alt")} (${t("product.english")})`} name={`${slot}AltEn`}>
          <input id={`${slot}AltEn`} name={`${slot}AltEn`} defaultValue={image?.alt.en} className={inputCls} />
        </Field>
        <Field label={`${t("product.alt")} (${t("product.arabic")})`} name={`${slot}AltAr`}>
          <input id={`${slot}AltAr`} name={`${slot}AltAr`} defaultValue={image?.alt.ar} dir="rtl" lang="ar" className={inputCls} />
        </Field>
      </div>
      {image && <Toggle name={`${slot}Remove`} label={t("homepage.removePhoto")} />}
    </fieldset>
  );
}

export function HomepageForm({ home, products }: { home: StoreSettings["home"]; products: { slug: string; name: string }[] }) {
  const t = useTranslations("admin.homepage");
  const [state, action] = useActionState(saveHomepage, {} as ActionState);
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="flex max-w-[720px] flex-col gap-12">
      <ImageSlot slot="heroImage" label={t("hero")} hint={t("heroHint")} image={home.heroImage} error={fe.heroImage} />
      <ImageSlot slot="storyImage" label={t("story")} hint={t("storyHint")} image={home.storyImage} error={fe.storyImage} />
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 text-h4 font-extralight">{t("featured")}</legend>
        <Field label={t("featured")} name="featuredSlug" hint={t("featuredHint")}>
          <select id="featuredSlug" name="featuredSlug" defaultValue={home.featuredSlug ?? ""} className={inputCls}>
            {products.map((p) => (
              <option key={p.slug} value={p.slug}>{p.name}</option>
            ))}
          </select>
        </Field>
      </fieldset>
      <div className="flex items-center gap-4">
        <SubmitButton>{t("save")}</SubmitButton>
        <ActionMessage state={state} />
      </div>
    </form>
  );
}

/* ───────────── Instagram fallback ───────────── */

type Post = { id: string; permalink: string; image_url: string; caption: string | null };

export function InstagramManager({ posts }: { posts: Post[] }) {
  const t = useTranslations("admin.instagram");
  const tp = useTranslations("admin.product");
  const [state, action] = useActionState(addInstagramPost, {} as ActionState);
  const [, start] = useTransition();
  const fe = state.fieldErrors ?? {};
  return (
    <div className="flex flex-col gap-10">
      {posts.length ? (
        <ol className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {posts.map((p, i) => (
            <li key={p.id} className="flex flex-col gap-2">
              <a href={p.permalink} target="_blank" rel="noopener" className="relative block aspect-square overflow-hidden bg-mist">
                <Image src={p.image_url} alt={p.caption ?? ""} fill sizes="240px" className="object-cover" />
              </a>
              <div className="flex items-center justify-between">
                <span className="flex">
                  <button type="button" className="inline-flex size-11 items-center justify-center disabled:opacity-30" disabled={i === 0} onClick={() => start(() => moveInstagramPost(p.id, -1))} aria-label={tp("moveUp")}>
                    <svg viewBox="0 0 24 24" className="flip-rtl size-5" aria-hidden="true"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
                  </button>
                  <button type="button" className="inline-flex size-11 items-center justify-center disabled:opacity-30" disabled={i === posts.length - 1} onClick={() => start(() => moveInstagramPost(p.id, 1))} aria-label={tp("moveDown")}>
                    <svg viewBox="0 0 24 24" className="flip-rtl size-5" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
                  </button>
                </span>
                <form action={() => start(() => removeInstagramPost(p.id))}>
                  <button type="submit" className="link min-h-11 text-meta text-stone" onClick={(e) => { if (!window.confirm(t("removeConfirm"))) e.preventDefault(); }}>
                    {t("remove")}
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-stone">{t("empty")}</p>
      )}

      {posts.length >= 9 ? (
        <p className="text-meta">{t("full")}</p>
      ) : (
        <form action={action} className="flex max-w-[560px] flex-col gap-6 border-t border-mist pt-8" key={state.ok ? state.at : "form"}>
          <Field label={t("permalink")} name="permalink" hint={t("permalinkHint")} error={fe.permalink}>
            <input id="permalink" name="permalink" type="url" required dir="ltr" placeholder="https://www.instagram.com/p/" className={`${inputCls} text-start`} aria-invalid={!!fe.permalink} />
          </Field>
          <Field label={t("image")} name="image" error={fe.image}>
            <input id="image" name="image" type="file" required accept="image/png,image/jpeg,image/webp,image/heic" className="text-meta file:me-4 file:rounded-full file:border-[1.5px] file:border-ink file:bg-paper file:px-4 file:py-2" />
          </Field>
          <Field label={t("caption")} name="caption">
            <input id="caption" name="caption" maxLength={300} className={inputCls} />
          </Field>
          <div className="flex items-center gap-4">
            <SubmitButton>{t("add")}</SubmitButton>
            <ActionMessage state={state} />
          </div>
        </form>
      )}
    </div>
  );
}
