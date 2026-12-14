import { describe, expect, it } from "vitest";
import { pageMeta } from "@/lib/seo";
import { breadcrumbLd } from "@/lib/jsonld";

describe("pageMeta", () => {
  it("sets canonical, hreflang pairs and x-default for the page", () => {
    const m = pageMeta({ locale: "ar", path: "/about", title: "من نحن" });
    expect(m.alternates).toEqual({
      canonical: "/ar/about",
      languages: { en: "/en/about", ar: "/ar/about", "x-default": "/en/about" },
    });
    expect(m.openGraph).toMatchObject({ locale: "ar_JO", alternateLocale: "en_JO", url: "/ar/about" });
  });
  it("names the site share image unless the page has its own", () => {
    const og = (o: object) => (pageMeta({ locale: "en", path: "/x", ...o }).openGraph as { images?: { url: string }[] }).images;
    expect(og({})?.[0]?.url).toBe("/en/opengraph-image");
    expect(og({ ownImage: true })).toBeUndefined();
  });
  it("marks private pages noindex", () => {
    expect(pageMeta({ locale: "en", path: "/bag", noindex: true }).robots).toEqual({ index: false, follow: true });
  });
});

describe("breadcrumbLd", () => {
  it("numbers items from 1 with absolute, localised URLs", () => {
    const ld = breadcrumbLd("en", [{ name: "Home", path: "" }, { name: "Shop", path: "/shop" }]);
    expect(ld.itemListElement.map((i) => [i.position, i.item])).toEqual([
      [1, expect.stringMatching(/\/en$/)],
      [2, expect.stringMatching(/\/en\/shop$/)],
    ]);
  });
});
