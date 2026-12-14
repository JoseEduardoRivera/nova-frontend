import { asString, safeHref } from "@/lib/blocks";
import styles from "./blocks.module.css";

export interface HeroProps {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  ctaLabel?: string;
  ctaHref?: string;
}

export function Hero({ eyebrow, title, subtitle, ctaLabel, ctaHref }: HeroProps) {
  return (
    <section className={styles.hero} data-block="hero">
      {eyebrow && <p className={styles.eyebrow}>{asString(eyebrow)}</p>}
      <h1>{asString(title, "Untitled")}</h1>
      {subtitle && <p className={styles.lead}>{asString(subtitle)}</p>}
      {ctaLabel && (
        <a className={styles.button} href={safeHref(ctaHref)}>
          {asString(ctaLabel)}
        </a>
      )}
    </section>
  );
}
