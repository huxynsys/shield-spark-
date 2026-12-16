import { z } from "zod";
import { emailAddress, multiLineText, singleLineText } from "./shared";

export const MESSAGE_LIMITS = {
  name: { min: 2, max: 80 },
  organisation: { min: 2, max: 120 },
  message: { min: 10, max: 2000 },
} as const;

const common = {
  name: singleLineText("Name", MESSAGE_LIMITS.name.min, MESSAGE_LIMITS.name.max),
  email: emailAddress,
  message: multiLineText("Message", MESSAGE_LIMITS.message.min, MESSAGE_LIMITS.message.max),
};

/** The Contact page form. Unknown fields are rejected. */
export const contactSchema = z.strictObject(common);

/** The Collaborations form: the same fields plus who the sender represents. */
export const collaborationSchema = z.strictObject({
  ...common,
  organisation: singleLineText("Organisation", MESSAGE_LIMITS.organisation.min, MESSAGE_LIMITS.organisation.max),
});
