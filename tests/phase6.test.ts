import { describe, expect, it, vi } from "vitest";
import { parseContact } from "@/lib/contact/parse";

// instagram.ts reads the database only through getDb; these tests use the pure mapper.
vi.mock("@/lib/db", () => ({ getDb: async () => ({ query: async () => [] }) }));
const { mapMedia } = await import("@/lib/instagram");

describe("parseContact", () => {
  it("accepts a Jordanian mobile in any common format", () => {
    expect(parseContact("079 123 4567")).toEqual({ kind: "phone", value: "+962791234567" });
    expect(parseContact("٠٧٩١٢٣٤٥٦٧")).toEqual({ kind: "phone", value: "+962791234567" });
  });
  it("accepts an email and lowercases it", () => {
    expect(parseContact(" Lina@Example.com ")).toEqual({ kind: "email", value: "lina@example.com" });
  });
  it("rejects anything else", () => {
    expect(parseContact("hello")).toBeNull();
    expect(parseContact("12345")).toBeNull();
    expect(parseContact("a@b")).toBeNull();
  });
});

describe("mapMedia", () => {
  it("uses the cover for videos, the image otherwise, and skips items without one", () => {
    const posts = mapMedia([
      { id: "1", media_type: "IMAGE", media_url: "https://cdn/1.jpg", permalink: "https://instagram.com/p/1" },
      { id: "2", media_type: "VIDEO", media_url: "https://cdn/2.mp4", thumbnail_url: "https://cdn/2.jpg", permalink: "https://instagram.com/p/2", caption: "Leg day" },
      { id: "3", media_type: "VIDEO", media_url: "https://cdn/3.mp4", permalink: "https://instagram.com/p/3" },
      { id: "4", media_type: "CAROUSEL_ALBUM", media_url: "https://cdn/4.jpg", permalink: "https://instagram.com/p/4" },
    ]);
    expect(posts.map((p) => [p.id, p.imageUrl])).toEqual([
      ["1", "https://cdn/1.jpg"],
      ["2", "https://cdn/2.jpg"],
      ["4", "https://cdn/4.jpg"],
    ]);
    expect(posts[1]!.caption).toBe("Leg day");
  });
});
