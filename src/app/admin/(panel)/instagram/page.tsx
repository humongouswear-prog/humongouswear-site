import { getTranslations } from "next-intl/server";
import { InstagramManager } from "@/components/admin/ContentForms";
import { listInstagramAdmin } from "@/lib/admin/data";
import { instagramToken } from "@/lib/instagram";

export const metadata = { title: "Instagram posts" };

export default async function InstagramAdmin() {
  const [t, posts, token] = await Promise.all([getTranslations("admin.instagram"), listInstagramAdmin(), instagramToken()]);
  return (
    <>
      <h1 className="text-h2 font-extralight">{t("title")}</h1>
      {token && <p className="mt-4 max-w-[60ch] bg-mist px-4 py-3">{t("apiOn")}</p>}
      <p className="mt-2 mb-8 max-w-[60ch] text-stone">{t("hint")}</p>
      <InstagramManager posts={posts} />
    </>
  );
}
