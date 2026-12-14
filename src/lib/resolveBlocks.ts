import { isBlockShape, isRecord, type CmsBlock } from "./blocks";
import { isKnownType } from "@/components/registry";

export type ResolvedBlock =
  | { kind: "known"; key: string; type: string; props: Record<string, unknown> }
  | { kind: "unknown"; key: string; type?: string; reason: "unsupported-type" | "invalid-entry" };

/**
 * Pure classification step: turns whatever the CMS sent (`unknown`) into a list the renderer can
 * trust. Nothing here can throw, whatever the input is (null, a string, nested garbage...).
 */
export function resolveBlocks(input: unknown): ResolvedBlock[] {
  if (!Array.isArray(input)) return [];

  return input.map((raw: unknown, index): ResolvedBlock => {
    if (!isBlockShape(raw)) {
      return { kind: "unknown", key: `invalid-${index}`, reason: "invalid-entry" };
    }
    const block: CmsBlock = raw;
    // The index keeps keys unique even if the CMS repeats an id.
    const key = `${typeof block.id === "string" ? block.id : block.type}-${index}`;

    if (!isKnownType(block.type)) {
      return { kind: "unknown", key, type: block.type, reason: "unsupported-type" };
    }
    return { kind: "known", key, type: block.type, props: isRecord(block.props) ? block.props : {} };
  });
}
