import { describe, expect, it, vi } from "vitest";

const { submitMessage } = vi.hoisted(() => ({ submitMessage: vi.fn(async () => new Response("ok")) }));
vi.mock("@/server/handlers/message-handler", () => ({ submitMessage }));

import { POST } from "./route";

describe("POST /api/contact", () => {
  it("hands the request to the shared handler as a contact message", async () => {
    const request = new Request("https://shieldspark.org/api/contact", { method: "POST" });
    await POST(request);
    expect(submitMessage).toHaveBeenCalledWith(request, "contact");
  });
});
