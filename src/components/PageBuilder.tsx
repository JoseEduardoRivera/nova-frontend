import type { ComponentType } from "react";
import { resolveBlocks } from "@/lib/resolveBlocks";
import { BlockBoundary } from "./BlockBoundary";
import { UnknownBlock } from "./blocks/UnknownBlock";
import { registry } from "./registry";

interface PageBuilderProps {
  /** Raw CMS payload. Typed `unknown` on purpose: it is validated here, not trusted. */
  blocks: unknown;
  /** Rendered for unsupported types / malformed entries. */
  fallback?: ComponentType<{ type?: string }>;
}

/**
 * Renders a CMS block list. Intentionally a *synchronous* component so it can be unit tested;
 * the async work (reading searchParams) lives in the page.
 *
 * Guarantees: never throws for bad input, unknown types, or a block that crashes while rendering.
 */
export function PageBuilder({ blocks, fallback: Fallback = UnknownBlock }: PageBuilderProps) {
  return (
    <>
      {resolveBlocks(blocks).map((block) => {
        if (block.kind === "unknown") {
          console.warn(`[PageBuilder] skipped block: ${block.reason} (${block.type ?? "no type"})`);
          return <Fallback key={block.key} type={block.type} />;
        }
        const Block = registry[block.type];
        return (
          <BlockBoundary key={block.key} type={block.type}>
            <Block {...block.props} />
          </BlockBoundary>
        );
      })}
    </>
  );
}
