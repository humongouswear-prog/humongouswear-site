import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { SECONDARY, LanguageToggle } from "@/components/admin/AdminNav";
import { signOut } from "@/lib/admin/actions";
import { requireAdmin } from "@/lib/admin/auth";

export default async function MorePage() {
  const email = await requireAdmin();
  const t = await getTranslations("admin.nav");
  return (
    <>
      <h1 className="text-h2 font-extralight">{t("more")}</h1>
      <ul className="mt-8 divide-y divide-mist border-y border-mist">
        {SECONDARY.map((s) => (
          <li key={s.href}>
            <Link href={s.href} className="flex min-h-14 items-center text-lead">
              {t(s.key)}
            </Link>
          </li>
        ))}
        <li>
          <a href="/en" target="_blank" rel="noopener" className="flex min-h-14 items-center text-lead">
            {t("viewSite")}
          </a>
        </li>
      </ul>
      <div className="mt-8 flex flex-col items-start gap-2 text-stone">
        <span className="text-meta">{email}</span>
        <LanguageToggle />
        <form action={signOut}>
          <button type="submit" className="link min-h-11">
            {t("signOut")}
          </button>
        </form>
      </div>
    </>
  );
}
