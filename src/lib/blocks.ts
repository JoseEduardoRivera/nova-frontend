/**
 * A CMS block as it arrives from the (mocked) headless CMS.
 * Everything coming from outside is untrusted, so the renderer accepts `unknown`
 * and narrows it with the helpers below instead of trusting this type.
 */
export interface CmsBlock {
  id?: string;
  type: string;
  props?: Record<string, unknown>;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** True when `value` looks like `{ type: string, ... }`. Says nothing about the type being supported. */
export function isBlockShape(value: unknown): value is CmsBlock {
  return isRecord(value) && typeof value.type === "string" && value.type.length > 0;
}

export function asArray<T = unknown>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

export function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

/**
 * CMS content can contain any URL. Only http(s), mailto and same-site paths survive;
 * `javascript:`, `data:` and friends are replaced with a harmless "#".
 */
export function safeHref(value: unknown): string {
  if (typeof value !== "string") return "#";
  const href = value.trim();
  if (href === "" || href.startsWith("#")) return href || "#";
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  try {
    const url = new URL(href);
    return ["http:", "https:", "mailto:"].includes(url.protocol) ? href : "#";
  } catch {
    return "#";
  }
}
