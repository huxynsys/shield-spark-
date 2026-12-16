import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EMPTY_SETTINGS } from "@/types/content";
const { getSiteSettings } = vi.hoisted(() => ({ getSiteSettings: vi.fn() }));
vi.mock("@/server/services/content-service", () => ({ getSiteSettings }));
vi.mock("@/components/features/MessageForm", () => ({ MessageForm: ({ kind }: { kind: string }) => <form aria-label={`${kind} form`} /> }));
import ContactPage, { metadata } from "./page";
describe("ContactPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    getSiteSettings.mockResolvedValue(EMPTY_SETTINGS);
  });
  it("has one main, one h1 and the contact form", async () => {
    render(await ContactPage());
    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "Contact Us" })).toBeInTheDocument();
    expect(screen.getByRole("form", { name: "contact form" })).toBeInTheDocument();
    expect(metadata.title).toBe("Contact Us");
  });
  it("hides the channels section when no email or link is set", async () => {
    render(await ContactPage());
    expect(screen.queryByRole("heading", { name: "Reach Us" })).not.toBeInTheDocument();
  });
  it("shows the email and the social links that are set", async () => {
    getSiteSettings.mockResolvedValue({ ...EMPTY_SETTINGS, contactEmail: "hi@example.com", linkedinUrl: "https://linkedin.com/company/x" });
    render(await ContactPage());
    expect(screen.getByRole("link", { name: "hi@example.com" })).toHaveAttribute("href", "mailto:hi@example.com");
    expect(screen.getByRole("link", { name: /LinkedIn/ })).toHaveAttribute("href", "https://linkedin.com/company/x");
    expect(screen.queryByRole("link", { name: /Instagram/ })).not.toBeInTheDocument();
  });
});
