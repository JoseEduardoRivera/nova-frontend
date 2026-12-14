import type { ComponentType } from "react";
import { describeSkip, resolveBlocks, type SkipReason } from "@/lib/resolveBlocks";
import { BlockBoundary } from "./BlockBoundary";
import { UnknownBlock } from "./blocks/UnknownBlock";
import { registry } from "./registry";

interface PageBuilderProps {
  /** Raw CMS payload. Typed `unknown` on purpose: it is validated here, not trusted. */
  blocks: unknown;
  /** Rendered for unsupported types, invalid props and malformed entries. */
  fallback?: ComponentType<{ type?: string; reason?: SkipReason }>;
  /** Do not log skipped blocks (used by the sandbox, which re-renders on every edit). */
  silent?: boolean;
}

/**
 * Renders a CMS block list. Intentionally a *synchronous* component so it can be unit tested;
 * the async work (reading searchParams) lives in the page.
 *
 * Guarantees: never throws for bad input, unknown types, invalid props, or a block that
 * crashes while rendering.
 */
export function PageBuilder({ blocks, fallback: Fallback = UnknownBlock, silent = false }: PageBuilderProps) {
  return (
    <>
      {resolveBlocks(blocks).map((block) => {
        if (block.kind === "unknown") {
          if (!silent) console.warn(`[PageBuilder] skipped block: ${block.reason} - ${describeSkip(block)}`);
          return <Fallback key={block.key} type={block.type} reason={block.reason} />;
        }
        const Block = registry[block.type]!.component;
        return (
          <BlockBoundary key={block.key} type={block.type}>
            <Block {...block.props} />
          </BlockBoundary>
        );
      })}
    </>
  );
}
