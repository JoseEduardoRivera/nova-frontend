import { fireEvent, render, screen } from "@testing-library/react";
import { isActivePath } from "@/lib/nav";
import { describe, expect, it, vi } from "vitest";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { parseSite } from "@/lib/site";
import site from "@/data/site.json";

const parsed = parseSite(site);

describe("Navbar", () => {
  it("renders the brand and the links from site.json", () => {
    render(<Navbar site={parsed} />);
    expect(screen.getByRole("navigation", { name: "Main" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: parsed.name })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Pricing" })).toHaveAttribute("href", "/?type=pricing");
  });

  it("toggles the mobile menu with correct aria-expanded and closes it on navigation", () => {
    render(<Navbar site={parsed} />);
    const toggle = screen.getByRole("button", { name: "Menu" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(screen.getByRole("button", { name: "Close" })).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(screen.getByRole("link", { name: "Features" }));
    expect(screen.getByRole("button", { name: "Menu" })).toHaveAttribute("aria-expanded", "false");
  });

  it("renders only the brand (no toggle) when there are no links", () => {
    render(<Navbar site={{ name: "Solo", nav: [] }} />);
    expect(screen.getByRole("link", { name: "Solo" })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("Footer", () => {
  it("renders text and links; external links open safely", () => {
    render(<Footer site={parsed} />);
    expect(screen.getByText(/rendered from JSON/)).toBeInTheDocument();
    const external = screen.getByRole("link", { name: "Next.js docs" });
    expect(external).toHaveAttribute("target", "_blank");
    expect(external).toHaveAttribute("rel", expect.stringContaining("noopener"));
    expect(screen.getByRole("link", { name: "Docs" })).toHaveAttribute("href", "/docs");
  });

  it("renders without links or text", () => {
    render(<Footer site={{ name: "S", footer: { links: [] } }} />);
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });
});

describe("parseSite", () => {
  it("falls back to an empty shell (and warns) when the config is invalid", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fallback = parseSite({ nav: "nope" });
    expect(fallback.nav).toEqual([]);
    expect(fallback.footer.links).toEqual([]);
    expect(warn).toHaveBeenCalled();
  });

  it("sanitises hrefs coming from the JSON", () => {
    const s = parseSite({ name: "S", nav: [{ label: "x", href: "javascript:alert(1)" }] });
    expect(s.nav[0]?.href).toBe("#");
  });
});

describe("isActivePath", () => {
  it.each([
    ["/", "/", true],
    ["/", "/docs", false],
    ["/docs", "/docs", true],
    ["/docs", "/docs/blocks", true],
    ["/docs", "/docsy", false],
    ["/sandbox", "/docs", false],
    ["/?type=pricing", "/", false],
    ["/docs#top", "/docs", false],
    ["https://nextjs.org/docs", "/docs", false],
    ["/docs", null, false],
  ])("%s on %s -> %s", (href, pathname, expected) => {
    expect(isActivePath(href, pathname)).toBe(expected);
  });
});

describe("site.json navigation", () => {
  it("links to the docs and the sandbox", () => {
    render(<Navbar site={parsed} />);
    expect(screen.getByRole("link", { name: "Docs" })).toHaveAttribute("href", "/docs");
    expect(screen.getByRole("link", { name: "Sandbox" })).toHaveAttribute("href", "/sandbox");
  });
});
