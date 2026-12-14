import type { ReactNode } from "react";
import { DocsNav, type DocsNavItem } from "@/components/docs/DocsNav";
import styles from "@/components/docs/docs.module.css";
import { registry } from "@/components/registry";

const items: DocsNavItem[] = [
  { label: "Getting started", href: "/docs" },
  {
    label: "Block reference",
    href: "/docs/blocks",
    children: Object.entries(registry).map(([type, def]) => ({ label: def.meta.label, href: `#${type}` })),
  },
  { label: "Errors & safety", href: "/docs/safety" },
  { label: "Open the sandbox", href: "/sandbox" },
];

export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <DocsNav items={items} />
      </aside>
      <main id="main" className={styles.article}>
        {children}
      </main>
    </div>
  );
}
