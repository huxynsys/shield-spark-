import { describe, expect, it } from "vitest";
import { eventsHref } from "./events-url";

describe("eventsHref", () => {
  it("is the plain events page when no list has moved", () => {
    expect(eventsHref({})).toBe("/events");
    expect(eventsHref({ upcoming: null, past: "" })).toBe("/events");
  });

  it("keeps each list's position and can jump to a section", () => {
    expect(eventsHref({ upcoming: "abc" }, "upcoming")).toBe("/events?upcoming=abc#upcoming");
    expect(eventsHref({ upcoming: "abc", past: "xyz" }, "past")).toBe("/events?upcoming=abc&past=xyz#past");
  });

  it("encodes anything unsafe so a cursor cannot add its own parameters or a fragment", () => {
    const href = eventsHref({ upcoming: "a&past=evil#x" });
    expect(href).toBe("/events?upcoming=a%26past%3Devil%23x");
    expect(new URL(href, "http://localhost").searchParams.get("past")).toBeNull();
  });

  it("adds the category first, and keeps it with the page positions", () => {
    expect(eventsHref({ category: "ctf" })).toBe("/events?category=ctf");
    expect(eventsHref({ category: "ctf", upcoming: "abc", past: "xyz" }, "past")).toBe("/events?category=ctf&upcoming=abc&past=xyz#past");
    expect(eventsHref({ category: null })).toBe("/events");
  });

  it("encodes a category value so it cannot add its own parameters", () => {
    const href = eventsHref({ category: "ctf&past=evil" });
    expect(new URL(href, "http://localhost").searchParams.get("past")).toBeNull();
  });
});
