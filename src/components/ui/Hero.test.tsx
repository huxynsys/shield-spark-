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

  it("has a single Browse events call to action linking to /events", () => {
    render(<Hero />);
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveTextContent("Browse events");
    expect(links[0]).toHaveAttribute("href", "/events");
  });
});
