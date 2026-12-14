"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { isActivePath } from "@/lib/nav";
import type { SiteConfig } from "@/lib/schemas";
import styles from "./Navbar.module.css";

/**
 * Responsive navbar driven by site.json. A client component only because of the mobile
 * menu toggle; links are plain <Link>s, so navigation itself needs no extra JavaScript.
 */
export function Navbar({ site }: { site: Pick<SiteConfig, "name" | "nav"> }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname(); // null outside the App Router (e.g. unit tests)

  return (
    <header className={styles.header}>
      <nav className={styles.nav} aria-label="Main">
        <Link href="/" className={styles.brand}>
          {site.name}
        </Link>

        {site.nav.length > 0 && (
          <>
            <button
              type="button"
              className={styles.toggle}
              aria-expanded={open}
              aria-controls="main-menu"
              onClick={() => setOpen((v) => !v)}
            >
              {open ? "Close" : "Menu"}
            </button>
            <ul id="main-menu" className={`${styles.menu} ${open ? styles.open : ""}`}>
              {site.nav.map((item) => (
                <li key={`${item.label}-${item.href}`}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={isActivePath(item.href, pathname) ? "page" : undefined}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </nav>
    </header>
  );
}
