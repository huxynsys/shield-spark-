import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Hero } from "./Hero";

describe("Hero", () => {
  it("has one h1 with the primary keyword", () => {
    render(<Hero />);
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent(/cybersecurity/i);
  });

  it("shows the tagline from the brand brief", () => {
    render(<Hero />);
    expect(screen.getByText("Learn | Build | Secure | Innovate")).toBeInTheDocument();
  });

  it("has a Browse events call to action and a beginner path to the FAQ", () => {
    render(<Hero />);
    expect(screen.getByRole("link", { name: "Browse events" })).toHaveAttribute("href", "/events");
    expect(screen.getByRole("link", { name: "New here? Start here" })).toHaveAttribute("href", "#faq");
  });
  it("shows the logo image", () => {
    render(<Hero />);
    expect(screen.getByRole("img", { name: /ShieldSpark logo/ })).toBeInTheDocument();
  });
});
