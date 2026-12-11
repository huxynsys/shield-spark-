import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HomePage from "./page";

describe("HomePage", () => {
  it("shows the site name as the only h1 and the tagline", () => {
    render(<HomePage />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("ShieldSpark");
    expect(screen.getByText("Learn | Build | Secure | Innovate")).toBeInTheDocument();
  });
});
