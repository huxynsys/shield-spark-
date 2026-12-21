import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CategoryName } from "./CategoryName";

describe("CategoryName", () => {
  it("explains CTF and leaves plain words alone", () => {
    const { container, rerender } = render(<CategoryName category="ctf" />);
    expect(screen.getByTitle("Capture The Flag")).toHaveTextContent("CTF");
    rerender(<CategoryName category="workshop" />);
    expect(container).toHaveTextContent("Workshop");
    expect(container.querySelector("abbr")).toBeNull();
  });
});
