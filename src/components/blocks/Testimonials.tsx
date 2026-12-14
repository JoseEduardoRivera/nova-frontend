import { asArray, asString, isRecord } from "@/lib/blocks";
import styles from "./blocks.module.css";

export interface TestimonialsProps {
  title?: string;
  items?: { quote?: string; author?: string; role?: string }[];
}

export function Testimonials({ title, items }: TestimonialsProps) {
  const list = asArray(items).filter(isRecord);
  return (
    <section className={styles.section} data-block="testimonials">
      {title && <h2>{asString(title)}</h2>}
      <ul className={styles.grid}>
        {list.map((item, i) => (
          <li key={i} className={styles.card}>
            <blockquote>“{asString(item.quote)}”</blockquote>
            <p className={styles.author}>
              {asString(item.author)}
              {typeof item.role === "string" && <span> · {item.role}</span>}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
