import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ create: vi.fn(), update: vi.fn(), del: vi.fn(), refresh: vi.fn() }));
vi.mock("@/lib/content-admin-client", () => ({ createAchievementRequest: m.create, updateAchievementRequest: m.update, deleteAchievementRequest: m.del }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: m.refresh }) }));
import { AchievementForm } from "./AchievementForm";
const item = { id: "a1", label: "Events held", value: "12", sortOrder: 3 };
describe("AchievementForm", () => {
  beforeEach(() => vi.resetAllMocks());
  it("adds an achievement, then clears the form and refreshes", async () => {
    m.create.mockResolvedValue({ kind: "saved" });
    render(<AchievementForm />);
    await userEvent.type(screen.getByLabelText("Label"), "Members");
    await userEvent.type(screen.getByLabelText("Value"), "150");
    await userEvent.click(screen.getByRole("button", { name: "Add achievement" }));
    expect(m.create).toHaveBeenCalledWith({ label: "Members", value: "150", sortOrder: "0" });
    expect(screen.getByLabelText("Label")).toHaveValue("");
    expect(m.refresh).toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
  });
  it("edits with the current values", async () => {
    m.update.mockResolvedValue({ kind: "saved" });
    render(<AchievementForm achievement={item} />);
    await userEvent.clear(screen.getByLabelText("Value"));
    await userEvent.type(screen.getByLabelText("Value"), "13");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(m.update).toHaveBeenCalledWith("a1", { label: "Events held", value: "13", sortOrder: "3" });
  });
  it("shows field errors", async () => {
    m.create.mockResolvedValue({ kind: "invalid", fieldErrors: { label: "Label must be at least 2 characters." } });
    render(<AchievementForm />);
    await userEvent.click(screen.getByRole("button", { name: "Add achievement" }));
    expect(screen.getByText("Label must be at least 2 characters.")).toBeInTheDocument();
  });
  it("asks before deleting, then deletes", async () => {
    m.del.mockResolvedValue(null);
    render(<AchievementForm achievement={item} />);
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(m.del).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Keep it" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    await userEvent.click(screen.getByRole("button", { name: /Yes, delete/ }));
    expect(m.del).toHaveBeenCalledWith("a1");
    expect(m.refresh).toHaveBeenCalled();
  });
  it("shows a delete failure and does not refresh", async () => {
    m.del.mockResolvedValue("Please sign in.");
    render(<AchievementForm achievement={item} />);
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    await userEvent.click(screen.getByRole("button", { name: /Yes, delete/ }));
    expect(screen.getByRole("status")).toHaveTextContent("Please sign in.");
    expect(m.refresh).not.toHaveBeenCalled();
  });
});
