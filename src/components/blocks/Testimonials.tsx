import type { TestimonialsProps } from "@/lib/schemas";
import styles from "./blocks.module.css";

export function Testimonials({ title, items }: TestimonialsProps) {
  return (
    <section className={styles.section} data-block="testimonials">
      {title && <h2>{title}</h2>}
      <ul className={styles.grid}>
        {items.map((item, i) => (
          <li key={i} className={styles.card}>
            <blockquote>“{item.quote}”</blockquote>
            <p className={styles.author}>
              {item.author}
              {item.role && <span> · {item.role}</span>}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
