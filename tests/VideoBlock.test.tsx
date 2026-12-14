import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PageBuilder } from "@/components/PageBuilder";

const quiet = () => vi.spyOn(console, "warn").mockImplementation(() => {});

const block = (props: Record<string, unknown>) => [{ type: "video", props }];

describe("video block (through PageBuilder)", () => {
  it("renders title, description and a privacy-enhanced YouTube iframe built from the id", () => {
    const { container } = render(
      <PageBuilder
        blocks={block({
          title: "Launch",
          description: "Watch the launch",
          video: "https://www.youtube.com/watch?v=aqz-KE-bpKQ&autoplay=1",
        })}
      />,
    );
    expect(screen.getByRole("heading", { name: "Launch" })).toBeInTheDocument();
    expect(screen.getByText("Watch the launch")).toBeInTheDocument();

    const iframe = container.querySelector("iframe")!;
    expect(iframe).toHaveAttribute("src", "https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ");
    expect(iframe.getAttribute("src")).not.toContain("autoplay"); // CMS query params are not passed through
    expect(iframe).toHaveAttribute("title", "Launch");
    expect(iframe).toHaveAttribute("loading", "lazy");
    expect(iframe).toHaveAttribute("referrerpolicy", "strict-origin-when-cross-origin");
  });

  it("sandboxes the iframe without allowing top navigation, popups or forms", () => {
    const { container } = render(
      <PageBuilder blocks={block({ title: "t", video: "https://youtu.be/aqz-KE-bpKQ" })} />,
    );
    const sandbox = container.querySelector("iframe")!.getAttribute("sandbox") ?? "";
    expect(sandbox).toContain("allow-scripts");
    for (const forbidden of ["allow-top-navigation", "allow-popups", "allow-forms", "allow-modals"]) {
      expect(sandbox).not.toContain(forbidden);
    }
  });

  it("uses a <video> element for media files", () => {
    const { container } = render(
      <PageBuilder blocks={block({ title: "Clip", video: "https://cdn.example.com/clip.mp4" })} />,
    );
    const video = container.querySelector("video")!;
    expect(video).toHaveAttribute("src", "https://cdn.example.com/clip.mp4");
    expect(video).toHaveAttribute("controls");
    expect(container.querySelector("iframe")).toBeNull();
  });

  it("renders social buttons as safe external links", () => {
    render(
      <PageBuilder
        blocks={block({
          title: "t",
          video: "https://youtu.be/aqz-KE-bpKQ",
          socials: [
            { platform: "youtube", href: "https://www.youtube.com/@Blender" },
            { platform: "x", href: "https://x.com/blender", label: "Follow on X" },
          ],
        })}
      />,
    );
    const youtube = screen.getByRole("link", { name: "YouTube" });
    expect(youtube).toHaveAttribute("target", "_blank");
    expect(youtube).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByRole("link", { name: "Follow on X" })).toHaveAttribute("href", "https://x.com/blender");
  });

  it("drops a social link whose host does not match its platform", () => {
    render(
      <PageBuilder
        blocks={block({
          title: "t",
          video: "https://youtu.be/aqz-KE-bpKQ",
          socials: [{ platform: "youtube", href: "https://youtube.com.evil.example/@x" }],
        })}
      />,
    );
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Social media" })).not.toBeInTheDocument();
  });

  it.each([
    ["javascript: URL", "javascript:alert(1)"],
    ["unknown host", "https://evil.example/watch?v=aqz-KE-bpKQ"],
    ["http", "http://www.youtube.com/watch?v=aqz-KE-bpKQ"],
  ])("skips the whole block when the video URL is unsafe (%s) and renders no iframe", (_l, video) => {
    quiet();
    const { container } = render(
      <PageBuilder blocks={[{ type: "hero", props: { title: "Still here" } }, ...block({ title: "t", video })]} />,
    );
    expect(container.querySelector("iframe")).toBeNull();
    expect(container.querySelector("video")).toBeNull();
    expect(screen.getByTestId("unknown-block")).toHaveTextContent("Invalid props for block");
    expect(screen.getByRole("heading", { name: "Still here" })).toBeInTheDocument();
  });
});
