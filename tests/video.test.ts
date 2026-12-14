import { describe, expect, it } from "vitest";
import { videoSchema } from "@/lib/schemas";
import { parseSocialUrl, parseVideoUrl } from "@/lib/video";

const YT = "https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ";

describe("parseVideoUrl: accepted sources", () => {
  it.each([
    "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
    "https://youtube.com/watch?v=aqz-KE-bpKQ&t=10s",
    "https://m.youtube.com/watch?v=aqz-KE-bpKQ",
    "https://www.youtube.com/embed/aqz-KE-bpKQ",
    "https://www.youtube.com/shorts/aqz-KE-bpKQ",
    "https://youtu.be/aqz-KE-bpKQ?si=abc",
    "  https://youtu.be/aqz-KE-bpKQ  ",
  ])("YouTube %s -> privacy-enhanced embed rebuilt from the id", (input) => {
    expect(parseVideoUrl(input)).toEqual({ kind: "embed", provider: "youtube", src: YT });
  });

  it.each(["https://vimeo.com/76979871", "https://player.vimeo.com/video/76979871?h=abc"])(
    "Vimeo %s",
    (input) => {
      expect(parseVideoUrl(input)).toEqual({
        kind: "embed",
        provider: "vimeo",
        src: "https://player.vimeo.com/video/76979871",
      });
    },
  );

  it("plain media files over https and same-site paths", () => {
    expect(parseVideoUrl("https://cdn.example.com/a/intro.mp4")).toEqual({
      kind: "file",
      src: "https://cdn.example.com/a/intro.mp4",
    });
    expect(parseVideoUrl("https://cdn.example.com/clip.WEBM")?.kind).toBe("file");
    expect(parseVideoUrl("/media/intro.mp4")).toEqual({ kind: "file", src: "/media/intro.mp4" });
  });
});

describe("parseVideoUrl: rejected input", () => {
  it.each([
    ["not a string", 42],
    ["empty", ""],
    ["plain text", "my favourite video"],
    ["javascript: URL", "javascript:alert(1)"],
    ["data: URL", "data:text/html,<script>alert(1)</script>"],
    ["http (not https)", "http://www.youtube.com/watch?v=aqz-KE-bpKQ"],
    ["look-alike host", "https://youtube.com.evil.example/watch?v=aqz-KE-bpKQ"],
    ["provider name in the path", "https://evil.example/youtube.com/watch?v=aqz-KE-bpKQ"],
    ["credentials trick", "https://www.youtube.com@evil.example/watch?v=aqz-KE-bpKQ"],
    ["id with injection characters", 'https://www.youtube.com/watch?v=abc"onload=alert(1)'],
    ["id too short", "https://www.youtube.com/watch?v=abc"],
    ["youtube without a video", "https://www.youtube.com/@BlenderOfficial"],
    ["vimeo with non-numeric id", "https://vimeo.com/not-a-number"],
    ["unknown host, not a media file", "https://evil.example/page.html"],
    ["protocol-relative media file", "//evil.example/intro.mp4"],
    ["same-site path that is not media", "/admin/panel"],
    ["media extension only in the query", "https://evil.example/page?x=.mp4"],
  ])("rejects %s", (_label, input) => {
    expect(parseVideoUrl(input)).toBeNull();
  });
});

describe("parseSocialUrl", () => {
  it("accepts https URLs on the platform's own domain (and subdomains)", () => {
    expect(parseSocialUrl("youtube", "https://www.youtube.com/@Blender")).toContain("youtube.com");
    expect(parseSocialUrl("x", "https://twitter.com/blender")).toContain("twitter.com");
    expect(parseSocialUrl("instagram", "https://instagram.com/blender")).not.toBeNull();
  });

  it.each([
    ["wrong platform for the host", "instagram", "https://www.youtube.com/@Blender"],
    ["look-alike domain", "youtube", "https://youtube.com.evil.example/@x"],
    ["suffix trick", "x", "https://notx.com/blender"],
    ["http", "youtube", "http://www.youtube.com/@x"],
    ["javascript:", "youtube", "javascript:alert(1)"],
    ["credentials", "youtube", "https://youtube.com@evil.example/"],
    ["not a string", "youtube", 7],
  ])("rejects %s", (_label, platform, input) => {
    expect(parseSocialUrl(platform as "youtube", input)).toBeNull();
  });
});

describe("videoSchema", () => {
  const base = { title: "Demo", video: "https://youtu.be/aqz-KE-bpKQ" };

  it("turns the URL into a safe source and defaults social labels", () => {
    const out = videoSchema.parse({
      ...base,
      socials: [{ platform: "youtube", href: "https://www.youtube.com/@Blender" }],
    });
    expect(out.video).toEqual({ kind: "embed", provider: "youtube", src: YT });
    expect(out.socials[0]?.label).toBe("YouTube");
  });

  it("is invalid when the video URL is missing or unsafe", () => {
    expect(videoSchema.safeParse({ title: "Demo" }).success).toBe(false);
    expect(videoSchema.safeParse({ ...base, video: "javascript:alert(1)" }).success).toBe(false);
    expect(videoSchema.safeParse({ ...base, video: "https://evil.example/x.html" }).success).toBe(false);
  });

  it("requires a title", () => {
    expect(videoSchema.safeParse({ video: base.video }).success).toBe(false);
  });

  it("drops social links that fail validation and keeps the good ones (max 6)", () => {
    const socials = [
      { platform: "youtube", href: "https://www.youtube.com/@a" },
      { platform: "youtube", href: "https://evil.example/@a" },
      { platform: "myspace", href: "https://myspace.com/a" },
      null,
      { platform: "x", href: "https://x.com/a", label: "Follow us" },
    ];
    const out = videoSchema.parse({ ...base, socials });
    expect(out.socials.map((s) => s.label)).toEqual(["YouTube", "Follow us"]);

    const many = Array.from({ length: 20 }, () => ({ platform: "x", href: "https://x.com/a" }));
    expect(videoSchema.parse({ ...base, socials: many }).socials).toHaveLength(6);
  });

  it("works without socials or description", () => {
    const out = videoSchema.parse(base);
    expect(out.socials).toEqual([]);
    expect(out.description).toBeUndefined();
  });
});
