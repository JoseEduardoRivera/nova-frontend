import { describe, expect, it } from "vitest";
import { registry } from "@/components/registry";
import {
  addBlock,
  clearSaved,
  duplicateBlock,
  loadSaved,
  locate,
  MAX_BLOCKS,
  MAX_CHARS,
  moveBlock,
  parseEditorText,
  removeBlock,
  saveText,
  serialize,
  STORAGE_KEY,
  type StorageLike,
} from "@/lib/sandbox";
import { resolveBlocks } from "@/lib/resolveBlocks";

const types = (blocks: unknown[]) => blocks.map((b) => (b as { type: string }).type);
const ids = (blocks: unknown[]) => blocks.map((b) => (b as { id?: string }).id);

describe("parseEditorText", () => {
  it("accepts a JSON array", () => {
    expect(parseEditorText('[{"type":"hero"}]')).toEqual({ ok: true, blocks: [{ type: "hero" }] });
    expect(parseEditorText("[]")).toEqual({ ok: true, blocks: [] });
  });

  it("reports invalid JSON with a line and column", () => {
    const result = parseEditorText('[\n  { "type": "hero", }\n]');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/Invalid JSON at line 2/);
      expect(result.line).toBe(2);
      expect(result.column).toBeGreaterThan(1);
    }
  });

  it.each([
    ["empty", ""],
    ["whitespace", "   \n "],
    ["an object", '{"type":"hero"}'],
    ["a string", '"hero"'],
    ["a number", "42"],
    ["null", "null"],
  ])("rejects %s", (_label, text) => {
    expect(parseEditorText(text).ok).toBe(false);
  });

  it("enforces the size limits", () => {
    expect(parseEditorText("[" + '"x",'.repeat(MAX_CHARS) + '"x"]').ok).toBe(false);
    const many = JSON.stringify(Array.from({ length: MAX_BLOCKS + 1 }, () => ({ type: "hero" })));
    const result = parseEditorText(many);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/Too many blocks/);
    expect(parseEditorText(JSON.stringify(Array.from({ length: MAX_BLOCKS }, () => 1))).ok).toBe(true);
  });

  it("does not pollute prototypes when the JSON contains __proto__", () => {
    const result = parseEditorText('[{"__proto__": {"polluted": true}, "type": "hero"}]');
    expect(result.ok).toBe(true);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});

describe("locate", () => {
  it("returns 1-based line and column", () => {
    expect(locate("abc", 0)).toEqual({ line: 1, column: 1 });
    expect(locate("abc\ndef", 5)).toEqual({ line: 2, column: 2 });
    expect(locate("a\n\nb", 3)).toEqual({ line: 3, column: 1 });
  });
});

describe("addBlock", () => {
  it("appends a block built from the documented example, with a fresh id", () => {
    const out = addBlock([], "hero");
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ id: "hero-1", type: "hero", props: registry.hero!.meta.example });
  });

  it("never reuses an id when you add the same type repeatedly", () => {
    let blocks: unknown[] = [{ id: "hero-1", type: "hero", props: { title: "x" } }];
    for (let i = 0; i < 3; i++) blocks = addBlock(blocks, "hero");
    expect(ids(blocks)).toEqual(["hero-1", "hero-2", "hero-3", "hero-4"]);
  });

  it("gives every added block independent props (no shared references with the registry)", () => {
    const [a] = addBlock([], "carousel") as { props: { title: string } }[];
    a!.props.title = "changed";
    expect((registry.carousel!.meta.example as { title: string }).title).not.toBe("changed");
  });

  it("ignores unknown or prototype-key types", () => {
    const base = [{ type: "hero" }];
    for (const type of ["slider", "constructor", "__proto__", ""]) expect(addBlock(base, type)).toBe(base);
  });

  it("stops at the block limit", () => {
    const full = Array.from({ length: MAX_BLOCKS }, (_, i) => ({ id: `b${i}`, type: "hero" }));
    expect(addBlock(full, "hero")).toBe(full);
  });

  it("does not mutate its input", () => {
    const base = Object.freeze([Object.freeze({ type: "cta" })]) as unknown[];
    expect(() => addBlock(base, "hero")).not.toThrow();
  });
});

