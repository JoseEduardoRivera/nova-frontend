import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SandboxEditor } from "@/components/sandbox/SandboxEditor";
import { MAX_BLOCKS, STORAGE_KEY, serialize } from "@/lib/sandbox";

const defaults = [
  { id: "a", type: "hero", props: { title: "Alpha" } },
  { id: "b", type: "cta", props: { title: "Beta" } },
];

const setup = (blocks: unknown[] = defaults) => render(<SandboxEditor defaultBlocks={blocks} debounceMs={0} />);

const textarea = () => screen.getByLabelText("Page JSON") as HTMLTextAreaElement;
const preview = () => within(screen.getByTestId("sandbox-preview"));
const outline = () => within(screen.getByRole("list", { name: "Blocks outline" }));
const type = (value: string) => fireEvent.change(textarea(), { target: { value } });
const rowTypes = () => outline().getAllByRole("listitem").map((li) => li.querySelector("code")!.textContent);

describe("SandboxEditor: editing JSON", () => {
  it("starts from the page data: JSON in the editor, blocks in the preview and the outline", () => {
    setup();
    expect(JSON.parse(textarea().value)).toEqual(defaults);
    expect(preview().getByRole("heading", { name: "Alpha" })).toBeInTheDocument();
    expect(rowTypes()).toEqual(["hero", "cta"]);
  });

  it("updates the preview when the JSON changes", async () => {
    setup();
    type(serialize([{ type: "hero", props: { title: "Changed" } }]));
    expect(await preview().findByRole("heading", { name: "Changed" })).toBeInTheDocument();
    expect(preview().queryByRole("heading", { name: "Alpha" })).not.toBeInTheDocument();
  });

  it("on invalid JSON: shows line/column, flags the field and keeps the last valid preview", async () => {
    setup();
    type('[\n  { "type": "hero", }\n]');
    expect(await screen.findByText(/Invalid JSON at line 2/)).toBeInTheDocument();
    expect(textarea()).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText(/last valid version/)).toBeInTheDocument();
    expect(preview().getByRole("heading", { name: "Alpha" })).toBeInTheDocument();
  });

  it("disables the structure controls while the JSON is invalid, and re-enables them when fixed", async () => {
    setup();
    type("[");
    await screen.findByText(/Invalid JSON/);
    expect(screen.getByRole("button", { name: "Add block" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Format" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Download" })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Remove block 1/ })).toBeDisabled();
    expect(screen.getByText("Fix the JSON to use these controls.")).toBeInTheDocument();

    type("[]");
    await waitFor(() => expect(screen.getByRole("button", { name: "Add block" })).toBeEnabled());
  });

  it("rejects a top level that is not an array without crashing", async () => {
    setup();
    type('{"type":"hero"}');
    expect(await screen.findByText(/top level must be an array/)).toBeInTheDocument();
    expect(preview().getByRole("heading", { name: "Alpha" })).toBeInTheDocument();
  });

  it("Format pretty-prints minified JSON", async () => {
    setup();
    type('[{"type":"cta","props":{"title":"Compact"}}]');
    await preview().findByRole("heading", { name: "Compact" });
    fireEvent.click(screen.getByRole("button", { name: "Format" }));
    expect(textarea().value).toBe(serialize([{ type: "cta", props: { title: "Compact" } }]));
  });
});

describe("SandboxEditor: diagnostics (the 'unknown type' story)", () => {
  it("shows a visible placeholder and an outline warning for an unsupported type, and keeps the rest", async () => {
    setup();
    type(serialize([{ type: "hero", props: { title: "Alpha" } }, { type: "slider", props: {} }]));
    await screen.findByText(/1 skipped/);
    expect(preview().getByRole("heading", { name: "Alpha" })).toBeInTheDocument();
    expect(preview().getByTestId("unknown-block")).toHaveTextContent("slider");
    expect(outline().getByText("No component for this type")).toBeInTheDocument();
  });

  it("names the invalid field of a block with bad props", async () => {
    setup();
    type(serialize([{ type: "hero", props: { title: 5 } }]));
    expect(await outline().findByText("Invalid props: title")).toBeInTheDocument();
    expect(await preview().findByTestId("unknown-block")).toHaveTextContent("Invalid props for block");
  });

  it("flags entries that are not blocks", async () => {
    setup();
    type('[null, 3, {"type": 7}]');
    await screen.findByText(/3 skipped/);
    expect(outline().getAllByText("Not a block")).toHaveLength(3);
  });

  it("an unsafe video URL never produces an iframe", async () => {
    setup();
    type(serialize([{ type: "video", props: { title: "t", video: "javascript:alert(1)" } }]));
    await outline().findByText(/Invalid props: video/);
    expect(preview().queryByTitle("t")).not.toBeInTheDocument();
    expect(screen.getByTestId("sandbox-preview").querySelector("iframe")).toBeNull();
  });
});

