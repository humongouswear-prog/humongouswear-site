"use client";

import { useActionState, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { sendContactMessage, type ContactState } from "@/lib/contact/actions";

const initial: ContactState = { status: "idle" };

const inputCls =
  "min-h-12 w-full rounded-[10px] border-[1.5px] border-mist bg-paper px-4 text-body outline-none transition-colors focus:border-ink aria-[invalid=true]:border-hippo";

export function ContactForm() {
  const t = useTranslations("contact.form");
  const [state, action, pending] = useActionState(sendContactMessage, initial);
  const doneRef = useRef<HTMLDivElement>(null);
  const v = state.values ?? {};
  const fe = state.fieldErrors ?? {};

  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.status === "sent") doneRef.current?.focus();
    else if (state.status === "error") formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [role="alert"]')?.focus();
  }, [state]);

  if (state.status === "sent") {
    return (
      <div ref={doneRef} tabIndex={-1} role="status" className="outline-none">
        <p className="text-h4 font-extralight">{t("sentTitle")}</p>
        <p className="measure mt-4 text-stone">{t("sentBody")}</p>
      </div>
    );
  }

  const field = (id: "name" | "contact" | "message", hint?: string) => ({
    id,
    name: id,
    "aria-invalid": !!fe[id],
    "aria-describedby": [fe[id] ? `${id}-error` : null, hint ? `${id}-hint` : null].filter(Boolean).join(" ") || undefined,
  });
  const error = (id: "name" | "contact" | "message") =>
    fe[id] ? (
      <p id={`${id}-error`} className="text-meta text-hippo">
        {t(`errors.${fe[id]}`)}
      </p>
    ) : null;

  return (
    <form ref={formRef} action={action} noValidate className="flex flex-col gap-6">
      {state.formError && (
        <p role="alert" tabIndex={-1} className="bg-mist px-4 py-3 outline-none">
          {t(`errors.${state.formError}`)}
        </p>
      )}
      {/* Honeypot, hidden from people and assistive tech */}
      <div aria-hidden="true" className="absolute -start-[9999px] size-px overflow-hidden">
        <label>
          Company <input type="text" name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="name" className="font-medium">
          {t("name")}
        </label>
        <input {...field("name")} defaultValue={v.name} autoComplete="name" required className={inputCls} />
        {error("name")}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="contact" className="font-medium">
          {t("contact")}
        </label>
        <input {...field("contact", t("contactHint"))} defaultValue={v.contact} autoComplete="on" required dir="ltr" className={`${inputCls} text-start`} />
        <p id="contact-hint" className="text-meta text-stone">
          {t("contactHint")}
        </p>
        {error("contact")}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="message" className="font-medium">
          {t("message")}
        </label>
        <textarea {...field("message")} defaultValue={v.message} rows={5} maxLength={2000} required className={`${inputCls} py-3`} />
        {error("message")}
      </div>

      <button type="submit" disabled={pending} className="btn btn-primary self-start disabled:opacity-60">
        {pending ? t("sending") : t("send")}
      </button>
    </form>
  );
}
