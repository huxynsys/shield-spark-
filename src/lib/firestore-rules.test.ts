import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Static check only. Run the Firebase console Rules Playground for a real simulation.
const rules = readFileSync("firestore.rules", "utf8");

describe("firestore.rules", () => {
  it("denies all client writes", () => {
    expect(rules).not.toMatch(/allow\s+(write|create|update|delete)[^;]*:\s*if\s+true/);
    expect(rules).not.toMatch(/allow\s+read,\s*write[^;]*:\s*if\s+true/);
  });

  it("only allows public reads on events", () => {
    const publicReads = [...rules.matchAll(/match\s+(\S+)\s*\{[^{}]*allow\s+read:\s*if\s+true/g)].map((m) => m[1]);
    expect(publicReads).toEqual(["/events/{eventId}"]);
  });

  it("keeps registrations private and ends with a deny-all rule", () => {
    expect(rules).toMatch(/registrations\/\{registrationId\}\s*\{\s*allow read, write: if false;/);
    expect(rules).toMatch(/match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  });
});
