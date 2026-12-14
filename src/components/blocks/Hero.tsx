import type { HeroProps } from "@/lib/schemas";
import styles from "./blocks.module.css";

export function Hero({ eyebrow, title, subtitle, ctaLabel, ctaHref }: HeroProps) {
  return (
    <section className={styles.hero} data-block="hero">
      {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
      <h1>{title}</h1>
      {subtitle && <p className={styles.lead}>{subtitle}</p>}
      {ctaLabel && (
        <a className={styles.button} href={ctaHref ?? "#"}>
          {ctaLabel}
        </a>
      )}
    </section>
  );
}
