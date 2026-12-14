/**
 * The CMS gives us a video *URL*. We never put that string into an <iframe>/<video> as-is:
 * it is parsed, checked against an allow-list and rebuilt from a validated id, so the output
 * can only point at a known provider's embed endpoint or at a plain media file over https.
 */

export type VideoSource =
  | { kind: "embed"; provider: "youtube" | "vimeo"; src: string }
  | { kind: "file"; src: string };

const YOUTUBE_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com"]);
const VIMEO_HOSTS = new Set(["vimeo.com", "www.vimeo.com", "player.vimeo.com"]);
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const VIMEO_ID = /^\d{1,12}$/;
const MEDIA_FILE = /\.(mp4|webm|ogg)$/i;

function youtube(id: string | null | undefined): VideoSource | null {
  if (!id || !YOUTUBE_ID.test(id)) return null;
  return { kind: "embed", provider: "youtube", src: `https://www.youtube-nocookie.com/embed/${id}` };
}

function vimeo(id: string | null | undefined): VideoSource | null {
  if (!id || !VIMEO_ID.test(id)) return null;
  return { kind: "embed", provider: "vimeo", src: `https://player.vimeo.com/video/${id}` };
}

export function parseVideoUrl(value: unknown): VideoSource | null {
  if (typeof value !== "string") return null;
  const input = value.trim();

  // Same-site media file, e.g. /media/intro.mp4 (but never protocol-relative //host/x.mp4).
  if (input.startsWith("/") && !input.startsWith("//")) {
    return MEDIA_FILE.test(input.split(/[?#]/)[0] ?? "") ? { kind: "file", src: input } : null;
  }

  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  // Credentials in the URL (https://youtube.com@evil.com) are never legitimate here.
  if (url.username || url.password) return null;

  const host = url.hostname.toLowerCase();
  const parts = url.pathname.split("/").filter(Boolean);

  if (YOUTUBE_HOSTS.has(host)) {
    if (parts[0] === "watch") return youtube(url.searchParams.get("v"));
    if (parts[0] === "embed" || parts[0] === "shorts") return youtube(parts[1]);
    return null;
  }
  if (host === "youtu.be") return youtube(parts[0]);

  if (VIMEO_HOSTS.has(host)) {
    if (host === "player.vimeo.com") return parts[0] === "video" ? vimeo(parts[1]) : null;
    return vimeo(parts[0]);
  }

  if (MEDIA_FILE.test(url.pathname)) return { kind: "file", src: url.toString() };
  return null;
}

export const SOCIAL_PLATFORMS = ["youtube", "instagram", "tiktok", "x", "facebook", "linkedin"] as const;
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];

export const SOCIAL_NAMES: Record<SocialPlatform, string> = {
  youtube: "YouTube",
  instagram: "Instagram",
  tiktok: "TikTok",
  x: "X",
  facebook: "Facebook",
  linkedin: "LinkedIn",
};

const SOCIAL_DOMAINS: Record<SocialPlatform, string[]> = {
  youtube: ["youtube.com", "youtu.be"],
  instagram: ["instagram.com"],
  tiktok: ["tiktok.com"],
  x: ["x.com", "twitter.com"],
  facebook: ["facebook.com", "fb.com"],
  linkedin: ["linkedin.com"],
};

/**
 * A social button must be https and its host must belong to the platform it claims to be,
 * so a "YouTube" button cannot point at a look-alike phishing domain.
 * Returns the normalised URL, or null.
 */
export function parseSocialUrl(platform: SocialPlatform, value: unknown): string | null {
  if (typeof value !== "string") return null;
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password) return null;
  const host = url.hostname.toLowerCase();
  const allowed = SOCIAL_DOMAINS[platform].some((d) => host === d || host.endsWith(`.${d}`));
  return allowed ? url.toString() : null;
}
