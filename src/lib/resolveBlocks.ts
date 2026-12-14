import { isBlockShape, isRecord, type CmsBlock } from "./blocks";
import { isKnownType, registry } from "@/components/registry";

export type SkipReason = "unsupported-type" | "invalid-entry" | "invalid-props";

export type ResolvedBlock =
  | { kind: "known"; key: string; type: string; props: Record<string, unknown> }
  | { kind: "unknown"; key: string; type?: string; reason: SkipReason; detail?: string };

/**
 * Pure classification step: turns whatever the CMS sent (`unknown`) into a list the renderer can
 * trust. Nothing here can throw, whatever the input is (null, a string, nested garbage...).
 *
 * Known blocks carry the *parsed* props (validated and sanitised by the block's Zod schema).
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

    const parsed = registry[block.type]!.schema.safeParse(isRecord(block.props) ? block.props : {});
    if (!parsed.success) {
      // Only field names are reported, never the submitted values.
      const fields = [...new Set(parsed.error.issues.map((i) => i.path.join(".") || "(props)"))];
      return { kind: "unknown", key, type: block.type, reason: "invalid-props", detail: fields.join(", ") };
    }
    return { kind: "known", key, type: block.type, props: parsed.data as Record<string, unknown> };
  });
}

export function describeSkip(block: Extract<ResolvedBlock, { kind: "unknown" }>): string {
  const name = block.type ?? "invalid entry";
  if (block.reason === "unsupported-type") return `${name} (no component)`;
  if (block.reason === "invalid-props") return `${name} (invalid props: ${block.detail})`;
  return name;
}
