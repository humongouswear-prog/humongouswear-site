"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { advanceOrder, cancelOrder, markCliqPaid, type ActionState } from "@/lib/admin/actions";
import { ActionMessage, ConfirmSubmit, inputCls, SubmitButton } from "./ui";

const NEXT: Record<string, "confirmed" | "out_for_delivery" | "delivered" | undefined> = {
  new: "confirmed",
  confirmed: "out_for_delivery",
  out_for_delivery: "delivered",
};

export function OrderActions({
  orderId,
  label,
  status,
  cliqUnpaid,
}: {
  orderId: string;
  label: string;
  status: string;
  cliqUnpaid: boolean;
}) {
  const t = useTranslations("admin");
  const [advState, advance] = useActionState(advanceOrder, {} as ActionState);
  const [cancelState, cancel] = useActionState(cancelOrder, {} as ActionState);
  const [paidState, markPaid] = useActionState(markCliqPaid, {} as ActionState);
  const [override, setOverride] = useState(false);
  const next = NEXT[status];
  const blocked = next === "out_for_delivery" && cliqUnpaid;

  if (status === "delivered" || status === "cancelled") {
    return <p className="text-stone">{t("order.cannotChange", { status: t(`status.${status}`) })}</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      {cliqUnpaid && (
        <form action={markPaid}>
          <input type="hidden" name="orderId" value={orderId} />
          <SubmitButton className="btn btn-primary w-full sm:w-auto">{t("order.markPaid")}</SubmitButton>
          <ActionMessage state={paidState} />
        </form>
      )}

      {next && (
        <form action={advance} className="flex flex-col gap-3">
          <input type="hidden" name="orderId" value={orderId} />
          <input type="hidden" name="to" value={next} />
          {blocked && !override && <p className="text-meta text-stone">{t("order.cliqBlocked")}</p>}
          {(!blocked || override) && (
            <>
              {override && <input type="hidden" name="override" value="1" />}
              <label htmlFor="advance-note" className="text-meta text-stone">
                {override ? t("order.overrideNote") : t("order.note")}
              </label>
              <input id="advance-note" name="note" maxLength={300} required={override} className={inputCls} />
              <SubmitButton className={`btn ${cliqUnpaid ? "btn-secondary" : "btn-primary"} w-full sm:w-auto`}>
                {t("order.moveTo", { status: t(`status.${next}`) })}
              </SubmitButton>
            </>
          )}
          {blocked && !override && (
            <button type="button" className="link min-h-11 self-start text-meta" onClick={() => setOverride(true)}>
              {t("order.override")}
            </button>
          )}
          <ActionMessage state={advState} />
        </form>
      )}

      <form action={cancel} className="border-t border-mist pt-4">
        <input type="hidden" name="orderId" value={orderId} />
        <ConfirmSubmit
          label={t("order.cancel")}
          question={t("order.cancelConfirm", { number: label })}
          confirmLabel={t("order.cancel")}
          cancelLabel={t("order.cancelKeep")}
          className="link min-h-11 text-meta text-stone"
        >
          <label htmlFor="cancel-note" className="mt-4 block text-meta text-stone">
            {t("order.note")}
          </label>
          <input id="cancel-note" name="note" maxLength={300} className={`${inputCls} mt-2`} />
        </ConfirmSubmit>
        <ActionMessage state={cancelState} />
      </form>
    </div>
  );
}