describe("every documented example is a valid block", () => {
  it.each(Object.keys(registry))("%s example passes its own schema and renders as known", (type) => {
    const [resolved] = resolveBlocks(addBlock([], type));
    expect(resolved).toMatchObject({ kind: "known", type });
  });
});

describe("duplicateBlock", () => {
  const base = [
    { id: "a", type: "hero", props: { title: "A" } },
    { id: "b", type: "cta", props: { title: "B" } },
  ];

  it("inserts a deep copy right after the original with a new id", () => {
    const out = duplicateBlock(base, 0) as typeof base;
    expect(out.map((b) => b.id)).toEqual(["a", "a-copy", "b"]);
    out[1]!.props.title = "changed";
    expect(base[0]!.props.title).toBe("A");
  });

  it("keeps ids unique when duplicating repeatedly", () => {
    let blocks: unknown[] = base;
    blocks = duplicateBlock(blocks, 0);
    blocks = duplicateBlock(blocks, 0);
    expect(ids(blocks)).toEqual(["a", "a-copy-2", "a-copy", "b"]);
  });

  it("copies blocks that have no id without inventing one", () => {
    expect(ids(duplicateBlock([{ type: "hero" }], 0))).toEqual([undefined, undefined]);
  });

  it.each([-1, 2, 1.5, NaN])("returns the same list for an invalid index (%s)", (index) => {
    expect(duplicateBlock(base, index)).toBe(base);
  });

  it("copies malformed entries too (they are the user's text, not ours to judge)", () => {
    expect(duplicateBlock([null, 3], 0)).toEqual([null, null, 3]);
  });
});

describe("moveBlock / removeBlock", () => {
  const list = [{ type: "a" }, { type: "b" }, { type: "c" }];

  it("moves up and down", () => {
    expect(types(moveBlock(list, 1, -1))).toEqual(["b", "a", "c"]);
    expect(types(moveBlock(list, 1, 1))).toEqual(["a", "c", "b"]);
  });

  it("does nothing at the edges or for bad indexes", () => {
    expect(moveBlock(list, 0, -1)).toBe(list);
    expect(moveBlock(list, 2, 1)).toBe(list);
    expect(moveBlock(list, 9, 1)).toBe(list);
  });

  it("removes by index without mutating", () => {
    expect(types(removeBlock(list, 1))).toEqual(["a", "c"]);
    expect(list).toHaveLength(3);
    expect(removeBlock(list, 5)).toBe(list);
    expect(removeBlock(list, -1)).toBe(list);
  });
});

describe("persistence helpers", () => {
  function fakeStorage(initial: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
    const data = { ...initial };
    return {
      data,
      getItem: (k) => data[k] ?? null,
      setItem: (k, v) => {
        data[k] = v;
      },
      removeItem: (k) => {
        delete data[k];
      },
    };
  }

  it("round-trips valid text", () => {
    const storage = fakeStorage();
    saveText(storage, serialize([{ type: "hero" }]));
    expect(loadSaved(storage)).toBe(serialize([{ type: "hero" }]));
    clearSaved(storage);
    expect(loadSaved(storage)).toBeNull();
  });

  it("ignores corrupt, non-array or oversized saved data", () => {
    expect(loadSaved(fakeStorage({ [STORAGE_KEY]: "{not json" }))).toBeNull();
    expect(loadSaved(fakeStorage({ [STORAGE_KEY]: '{"a":1}' }))).toBeNull();
    expect(loadSaved(fakeStorage({ [STORAGE_KEY]: "[" + "1,".repeat(MAX_CHARS) + "1]" }))).toBeNull();
  });

  it("survives storage that throws (blocked, quota exceeded) and a missing storage", () => {
    const broken: StorageLike = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("quota");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
    };
    expect(loadSaved(broken)).toBeNull();
    expect(() => saveText(broken, "[]")).not.toThrow();
    expect(() => clearSaved(broken)).not.toThrow();
    expect(loadSaved(null)).toBeNull();
    expect(() => saveText(null, "[]")).not.toThrow();
  });
});
