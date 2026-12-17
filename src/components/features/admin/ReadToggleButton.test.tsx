import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ setReadRequest: vi.fn(), refresh: vi.fn() }));
vi.mock("@/lib/inbox-client", () => ({ setReadRequest: m.setReadRequest }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: m.refresh }) }));
import { ReadToggleButton } from "./ReadToggleButton";
describe("ReadToggleButton", () => {
  beforeEach(() => vi.resetAllMocks());
  it("offers the opposite of the current state", () => {
    const { unmount } = render(<ReadToggleButton id="m1" read={false} />);
    expect(screen.getByRole("button", { name: "Mark as read" })).toBeInTheDocument();
    unmount();
    render(<ReadToggleButton id="m1" read />);
    expect(screen.getByRole("button", { name: "Mark as unread" })).toBeInTheDocument();
  });
  it("sends the new state and refreshes the list", async () => {
    m.setReadRequest.mockResolvedValue(null);
    render(<ReadToggleButton id="m1" read={false} />);
    await userEvent.click(screen.getByRole("button", { name: "Mark as read" }));
    expect(m.setReadRequest).toHaveBeenCalledWith("m1", true);
    expect(m.refresh).toHaveBeenCalled();
  });
  it("shows the error and does not refresh when saving fails", async () => {
    m.setReadRequest.mockResolvedValue("Please sign in.");
    render(<ReadToggleButton id="m1" read={false} />);
    await userEvent.click(screen.getByRole("button", { name: "Mark as read" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Please sign in.");
    expect(m.refresh).not.toHaveBeenCalled();
  });
});
