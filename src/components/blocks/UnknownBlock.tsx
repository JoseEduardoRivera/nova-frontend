import styles from "./blocks.module.css";

/**
 * Fallback for block types without a component (or malformed entries).
 * Editors/developers see a dashed placeholder outside production; visitors see nothing.
 */
export function UnknownBlock({ type }: { type?: string }) {
  if (process.env.NODE_ENV === "production") return null;
  return (
    <div className={styles.unknown} role="note" data-testid="unknown-block">
      Unsupported block: <code>{type ?? "invalid entry"}</code>
    </div>
  );
}
