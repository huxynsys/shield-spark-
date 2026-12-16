import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button } from "./Button";

describe("Button", () => {
  it("renders a link when href is given", () => {
    render(<Button href="/events">Browse events</Button>);
    expect(screen.getByRole("link", { name: "Browse events" })).toHaveAttribute("href", "/events");
  });

  it("opens external links in a new tab safely and says so to screen readers", () => {
    render(<Button href="https://www.linkedin.com/company/shieldspark" external>LinkedIn</Button>);
    const link = screen.getByRole("link", { name: "LinkedIn (opens in a new tab)" });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("keeps internal links in the same tab", () => {
    render(<Button href="/contact">Contact us</Button>);
    expect(screen.getByRole("link", { name: "Contact us" })).not.toHaveAttribute("target");
  });

  it("renders a button of type button by default and calls onClick", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Register</Button>);
    const button = screen.getByRole("button", { name: "Register" });
    expect(button).toHaveAttribute("type", "button");
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("does not fire onClick when disabled", async () => {
    const onClick = vi.fn();
    render(<Button disabled onClick={onClick}>Registering...</Button>);
    await userEvent.click(screen.getByRole("button"));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("uses the gradient style for primary and an outline for secondary", () => {
    render(
      <>
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
      </>,
    );
    expect(screen.getByRole("button", { name: "Primary" }).className).toContain("bg-linear-to-r");
    expect(screen.getByRole("button", { name: "Secondary" }).className).toContain("border");
  });
});

describe("Button download", () => {
  it("is a plain link that downloads the file, and says so to screen readers", () => {
    render(<Button href="/api/events/abc/calendar" download>Add to calendar</Button>);
    const link = screen.getByRole("link", { name: "Add to calendar (downloads a file)" });
    expect(link).toHaveAttribute("href", "/api/events/abc/calendar");
    expect(link).toHaveAttribute("download");
    expect(link).not.toHaveAttribute("target");
  });
});
