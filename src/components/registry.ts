import type { ComponentType } from "react";
import { Cta } from "./blocks/Cta";
import { Features } from "./blocks/Features";
import { Hero } from "./blocks/Hero";
import { Pricing } from "./blocks/Pricing";
import { Testimonials } from "./blocks/Testimonials";

/** type (as written in the CMS) -> component. Add a line here to support a new block. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const registry: Record<string, ComponentType<any>> = {
  hero: Hero,
  features: Features,
  pricing: Pricing,
  testimonials: Testimonials,
  cta: Cta,
};

/**
 * `Object.hasOwn` matters: with `registry[type]` a CMS value like "constructor" or
 * "toString" would resolve to something on Object.prototype and try to render it.
 */
export function isKnownType(type: unknown): type is string {
  return typeof type === "string" && Object.hasOwn(registry, type);
}
