import { describe, expect, it } from "vitest";
import { formatJordanMobile, normaliseJordanMobile } from "@/lib/orders/phone";
import { orderInput } from "@/lib/orders/schema";

describe("Jordanian mobile numbers", () => {
  it.each([
    ["0791234567", "+962791234567"],
    ["079 123 4567", "+962791234567"],
    ["+962 78 123 4567", "+962781234567"],
    ["00962771234567", "+962771234567"],
    ["962791234567", "+962791234567"],
    ["791234567", "+962791234567"],
    ["٠٧٩١٢٣٤٥٦٧", "+962791234567"],
  ])("%s → %s", (input, out) => expect(normaliseJordanMobile(input)).toBe(out));

  it.each(["0761234567", "079123456", "07912345678", "0612345678", "+963791234567", "abc", ""])("rejects %s", (input) =>
    expect(normaliseJordanMobile(input)).toBeNull(),
  );

  it("formats for display", () => expect(formatJordanMobile("+962791234567")).toBe("079 123 4567"));
});

describe("checkout input", () => {
  const ok = {
    locale: "en", name: "Lina", phone: "0791234567", email: "", governorate: "Amman", area: "Khalda",
    address: "Street 1, building 2", notes: "", payment: "cod", cliqReference: "",
    lines: [{ variantId: "MT-BLACK-M", qty: 1 }],
  };
  it("accepts a valid order and normalises the phone", () => {
    const r = orderInput.parse(ok);
    expect(r.phone).toBe("+962791234567");
  });
  it("returns message keys per field", () => {
    const r = orderInput.safeParse({ ...ok, name: "L", phone: "123", governorate: "Paris", payment: "card" });
    expect(r.success).toBe(false);
    const keys = Object.fromEntries(r.error!.issues.map((i) => [i.path[0], i.message]));
    expect(keys).toMatchObject({ name: "name", phone: "phone", governorate: "governorate", payment: "payment" });
  });
  it("rejects an empty bag and silly quantities", () => {
    expect(orderInput.safeParse({ ...ok, lines: [] }).success).toBe(false);
    expect(orderInput.safeParse({ ...ok, lines: [{ variantId: "x", qty: 99 }] }).success).toBe(false);
  });
});
