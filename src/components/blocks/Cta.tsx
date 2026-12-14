import type { CtaProps } from "@/lib/schemas";
import styles from "./blocks.module.css";

export function Cta({ title, description, buttonLabel, href }: CtaProps) {
  return (
    <section className={`${styles.section} ${styles.cta}`} data-block="cta">
      <h2>{title}</h2>
      {description && <p>{description}</p>}
      {buttonLabel && (
        <a className={styles.button} href={href ?? "#"}>
          {buttonLabel}
        </a>
      )}
    </section>
  );
}
