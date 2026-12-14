import "server-only";
import en from "../../../messages/en.json";
import ar from "../../../messages/ar.json";
import { getDb } from "@/lib/db";

/** One reviewable string: the Arabic as the site shows it, beside its English source. */
export type CopyRow = {
  key: string;
  section: string;
  en: string;
  ar: string;
  status: "todo" | "approved" | "changed";
  note: string;
};

type Tree = { [k: string]: string | Tree } | Tree[];
// Nested objects and lists (like a legal page's sections) all become dotted keys: legal.terms.sections.2.body.0
const flat = (o: Tree | string, p = ""): [string, string][] =>
  typeof o === "string"
    ? [[p.slice(0, -1), o]]
    : Object.entries(o).flatMap(([k, v]) => flat(v as Tree | string, `${p}${k}.`));

const AR = new Map(flat(ar as unknown as Tree));
const EN = new Map(flat(en as unknown as Tree));

export const arabicText = (key: string) => AR.get(key);

export async function listCopy(): Promise<CopyRow[]> {
  const db = await getDb();
  const saved = new Map(
    (await db.query<{ key: string; ar_text: string; approved: boolean; note: string }>("select key, ar_text, approved, note from copy_reviews")).map(
      (r) => [r.key, r],
    ),
  );
  return [...AR].map(([key, text]) => {
    const r = saved.get(key);
    const status: CopyRow["status"] = !r?.approved ? "todo" : r.ar_text === text ? "approved" : "changed";
    const section = key.split(".")[0]!;
    return { key, section, en: EN.get(key) ?? "", ar: text, status, note: r?.note ?? "" };
  });
}
