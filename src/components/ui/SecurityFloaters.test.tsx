import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SecurityFloaters } from "./SecurityFloaters";
describe("SecurityFloaters", () => {
  it("is hidden from assistive tech and lists the security topics", () => {
    const { container } = render(<SecurityFloaters />);
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
    for (const t of ["Defensive Security", "Offensive Security", "Network Security", "Cloud Security", "Vulnerability", "Exploit", "Breaches"]) {
      expect(container.textContent).toContain(t);
    }
  });
});
