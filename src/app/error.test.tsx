import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import ErrorPage from "./error";
import GlobalError from "./global-error";

const secret = Object.assign(new Error("db password=hunter2 at /srv/app/x.ts"), { digest: "abc123" });

describe("ErrorPage", () => {
  it("never shows the error message, gives the reference, and retries", async () => {
    const retry = vi.fn();
    const { container } = render(<ErrorPage error={secret} retry={retry} />);
    expect(screen.getByRole("heading", { level: 1, name: "Something went wrong" })).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/hunter2|\/srv\//);
    expect(screen.getByText("Reference: abc123")).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "Go to the home page" })).toHaveAttribute("href", "/");
  });
  it("shows no reference when there is none", () => {
    render(<ErrorPage error={new Error("x")} retry={vi.fn()} />);
    expect(screen.queryByText(/Reference:/)).not.toBeInTheDocument();
  });
});

describe("GlobalError", () => {
  it("renders a whole document without the error details", () => {
    const html = renderToStaticMarkup(<GlobalError error={secret} retry={vi.fn()} />);
    expect(html).toMatch(/^<html lang="en">/);
    expect(html).toContain("Something went wrong");
    expect(html).not.toMatch(/hunter2|abc123/);
  });
});
