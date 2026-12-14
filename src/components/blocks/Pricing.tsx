import { asArray, asString, isRecord, safeHref } from "@/lib/blocks";
import styles from "./blocks.module.css";

export interface PricingProps {
  title?: string;
  plans?: {
    name?: string;
    price?: string;
    period?: string;
    highlighted?: boolean;
    features?: string[];
    ctaLabel?: string;
    ctaHref?: string;
  }[];
}

export function Pricing({ title, plans }: PricingProps) {
  const list = asArray(plans).filter(isRecord);
  return (
    <section className={styles.section} data-block="pricing">
      {title && <h2>{asString(title)}</h2>}
      <ul className={styles.grid}>
        {list.map((plan, i) => (
          <li
            key={i}
            className={`${styles.card} ${plan.highlighted === true ? styles.highlight : ""}`}
          >
            <h3>{asString(plan.name)}</h3>
            <p className={styles.price}>
              {asString(plan.price)}
              <span>{asString(plan.period)}</span>
            </p>
            <ul className={styles.list}>
              {asArray(plan.features).map((f, j) => (
                <li key={j}>{asString(f)}</li>
              ))}
            </ul>
            {typeof plan.ctaLabel === "string" && (
              <a className={styles.button} href={safeHref(plan.ctaHref)}>
                {plan.ctaLabel}
              </a>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
