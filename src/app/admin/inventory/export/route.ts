import { getAdminEmail } from "@/lib/admin/auth";
import { getInventory } from "@/lib/admin/data";

const cell = (v: string | number) => {
  const s = String(v);
  // Quote, and neutralise spreadsheet formulas.
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

export async function GET() {
  if (!(await getAdminEmail())) return new Response("Not found", { status: 404 });
  const rows = [["SKU", "Product", "Colour", "Size", "Stock"]];
  for (const p of await getInventory()) {
    for (const c of p.colours) for (const s of p.sizes) {
      const v = c.variants[s];
      if (v) rows.push([v.sku, p.name, c.name, s, String(v.stock)]);
    }
  }
  const csv = "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
  const date = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="humongous-stock-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
