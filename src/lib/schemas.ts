import { z } from "zod";
import { safeHref } from "./blocks";
import {
  parseSocialUrl,
  parseVideoUrl,
  SOCIAL_NAMES,
  SOCIAL_PLATFORMS,
  type VideoSource,
} from "./video";

/**
 * Contract for every block, enforced where the untrusted CMS payload enters the app.
 * Components receive the *parsed* output: typed, trimmed, length-capped and with URLs already sanitised.
 *
 * Policy:
 *  - scalar fields are strict: a wrong type or a missing required field makes the whole block "invalid-props"
 *    (it is skipped and logged, the rest of the page renders);
 *  - lists are lenient: invalid items are dropped, valid ones are kept, so one bad testimonial
 *    does not remove the whole section.
 */

const text = (max: number) => z.string().trim().max(max);

/** Any URL coming from the CMS passes through safeHref (no javascript:, data:, //host...). */
const href = z.string().max(2048).transform(safeHref);

/** Never inspect more than this many entries of an untrusted list, whatever `max` is. */
const MAX_SCANNED = 100;

/**
 * Keeps the valid items of an untrusted list (up to `max`), and never fails:
 * a missing key, a non-array or garbage items all just produce fewer (or zero) items.
 * `.optional()` is what lets the key be absent from the object.
 */
export function lenientList<S extends z.ZodType>(item: S, max: number) {
  return z
    .unknown()
    .optional()
    .transform((value): z.output<S>[] => {
      if (!Array.isArray(value)) return [];
      const kept: z.output<S>[] = [];
      for (const entry of value.slice(0, MAX_SCANNED)) {
        const parsed = item.safeParse(entry);
        if (parsed.success) kept.push(parsed.data as z.output<S>);
        if (kept.length === max) break;
      }
      return kept;
    });
}

export const heroSchema = z.object({
  eyebrow: text(80).optional(),
  title: text(160).min(1),
  subtitle: text(400).optional(),
  ctaLabel: text(60).optional(),
  ctaHref: href.optional(),
});

export const featuresSchema = z.object({
  title: text(120).optional(),
  items: lenientList(
    z.object({
      icon: text(8).optional(),
      title: text(100).min(1),
      description: text(300).optional(),
    }),
    12,
  ),
});

export const pricingSchema = z.object({
  title: text(120).optional(),
  plans: lenientList(
    z.object({
      name: text(60).min(1),
      price: text(20).min(1),
      period: text(20).optional(),
      highlighted: z.boolean().optional(),
      features: lenientList(text(120).min(1), 12),
      ctaLabel: text(60).optional(),
      ctaHref: href.optional(),
    }),
    6,
  ),
});

export const testimonialsSchema = z.object({
  title: text(120).optional(),
  items: lenientList(
    z.object({
      quote: text(400).min(1),
      author: text(80).min(1),
      role: text(80).optional(),
    }),
    12,
  ),
});

export const ctaSchema = z.object({
  title: text(160).min(1),
  description: text(400).optional(),
  buttonLabel: text(60).optional(),
  href: href.optional(),
});

/** The video URL is parsed into a safe embed/file source; anything else makes the block invalid. */
const videoUrl = z
  .string()
  .max(2048)
  .transform((value, ctx): VideoSource => {
    const source = parseVideoUrl(value);
    if (!source) {
      ctx.issues.push({ code: "custom", message: "unsupported or unsafe video URL", input: value });
      return z.NEVER;
    }
    return source;
  });

/** Social buttons: https only and the host must match the platform (no look-alike domains). */
const socialLink = z
  .object({
    platform: z.enum(SOCIAL_PLATFORMS),
    href: z.string().max(2048),
    label: text(40).optional(),
  })
  .transform((link, ctx) => {
    const href = parseSocialUrl(link.platform, link.href);
    if (!href) {
      ctx.issues.push({ code: "custom", message: "social link does not match its platform", input: link.href });
      return z.NEVER;
    }
    return { platform: link.platform, href, label: link.label || SOCIAL_NAMES[link.platform] };
  });

export const videoSchema = z.object({
  title: text(120).min(1),
  description: text(400).optional(),
  video: videoUrl,
  socials: lenientList(socialLink, 6),
});

/** The CMS picks a theme from a closed list. It can never inject a CSS class or style. */
export const SLIDE_THEMES = ["indigo", "rose", "emerald"] as const;

export const carouselSchema = z.object({
  title: text(120).optional(),
  slides: lenientList(
    z.object({
      eyebrow: text(60).optional(),
      title: text(100).min(1),
      description: text(240).optional(),
      theme: z.enum(SLIDE_THEMES).catch("indigo"),
    }),
    8,
  ).refine((slides) => slides.length > 0, "a carousel needs at least one valid slide"),
});

export const siteSchema = z.object({
  name: text(60).min(1),
  nav: lenientList(z.object({ label: text(40).min(1), href }), 8),
  footer: z
    .object({
      text: text(200).optional(),
      links: lenientList(z.object({ label: text(40).min(1), href }), 6),
    })
    .default({ links: [] }),
});

export type HeroProps = z.output<typeof heroSchema>;
export type FeaturesProps = z.output<typeof featuresSchema>;
export type PricingProps = z.output<typeof pricingSchema>;
export type TestimonialsProps = z.output<typeof testimonialsSchema>;
export type CtaProps = z.output<typeof ctaSchema>;
export type CarouselProps = z.output<typeof carouselSchema>;
export type VideoProps = z.output<typeof videoSchema>;
export type SiteConfig = z.output<typeof siteSchema>;
