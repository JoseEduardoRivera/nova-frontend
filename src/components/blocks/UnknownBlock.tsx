import type { SkipReason } from "@/lib/resolveBlocks";
import styles from "./blocks.module.css";

/**
 * Fallback for block types without a component, blocks with invalid props and malformed entries.
 * Editors/developers see a dashed placeholder outside production; visitors see nothing.
 */
export function UnknownBlock({
  type,
  reason,
  forceVisible = false,
}: {
  type?: string;
  reason?: SkipReason;
  /** Show the placeholder even in production (the sandbox wants authors to see it). */
  forceVisible?: boolean;
}) {
  if (process.env.NODE_ENV === "production" && !forceVisible) return null;
  const label = reason === "invalid-props" ? "Invalid props for block" : "Unsupported block";
  return (
    <div className={styles.unknown} role="note" data-testid="unknown-block">
      {label}: <code>{type ?? "invalid entry"}</code>
    </div>
  );
}
