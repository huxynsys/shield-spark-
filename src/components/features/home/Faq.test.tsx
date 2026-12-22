import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Faq } from "./Faq";

describe("Faq", () => {
  it("lists the questions as h3s, opens an answer on click, and links to Contact", async () => {
    const { container } = render(<Faq />);
    expect(screen.getByRole("heading", { level: 2, name: "Common questions" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(3);
    const first = container.querySelector("details");
    expect(first).not.toHaveAttribute("open");
    await userEvent.setup().click(screen.getByText("What is a CTF?"));
    expect(first).toHaveAttribute("open");
    expect(screen.getByText(/Capture The Flag/)).toBeVisible();
    expect(screen.getByRole("link", { name: "Contact us" })).toHaveAttribute("href", "/contact");
  });
});
