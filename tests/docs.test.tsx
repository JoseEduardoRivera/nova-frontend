import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import BlockReference from "@/app/docs/blocks/page";
import DocsHome from "@/app/docs/page";
import Safety from "@/app/docs/safety/page";
import { DocsNav } from "@/components/docs/DocsNav";
import { registry } from "@/components/registry";

vi.mock("next/navigation", () => ({ usePathname: () => "/docs/blocks" }));

describe("block documentation stays in sync with the schemas", () => {
  it.each(Object.entries(registry))("%s: documented props are exactly the schema's props", (type, def) => {
    const schemaKeys = Object.keys((def.schema as z.ZodObject).shape).sort();
    const documented = def.meta.fields.map((f) => f.name).sort();
    expect(documented).toEqual(schemaKeys);
  });

  it.each(Object.entries(registry))("%s: required fields in the docs reject a missing value in the schema", (_type, def) => {
    for (const field of def.meta.fields.filter((f) => f.required)) {
      const example = { ...(def.meta.example as Record<string, unknown>) };
      delete example[field.name];
      expect(def.schema.safeParse(example).success, field.name).toBe(false);
    }
  });
});

describe("/docs pages", () => {
  it("block reference has a section, a fields table and a live example for every registered block", () => {
    render(<BlockReference />);
    for (const [type, def] of Object.entries(registry)) {
      const section = document.getElementById(type)!;
      expect(section, type).not.toBeNull();
      expect(section.querySelector("h2")).toHaveTextContent(def.meta.label);
      expect(within(section).getAllByRole("table")[0]!.querySelectorAll("tbody tr")).toHaveLength(def.meta.fields.length);
      expect(section.textContent).toContain(`"type": "${type}"`);
    }
    expect(screen.queryByTestId("unknown-block")).not.toBeInTheDocument(); // every example renders
  });

  it("getting started lists every block type and links to the sandbox", () => {
    render(<DocsHome />);
    for (const type of Object.keys(registry)) {
      expect(screen.getByRole("link", { name: type })).toHaveAttribute("href", `/docs/blocks#${type}`);
    }
    expect(screen.getAllByRole("link", { name: "sandbox" })[0]).toHaveAttribute("href", "/sandbox");
  });

  it("safety page renders its headline sections", () => {
    render(<Safety />);
    expect(screen.getByRole("heading", { level: 1, name: /Errors/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Links" })).toBeInTheDocument();
  });

  it("sidebar marks the current page and expands its anchors", () => {
    render(
      <DocsNav
        items={[
          { label: "Getting started", href: "/docs" },
          { label: "Block reference", href: "/docs/blocks", children: [{ label: "Hero", href: "#hero" }] },
        ]}
      />,
    );
    expect(screen.getByRole("link", { name: "Block reference" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Getting started" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Hero" })).toHaveAttribute("href", "#hero");
  });
});
