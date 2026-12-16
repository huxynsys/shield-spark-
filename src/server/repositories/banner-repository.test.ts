import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ upload: vi.fn(), remove: vi.fn(), from: vi.fn() }));
vi.mock("@/server/supabase/admin", () => ({
  getSupabaseAdmin: () => ({
    storage: {
      from: (bucket: string) => {
        m.from(bucket);
        return { upload: m.upload, remove: m.remove, getPublicUrl: (p: string) => ({ data: { publicUrl: `https://demo.supabase.co/storage/v1/object/public/${bucket}/${p}` } }) };
      },
    },
  }),
}));
import { removeBannerObject, storeBannerObject } from "./banner-repository";
describe("banner repository", () => {
  beforeEach(() => vi.resetAllMocks());
  it("uploads to the banner bucket without overwriting and returns the public URL", async () => {
    m.upload.mockResolvedValue({ error: null });
    const bytes = new Uint8Array([1]);
    expect(await storeBannerObject("a.png", bytes, "image/png")).toEqual({
      path: "a.png",
      url: "https://demo.supabase.co/storage/v1/object/public/event-banners/a.png",
    });
    expect(m.from).toHaveBeenCalledWith("event-banners");
    expect(m.upload).toHaveBeenCalledWith("a.png", bytes, expect.objectContaining({ contentType: "image/png", upsert: false }));
  });
  it("throws a generic error when storage fails", async () => {
    m.upload.mockResolvedValue({ error: { message: "secret detail" } });
    await expect(storeBannerObject("a.png", new Uint8Array(), "image/png")).rejects.toThrow("Could not store the banner.");
    m.remove.mockResolvedValue({ error: { message: "x" } });
    await expect(removeBannerObject("a.png")).rejects.toThrow("Could not remove the banner.");
  });
});
