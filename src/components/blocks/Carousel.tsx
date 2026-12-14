"use client";

import { useState, type KeyboardEvent } from "react";
import type { CarouselProps } from "@/lib/schemas";
import styles from "./carousel.module.css";

/**
 * Accessible carousel (WAI-ARIA "carousel" pattern): labelled region, one visible slide at a time,
 * prev/next buttons, dot navigation, arrow/Home/End keys and a polite live region.
 * No autoplay on purpose: moving content is an accessibility problem and nobody asked for it.
 * The first slide is server-rendered; the others are in the DOM but `hidden`.
 */
export function Carousel({ title, slides }: CarouselProps) {
  const [index, setIndex] = useState(0);
  const count = slides.length;
  const go = (next: number) => setIndex(((next % count) + count) % count);

  function onKeyDown(event: KeyboardEvent) {
    if (count < 2) return;
    const keys: Record<string, () => void> = {
      ArrowRight: () => go(index + 1),
      ArrowLeft: () => go(index - 1),
      Home: () => go(0),
      End: () => go(count - 1),
    };
    const action = keys[event.key];
    if (action) {
      event.preventDefault();
      action();
    }
  }

  return (
    <section
      className={styles.section}
      data-block="carousel"
      aria-roledescription="carousel"
      aria-label={title ?? "Carousel"}
      onKeyDown={onKeyDown}
    >
      {title && <h2>{title}</h2>}

      <div className={styles.viewport}>
        {slides.map((slide, i) => (
          <div
            key={i}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            hidden={i !== index}
            className={`${styles.slide} ${styles[slide.theme]}`}
          >
            {slide.eyebrow && <p className={styles.eyebrow}>{slide.eyebrow}</p>}
            <h3>{slide.title}</h3>
            {slide.description && <p>{slide.description}</p>}
          </div>
        ))}
      </div>

      {count > 1 && (
        <div className={styles.controls}>
          <button type="button" onClick={() => go(index - 1)} aria-label="Previous slide">
            ‹
          </button>
          <div className={styles.dots}>
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                className={styles.dot}
                onClick={() => go(i)}
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === index ? "true" : undefined}
              />
            ))}
          </div>
          <button type="button" onClick={() => go(index + 1)} aria-label="Next slide">
            ›
          </button>
        </div>
      )}

      <p className={styles.srOnly} aria-live="polite">
        Slide {index + 1} of {count}
      </p>
    </section>
  );
}
