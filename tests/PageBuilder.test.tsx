import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { PageBuilder } from "@/components/PageBuilder";
import { defineBlock, registry } from "@/components/registry";
import data from "@/data/data.json";

const hero = { id: "h", type: "hero", props: { title: "Hello world" } };
const pricing = {
  id: "p",
  type: "pricing",
  props: { title: "Plans", plans: [{ name: "Pro", price: "$29" }] },
};
const slider = { id: "s", type: "slider", props: { slides: [{ image: "/a.jpg" }] } };

/** Keep the console quiet and let tests assert on warnings. */
function silenceConsole() {
  return {
    warn: vi.spyOn(console, "warn").mockImplementation(() => {}),
    error: vi.spyOn(console, "error").mockImplementation(() => {}),
  };
}

describe("PageBuilder: known blocks", () => {
  it("renders every supported block from the real data.json, in order", () => {
    silenceConsole();
    const { container } = render(<PageBuilder blocks={data} />);
    const rendered = [...container.querySelectorAll("[data-block]")].map((el) =>
      el.getAttribute("data-block"),
    );
    expect(rendered).toEqual(["hero", "features", "carousel", "video", "pricing", "testimonials", "cta"]);
  });

  it("passes props through to the component", () => {
    render(<PageBuilder blocks={[hero]} />);
    expect(screen.getByRole("heading", { name: "Hello world" })).toBeInTheDocument();
  });
});

