"use client";

import { useTranslations } from "next-intl";
import { Drawer } from "@/components/ui/Drawer";
import { BagContents } from "./BagContents";
import { useBag } from "./BagProvider";

export function BagDrawer() {
  const t = useTranslations();
  const { open, setOpen } = useBag();
  return (
    <Drawer open={open} onClose={() => setOpen(false)} label={t("bag.title")} closeLabel={t("nav.close")}>
      <div>
        <h2 className="text-h3 font-extralight">{t("bag.title")}</h2>
        <div className="mt-6">
          {/* Only fetch live stock while the drawer is open. */}
          <BagContents active={open} onNavigate={() => setOpen(false)} />
        </div>
      </div>
    </Drawer>
  );
}
