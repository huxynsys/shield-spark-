import { describe, expect, it } from "vitest";
import { z } from "zod";
import { fieldErrors } from "./field-errors";

describe("fieldErrors", () => {
  const schema = z.strictObject({ name: z.string().min(2, "Too short."), email: z.email("Bad email.") });

  it("keeps the first message for each field", () => {
    const result = schema.safeParse({ name: "A", email: "x" });
    expect(!result.success && fieldErrors(result.error)).toEqual({ name: "Too short.", email: "Bad email." });
  });

  it("puts problems with the form as a whole, such as unknown fields, under form", () => {
    const result = schema.safeParse({ name: "Asha", email: "a@b.co", extra: 1 });
    expect(!result.success && fieldErrors(result.error)).toEqual({
      form: "Something is wrong with the form. Please reload the page and try again.",
    });
  });

  it("puts a body that is not an object under form", () => {
    const result = schema.safeParse("text");
    expect(!result.success && Object.keys(fieldErrors(result.error))).toEqual(["form"]);
  });
});
