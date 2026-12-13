"use client";

import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { useTranslations } from "next-intl";
import type { ActionState } from "@/lib/admin/actions";

export const inputCls =
  "min-h-12 w-full rounded-[10px] border-[1.5px] border-mist bg-paper px-4 text-body outline-none transition-colors focus:border-ink aria-[invalid=true]:border-hippo";

export function Field({
  label,
  name,
  hint,
  error,
  children,
  className = "",
}: {
  label: string;
  name: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const t = useTranslations("admin");
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <label htmlFor={name} className="font-medium">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-meta text-stone">{hint}</p>}
      {error && (
        <p id={`${name}-error`} className="text-meta text-hippo">
          {t(error as "errors.generic")}
        </p>
      )}
    </div>
  );
}

export function SubmitButton({ children, className = "btn btn-primary", pendingLabel }: { children: React.ReactNode; className?: string; pendingLabel?: string }) {
  const { pending } = useFormStatus();
  const t = useTranslations("admin.common");
  return (
    <button type="submit" className={className} disabled={pending} aria-disabled={pending}>
      {pending ? (pendingLabel ?? t("saving")) : children}
    </button>
  );
}

/** Announces the result of an action; success fades after a few seconds. */
export function ActionMessage({ state }: { state: ActionState }) {
  const t = useTranslations("admin");
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!state.at) return;
    setVisible(true);
    if (state.ok) {
      const id = window.setTimeout(() => setVisible(false), 4000);
      return () => window.clearTimeout(id);
    }
  }, [state.at, state.ok]);
  const key = state.error ?? state.ok;
  return (
    <p role="status" aria-live="polite" className={`text-meta ${state.error ? "text-hippo" : "text-stone"} ${visible && key ? "" : "sr-only"}`}>
      {visible && key ? t(key as "errors.generic") : ""}
    </p>
  );
}

/** A button that asks first, in a small native dialog. Renders inside the caller's form. */
export function ConfirmSubmit({
  label,
  question,
  confirmLabel,
  cancelLabel,
  className = "btn btn-secondary",
  children,
}: {
  label: string;
  question: string;
  confirmLabel?: string;
  cancelLabel?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const t = useTranslations("admin.common");
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className={className} onClick={() => ref.current?.showModal()}>
        {label}
      </button>
      <dialog ref={ref} className="confirm m-auto w-[min(92vw,420px)] rounded-[14px] p-6 backdrop:bg-ink/30">
        <p className="text-lead">{question}</p>
        {children}
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button type="button" className="btn btn-secondary" onClick={() => ref.current?.close()}>
            {cancelLabel ?? t("cancel")}
          </button>
          <button type="submit" className="btn btn-primary" onClick={() => window.setTimeout(() => ref.current?.close(), 0)}>
            {confirmLabel ?? t("confirm")}
          </button>
        </div>
      </dialog>
    </>
  );
}

export function Toggle({ name, label, defaultChecked }: { name: string; label: string; defaultChecked?: boolean }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="size-5 accent-hippo" />
      <span>{label}</span>
    </label>
  );
}
