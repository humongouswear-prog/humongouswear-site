"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { sendMagicLink, type ActionState } from "@/lib/admin/actions";
import { ActionMessage, inputCls, SubmitButton } from "./ui";

export function LoginForm() {
  const t = useTranslations("admin.login");
  const [state, action] = useActionState(sendMagicLink, {} as ActionState);
  return (
    <form action={action} className="mt-8 flex flex-col gap-4">
      <label htmlFor="email" className="font-medium">
        {t("email")}
      </label>
      <input id="email" name="email" type="email" required autoComplete="email" dir="ltr" className={`${inputCls} text-start`} />
      <SubmitButton pendingLabel={t("sending")}>{t("send")}</SubmitButton>
      <ActionMessage state={state} />
    </form>
  );
}
