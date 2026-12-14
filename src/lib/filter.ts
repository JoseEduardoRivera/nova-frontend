import { isBlockShape } from "./blocks";

const MAX_TYPES = 10;
const MAX_LENGTH = 32;

/**
 * `?type=hero,pricing` and `?type=hero&type=pricing` both work. The URL is user input:
 * values are trimmed, lower-cased, de-duplicated and capped, nothing is ever evaluated.
 */
export function parseTypeParam(value: string | string[] | undefined): string[] {
  const raw = Array.isArray(value) ? value : value === undefined ? [] : [value];
  const types = raw
    .flatMap((v) => v.split(","))
    .map((v) => v.trim().toLowerCase())
    .filter((v) => v.length > 0 && v.length <= MAX_LENGTH);
  return [...new Set(types)].slice(0, MAX_TYPES);
}

/** No selected types means "show everything". Malformed entries are dropped when filtering. */
export function filterBlocks(blocks: unknown, types: string[]): unknown[] {
  if (!Array.isArray(blocks)) return [];
  if (types.length === 0) return blocks;
  return blocks.filter((b) => isBlockShape(b) && types.includes(b.type.toLowerCase()));
}

/** Unique block types present in the data, in first-seen order. */
export function listTypes(blocks: unknown): string[] {
  if (!Array.isArray(blocks)) return [];
  return [...new Set(blocks.filter(isBlockShape).map((b) => b.type))];
}

/** Next selection when a chip is clicked: add it if absent, remove it if present. */
export function toggleType(selected: string[], type: string): string[] {
  return selected.includes(type) ? selected.filter((t) => t !== type) : [...selected, type];
}

export function buildHref(types: string[]): string {
  if (types.length === 0) return "/";
  const params = new URLSearchParams();
  for (const t of types) params.append("type", t);
  return `/?${params.toString()}`;
}
