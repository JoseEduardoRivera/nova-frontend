import { asArray, asString, isRecord } from "@/lib/blocks";
import styles from "./blocks.module.css";

export interface FeaturesProps {
  title?: string;
  items?: { icon?: string; title?: string; description?: string }[];
}

export function Features({ title, items }: FeaturesProps) {
  const list = asArray(items).filter(isRecord);
  return (
    <section className={styles.section} data-block="features">
      {title && <h2>{asString(title)}</h2>}
      <ul className={styles.grid}>
        {list.map((item, i) => (
          <li key={i} className={styles.card}>
            {typeof item.icon === "string" && <span className={styles.icon}>{item.icon}</span>}
            <h3>{asString(item.title)}</h3>
            <p>{asString(item.description)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
