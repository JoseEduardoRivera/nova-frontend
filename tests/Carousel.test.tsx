import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Carousel } from "@/components/blocks/Carousel";
import type { CarouselProps } from "@/lib/schemas";

const slide = (n: number): CarouselProps["slides"][number] => ({ title: `Slide ${n}`, theme: "indigo" });
const three: CarouselProps = { title: "Tour", slides: [slide(1), slide(2), slide(3)] };

const visibleSlide = () => screen.getByRole("group", { hidden: false });

describe("Carousel", () => {
  it("is a labelled carousel region showing only the first slide", () => {
    render(<Carousel {...three} />);
    expect(screen.getByRole("region", { name: "Tour" })).toBeInTheDocument();
    expect(visibleSlide()).toHaveTextContent("Slide 1");
    expect(screen.getByText("Slide 2", { selector: "h3" })).not.toBeVisible();
  });

  it("goes next/previous and wraps around at both ends", () => {
    render(<Carousel {...three} />);
    const next = screen.getByRole("button", { name: "Next slide" });
    const prev = screen.getByRole("button", { name: "Previous slide" });

    fireEvent.click(next);
    expect(visibleSlide()).toHaveTextContent("Slide 2");
    fireEvent.click(next);
    fireEvent.click(next);
    expect(visibleSlide()).toHaveTextContent("Slide 1"); // wrapped forward
    fireEvent.click(prev);
    expect(visibleSlide()).toHaveTextContent("Slide 3"); // wrapped backward
  });

  it("jumps to a slide from the dots and marks the current one", () => {
    render(<Carousel {...three} />);
    fireEvent.click(screen.getByRole("button", { name: "Go to slide 3" }));
    expect(visibleSlide()).toHaveTextContent("Slide 3");
    expect(screen.getByRole("button", { name: "Go to slide 3" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("button", { name: "Go to slide 1" })).not.toHaveAttribute("aria-current");
  });

  it("supports arrow keys, Home and End", () => {
    render(<Carousel {...three} />);
    const region = screen.getByRole("region", { name: "Tour" });
    fireEvent.keyDown(region, { key: "ArrowRight" });
    expect(visibleSlide()).toHaveTextContent("Slide 2");
    fireEvent.keyDown(region, { key: "End" });
    expect(visibleSlide()).toHaveTextContent("Slide 3");
    fireEvent.keyDown(region, { key: "Home" });
    expect(visibleSlide()).toHaveTextContent("Slide 1");
    fireEvent.keyDown(region, { key: "ArrowLeft" });
    expect(visibleSlide()).toHaveTextContent("Slide 3");
  });

  it("announces the position in a polite live region", () => {
    render(<Carousel {...three} />);
    fireEvent.click(screen.getByRole("button", { name: "Next slide" }));
    const live = screen.getByText("Slide 2 of 3");
    expect(live).toHaveAttribute("aria-live", "polite");
  });

  it("hides the controls when there is a single slide and ignores keys", () => {
    render(<Carousel slides={[slide(1)]} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("region"), { key: "ArrowRight" });
    expect(visibleSlide()).toHaveTextContent("Slide 1");
  });

  it("falls back to a default accessible name without a title", () => {
    render(<Carousel slides={[slide(1)]} />);
    expect(screen.getByRole("region", { name: "Carousel" })).toBeInTheDocument();
  });
});