describe("PageBuilder: UNKNOWN component type (assignment requirement #3)", () => {
  it("does not crash when the JSON asks for a slider that has no component", () => {
    silenceConsole();
    expect(() => render(<PageBuilder blocks={[hero, slider, pricing]} />)).not.toThrow();
  });

  it("still renders the blocks before and after the unknown one, in order", () => {
    silenceConsole();
    const { container } = render(<PageBuilder blocks={[hero, slider, pricing]} />);
    expect(screen.getByRole("heading", { name: "Hello world" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Plans" })).toBeInTheDocument();

    const order = [...container.querySelectorAll("[data-block], [data-testid='unknown-block']")].map(
      (el) => el.getAttribute("data-block") ?? "unknown",
    );
    expect(order).toEqual(["hero", "unknown", "pricing"]);
  });

  it("shows a visible placeholder naming the unsupported type outside production", () => {
    silenceConsole();
    render(<PageBuilder blocks={[slider]} />);
    const note = screen.getByTestId("unknown-block");
    expect(note).toHaveTextContent("Unsupported block");
    expect(within(note).getByText("slider")).toBeInTheDocument();
  });

  it("logs a warning so developers can spot the missing component", () => {
    const { warn } = silenceConsole();
    render(<PageBuilder blocks={[slider]} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("slider"));
  });

  it("renders nothing for the unknown block in production, but the rest of the page survives", () => {
    silenceConsole();
    vi.stubEnv("NODE_ENV", "production");
    render(<PageBuilder blocks={[hero, slider]} />);
    expect(screen.queryByTestId("unknown-block")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Hello world" })).toBeInTheDocument();
  });

  it("handles several unknown types at once", () => {
    silenceConsole();
    render(
      <PageBuilder
        blocks={[{ type: "slider" }, hero, { type: "gallery" }, { type: "video-embed" }]}
      />,
    );
    expect(screen.getAllByTestId("unknown-block")).toHaveLength(3);
    expect(screen.getByRole("heading", { name: "Hello world" })).toBeInTheDocument();
  });

  it("uses a custom fallback component when one is provided", () => {
    silenceConsole();
    const Custom = ({ type }: { type?: string }) => <p>custom fallback for {type}</p>;
    render(<PageBuilder blocks={[slider]} fallback={Custom} />);
    expect(screen.getByText("custom fallback for slider")).toBeInTheDocument();
  });

  // The classic trap: registry[type] resolves inherited keys like "constructor" or "toString".
  it.each(["constructor", "toString", "__proto__", "hasOwnProperty", "valueOf"])(
    "treats the prototype key %j as an unknown type, not as a component",
    (type) => {
      silenceConsole();
      expect(() => render(<PageBuilder blocks={[{ type }]} />)).not.toThrow();
      expect(screen.getByTestId("unknown-block")).toBeInTheDocument();
    },
  );

  it("matches types case-sensitively (Hero is not hero)", () => {
    silenceConsole();
    render(<PageBuilder blocks={[{ type: "Hero", props: { title: "x" } }]} />);
    expect(screen.getByTestId("unknown-block")).toBeInTheDocument();
  });
});

describe("PageBuilder: malformed CMS payloads never crash", () => {
  it.each([
    ["null entry", null],
    ["undefined entry", undefined],
    ["number", 42],
    ["string", "hero"],
    ["nested array", [["hero"]]],
    ["empty object", {}],
    ["numeric type", { type: 123 }],
    ["null type", { type: null }],
    ["empty type", { type: "" }],
  ])("skips an invalid entry: %s", (_label, entry) => {
    silenceConsole();
    expect(() => render(<PageBuilder blocks={[hero, entry]} />)).not.toThrow();
    expect(screen.getByRole("heading", { name: "Hello world" })).toBeInTheDocument();
  });

  it.each([
    ["null", null],
    ["undefined", undefined],
    ["an object", { type: "hero" }],
    ["a string", "hero"],
    ["a number", 7],
  ])("renders nothing when the whole payload is %s", (_label, payload) => {
    silenceConsole();
    const { container } = render(<PageBuilder blocks={payload} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders nothing for an empty array", () => {
    const { container } = render(<PageBuilder blocks={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it.each([
    ["null props", { type: "features", props: null }],
    ["array props", { type: "features", props: [] }],
    ["list is not an array", { type: "pricing", props: { plans: "nope" } }],
    ["garbage list items", { type: "testimonials", props: { items: [null, 3, "x", {}] } }],
  ])("renders a known type whose lists are bad, without crashing: %s", (_label, block) => {
    silenceConsole();
    expect(() => render(<PageBuilder blocks={[block]} />)).not.toThrow();
    expect(screen.queryByTestId("unknown-block")).not.toBeInTheDocument();
  });
});

describe("PageBuilder: invalid props (Zod)", () => {
  it.each([
    ["required field missing (hero without title)", { type: "hero" }],
    ["required field missing (cta, array props)", { type: "cta", props: [] }],
    ["wrong scalar type (title is a number)", { type: "pricing", props: { title: 5 } }],
    ["title too long", { type: "hero", props: { title: "x".repeat(500) } }],
    ["carousel without any valid slide", { type: "carousel", props: { slides: [{}, null] } }],
  ])("skips the block, keeps the page alive: %s", (_label, block) => {
    const { warn } = silenceConsole();
    render(<PageBuilder blocks={[hero, block, pricing]} />);
    expect(screen.getByTestId("unknown-block")).toHaveTextContent("Invalid props for block");
    expect(screen.getByRole("heading", { name: "Hello world" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Plans" })).toBeInTheDocument();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("invalid-props"));
  });

  it("never prints the submitted values in the warning, only field names", () => {
    const { warn } = silenceConsole();
    render(<PageBuilder blocks={[{ type: "hero", props: { title: 12345 } }]} />);
    const logged = warn.mock.calls.map((c) => String(c[0])).join(" ");
    expect(logged).toContain("title");
    expect(logged).not.toContain("12345");
  });
});

describe("PageBuilder: isolation and safety", () => {
  it("a block that throws while rendering does not take down its siblings", () => {
    const { error } = silenceConsole();
    registry.exploding = defineBlock(
      z.object({}),
      () => {
        throw new Error("kaboom");
      },
      { label: "Exploding", summary: "test only", fields: [], example: {} },
    );
    try {
      render(<PageBuilder blocks={[hero, { type: "exploding" }, pricing]} />);
      expect(screen.getByRole("heading", { name: "Hello world" })).toBeInTheDocument();
      expect(screen.getByRole("heading", { name: "Plans" })).toBeInTheDocument();
      expect(error).toHaveBeenCalledWith(expect.stringContaining("exploding"), "kaboom");
    } finally {
      delete registry.exploding;
    }
  });

  it("does not emit duplicate-key warnings when the CMS repeats an id", () => {
    const { error } = silenceConsole();
    render(<PageBuilder blocks={[hero, hero, hero]} />);
    const keyWarnings = error.mock.calls.filter((c) => String(c[0]).includes("same key"));
    expect(keyWarnings).toHaveLength(0);
    expect(screen.getAllByRole("heading", { name: "Hello world" })).toHaveLength(3);
  });

  it("neutralises javascript: links coming from the CMS", () => {
    render(
      <PageBuilder
        blocks={[{ type: "hero", props: { title: "t", ctaLabel: "Click", ctaHref: "javascript:alert(1)" } }]}
      />,
    );
    expect(screen.getByRole("link", { name: "Click" })).toHaveAttribute("href", "#");
  });

  it("renders HTML in CMS text as plain text, never as markup", () => {
    const evil = '<img src=x onerror="alert(1)">';
    const { container } = render(<PageBuilder blocks={[{ type: "hero", props: { title: evil } }]} />);
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByRole("heading")).toHaveTextContent(evil);
  });
});
