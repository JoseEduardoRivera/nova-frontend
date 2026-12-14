import styles from "./docs.module.css";

/** Plain, escaped code block (React escapes the text; nothing is injected as HTML). */
export function CodeBlock({ code, label }: { code: string; label?: string }) {
  return (
    <figure className={styles.code}>
      {label && <figcaption>{label}</figcaption>}
      <pre tabIndex={0}>
        <code>{code}</code>
      </pre>
    </figure>
  );
}

/** Renders `backtick` segments as <code>, everything else as text. */
export function Inline({ text }: { text: string }) {
  return (
    <>
      {text.split("`").map((part, i) => (i % 2 === 1 ? <code key={i}>{part}</code> : <span key={i}>{part}</span>))}
    </>
  );
}
