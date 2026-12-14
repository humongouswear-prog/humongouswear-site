/**
 * Runs the real Supabase migrations in PGlite (Postgres compiled to WASM) and exercises
 * place_order / cancel_order. PGlite has one connection, so concurrent calls are serialised:
 * this proves the "last unit" logic and rollback; the row-lock behaviour is Postgres's own.
 */
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";

const sql = (f: string) => readFileSync(`supabase/migrations/${f}`, "utf8");

// Supabase provides the auth schema; stub what the migrations reference.
const AUTH_STUB = `
  create schema if not exists auth;
  create or replace function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;
`;

let db: PGlite;

async function variantId(sku: string) {
  const r = await db.query<{ id: string }>("select id from variants where sku = $1", [sku]);
  return r.rows[0]!.id;
}
async function stock(sku: string) {
  const r = await db.query<{ stock: number }>("select stock from variants where sku = $1", [sku]);
  return r.rows[0]!.stock;
}
const order = (name: string, method = "cod") => ({
  payment_method: method,
  customer_name: name,
  phone: "+962791234567",
  governorate: "Amman",
  area: "Khalda",
  address: "Street 1, building 2",
  locale: "en",
});
async function place(name: string, items: { variant_id: string; qty: number }[], method = "cod") {
  const r = await db.query<{ place_order: { id: string; public_id: string; number: number } }>(
    "select place_order($1::jsonb, $2::jsonb)",
    [JSON.stringify(order(name, method)), JSON.stringify(items)],
  );
  return r.rows[0]!.place_order;
}

beforeEach(async () => {
  db = await PGlite.create({ extensions: { pgcrypto } });
  await db.exec(AUTH_STUB);
  await db.exec(sql("0001_schema.sql"));
  await db.exec(sql("0002_seed.sql"));
  await db.exec(sql("0003_orders.sql"));
  await db.exec(sql("0009_amman_delivery_fee.sql"));
});

describe("place_order (Postgres)", () => {
  it("creates an order, prices it from the catalogue and decrements stock", async () => {
    const id = await variantId("MT-BLACK-M");
    const res = await place("Lina", [{ variant_id: id, qty: 2 }]);
    expect(res.number).toBe(1001);
    const o = await db.query<{ subtotal: string; delivery_fee: string; total: string; payment_status: string }>(
      "select subtotal, delivery_fee, total, payment_status from orders where id = $1",
      [res.id],
    );
    // Amman pays its own delivery fee (2 JOD).
    expect(o.rows[0]).toMatchObject({ subtotal: "60.000", delivery_fee: "2.000", total: "62.000", payment_status: "unpaid" });
    expect(await stock("MT-BLACK-M")).toBe(1);
    const mv = await db.query("select delta, reason from inventory_movements");
    expect(mv.rows).toEqual([{ delta: -2, reason: "order" }]);
  });

  it("charges the other governorates the standard delivery fee", async () => {
    const r = await db.query<{ place_order: { id: string } }>("select place_order($1::jsonb, $2::jsonb)", [
      JSON.stringify({ ...order("Rami"), governorate: "Irbid" }),
      JSON.stringify([{ variant_id: await variantId("MT-BLACK-S"), qty: 1 }]),
    ]);
    const o = await db.query<{ delivery_fee: string; total: string }>("select delivery_fee, total from orders where id = $1", [r.rows[0]!.place_order.id]);
    expect(o.rows[0]).toMatchObject({ delivery_fee: "3.000", total: "33.000" });
  });

  it("CliQ orders start awaiting verification", async () => {
    const res = await place("Omar", [{ variant_id: await variantId("MT-SAGE-S"), qty: 1 }], "cliq");
    const o = await db.query<{ payment_status: string }>("select payment_status from orders where id = $1", [res.id]);
    expect(o.rows[0]!.payment_status).toBe("awaiting_verification");
  });

  it("two buyers, last unit: exactly one order succeeds and the other names the variant", async () => {
    const id = await variantId("MT-BLACK-L");
    await db.query("update variants set stock = 1 where id = $1", [id]);
    const results = await Promise.allSettled([
      place("Buyer A", [{ variant_id: id, qty: 1 }]),
      place("Buyer B", [{ variant_id: id, qty: 1 }]),
    ]);
    const ok = results.filter((r) => r.status === "fulfilled");
    const failed = results.filter((r): r is PromiseRejectedResult => r.status === "rejected");
    expect(ok).toHaveLength(1);
    expect(failed).toHaveLength(1);
    expect(String(failed[0]!.reason.message)).toContain("OUT_OF_STOCK:MT-BLACK-L");
    expect(await stock("MT-BLACK-L")).toBe(0);
    const count = await db.query<{ n: number }>("select count(*)::int as n from orders");
    expect(count.rows[0]!.n).toBe(1); // the failed order left nothing behind
  });

  it("a multi-line order rolls back entirely when one line is short", async () => {
    const a = await variantId("MT-SAGE-M");
    const b = await variantId("MT-SAGE-L");
    await expect(
      place("Rana", [
        { variant_id: a, qty: 1 },
        { variant_id: b, qty: 4 },
      ]),
    ).rejects.toThrow(/OUT_OF_STOCK:MT-SAGE-L/);
    expect(await stock("MT-SAGE-M")).toBe(3);
    expect(await stock("MT-SAGE-L")).toBe(3);
  });

  it("cancelling restores stock and logs a movement", async () => {
    const id = await variantId("MT-DARK-GRAY-S");
    const res = await place("Sami", [{ variant_id: id, qty: 3 }]);
    expect(await stock("MT-DARK-GRAY-S")).toBe(0);
    await db.query("select cancel_order($1, 'Customer changed mind')", [res.id]);
    expect(await stock("MT-DARK-GRAY-S")).toBe(3);
    const mv = await db.query<{ reason: string; delta: number }>(
      "select reason, delta from inventory_movements order by created_at, reason",
    );
    expect(mv.rows.map((r) => r.reason).sort()).toEqual(["cancel", "order"]);
    await expect(db.query("select cancel_order($1, null)", [res.id])).rejects.toThrow(/CANNOT_CANCEL/);
  });
});
