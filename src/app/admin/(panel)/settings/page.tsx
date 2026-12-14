import { getTranslations } from "next-intl/server";
import { SettingsForm } from "@/components/admin/ContentForms";
import { getSettings } from "@/lib/data/settings";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const [t, settings] = await Promise.all([getTranslations("admin.settings"), getSettings()]);
  return (
    <>
      <h1 className="mb-8 text-h2 font-extralight">{t("title")}</h1>
      <SettingsForm settings={settings} />
    </>
  );
}
