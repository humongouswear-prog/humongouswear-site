// Regenerates docs/ARABIC_REVIEW.md: every Arabic UI string beside its English source,
// for the owner to approve (brief §4, §13.8). Run: node scripts/arabic-review.mjs
import { readFileSync, writeFileSync } from "node:fs";

const en = JSON.parse(readFileSync("messages/en.json", "utf8"));
const ar = JSON.parse(readFileSync("messages/ar.json", "utf8"));
const flat = (o, p = "") =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === "object" ? flat(v, `${p}${k}.`) : [[`${p}${k}`, v]]));
const enMap = new Map(flat(en));
const rows = flat(ar).map(
  ([k, v]) => `| \`${k}\` | ${String(enMap.get(k) ?? "—").replaceAll("|", "\\|")} | ${String(v).replaceAll("|", "\\|")} | ☐ |`,
);
writeFileSync(
  "docs/ARABIC_REVIEW.md",
  `# Arabic copy for owner approval

Every Arabic string on the site, for reference. **To approve lines, use Admin → More → Wording review**: tick
Approve on each line or write your preferred wording, and it is saved. This file is a read-only snapshot.
Generated from \`messages/ar.json\`; regenerate with \`node scripts/arabic-review.mjs\`.

| Key | English | Arabic | OK |
|---|---|---|---|
${rows.join("\n")}
`,
);
console.log(`${rows.length} strings`);
