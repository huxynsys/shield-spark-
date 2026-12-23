import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EventRecord } from "@/types/event";

const { getEvent, notFound } = vi.hoisted(() => ({
  getEvent: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));
vi.mock("@/server/services/event-service", () => ({ getEvent }));
vi.mock("next/navigation", () => ({ notFound }));
vi.mock("next/image", () => ({ default: () => null }));

import EventPage, { generateMetadata } from "./page";

const ID = "3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34";
const params = (id = ID) => ({ params: Promise.resolve({ id }) });
const event = (patch: Partial<EventRecord> = {}): EventRecord => ({
  id: ID,
  title: "Intro to Capture The Flag",
  category: "ctf",
  description: "A beginner friendly CTF.",
  startsAt: "2099-01-20T10:00:00Z",
  platform: "Google Meet",
  speaker: null,
  bannerUrl: null,
  registrationDeadline: "2099-01-18T10:00:00Z",
  capacity: 10,
  registeredCount: 0,
  collectCnic: false,
  isCollaborative: false,
  partnerName: null,
  registrationUrl: null,
  createdAt: "2098-12-01T00:00:00Z",
  ...patch,
});

describe("EventPage", () => {
  beforeEach(() => vi.clearAllMocks());

  it("renders one main landmark with the event inside", async () => {
    getEvent.mockResolvedValue(event());
    render(await EventPage(params()));
    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "Intro to Capture The Flag" })).toBeInTheDocument();
    expect(getEvent).toHaveBeenCalledWith(ID);
  });

  it("adds Event JSON-LD that admin text cannot break out of", async () => {
    getEvent.mockResolvedValue(event({ title: "</script><b>x" }));
    const { container } = render(await EventPage(params()));
    const script = container.querySelector('script[type="application/ld+json"]');
    expect(script?.innerHTML).not.toContain("<");
    expect(JSON.parse(script?.textContent ?? "")).toMatchObject({ "@type": "Event", name: "</script><b>x", organizer: { name: "ShieldSpark" } });
  });
  it("answers not found when there is no such event, including a malformed ID", async () => {
    getEvent.mockResolvedValue(null);
    await expect(EventPage(params("not-a-uuid"))).rejects.toThrow("NEXT_NOT_FOUND");
    expect(notFound).toHaveBeenCalledTimes(1);
  });

  it("lets a database failure through instead of pretending the event does not exist", async () => {
    getEvent.mockRejectedValue(new Error("db down"));
    await expect(EventPage(params())).rejects.toThrow("db down");
    expect(notFound).not.toHaveBeenCalled();
  });
});

describe("generateMetadata", () => {
  beforeEach(() => vi.clearAllMocks());

  it("uses the event title and description", async () => {
    getEvent.mockResolvedValue(event());
    expect(await generateMetadata(params())).toMatchObject({ title: "Intro to Capture The Flag", description: "A beginner friendly CTF.", openGraph: { title: "Intro to Capture The Flag | ShieldSpark" } });
  });

  it("keeps the title and description within the length limits in seo.md", async () => {
    getEvent.mockResolvedValue(event({ title: "A very long event title ".repeat(4).trim(), description: "word ".repeat(100).trim() }));
    const metadata = await generateMetadata(params());
    expect(Array.from(String(metadata.title)).length + " | ShieldSpark".length).toBeLessThanOrEqual(60);
    expect(Array.from(String(metadata.description)).length).toBeLessThanOrEqual(160);
  });

  it("marks a missing event as not indexable", async () => {
    getEvent.mockResolvedValue(null);
    expect(await generateMetadata(params())).toEqual({ title: "Event not found", robots: { index: false } });
  });
});
