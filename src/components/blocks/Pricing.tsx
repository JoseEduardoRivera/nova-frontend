import type { PricingProps } from "@/lib/schemas";
import styles from "./blocks.module.css";

export function Pricing({ title, plans }: PricingProps) {
  return (
    <section className={styles.section} data-block="pricing">
      {title && <h2>{title}</h2>}
      <ul className={styles.grid}>
        {plans.map((plan, i) => (
          <li key={i} className={`${styles.card} ${plan.highlighted ? styles.highlight : ""}`}>
            <h3>{plan.name}</h3>
            <p className={styles.price}>
              {plan.price}
              {plan.period && <span>{plan.period}</span>}
            </p>
            <ul className={styles.list}>
              {plan.features.map((f, j) => (
                <li key={j}>{f}</li>
              ))}
            </ul>
            {plan.ctaLabel && (
              <a className={styles.button} href={plan.ctaHref ?? "#"}>
                {plan.ctaLabel}
              </a>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
