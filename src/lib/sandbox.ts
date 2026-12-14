import { isRecord } from "./blocks";
import { isKnownType, registry } from "@/components/registry";

/**
 * Pure logic behind /sandbox (no React, no DOM), so every rule can be unit tested.
 * Everything typed in the editor is untrusted input; the preview then runs it through the
 * same validation pipeline as the real page (resolveBlocks + Zod schemas).
 */

export const MAX_CHARS = 100_000;
export const MAX_BLOCKS = 50;
export const STORAGE_KEY = "page-renderer:sandbox:v1";

export type ParseResult =
  | { ok: true; blocks: unknown[] }
  | { ok: false; error: string; line?: number; column?: number };

/** 1-based line/column of a character offset. */
export function locate(text: string, position: number): { line: number; column: number } {
  const before = text.slice(0, Math.max(0, position));
  const line = before.split("\n").length;
  const column = position - (before.lastIndexOf("\n") + 1) + 1;
  return { line, column };
}

export function parseEditorText(text: string): ParseResult {
  if (text.length > MAX_CHARS) {
    return { ok: false, error: `Too large: ${text.length} characters (maximum is ${MAX_CHARS}).` };
  }
  if (text.trim() === "") {
    return { ok: false, error: "Empty. Type a JSON array of blocks, for example []." };
  }

  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid JSON";
    const match = /position (\d+)/.exec(message);
    if (match) {
      const { line, column } = locate(text, Number(match[1]));
      return { ok: false, error: `Invalid JSON at line ${line}, column ${column}.`, line, column };
    }
    return { ok: false, error: `Invalid JSON: ${message}` };
  }

  if (!Array.isArray(value)) {
    return { ok: false, error: 'The top level must be an array: [ { "type": "...", "props": { } } ].' };
  }
  if (value.length > MAX_BLOCKS) {
    return { ok: false, error: `Too many blocks: ${value.length} (maximum is ${MAX_BLOCKS}).` };
  }
  return { ok: true, blocks: value };
}

export function serialize(blocks: unknown[]): string {
  return JSON.stringify(blocks, null, 2);
}

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

function idsOf(blocks: unknown[]): Set<string> {
  const ids = new Set<string>();
  for (const b of blocks) if (isRecord(b) && typeof b.id === "string") ids.add(b.id);
  return ids;
}

/** `hero-1`, `hero-2`... the first free one. */
function freeId(base: string, taken: Set<string>): string {
  let n = 1;
  while (taken.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

/** Appends a new block of `type` using the example from its documentation. Unknown types are ignored. */
export function addBlock(blocks: unknown[], type: string): unknown[] {
  if (!isKnownType(type) || blocks.length >= MAX_BLOCKS) return blocks;
  const block = { id: freeId(type, idsOf(blocks)), type, props: clone(registry[type]!.meta.example) };
  return [...blocks, block];
}

/** Inserts a copy right after the original, with a fresh id when the original had one. */
export function duplicateBlock(blocks: unknown[], index: number): unknown[] {
  if (!Number.isInteger(index) || index < 0 || index >= blocks.length || blocks.length >= MAX_BLOCKS) return blocks;
  const copy = clone(blocks[index]);
  if (isRecord(copy) && typeof copy.id === "string") {
    const taken = idsOf(blocks);
    let candidate = `${copy.id}-copy`;
    for (let n = 2; taken.has(candidate); n++) candidate = `${copy.id}-copy-${n}`;
    copy.id = candidate;
  }
  return [...blocks.slice(0, index + 1), copy, ...blocks.slice(index + 1)];
}

export function moveBlock(blocks: unknown[], index: number, direction: -1 | 1): unknown[] {
  const target = index + direction;
  if (!Number.isInteger(index) || index < 0 || index >= blocks.length || target < 0 || target >= blocks.length) {
    return blocks;
  }
  const next = [...blocks];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export function removeBlock(blocks: unknown[], index: number): unknown[] {
  if (!Number.isInteger(index) || index < 0 || index >= blocks.length) return blocks;
  return blocks.filter((_, i) => i !== index);
}

/** Minimal slice of the Storage API, so tests can pass a fake. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Returns the saved editor text only if it is still valid; corrupt or oversized data is ignored. */
export function loadSaved(storage: StorageLike | null): string | null {
  if (!storage) return null;
  try {
    const text = storage.getItem(STORAGE_KEY);
    return text !== null && parseEditorText(text).ok ? text : null;
  } catch {
    return null; // storage blocked (private mode, disabled cookies...)
  }
}

export function saveText(storage: StorageLike | null, text: string): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, text);
  } catch {
    /* quota exceeded or blocked: the sandbox still works, it just will not persist */
  }
}

export function clearSaved(storage: StorageLike | null): void {
  try {
    storage?.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
