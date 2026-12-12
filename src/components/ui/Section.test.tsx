import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Section } from "./Section";

describe("Section", () => {
  it("is a labelled region with an h2 and its content", () => {
    render(
      <Section id="who" title="Who We Are">
        <p>Hello</p>
      </Section>,
    );
    const region = screen.getByRole("region", { name: "Who We Are" });
    expect(region).toContainElement(screen.getByRole("heading", { level: 2, name: "Who We Are" }));
    expect(region).toHaveTextContent("Hello");
  });

  it("uses its id as a link anchor, so /page#who jumps to it", () => {
    render(
      <Section id="who" title="Who We Are">
        <p>Hello</p>
      </Section>,
    );
    expect(screen.getByRole("region", { name: "Who We Are" })).toHaveAttribute("id", "who");
  });
});
