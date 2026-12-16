import { describe, expect, it } from "vitest";
import { buildEmail, escapeHtml } from "./email-content";
const message = { name: "Asha <b>Khan</b>", email: "asha@mail.com", message: "Line one\nLine <script>alert(1)</script>" };
describe("escapeHtml", () => {
  it("escapes the five HTML characters", () => {
    expect(escapeHtml(`<a href="x">&'</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;");
  });
});
describe("buildEmail", () => {
  it("escapes visitor text in the HTML and keeps it as typed in the plain text", () => {
    const { html, text } = buildEmail({ kind: "contact", data: message });
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<b>Khan");
    expect(html).toContain("Line one<br>Line &lt;script&gt;");
    expect(text).toContain("Name: Asha <b>Khan</b>");
  });
  it("uses a fixed subject with no visitor text", () => {
    expect(buildEmail({ kind: "contact", data: message }).subject).toBe("ShieldSpark: new contact message");
    expect(buildEmail({ kind: "collaboration", data: { ...message, organisation: "Club" } }).subject).toBe("ShieldSpark: new collaboration inquiry");
    expect(buildEmail({ kind: "registration", eventTitle: "T", name: "n\r\nBcc: x", email: "e@mail.com" }).subject).toBe("ShieldSpark: new event registration");
  });
  it("includes the organisation only for collaborations", () => {
    expect(buildEmail({ kind: "collaboration", data: { ...message, organisation: "Cyber Club" } }).text).toContain("Organisation: Cyber Club");
    expect(buildEmail({ kind: "contact", data: message }).text).not.toContain("Organisation");
  });
  it("lists the event, name and email for a registration", () => {
    expect(buildEmail({ kind: "registration", eventTitle: "Intro to CTF", name: "Asha", email: "a@mail.com" }).text).toBe(
      "Event: Intro to CTF\nName: Asha\nEmail: a@mail.com",
    );
  });
});
