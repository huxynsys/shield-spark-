import { beforeEach, describe, expect, it, vi } from "vitest";
const { saveRegistration } = vi.hoisted(() => ({ saveRegistration: vi.fn() }));
vi.mock("@/server/repositories/registration-repository", () => ({ registerForEvent: saveRegistration }));
import { parseRegistration, registerForEvent } from "./registration-service";
const ID = "3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34";
const valid = {
  name: "Asha Khan",
  email: "asha@mail.com",
  linkedinUrl: "https://linkedin.com/in/asha",
  participantType: "student",
  organisation: "FAST",
} as const;
describe("registerForEvent", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    saveRegistration.mockResolvedValue({ status: "registered", spotsLeft: 5 });
  });
  it("saves a valid registration and returns the database's answer", async () => {
    expect(await registerForEvent(ID, valid)).toEqual({ status: "registered", spotsLeft: 5 });
    expect(saveRegistration).toHaveBeenCalledWith({ eventId: ID, ...valid });
  });
  it("passes a CNIC on in the stored format", async () => {
    await registerForEvent(ID, { ...valid, cnic: "3520212345671" });
    expect(saveRegistration).toHaveBeenCalledWith({ eventId: ID, ...valid, cnic: "35202-1234567-1" });
  });
  it("trims the name and lowercases the email before saving, so duplicates match", async () => {
    await registerForEvent(ID, { ...valid, name: "  Asha Khan ", email: "  Asha@Mail.COM " });
    expect(saveRegistration).toHaveBeenCalledWith({ eventId: ID, ...valid });
  });
  it.each(["duplicate", "full", "closed", "past", "not_found", "cnic_required"])("returns the %s decision unchanged", async (status) => {
    saveRegistration.mockResolvedValue({ status, spotsLeft: 0 });
    expect(await registerForEvent(ID, valid)).toEqual({ status, spotsLeft: 0 });
  });
  it("returns a plain-language error per field and does not touch the database for bad input", async () => {
    const outcome = await registerForEvent(ID, { ...valid, name: "A", email: "nope" });
    expect(outcome).toEqual({
      status: "invalid",
      fieldErrors: { name: "Name must be at least 2 characters.", email: "Enter an email like name@mail.com." },
    });
    expect(saveRegistration).not.toHaveBeenCalled();
  });
  it.each([undefined, null, "text", 42, []])("rejects a body that is not an object (%j) as a form error", async (body) => {
    const outcome = await registerForEvent(ID, body);
    expect(outcome.status).toBe("invalid");
    expect(saveRegistration).not.toHaveBeenCalled();
  });
  it("reports unknown fields as a form problem, so a client cannot set extra values", async () => {
    const outcome = await registerForEvent(ID, { ...valid, role: "admin" });
    expect(outcome).toEqual({
      status: "invalid",
      fieldErrors: { form: "Something is wrong with the form. Please reload the page and try again." },
    });
    expect(saveRegistration).not.toHaveBeenCalled();
  });
  it.each(["a/b", "../x", "", "123", `${ID}/x`])("treats the malformed event ID %j as not found without any lookup", async (bad) => {
    expect(await registerForEvent(bad, valid)).toEqual({ status: "not_found", spotsLeft: 0 });
    expect(saveRegistration).not.toHaveBeenCalled();
  });
  it("lets a database failure through instead of reporting a false result", async () => {
    saveRegistration.mockRejectedValue(new Error("Could not register."));
    await expect(registerForEvent(ID, valid)).rejects.toThrow("Could not register.");
  });
});
describe("parseRegistration", () => {
  it("returns cleaned data for a valid form", () => {
    expect(parseRegistration({ ...valid, name: " Asha Khan ", email: " Asha@Mail.COM " })).toEqual({ ok: true, data: valid });
  });
  it("returns field errors without calling the database", () => {
    const result = parseRegistration({ ...valid, name: "A", email: "nope" });
    expect(result).toEqual({ ok: false, fieldErrors: expect.objectContaining({ name: expect.any(String), email: expect.any(String) }) });
    expect(saveRegistration).not.toHaveBeenCalled();
  });
});
