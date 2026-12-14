import Link from "next/link";
import type { SiteConfig } from "@/lib/schemas";
import styles from "./Footer.module.css";

export function Footer({ site }: { site: Pick<SiteConfig, "name" | "footer"> }) {
  const { text, links } = site.footer;
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <p className={styles.brand}>{site.name}</p>
        {text && <p className={styles.text}>{text}</p>}
        {links.length > 0 && (
          <ul className={styles.links}>
            {links.map((link) => (
              <li key={`${link.label}-${link.href}`}>
                {/^https?:/.test(link.href) ? (
                  <a href={link.href} target="_blank" rel="noopener noreferrer">
                    {link.label}
                  </a>
                ) : (
                  <Link href={link.href}>{link.label}</Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </footer>
  );
}
