import type { FeaturesProps } from "@/lib/schemas";
import styles from "./blocks.module.css";

export function Features({ title, items }: FeaturesProps) {
  return (
    <section className={styles.section} data-block="features">
      {title && <h2>{title}</h2>}
      <ul className={styles.grid}>
        {items.map((item, i) => (
          <li key={i} className={styles.card}>
            {item.icon && <span className={styles.icon}>{item.icon}</span>}
            <h3>{item.title}</h3>
            {item.description && <p>{item.description}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
