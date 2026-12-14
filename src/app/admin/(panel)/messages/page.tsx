import { getLocale, getTranslations } from "next-intl/server";
import { listMessages } from "@/lib/admin/data";
import { setMessageHandled } from "@/lib/admin/actions";
import { fmtDate } from "@/lib/admin/format";
import { formatJordanMobile } from "@/lib/orders/phone";
import { waLink } from "@/lib/whatsapp";

export const metadata = { title: "Messages" };

export default async function MessagesPage() {
  const [t, locale, messages] = await Promise.all([getTranslations("admin.messages"), getLocale(), listMessages()]);
  const open = messages.filter((m) => !m.handled);
  const handled = messages.filter((m) => m.handled);

  const List = ({ items }: { items: typeof messages }) => (
    <ul className="mt-4 divide-y divide-mist border-y border-mist">
      {items.map((m) => {
        const isPhone = m.contact.startsWith("+");
        const reply = isPhone
          ? waLink(t("replyText", { name: m.name }), m.contact.replace(/^\+/, ""))
          : `mailto:${m.contact}?subject=${encodeURIComponent("Humongous")}&body=${encodeURIComponent(t("replyText", { name: m.name }))}`;
        return (
          <li key={m.id} className="py-5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <p className="font-medium">
                <bdi>{m.name}</bdi>
              </p>
              <p className="text-meta text-stone">{fmtDate(m.createdAt, locale)}</p>
            </div>
            <p className="text-meta text-stone">
              <bdi dir="ltr">{isPhone ? formatJordanMobile(m.contact) : m.contact}</bdi>
            </p>
            <p className="mt-3 max-w-[65ch] whitespace-pre-wrap">
              <bdi>{m.message}</bdi>
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
              <a href={reply} className="btn btn-secondary min-h-11" target={isPhone ? "_blank" : undefined} rel="noopener">
                {isPhone ? t("replyWhatsApp") : t("replyEmail")}
              </a>
              <form action={setMessageHandled.bind(null, m.id, !m.handled)}>
                <button type="submit" className="link min-h-11">
                  {m.handled ? t("markOpen") : t("markHandled")}
                </button>
              </form>
            </div>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      <h1 className="text-h2 font-extralight">{t("title")}</h1>
      <p className="mt-2 max-w-[60ch] text-stone">{t("intro")}</p>
      {messages.length === 0 && <p className="mt-10 text-stone">{t("empty")}</p>}
      {open.length > 0 && (
        <section className="mt-10" aria-labelledby="open-title">
          <h2 id="open-title" className="flex items-baseline gap-3 text-h4 font-extralight">
            {t("open")} <span className="tabular text-lead text-stone">{open.length}</span>
          </h2>
          <List items={open} />
        </section>
      )}
      {handled.length > 0 && (
        <section className="mt-12" aria-labelledby="handled-title">
          <h2 id="handled-title" className="flex items-baseline gap-3 text-h4 font-extralight">
            {t("handled")} <span className="tabular text-lead text-stone">{handled.length}</span>
          </h2>
          <List items={handled} />
        </section>
      )}
    </>
  );
}
