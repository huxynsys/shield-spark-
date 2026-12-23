import { describe, expect, it } from "vitest";
import type { EventRecord } from "@/types/event";
import { EMPTY_SETTINGS } from "@/types/content";
import { buildEventJsonLd, buildOrganizationJsonLd, serializeJsonLd } from "./json-ld";

const event: EventRecord = {
  id: "6f1c1c0e-0000-4000-8000-000000000001",
  title: "Intro to CTF",
  category: "ctf",
  description: "Learn the basics.",
  startsAt: "2030-05-01T12:00:00.000Z",
  platform: "Google Meet",
  speaker: null,
  bannerUrl: null,
  registrationDeadline: "2030-04-30T12:00:00.000Z",
  capacity: 50,
  registeredCount: 3,
  collectCnic: false,
  isCollaborative: false,
  partnerName: null,
  registrationUrl: null,
  createdAt: "2030-01-01T00:00:00.000Z",
};

describe("buildEventJsonLd", () => {
  it("describes the event with ShieldSpark as organizer and the event URL", () => {
    expect(buildEventJsonLd(event, "https://shieldspark.org")).toEqual({
      "@context": "https://schema.org",
      "@type": "Event",
      name: "Intro to CTF",
      description: "Learn the basics.",
      startDate: "2030-05-01T12:00:00.000Z",
      eventStatus: "https://schema.org/EventScheduled",
      location: { "@type": "Place", name: "Google Meet" },
      url: `https://shieldspark.org/events/${event.id}`,
      organizer: { "@type": "Organization", name: "ShieldSpark", url: "https://shieldspark.org" },
    });
  });
  it("adds the image and speaker only when they exist", () => {
    const data = buildEventJsonLd({ ...event, bannerUrl: "https://x.test/b.png", speaker: "Asha" }, "https://shieldspark.org");
    expect(data.image).toEqual(["https://x.test/b.png"]);
    expect(data.performer).toEqual({ "@type": "Person", name: "Asha" });
  });
});

describe("serializeJsonLd", () => {
  it("escapes < so text cannot close the script tag", () => {
    const text = serializeJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(text).not.toContain("<");
    expect(JSON.parse(text).name).toBe("</script><script>alert(1)</script>");
  });
});

describe("buildOrganizationJsonLd", () => {
  it("lists only the social links that are set, in a fixed order", () => {
    const data = buildOrganizationJsonLd(
      { ...EMPTY_SETTINGS, instagramUrl: "https://www.instagram.com/x", linkedinUrl: "https://www.linkedin.com/company/x/" },
      "https://shieldspark.org",
    );
    expect(data).toMatchObject({ "@type": "Organization", name: "ShieldSpark", url: "https://shieldspark.org" });
    expect(data.sameAs).toEqual(["https://www.linkedin.com/company/x/", "https://www.instagram.com/x"]);
  });
  it("leaves sameAs out when no link is set", () => {
    expect(buildOrganizationJsonLd(EMPTY_SETTINGS, "https://shieldspark.org")).not.toHaveProperty("sameAs");
  });
});
