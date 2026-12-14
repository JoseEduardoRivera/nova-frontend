import Link from "next/link";
import { buildHref, toggleType } from "@/lib/filter";
import styles from "./FilterBar.module.css";

interface FilterBarProps {
  available: string[];
  selected: string[];
}

/** Server component: every chip is a plain link, so filtering works without client JavaScript. */
export function FilterBar({ available, selected }: FilterBarProps) {
  return (
    <nav className={styles.bar} aria-label="Filter blocks by type">
      <Link href="/" className={styles.chip} aria-current={selected.length === 0 ? "true" : undefined}>
        All
      </Link>
      {available.map((type) => {
        const active = selected.includes(type);
        return (
          <Link
            key={type}
            href={buildHref(toggleType(selected, type))}
            className={styles.chip}
            aria-current={active ? "true" : undefined}
          >
            {type}
          </Link>
        );
      })}
    </nav>
  );
}
