export const MESSAGE_KINDS = ["contact", "collaboration"] as const;
export type MessageKind = (typeof MESSAGE_KINDS)[number];

/** A cleaned form submission. Collaboration messages also carry the sender's organisation or community. */
export type MessageData = { name: string; email: string; message: string; organisation?: string };
