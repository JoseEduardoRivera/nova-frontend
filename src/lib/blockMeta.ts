import type { z } from "zod";
import type {
  carouselSchema,
  ctaSchema,
  featuresSchema,
  heroSchema,
  pricingSchema,
  testimonialsSchema,
  videoSchema,
} from "./schemas";

/**
 * Human documentation for each block. It feeds three things:
 *  - the /docs reference page,
 *  - the "Add block" templates in the sandbox (`example`),
 *  - tests that keep it honest (every example must pass its own schema, and the documented
 *    fields must match the schema's keys).
 */
export interface FieldDoc {
  name: string;
  /** Short, human description of the accepted value. */
  type: string;
  required?: boolean;
  description: string;
}

export interface BlockMeta<Example = unknown> {
  label: string;
  summary: string;
  fields: FieldDoc[];
  /** Valid props for this block. Typed against the schema's *input*. */
  example: Example;
}

type In<S extends z.ZodType> = z.input<S>;

export const heroMeta: BlockMeta<In<typeof heroSchema>> = {
  label: "Hero",
  summary: "Large introduction at the top of a page: headline, optional text and one call-to-action button.",
  fields: [
    { name: "title", type: "text, max 160", required: true, description: "The main headline." },
    { name: "eyebrow", type: "text, max 80", description: "Small label above the headline." },
    { name: "subtitle", type: "text, max 400", description: "Supporting paragraph under the headline." },
    { name: "ctaLabel", type: "text, max 60", description: "Button text. The button only shows if this is set." },
    { name: "ctaHref", type: "link", description: "Where the button goes. See “Links” in Errors & safety." },
  ],
  example: {
    eyebrow: "Welcome",
    title: "Build pages from JSON",
    subtitle: "Every section is described by data and rendered by one PageBuilder.",
    ctaLabel: "See pricing",
    ctaHref: "/?type=pricing",
  },
};

export const featuresMeta: BlockMeta<In<typeof featuresSchema>> = {
  label: "Features",
  summary: "A grid of short feature cards.",
  fields: [
    { name: "title", type: "text, max 120", description: "Section heading." },
    {
      name: "items",
      type: "list, max 12",
      description:
        "Cards. Each one has `title` (required, max 100), `description` (max 300) and `icon` (max 8 characters, e.g. an emoji). Invalid cards are dropped.",
    },
  ],
  example: {
    title: "Why use blocks?",
    items: [
      { icon: "🧩", title: "Composable", description: "Reorder sections without a deploy." },
      { icon: "🛡️", title: "Fail-safe", description: "Broken blocks never take the page down." },
    ],
  },
};

export const carouselMeta: BlockMeta<In<typeof carouselSchema>> = {
  label: "Carousel",
  summary: "Slides you can flip through with buttons, dots or the keyboard. No autoplay.",
  fields: [
    { name: "title", type: "text, max 120", description: "Heading, also the accessible name of the carousel." },
    {
      name: "slides",
      type: "list, 1 to 8",
      required: true,
      description:
        "Each slide has `title` (required, max 100), `eyebrow` (max 60), `description` (max 240) and `theme` (`indigo`, `rose` or `emerald`; anything else becomes `indigo`). At least one valid slide is needed.",
    },
  ],
  example: {
    title: "Three steps",
    slides: [
      { eyebrow: "Step 1", title: "Describe the page", description: "A list of typed blocks.", theme: "indigo" },
      { eyebrow: "Step 2", title: "Pick components", description: "The registry maps types.", theme: "rose" },
      { eyebrow: "Step 3", title: "Validate", description: "Bad data never renders.", theme: "emerald" },
    ],
  },
};

export const videoMeta: BlockMeta<In<typeof videoSchema>> = {
  label: "Video",
  summary: "A video inside a red-to-orange gradient card, with optional social media buttons.",
  fields: [
    { name: "title", type: "text, max 120", required: true, description: "Card heading, also the video's accessible title." },
    { name: "description", type: "text, max 400", description: "Short text under the heading." },
    {
      name: "video",
      type: "video link",
      required: true,
      description:
        "An https YouTube or Vimeo link, or a direct .mp4 / .webm / .ogg file. Anything else makes the whole block invalid.",
    },
    {
      name: "socials",
      type: "list, max 6",
      description:
        "Buttons. Each has `platform` (`youtube`, `instagram`, `tiktok`, `x`, `facebook`, `linkedin`), `href` (https, on that platform's own domain) and an optional `label`. Invalid buttons are dropped.",
    },
  ],
  example: {
    title: "See it in action",
    description: "A short film, embedded safely from a link.",
    video: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
    socials: [
      { platform: "youtube", href: "https://www.youtube.com/@BlenderOfficial" },
      { platform: "x", href: "https://x.com/blender" },
    ],
  },
};

export const pricingMeta: BlockMeta<In<typeof pricingSchema>> = {
  label: "Pricing",
  summary: "Pricing plans side by side. One plan can be highlighted.",
  fields: [
    { name: "title", type: "text, max 120", description: "Section heading." },
    {
      name: "plans",
      type: "list, max 6",
      description:
        "Each plan has `name` and `price` (both required), `period`, `highlighted` (true/false), `features` (list of text, max 12), `ctaLabel` and `ctaHref`. Invalid plans are dropped.",
    },
  ],
  example: {
    title: "Simple pricing",
    plans: [
      { name: "Starter", price: "$0", period: "/month", features: ["1 project", "Community support"], ctaLabel: "Start free", ctaHref: "#" },
      { name: "Pro", price: "$29", period: "/month", highlighted: true, features: ["Unlimited projects", "Priority support"], ctaLabel: "Go Pro", ctaHref: "#" },
    ],
  },
};

export const testimonialsMeta: BlockMeta<In<typeof testimonialsSchema>> = {
  label: "Testimonials",
  summary: "Customer quotes in cards.",
  fields: [
    { name: "title", type: "text, max 120", description: "Section heading." },
    {
      name: "items",
      type: "list, max 12",
      description: "Each quote has `quote` and `author` (both required) and an optional `role`. Invalid quotes are dropped.",
    },
  ],
  example: {
    title: "Loved by editors",
    items: [
      { quote: "We ship landing pages in minutes now.", author: "Ana Torres", role: "Head of Marketing" },
      { quote: "No more tickets for copy changes.", author: "Luis Pérez", role: "Content Lead" },
    ],
  },
};

export const ctaMeta: BlockMeta<In<typeof ctaSchema>> = {
  label: "Call to action",
  summary: "A closing banner with a heading, a sentence and one button.",
  fields: [
    { name: "title", type: "text, max 160", required: true, description: "Heading." },
    { name: "description", type: "text, max 400", description: "Supporting sentence." },
    { name: "buttonLabel", type: "text, max 60", description: "Button text. The button only shows if this is set." },
    { name: "href", type: "link", description: "Where the button goes." },
  ],
  example: {
    title: "Ready to try it?",
    description: "Edit the JSON and watch the page change.",
    buttonLabel: "Back to top",
    href: "/",
  },
};
