import { describe, expect, it } from "vitest";
import {
  carouselSchema,
  featuresSchema,
  heroSchema,
  lenientList,
  pricingSchema,
  siteSchema,
  testimonialsSchema,
} from "@/lib/schemas";
import { z } from "zod";

describe("heroSchema", () => {
  it("accepts a minimal hero and trims text", () => {
    const out = heroSchema.parse({ title: "  Hi  " });
    expect(out.title).toBe("Hi");
  });

  it("sanitises URLs at the boundary", () => {
    expect(heroSchema.parse({ title: "t", ctaHref: "javascript:alert(1)" }).ctaHref).toBe("#");
    expect(heroSchema.parse({ title: "t", ctaHref: "https://example.com" }).ctaHref).toBe("https://example.com");
    expect(heroSchema.parse({ title: "t", ctaHref: "//evil.example.com" }).ctaHref).toBe("#");
  });

  it("rejects missing, empty, non-string and oversized titles", () => {
    expect(heroSchema.safeParse({}).success).toBe(false);
    expect(heroSchema.safeParse({ title: "   " }).success).toBe(false);
    expect(heroSchema.safeParse({ title: 5 }).success).toBe(false);
    expect(heroSchema.safeParse({ title: "x".repeat(161) }).success).toBe(false);
  });

  it("strips fields it does not know (e.g. a smuggled className or style)", () => {
    const out = heroSchema.parse({ title: "t", className: "evil", style: "x" }) as Record<string, unknown>;
    expect(out).not.toHaveProperty("className");
    expect(out).not.toHaveProperty("style");
  });
});

describe("lenientList", () => {
  const list = lenientList(z.object({ n: z.number() }), 3);

  it("keeps valid items, drops invalid ones", () => {
    expect(list.parse([{ n: 1 }, null, { n: "x" }, { n: 2 }])).toEqual([{ n: 1 }, { n: 2 }]);
  });

  it("caps the size instead of failing", () => {
    expect(list.parse([{ n: 1 }, { n: 2 }, { n: 3 }, { n: 4 }, { n: 5 }])).toHaveLength(3);
  });

  it("does not scan unbounded input: only the first 100 entries are inspected", () => {
    const huge = [...Array.from({ length: 100 }, () => null), { n: 1 }];
    expect(list.parse(huge)).toEqual([]);
  });

  it.each([undefined, null, "nope", 7, {}])("returns [] when the value is not an array: %j", (v) => {
    expect(list.parse(v)).toEqual([]);
  });
});

describe("block list schemas", () => {
  it("features / testimonials / pricing survive a mix of good and bad items", () => {
    expect(featuresSchema.parse({ items: [{ title: "ok" }, { title: 3 }, null] }).items).toHaveLength(1);
    expect(testimonialsSchema.parse({ items: [{ quote: "q", author: "a" }, {}] }).items).toHaveLength(1);
    const plans = pricingSchema.parse({
      plans: [{ name: "Pro", price: "$1", features: ["a", 2, "b"] }, { name: "no price" }],
    }).plans;
    expect(plans).toHaveLength(1);
    expect(plans[0]?.features).toEqual(["a", "b"]);
  });
});

describe("carouselSchema", () => {
  it("needs at least one valid slide", () => {
    expect(carouselSchema.safeParse({ slides: [] }).success).toBe(false);
    expect(carouselSchema.safeParse({ slides: [{ description: "no title" }] }).success).toBe(false);
    expect(carouselSchema.safeParse({ slides: [{ title: "ok" }] }).success).toBe(true);
  });

  it("only accepts themes from the closed list, falling back to indigo", () => {
    const slide = (theme: unknown) => carouselSchema.parse({ slides: [{ title: "t", theme }] }).slides[0];
    expect(slide("rose")?.theme).toBe("rose");
    expect(slide("red; background:url(x)")?.theme).toBe("indigo");
    expect(slide(undefined)?.theme).toBe("indigo");
  });

  it("caps the number of slides", () => {
    const slides = Array.from({ length: 30 }, (_, i) => ({ title: `s${i}` }));
    expect(carouselSchema.parse({ slides }).slides).toHaveLength(8);
  });
});

describe("siteSchema", () => {
  it("parses nav and footer, sanitising hrefs", () => {
    const site = siteSchema.parse({
      name: "Site",
      nav: [{ label: "A", href: "/a" }, { label: "Bad", href: "javascript:alert(1)" }],
      footer: { text: "hi", links: [{ label: "L", href: "https://x.dev" }] },
    });
    expect(site.nav.map((n) => n.href)).toEqual(["/a", "#"]);
    expect(site.footer.links).toHaveLength(1);
  });

  it("defaults the footer and tolerates a missing nav", () => {
    const site = siteSchema.parse({ name: "Site" });
    expect(site.nav).toEqual([]);
    expect(site.footer.links).toEqual([]);
  });

  it("requires a name", () => {
    expect(siteSchema.safeParse({ nav: [] }).success).toBe(false);
  });
});
