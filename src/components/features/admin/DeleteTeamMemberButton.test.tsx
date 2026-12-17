import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ del: vi.fn(), replace: vi.fn(), refresh: vi.fn() }));
vi.mock("@/lib/team-admin-client", () => ({ deleteTeamMemberRequest: m.del }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: m.replace, refresh: m.refresh }) }));
import { DeleteTeamMemberButton } from "./DeleteTeamMemberButton";
const start = async () => {
  render(<DeleteTeamMemberButton memberId="t1" name="Asha Khan" />);
  await userEvent.click(screen.getByRole("button", { name: "Delete team member" }));
};
describe("DeleteTeamMemberButton", () => {
  beforeEach(() => vi.resetAllMocks());
  it("asks first and can be cancelled", async () => {
    await start();
    expect(screen.getByRole("alertdialog")).toHaveTextContent("Delete “Asha Khan”?");
    await userEvent.click(screen.getByRole("button", { name: "Keep them" }));
    expect(m.del).not.toHaveBeenCalled();
  });
  it("deletes after confirmation and returns to the list", async () => {
    m.del.mockResolvedValue(null);
    await start();
    await userEvent.click(screen.getByRole("button", { name: "Yes, delete" }));
    expect(m.del).toHaveBeenCalledWith("t1");
    expect(m.replace).toHaveBeenCalledWith("/admin/team");
  });
  it("shows the error and stays when deleting fails", async () => {
    m.del.mockResolvedValue("Please sign in.");
    await start();
    await userEvent.click(screen.getByRole("button", { name: "Yes, delete" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Please sign in.");
    expect(m.replace).not.toHaveBeenCalled();
  });
});
