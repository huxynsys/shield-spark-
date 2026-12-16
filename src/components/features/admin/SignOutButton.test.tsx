import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ signOut: vi.fn(), replace: vi.fn(), refresh: vi.fn() }));
vi.mock("@/lib/admin-client", () => ({ signOut: m.signOut }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: m.replace, refresh: m.refresh }) }));
import { SignOutButton } from "./SignOutButton";
describe("SignOutButton", () => {
  beforeEach(() => vi.resetAllMocks());
  it("signs out and goes to the login page", async () => {
    m.signOut.mockResolvedValue(true);
    render(<SignOutButton />);
    await userEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(m.replace).toHaveBeenCalledWith("/admin/login");
  });
  it("stays put and says so when sign-out fails", async () => {
    m.signOut.mockResolvedValue(false);
    render(<SignOutButton />);
    await userEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not sign out");
    expect(m.replace).not.toHaveBeenCalled();
  });
});
