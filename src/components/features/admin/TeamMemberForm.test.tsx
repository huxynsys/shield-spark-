import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ create: vi.fn(), update: vi.fn(), replace: vi.fn(), refresh: vi.fn() }));
vi.mock("@/lib/team-admin-client", () => ({ createTeamMemberRequest: m.create, updateTeamMemberRequest: m.update }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: m.replace, refresh: m.refresh }) }));
import { TeamMemberForm } from "./TeamMemberForm";
const member = { id: "t1", name: "Asha Khan", role: "Founder", skills: "OSINT", linkedinUrl: null, photoUrl: "https://demo.supabase.co/storage/v1/object/public/team-photos/a.png", sortOrder: 4, published: false };
describe("TeamMemberForm", () => {
  beforeEach(() => vi.resetAllMocks());
  it("sends the typed fields to create and returns to the list", async () => {
    m.create.mockResolvedValue({ kind: "saved" });
    render(<TeamMemberForm />);
    await userEvent.type(screen.getByLabelText("Name"), "Ravi Rao");
    await userEvent.type(screen.getByLabelText("Role"), "Lead");
    await userEvent.click(screen.getByRole("button", { name: "Add team member" }));
    const body = m.create.mock.calls[0][0] as FormData;
    expect([body.get("name"), body.get("role"), body.get("published"), body.get("sortOrder")]).toEqual(["Ravi Rao", "Lead", "true", "0"]);
    expect(m.replace).toHaveBeenCalledWith("/admin/team");
  });
  it("edits with the current values, the hidden state and the remove-photo choice", async () => {
    m.update.mockResolvedValue({ kind: "saved" });
    render(<TeamMemberForm member={member} />);
    expect(screen.getByLabelText("Name")).toHaveValue("Asha Khan");
    expect(screen.getByLabelText("Show on the Our Team page")).not.toBeChecked();
    await userEvent.click(screen.getByLabelText("Remove the current photo"));
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    const [id, body] = m.update.mock.calls[0] as [string, FormData];
    expect(id).toBe("t1");
    expect([body.get("published"), body.get("removePhoto"), body.get("sortOrder")]).toEqual(["false", "true", "4"]);
  });
  it("shows server field errors in a summary and keeps the typed values", async () => {
    m.create.mockResolvedValue({ kind: "invalid", fieldErrors: { name: "Name must be at least 2 characters." } });
    render(<TeamMemberForm />);
    await userEvent.type(screen.getByLabelText("Name"), "R");
    await userEvent.click(screen.getByRole("button", { name: "Add team member" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Name must be at least 2 characters.");
    expect(screen.getByLabelText("Name")).toHaveValue("R");
    expect(screen.getByLabelText("Name")).toHaveAttribute("aria-invalid", "true");
  });
  it("blocks a photo over 700 KB before sending", async () => {
    render(<TeamMemberForm />);
    const big = new File([new Uint8Array(700 * 1024 + 1)], "big.png", { type: "image/png" });
    await userEvent.upload(screen.getByLabelText("Photo (optional)"), big);
    await userEvent.type(screen.getByLabelText("Name"), "Ravi");
    await userEvent.click(screen.getByRole("button", { name: "Add team member" }));
    expect(m.create).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("700 KB");
  });
  it("shows a general failure message", async () => {
    m.create.mockResolvedValue({ kind: "failed", message: "We could not reach the server." });
    render(<TeamMemberForm />);
    await userEvent.click(screen.getByRole("button", { name: "Add team member" }));
    expect(screen.getByRole("alert")).toHaveTextContent("We could not reach the server.");
  });
});