describe("SandboxEditor: add, duplicate, move, remove", () => {
  it("adds a block of the chosen type from its documented example", () => {
    setup();
    fireEvent.change(screen.getByLabelText("Block type"), { target: { value: "carousel" } });
    fireEvent.click(screen.getByRole("button", { name: "Add block" }));
    expect(rowTypes()).toEqual(["hero", "cta", "carousel"]);
    expect(JSON.parse(textarea().value).at(-1)).toMatchObject({ id: "carousel-1", type: "carousel" });
    expect(preview().getByRole("region", { name: "Three steps" })).toBeInTheDocument();
  });

  it("adding the same type several times gives unique ids", () => {
    setup([]);
    const add = screen.getByRole("button", { name: "Add block" });
    fireEvent.click(add);
    fireEvent.click(add);
    fireEvent.click(add);
    const ids = JSON.parse(textarea().value).map((b: { id: string }) => b.id);
    expect(ids).toEqual(["hero-1", "hero-2", "hero-3"]);
  });

  it("duplicates a block right after the original", () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: "Duplicate block 1 (hero)" }));
    expect(rowTypes()).toEqual(["hero", "hero", "cta"]);
    expect(JSON.parse(textarea().value).map((b: { id: string }) => b.id)).toEqual(["a", "a-copy", "b"]);
    expect(preview().getAllByRole("heading", { name: "Alpha" })).toHaveLength(2);
  });

  it("moves blocks up and down, and the edges are disabled", () => {
    setup();
    expect(screen.getByRole("button", { name: "Move block 1 (hero) up" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Move block 2 (cta) down" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Move block 1 (hero) down" }));
    expect(rowTypes()).toEqual(["cta", "hero"]);
    fireEvent.click(screen.getByRole("button", { name: "Move block 2 (hero) up" }));
    expect(rowTypes()).toEqual(["hero", "cta"]);
  });

  it("removes a block and shows the empty state when none are left", () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: "Remove block 1 (hero)" }));
    expect(rowTypes()).toEqual(["cta"]);
    fireEvent.click(screen.getByRole("button", { name: "Remove block 1 (cta)" }));
    expect(screen.getByText(/No blocks yet/)).toBeInTheDocument();
    expect(JSON.parse(textarea().value)).toEqual([]);
  });

  it("stops adding at the block limit", () => {
    setup(Array.from({ length: MAX_BLOCKS }, (_, i) => ({ id: `b${i}`, type: "cta", props: { title: "x" } })));
    expect(screen.getByRole("button", { name: "Add block" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Duplicate block 1 (cta)" })).toBeDisabled();
  });

  it("applies structure changes to what you just typed, even before the preview catches up", () => {
    render(<SandboxEditor defaultBlocks={defaults} debounceMs={10_000} />);
    type(serialize([{ type: "cta", props: { title: "Typed" } }]));
    fireEvent.click(screen.getByRole("button", { name: "Duplicate block 1 (cta)" }));
    expect(JSON.parse(textarea().value)).toHaveLength(2);
    expect(preview().getAllByRole("heading", { name: "Typed" })).toHaveLength(2);
  });
});

describe("SandboxEditor: reset and persistence", () => {
  it("Reset needs a second click and then restores the page data", () => {
    setup();
    type("[]");
    const reset = screen.getByRole("button", { name: "Reset" });
    fireEvent.click(reset);
    expect(textarea().value).toBe("[]"); // first click only asks for confirmation
    fireEvent.click(screen.getByRole("button", { name: "Click again to reset" }));
    expect(JSON.parse(textarea().value)).toEqual(defaults);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("saves valid drafts and restores them on the next visit", async () => {
    const first = setup();
    fireEvent.click(screen.getByRole("button", { name: "Remove block 1 (hero)" }));
    await waitFor(() => expect(window.localStorage.getItem(STORAGE_KEY)).not.toBeNull());
    first.unmount();

    setup();
    await waitFor(() => expect(rowTypes()).toEqual(["cta"]));
    expect(screen.getByText("Restored your saved draft.")).toBeInTheDocument();
  });

  it("never saves invalid JSON", async () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: "Remove block 1 (hero)" }));
    const saved = window.localStorage.getItem(STORAGE_KEY);
    type("[ not json");
    await screen.findByText(/Invalid JSON/);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe(saved);
  });

  it("ignores a corrupt saved draft and starts from the defaults", async () => {
    window.localStorage.setItem(STORAGE_KEY, "{definitely not valid");
    setup();
    await waitFor(() => expect(rowTypes()).toEqual(["hero", "cta"]));
    expect(screen.queryByText("Restored your saved draft.")).not.toBeInTheDocument();
  });
});

describe("SandboxEditor: upload", () => {
  const upload = (file: File) => fireEvent.change(screen.getByLabelText("Upload"), { target: { files: [file] } });

  it("loads a valid .json file", async () => {
    setup();
    upload(new File([serialize([{ type: "cta", props: { title: "From file" } }])], "mine.json", { type: "application/json" }));
    expect(await screen.findByText("Loaded mine.json.")).toBeInTheDocument();
    expect(await preview().findByRole("heading", { name: "From file" })).toBeInTheDocument();
  });

  it("rejects an invalid file and leaves the editor untouched", async () => {
    setup();
    const before = textarea().value;
    upload(new File(["{nope"], "bad.json", { type: "application/json" }));
    expect(await screen.findByText(/Could not load bad.json/)).toBeInTheDocument();
    expect(textarea().value).toBe(before);
  });

  it("rejects an oversized file without reading it", async () => {
    setup();
    const huge = new File(["x"], "huge.json");
    Object.defineProperty(huge, "size", { value: 10_000_000 });
    upload(huge);
    expect(await screen.findByText(/too large/)).toBeInTheDocument();
  });
});

