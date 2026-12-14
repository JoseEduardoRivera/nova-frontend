import siteData from "@/data/site.json";
import { siteSchema, type SiteConfig } from "./schemas";

const FALLBACK: SiteConfig = { name: "Site", nav: [], footer: { links: [] } };

/** Global navigation/footer config. Invalid config degrades to an empty shell instead of crashing the layout. */
export function parseSite(input: unknown): SiteConfig {
  const parsed = siteSchema.safeParse(input);
  if (!parsed.success) {
    console.warn("[site] invalid site config, using fallback");
    return FALLBACK;
  }
  return parsed.data;
}

export function getSite(): SiteConfig {
  return parseSite(siteData);
}
