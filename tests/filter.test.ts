import { describe, expect, it } from "vitest";
import data from "@/data/data.json";
import { safeHref } from "@/lib/blocks";
import { buildHref, filterBlocks, listTypes, parseTypeParam, toggleType } from "@/lib/filter";
import { resolveBlocks } from "@/lib/resolveBlocks";

describe("parseTypeParam (searchParams)", () => {
  it("handles undefined, a single value, repeated keys and comma lists", () => {
    expect(parseTypeParam(undefined)).toEqual([]);
    expect(parseTypeParam("hero")).toEqual(["hero"]);
    expect(parseTypeParam(["hero", "pricing"])).toEqual(["hero", "pricing"]);
    expect(parseTypeParam("hero,pricing")).toEqual(["hero", "pricing"]);
  });

  it("trims, lower-cases and de-duplicates", () => {
    expect(parseTypeParam(" Hero , hero,PRICING ")).toEqual(["hero", "pricing"]);
  });

  it("drops empty and oversized values and caps the list (URL is untrusted input)", () => {
    expect(parseTypeParam(",, ,")).toEqual([]);
    expect(parseTypeParam("a".repeat(100))).toEqual([]);
    expect(parseTypeParam(Array.from({ length: 50 }, (_, i) => `t${i}`))).toHaveLength(10);
  });
});

describe("filterBlocks", () => {
  it("returns everything when no type is selected", () => {
    expect(filterBlocks(data, [])).toHaveLength(data.length);
  });

  it("keeps only the selected types, in the original order", () => {
    const out = filterBlocks(data, ["pricing", "hero"]) as { type: string }[];
    expect(out.map((b) => b.type)).toEqual(["hero", "pricing"]);
  });

  it("can select an unsupported type and the renderer still copes with it", () => {
    const out = filterBlocks(data, ["slider"]);
    expect(out).toHaveLength(1);
    expect(resolveBlocks(out)[0]).toMatchObject({ kind: "unknown", type: "slider" });
  });

  it("returns an empty list for a type that does not exist, or a non-array payload", () => {
    expect(filterBlocks(data, ["nope"])).toEqual([]);
    expect(filterBlocks(null, ["hero"])).toEqual([]);
  });

  it("ignores malformed entries when filtering", () => {
    expect(filterBlocks([null, 1, { type: "hero" }], ["hero"])).toEqual([{ type: "hero" }]);
  });
});

describe("filter helpers", () => {
  it("lists the unique types present in the data", () => {
    expect(listTypes(data)).toEqual(["hero", "features", "carousel", "video", "slider", "pricing", "testimonials", "cta"]);
  });

  it("toggles a type in and out of the selection", () => {
    expect(toggleType([], "hero")).toEqual(["hero"]);
    expect(toggleType(["hero", "cta"], "hero")).toEqual(["cta"]);
  });

  it("builds URLs and encodes values", () => {
    expect(buildHref([])).toBe("/");
    expect(buildHref(["hero", "pricing"])).toBe("/?type=hero&type=pricing");
    expect(buildHref(["a&b"])).toBe("/?type=a%26b");
  });
});

describe("safeHref", () => {
  it.each([
    ["https://example.com/x", "https://example.com/x"],
    ["http://example.com", "http://example.com"],
    ["mailto:a@b.com", "mailto:a@b.com"],
    ["/pricing", "/pricing"],
    ["#top", "#top"],
    ["javascript:alert(1)", "#"],
    [" JavaScript:alert(1)", "#"],
    ["data:text/html,<script>alert(1)</script>", "#"],
    ["//evil.example.com", "#"],
    ["", "#"],
    [undefined, "#"],
    [42, "#"],
  ])("safeHref(%j) -> %j", (input, expected) => {
    expect(safeHref(input)).toBe(expected);
  });
});
