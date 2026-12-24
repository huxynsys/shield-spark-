import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CyberOps } from "./CyberOps";
describe("CyberOps", () => {
  it("has its own h2 and says the activity is simulated", () => {
    render(<CyberOps />);
    expect(screen.getByRole("heading", { level: 2, name: "Learn to Spot the Threat" })).toBeInTheDocument();
    expect(screen.getByText(/SIMULATED ACTIVITY/)).toBeInTheDocument();
  });
  it("hides the decorative map and figure from assistive tech", () => {
    const { container } = render(<CyberOps />);
    const svgs = container.querySelectorAll("svg");
    expect(svgs).toHaveLength(2);
    svgs.forEach((s) => expect(s).toHaveAttribute("aria-hidden", "true"));
  });
});
