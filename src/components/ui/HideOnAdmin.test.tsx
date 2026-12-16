import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
const pathname = vi.fn();
vi.mock("next/navigation", () => ({ usePathname: () => pathname() }));
import { HideOnAdmin } from "./HideOnAdmin";
describe("HideOnAdmin", () => {
  beforeEach(() => vi.resetAllMocks());
  it.each(["/", "/events", "/administrators"])("shows its children on %s", (path) => {
    pathname.mockReturnValue(path);
    render(<HideOnAdmin>content</HideOnAdmin>);
    expect(screen.getByText("content")).toBeInTheDocument();
  });
  it.each(["/admin", "/admin/login", "/admin/events/new"])("hides its children on %s", (path) => {
    pathname.mockReturnValue(path);
    render(<HideOnAdmin>content</HideOnAdmin>);
    expect(screen.queryByText("content")).not.toBeInTheDocument();
  });
});
