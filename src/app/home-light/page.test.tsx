import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
vi.mock("../page", () => ({ default: () => <main>home content</main> }));
import HomeLightPage, { metadata } from "./page";
describe("HomeLightPage", () => {
  it("shows the home page inside the light theme", () => {
    const { container } = render(<HomeLightPage />);
    expect(screen.getByRole("main")).toHaveTextContent("home content");
    expect(container.firstElementChild).toHaveAttribute("data-theme", "light");
  });
  it("keeps the preview out of search results", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});
