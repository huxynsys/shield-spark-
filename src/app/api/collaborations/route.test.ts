import { describe, expect, it, vi } from "vitest";

const { submitMessage } = vi.hoisted(() => ({ submitMessage: vi.fn(async () => new Response("ok")) }));
vi.mock("@/server/handlers/message-handler", () => ({ submitMessage }));

import { POST } from "./route";

describe("POST /api/collaborations", () => {
  it("hands the request to the shared handler as a collaboration inquiry", async () => {
    const request = new Request("https://shieldspark.org/api/collaborations", { method: "POST" });
    await POST(request);
    expect(submitMessage).toHaveBeenCalledWith(request, "collaboration");
  });
});
