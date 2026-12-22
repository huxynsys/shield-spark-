import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { TeamMember } from "@/types/content";
import { TeamStrip } from "./TeamStrip";
const member = (n: number): TeamMember => ({ id: `t${n}`, name: `Person ${n}`, role: "Lead", skills: null, linkedinUrl: null, photoUrl: null, sortOrder: n });
describe("TeamStrip", () => {
  it("is left out entirely when there are no members", () => {
    const { container } = render(<TeamStrip members={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
  it("shows at most three people and links to the Team page", () => {
    render(<TeamStrip members={[1, 2, 3, 4].map(member)} />);
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(3);
    expect(screen.getByRole("link", { name: "Meet everyone" })).toHaveAttribute("href", "/team");
  });
});
