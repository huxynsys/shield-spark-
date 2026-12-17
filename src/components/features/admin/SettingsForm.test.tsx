import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ save: vi.fn() }));
vi.mock("@/lib/content-admin-client", () => ({ saveSettingsRequest: m.save }));
import { SettingsForm } from "./SettingsForm";
const settings = { contactEmail: "hi@club.org", linkedinUrl: null, instagramUrl: null, whatsappUrl: null };
describe("SettingsForm", () => {
  beforeEach(() => vi.resetAllMocks());
  it("starts with the saved values and sends blanks for unset ones", async () => {
    m.save.mockResolvedValue({ kind: "saved" });
    render(<SettingsForm settings={settings} />);
    expect(screen.getByLabelText("Contact email")).toHaveValue("hi@club.org");
    await userEvent.type(screen.getByLabelText("LinkedIn link"), "https://linkedin.com/company/x");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(m.save).toHaveBeenCalledWith({ contactEmail: "hi@club.org", linkedinUrl: "https://linkedin.com/company/x", instagramUrl: "", whatsappUrl: "" });
    expect(screen.getByRole("status")).toHaveTextContent("Saved");
  });
  it("shows a field error next to the field and keeps the typed value", async () => {
    m.save.mockResolvedValue({ kind: "invalid", fieldErrors: { linkedinUrl: "Use a linkedin.com link." } });
    render(<SettingsForm settings={settings} />);
    await userEvent.type(screen.getByLabelText("LinkedIn link"), "https://x.example");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(screen.getByText("Use a linkedin.com link.")).toBeInTheDocument();
    expect(screen.getByLabelText("LinkedIn link")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("LinkedIn link")).toHaveValue("https://x.example");
    expect(screen.queryByRole("status")).toBeNull();
  });
  it("shows a general failure", async () => {
    m.save.mockResolvedValue({ kind: "failed", message: "We could not reach the server." });
    render(<SettingsForm settings={settings} />);
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(screen.getByRole("alert")).toHaveTextContent("We could not reach the server.");
  });
});
