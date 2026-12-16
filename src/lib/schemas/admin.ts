import { z } from "zod";
/** Admin login. The password is never trimmed or changed, only length-capped. */
export const loginSchema = z.strictObject({
  email: z.email("Enter a valid email address.").max(254).transform((value) => value.trim().toLowerCase()),
  password: z.string().min(1, "Enter your password.").max(200, "Password is too long."),
});
export type LoginInput = z.infer<typeof loginSchema>;
