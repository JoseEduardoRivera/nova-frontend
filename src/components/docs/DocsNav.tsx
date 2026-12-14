"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./docs.module.css";

export interface DocsNavItem {
  label: string;
  href: string;
  /** Anchors inside the page, shown under the item when it is the current page. */
  children?: { label: string; href: string }[];
}

export function DocsNav({ items }: { items: DocsNavItem[] }) {
  const pathname = usePathname();
  return (
    <nav className={styles.nav} aria-label="Documentation">
      <ul>
        {items.map((item) => {
          const current = pathname === item.href;
          return (
            <li key={item.href}>
              <Link href={item.href} aria-current={current ? "page" : undefined}>
                {item.label}
              </Link>
              {current && item.children && item.children.length > 0 && (
                <ul className={styles.subnav}>
                  {item.children.map((child) => (
                    <li key={child.href}>
                      <a href={child.href}>{child.label}</a>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
