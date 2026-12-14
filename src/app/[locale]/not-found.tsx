import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Hippo } from "@/components/brand/Hippo";

export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <section className="page-404 site pt-16 md:pt-28">
      {/* Fully submerged: only the ears clear the waterline. */}
      <div className="ms-[6%] h-[13px] w-[320px] max-w-[80%] overflow-hidden md:h-[20px] md:w-[480px]" aria-hidden="true">
        <Hippo variant="purple" className="block h-auto w-full" />
      </div>
      <hr className="waterline" />
      <div className="max-w-[40rem] pt-10 md:pt-14">
        <h1 className="text-h1">{t("title")}</h1>
        <p className="measure mt-6 text-lead text-stone">{t("body")}</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/shop" className="btn btn-primary">
            {t("cta")}
          </Link>
          <Link href="/" className="btn btn-secondary">
            {t("home")}
          </Link>
        </div>
      </div>
    </section>
  );
}
