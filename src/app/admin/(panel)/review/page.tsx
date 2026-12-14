import { getTranslations } from "next-intl/server";
import { listCopy } from "@/lib/admin/copy";
import { CopyReview } from "@/components/admin/CopyReview";

export const metadata = { title: "Wording review" };

export default async function ReviewPage() {
  const [t, rows] = await Promise.all([getTranslations("admin.review"), listCopy()]);
  return (
    <>
      <h1 className="text-h2 font-extralight">{t("title")}</h1>
      <p className="mt-2 max-w-[60ch] text-stone">{t("intro")}</p>
      <p className="mt-2 max-w-[60ch] text-meta text-stone">{t("placeholders")}</p>
      <CopyReview rows={rows} />
    </>
  );
}
