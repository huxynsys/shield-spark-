import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("gsap", () => ({ gsap: { registerPlugin: vi.fn() } }));
vi.mock("gsap/ScrollTrigger", () => ({ ScrollTrigger: { getAll: () => [] } }));
vi.mock("gsap/SplitText", () => ({ SplitText: vi.fn() }));
vi.mock("@gsap/react", () => ({ useGSAP: vi.fn() }));

import SplitText from "./SplitText";

describe("SplitText", () => {
  it("renders the text in the requested tag", () => {
    Object.defineProperty(document, "fonts", { value: { ready: Promise.resolve() }, configurable: true });
    render(<SplitText text="ShieldSpark" tag="h2" />);
    expect(screen.getByRole("heading", { level: 2, hidden: true })).toHaveTextContent("ShieldSpark");
  });

  it("keeps the text hidden until the animation is ready", () => {
    render(<SplitText text="Learn" />);
    expect(screen.getByText("Learn")).toHaveStyle({ visibility: "hidden" });
  });
});
