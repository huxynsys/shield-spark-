import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EventCategoryFilter } from "./EventCategoryFilter";

describe("EventCategoryFilter", () => {
  it("is a labelled navigation with All plus the three categories, as links with shareable addresses", () => {
    render(<EventCategoryFilter />);
    const nav = screen.getByRole("navigation", { name: "Filter events by category" });
    const links = [...nav.querySelectorAll("a")].map((a) => [a.textContent, a.getAttribute("href")]);
    expect(links).toEqual([
      ["All", "/events"],
      ["Webinar", "/events?category=webinar"],
      ["CTF", "/events?category=ctf"],
      ["Workshop", "/events?category=workshop"],
    ]);
  });

  it("marks All as current when no category is chosen", () => {
    render(<EventCategoryFilter />);
    expect(screen.getByRole("link", { name: "All" })).toHaveAttribute("aria-current", "true");
    expect(screen.getAllByRole("link").filter((a) => a.hasAttribute("aria-current"))).toHaveLength(1);
  });

  it("marks only the chosen category as current", () => {
    render(<EventCategoryFilter active="ctf" />);
    expect(screen.getByRole("link", { name: "CTF" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("link", { name: "All" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Workshop" })).not.toHaveAttribute("aria-current");
  });

  it("keeps every choice at least 44px tall for thumbs", () => {
    render(<EventCategoryFilter />);
    for (const link of screen.getAllByRole("link")) expect(link.className).toContain("min-h-11");
  });
});
