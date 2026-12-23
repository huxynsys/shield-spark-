import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AdminIcon } from "./AdminIcon";
describe("AdminIcon", () => {
  it("draws a decorative line icon that screen readers skip", () => {
    const { container } = render(<AdminIcon name="calendar" />);
    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("stroke", "currentColor");
    expect(svg).toHaveClass("size-5");
    expect(svg?.querySelectorAll("rect, path").length).toBeGreaterThan(0);
  });
  it("accepts a size class", () => {
    const { container } = render(<AdminIcon name="plus" className="size-4" />);
    expect(container.querySelector("svg")).toHaveClass("size-4");
  });
});
