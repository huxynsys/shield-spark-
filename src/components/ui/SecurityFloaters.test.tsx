import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SecurityFloaters } from "./SecurityFloaters";
describe("SecurityFloaters", () => {
  it("is hidden from assistive tech and shows one icon per security topic, with no text", () => {
    const { container } = render(<SecurityFloaters />);
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
    const icons = [...container.querySelectorAll("[data-icon]")].map((e) => e.getAttribute("data-icon"));
    expect(icons).toEqual(["defensive", "offensive", "network", "cloud", "vulnerability", "exploit", "breach"]);
    expect(container.textContent).toBe("");
  });
});
