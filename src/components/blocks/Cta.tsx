import { asString, safeHref } from "@/lib/blocks";
import styles from "./blocks.module.css";

export interface CtaProps {
  title?: string;
  description?: string;
  buttonLabel?: string;
  href?: string;
}

export function Cta({ title, description, buttonLabel, href }: CtaProps) {
  return (
    <section className={`${styles.section} ${styles.cta}`} data-block="cta">
      <h2>{asString(title, "Get started")}</h2>
      {description && <p>{asString(description)}</p>}
      {buttonLabel && (
        <a className={styles.button} href={safeHref(href)}>
          {asString(buttonLabel)}
        </a>
      )}
    </section>
  );
}
