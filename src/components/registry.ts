import type { ComponentType } from "react";
import type { z } from "zod";
import {
  carouselMeta,
  ctaMeta,
  featuresMeta,
  heroMeta,
  pricingMeta,
  testimonialsMeta,
  videoMeta,
  type BlockMeta,
} from "@/lib/blockMeta";
import {
  carouselSchema,
  ctaSchema,
  featuresSchema,
  heroSchema,
  pricingSchema,
  testimonialsSchema,
  videoSchema,
} from "@/lib/schemas";
import { Carousel } from "./blocks/Carousel";
import { Cta } from "./blocks/Cta";
import { Features } from "./blocks/Features";
import { Hero } from "./blocks/Hero";
import { Pricing } from "./blocks/Pricing";
import { Testimonials } from "./blocks/Testimonials";
import { VideoBlock } from "./blocks/VideoBlock";

export interface BlockDefinition {
  schema: z.ZodType;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: ComponentType<any>;
  meta: BlockMeta;
}

/**
 * Pairs a schema with the component that renders its *output* and the documentation/example for it.
 * TypeScript checks that the component's props match what the schema produces and that the example
 * matches what the schema accepts; the stored definition is type-erased so the registry can be a plain map.
 */
export function defineBlock<S extends z.ZodType>(
  schema: S,
  component: ComponentType<z.output<S>>,
  meta: BlockMeta<z.input<S>>,
): BlockDefinition {
  return { schema, component, meta };
}

/** type (as written in the CMS) -> { schema, component, meta }. Adding a block = adding one line. */
export const registry: Record<string, BlockDefinition> = {
  hero: defineBlock(heroSchema, Hero, heroMeta),
  features: defineBlock(featuresSchema, Features, featuresMeta),
  carousel: defineBlock(carouselSchema, Carousel, carouselMeta),
  video: defineBlock(videoSchema, VideoBlock, videoMeta),
  pricing: defineBlock(pricingSchema, Pricing, pricingMeta),
  testimonials: defineBlock(testimonialsSchema, Testimonials, testimonialsMeta),
  cta: defineBlock(ctaSchema, Cta, ctaMeta),
};

/**
 * `Object.hasOwn` matters: with `registry[type]` a CMS value like "constructor" or
 * "toString" would resolve to something on Object.prototype and try to render it.
 */
export function isKnownType(type: unknown): type is string {
  return typeof type === "string" && Object.hasOwn(registry, type);
}
