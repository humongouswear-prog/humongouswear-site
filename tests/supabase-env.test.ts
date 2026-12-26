import { describe, expect, it } from "vitest";
import { readSupabaseEnv } from "@/lib/supabase-env";

const URL_ = "https://abcdefgh.supabase.co";
const jwt = (role: string) => `x.${Buffer.from(JSON.stringify({ role })).toString("base64url")}.y`;

describe("Supabase settings", () => {
  it("accepts the older names with old or new keys", () => {
    for (const key of [jwt("anon"), "sb_publishable_abc"])
      expect(readSupabaseEnv({ NEXT_PUBLIC_SUPABASE_URL: URL_, NEXT_PUBLIC_SUPABASE_ANON_KEY: key, SUPABASE_SERVICE_ROLE_KEY: "sb_secret_x" })).toEqual({
        url: URL_, publicKey: key, secretKey: "sb_secret_x", problems: [],
      });
  });
  it("accepts the newer names", () => {
    for (const name of ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY", "SUPABASE_PUBLISHABLE_KEY"])
      expect(readSupabaseEnv({ SUPABASE_URL: URL_, [name]: "sb_publishable_abc", SUPABASE_SECRET_KEY: "sb_secret_x" })).toMatchObject({
        publicKey: "sb_publishable_abc", secretKey: "sb_secret_x", problems: [],
      });
  });
  it("tidies pasted values", () => {
    expect(readSupabaseEnv({ NEXT_PUBLIC_SUPABASE_URL: ' "abcdefgh.supabase.co/rest/v1/" ', NEXT_PUBLIC_SUPABASE_ANON_KEY: " sb_publishable_abc\n" })).toMatchObject({
      url: URL_, publicKey: "sb_publishable_abc", problems: [],
    });
  });
  it("ignores an empty older name when the newer one is set", () => {
    expect(readSupabaseEnv({ NEXT_PUBLIC_SUPABASE_URL: URL_, NEXT_PUBLIC_SUPABASE_ANON_KEY: "", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_abc" }).problems).toEqual([]);
  });
  it("says what is missing", () => {
    expect(readSupabaseEnv({}).problems).toEqual(["url", "publicKey"]);
    expect(readSupabaseEnv({ NEXT_PUBLIC_SUPABASE_URL: "not an address", NEXT_PUBLIC_SUPABASE_ANON_KEY: "sb_publishable_abc" }).problems).toEqual(["url"]);
  });
  it("refuses a secret key in the public setting", () => {
    for (const key of ["sb_secret_abc", jwt("service_role")]) {
      const r = readSupabaseEnv({ NEXT_PUBLIC_SUPABASE_URL: URL_, NEXT_PUBLIC_SUPABASE_ANON_KEY: key });
      expect(r.publicKey).toBe("");
      expect(r.problems).toEqual(["secretAsPublic"]);
    }
  });
});
