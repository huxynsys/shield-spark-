import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Navbar } from "./Navbar";

const pathname = vi.fn();
vi.mock("next/navigation", () => ({ usePathname: () => pathname() }));

describe("Navbar", () => {
  beforeEach(() => pathname.mockReturnValue("/events"));

  it("shows the main links and marks the current page", () => {
    render(<Navbar />);
    expect(screen.getByRole("link", { name: "Events" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
  });

  it("never links to the admin area, on desktop or in the mobile menu", async () => {
    const { container } = render(<Navbar />);
    await userEvent.click(screen.getByRole("button", { name: "Open menu" }));
    expect(container.querySelector('a[href^="/admin"]')).toBeNull();
    expect(screen.queryByRole("link", { name: /log ?in/i })).not.toBeInTheDocument();
  });

  it("lists the six main pages in order", () => {
    render(<Navbar />);
    const desktop = screen.getByRole("navigation", { name: "Main" }).querySelector("ul");
    const links = [...(desktop?.querySelectorAll("a") ?? [])].map((a) => [a.textContent, a.getAttribute("href")]);
    expect(links).toEqual([
      ["Home", "/"],
      ["About Us", "/about"],
      ["Our Team", "/team"],
      ["Events", "/events"],
      ["Collaborations", "/collaborations"],
      ["Contact Us", "/contact"],
    ]);
  });

  it("keeps Events highlighted on an event detail page", () => {
    pathname.mockReturnValue("/events/3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34");
    render(<Navbar />);
    expect(screen.getByRole("link", { name: "Events" })).toHaveAttribute("aria-current", "page");
  });

  it("only marks Home active on the home page", () => {
    pathname.mockReturnValue("/");
    render(<Navbar />);
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Events" })).not.toHaveAttribute("aria-current");
  });

  it("opens and closes the mobile menu with the toggle button", async () => {
    render(<Navbar />);
    const toggle = screen.getByRole("button", { name: "Open menu" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: "Browse events" })).not.toBeInTheDocument();

    await userEvent.click(toggle);
    expect(screen.getByRole("button", { name: "Close menu" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "Browse events" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Close menu" }));
    expect(screen.queryByRole("link", { name: "Browse events" })).not.toBeInTheDocument();
  });

  it("closes the mobile menu with Escape and after choosing a link", async () => {
    render(<Navbar />);
    await userEvent.click(screen.getByRole("button", { name: "Open menu" }));
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("link", { name: "Browse events" })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Open menu" }));
    await userEvent.click(screen.getByRole("link", { name: "Browse events" }));
    expect(screen.queryByRole("link", { name: "Browse events" })).not.toBeInTheDocument();
  });
});
