import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Achievement } from "@/types/content";
const m = vi.hoisted(() => ({ create: vi.fn(), update: vi.fn(), del: vi.fn(), refresh: vi.fn() }));
vi.mock("@/lib/content-admin-client", () => ({ createAchievementRequest: m.create, updateAchievementRequest: m.update, deleteAchievementRequest: m.del }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: m.refresh }) }));
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));
import { AchievementForm } from "./AchievementForm";

const SUPABASE = "https://demo.supabase.co";
const item: Achievement = { id: "a1", kind: "milestone", label: "Events held", value: "12", details: null, issuer: null, receivedOn: null, imageUrl: null, sortOrder: 3 };
const award: Achievement = {
  ...item,
  id: "w1",
  kind: "award",
  label: "Best Community",
  value: null,
  details: "National cyber fest.",
  issuer: "NCSA",
  receivedOn: "2024-11-02",
  imageUrl: `${SUPABASE}/storage/v1/object/public/achievement-images/a.png`,
};
const sent = (mock: typeof m.create, call = 0) => Object.fromEntries((mock.mock.calls[call].at(-1) as FormData).entries());
const png = (size = 1) => new File([new Uint8Array(size)], "a.png", { type: "image/png" });

describe("AchievementForm", () => {
  beforeEach(() => vi.resetAllMocks());
  afterEach(() => vi.unstubAllEnvs());

  it("adds a milestone, sending only its fields, then clears the form and refreshes", async () => {
    m.create.mockResolvedValue({ kind: "saved" });
    render(<AchievementForm />);
    expect(screen.queryByLabelText("Picture")).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Title"), "Members");
    await userEvent.type(screen.getByLabelText("Value"), "150");
    await userEvent.click(screen.getByRole("button", { name: "Add achievement" }));
    expect(sent(m.create)).toEqual({ kind: "milestone", label: "Members", value: "150", sortOrder: "0" });
    expect(screen.getByLabelText("Title")).toHaveValue("");
    expect(m.refresh).toHaveBeenCalled();
  });

  it("for an award, shows details, giver, date and picture instead of a value, and sends the picture", async () => {
    m.create.mockResolvedValue({ kind: "saved" });
    render(<AchievementForm />);
    const user = userEvent.setup();
    await user.selectOptions(screen.getByLabelText("Type"), "award");
    expect(screen.queryByLabelText("Value")).not.toBeInTheDocument();
    await user.type(screen.getByLabelText("Title"), "Best Community");
    await user.type(screen.getByLabelText("Details"), "National cyber fest.");
    await user.type(screen.getByLabelText("Received from (optional)"), "NCSA");
    await user.type(screen.getByLabelText("Date received (optional)"), "2024-11-02");
    await user.upload(screen.getByLabelText("Picture"), png());
    await user.click(screen.getByRole("button", { name: "Add achievement" }));
    const body = sent(m.create);
    expect(body).toMatchObject({ kind: "award", label: "Best Community", details: "National cyber fest.", issuer: "NCSA", receivedOn: "2024-11-02" });
    expect(body.image).toBeInstanceOf(File);
    expect(body).not.toHaveProperty("value");
  });

  it.each(["shield", "award", "certificate"])("asks for a picture before sending a new %s", async (kind) => {
    render(<AchievementForm />);
    await userEvent.selectOptions(screen.getByLabelText("Type"), kind);
    await userEvent.click(screen.getByRole("button", { name: "Add achievement" }));
    expect(m.create).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Picture")).toHaveAccessibleDescription(/Add a picture of the shield, award or certificate\./);
  });

  it("refuses a picture over the size limit in the browser", async () => {
    render(<AchievementForm />);
    await userEvent.selectOptions(screen.getByLabelText("Type"), "certificate");
    await userEvent.upload(screen.getByLabelText("Picture"), png(700 * 1024 + 1));
    await userEvent.click(screen.getByRole("button", { name: "Add achievement" }));
    expect(m.create).not.toHaveBeenCalled();
    expect(screen.getByText("The picture must be 700 KB or smaller.")).toBeInTheDocument();
  });

  it("edits an award with its current picture, without needing a new file", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", SUPABASE);
    m.update.mockResolvedValue({ kind: "saved" });
    render(<AchievementForm achievement={award} />);
    expect(screen.getByRole("img", { name: "Current picture of Best Community" })).toBeInTheDocument();
    expect(screen.getByLabelText("Details")).toHaveValue("National cyber fest.");
    expect(screen.getByLabelText("Date received (optional)")).toHaveValue("2024-11-02");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(m.update.mock.calls[0][0]).toBe("w1");
    expect(sent(m.update)).not.toHaveProperty("image");
  });

  it("edits a milestone with the current values", async () => {
    m.update.mockResolvedValue({ kind: "saved" });
    render(<AchievementForm achievement={item} />);
    await userEvent.clear(screen.getByLabelText("Value"));
    await userEvent.type(screen.getByLabelText("Value"), "13");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(sent(m.update)).toEqual({ kind: "milestone", label: "Events held", value: "13", sortOrder: "3" });
  });

  it("shows field errors from the server", async () => {
    m.create.mockResolvedValue({ kind: "invalid", fieldErrors: { label: "Title must be at least 2 characters." } });
    render(<AchievementForm />);
    await userEvent.click(screen.getByRole("button", { name: "Add achievement" }));
    expect(screen.getByText("Title must be at least 2 characters.")).toBeInTheDocument();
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
