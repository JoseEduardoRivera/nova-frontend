import type { VideoProps } from "@/lib/schemas";
import styles from "./video.module.css";

/**
 * Video inside a red-to-orange gradient card. `video` is already a validated source
 * (see lib/video.ts): an embed on an allow-listed provider, or a plain media file over https.
 * Server component: no client JavaScript.
 */
export function VideoBlock({ title, description, video, socials }: VideoProps) {
  return (
    <section className={styles.section} data-block="video">
      <div className={styles.card}>
        <h2>{title}</h2>
        {description && <p className={styles.description}>{description}</p>}

        <div className={styles.frame}>
          {video.kind === "embed" ? (
            <iframe
              src={video.src}
              title={title}
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              sandbox="allow-scripts allow-same-origin allow-presentation"
              allow="fullscreen; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <video src={video.src} controls preload="metadata" playsInline aria-label={title}>
              Your browser does not support embedded video.
            </video>
          )}
        </div>

        {socials.length > 0 && (
          <ul className={styles.socials} aria-label="Social media">
            {socials.map((social) => (
              <li key={social.platform + social.href}>
                <a href={social.href} target="_blank" rel="noopener noreferrer">
                  {social.label}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
