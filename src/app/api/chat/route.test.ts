import { describe, expect, it, vi } from "vitest";

const { handleChat } = vi.hoisted(() => ({ handleChat: vi.fn(async () => new Response("ok")) }));
vi.mock("@/server/handlers/chat-handler", () => ({ handleChat }));
import { POST } from "./route";

describe("POST /api/chat", () => {
  it("hands the request to the chat handler", async () => {
    const request = new Request("https://shieldspark.org/api/chat", { method: "POST" });
    await POST(request);
    expect(handleChat).toHaveBeenCalledWith(request);
  });
});
