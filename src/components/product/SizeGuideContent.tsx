"use client";

import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/i18n/routing";
import type { SizeGuide } from "@/lib/data/types";
import { useWaLink } from "@/components/SiteSettings";

/** Line art in the hippo's line style: a flat tank with the two measurements drawn on it. */
function HowToMeasure() {
  return (
    <svg viewBox="0 0 400 420" className="h-auto w-full max-w-[240px]" aria-hidden="true" focusable="false">
      <path
        d="M128 32h34q38 46 76 0h34c2 92 12 160 40 206l-8 150q-104 14-208 0l-8-150c28-46 38-114 40-206Z"
        fill="var(--mist)"
        stroke="#000"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M162 32q38 58 76 0" fill="none" stroke="#000" strokeWidth="3" />
      {/* chest: pit to pit */}
      <g stroke="var(--hippo)" strokeWidth="3" fill="none">
        <path d="M98 238h204" />
        <path d="M108 228l-10 10 10 10M292 228l10 10-10 10" />
      </g>
      <text x="200" y="226" textAnchor="middle" fontSize="20" fill="var(--hippo)">A</text>
      {/* length: shoulder to hem */}
      <g stroke="var(--hippo)" strokeWidth="3" fill="none">
        <path d="M150 32v360" />
        <path d="M140 42l10-10 10 10M140 382l10 10 10-10" />
      </g>
      <text x="166" y="300" fontSize="20" fill="var(--hippo)">B</text>
    </svg>
  );
}

/** The same line style for a fitted crop top: around the bust, around the hem, shoulder to hem. */
function HowToMeasureFitted() {
  return (
    <svg viewBox="0 0 400 340" className="h-auto w-full max-w-[240px]" aria-hidden="true" focusable="false">
      <path
        d="M132 28h32q36 84 72 0h32c0 62 10 104 38 142l-14 136q-92 12-184 0l-14-136c28-38 38-80 38-142Z"
        fill="var(--mist)"
        stroke="#000"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <g stroke="var(--hippo)" strokeWidth="3" fill="none">
        <path d="M96 176q104 26 208 0" />
        <path d="M108 292q92 14 184 0" />
        <path d="M148 28v276" />
        <path d="M138 38l10-10 10 10M138 294l10 10 10-10" />
      </g>
      <g fontSize="20" fill="var(--hippo)" textAnchor="middle">
        <text x="216" y="178">A</text>
        <text x="216" y="288">B</text>
        <text x="166" y="244">C</text>
      </g>
    </svg>
  );
}

export function SizeGuideContent({ guide, productName }: { guide: SizeGuide | null; productName: string }) {
  const t = useTranslations("sizeGuide");
  const waLink = useWaLink();
  const locale = useLocale() as Locale;
  const cell = (v: number | null | undefined) => (v == null ? <span className="text-stone">–</span> : v);
  // Show the shoulder column only once at least one value exists (owner hasn't supplied it yet).
  const fitted = guide?.rows.some((r) => r.bust != null) ?? false;
  const hasShoulder = guide?.rows.some((r) => r.shoulder != null) ?? false;

  return (
    <div>
      {guide ? (
        <>
          <p className="text-stone">{t(fitted ? "introAround" : "intro")}</p>
          <table className="tabular mt-6 w-full border-collapse text-start">
            <thead>
              <tr className="border-b-[1.5px] border-ink text-meta">
                <th scope="col" className="py-3 pe-3 text-start font-medium">{t("size")}</th>
                <th scope="col" className="py-3 pe-3 text-start font-medium"><span className="me-1.5 text-hippo">A</span>{t(fitted ? "bust" : "chest")}</th>
                {fitted && <th scope="col" className="py-3 pe-3 text-start font-medium"><span className="me-1.5 text-hippo">B</span>{t("bottom")}</th>}
                <th scope="col" className="py-3 pe-3 text-start font-medium"><span className="me-1.5 text-hippo">{fitted ? "C" : "B"}</span>{t("length")}</th>
                {hasShoulder && <th scope="col" className="py-3 text-start font-medium">{t("shoulder")}</th>}
              </tr>
            </thead>
            <tbody>
              {guide.rows.map((r) => (
                <tr key={r.size} className="even:bg-mist">
                  <th scope="row" className="py-3 ps-2 pe-3 text-start font-medium">{r.size}</th>
                  <td className="py-3 pe-3">{cell(fitted ? r.bust : r.chest)}</td>
                  {fitted && <td className="py-3 pe-3">{cell(r.bottom)}</td>}
                  <td className="py-3 pe-3">{cell(r.length)}</td>
                  {hasShoulder && <td className="py-3 pe-2">{cell(r.shoulder)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-6">{guide.fitNote[locale]}</p>
        </>
      ) : (
        <p>{t("noGuide")}</p>
      )}

      <h3 className="mt-10 text-h5">{t("howTo")}</h3>
      <div className="mt-4 flex flex-col gap-6">
        {fitted ? <HowToMeasureFitted /> : <HowToMeasure />}
        <ul className="space-y-3 text-stone">
          <li>{t(fitted ? "howBust" : "howChest")}</li>
          {fitted && <li>{t("howBottom")}</li>}
          <li>{t("howLength")}</li>
        </ul>
      </div>

      <a href={waLink(t("askMessage", { product: productName }))} className="link mt-10 inline-block py-2 font-medium" target="_blank" rel="noopener">
        {t("ask")}
      </a>
    </div>
  );
}
