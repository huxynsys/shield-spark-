import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ storeBannerObject: vi.fn(), removeBannerObject: vi.fn() }));
vi.mock("@/server/repositories/banner-repository", () => m);
import { checkBanner, detectImageType, discardBanner, ownBannerPath, storeBanner } from "./banner-service";
const JPEG = [0xff, 0xd8, 0xff, 0xe0, 1, 2];
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0];
const WEBP = [0x52, 0x49, 0x46, 0x46, 9, 9, 9, 9, 0x57, 0x45, 0x42, 0x50];
const file = (bytes: number[] | Uint8Array, name = "x.png", type = "image/png") => new File([new Uint8Array(bytes)], name, { type });
describe("detectImageType", () => {
  it("recognises JPEG, PNG and WebP by their first bytes", () => {
    expect(detectImageType(new Uint8Array(JPEG))).toBe("image/jpeg");
    expect(detectImageType(new Uint8Array(PNG))).toBe("image/png");
    expect(detectImageType(new Uint8Array(WEBP))).toBe("image/webp");
  });
  it("refuses everything else, including a RIFF file that is not WebP", () => {
    expect(detectImageType(new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'/>"))).toBeNull();
    expect(detectImageType(new TextEncoder().encode("GIF89a"))).toBeNull();
    expect(detectImageType(new Uint8Array([0x52, 0x49, 0x46, 0x46, 9, 9, 9, 9, 0x57, 0x41, 0x56, 0x45]))).toBeNull();
    expect(detectImageType(new Uint8Array())).toBeNull();
  });
});
describe("checkBanner", () => {
  it("accepts a real image and ignores the type the browser claims", async () => {
    const result = await checkBanner(file(JPEG, "a.png", "image/png"));
    expect(result).toMatchObject({ ok: true, type: "image/jpeg" });
  });
  it("refuses a script or SVG renamed to .png even when it claims image/png", async () => {
    const result = await checkBanner(file(new TextEncoder().encode("<script>alert(1)</script>")));
    expect(result).toEqual({ ok: false, message: "The banner must be a JPEG, PNG or WebP image." });
  });
  it("allows exactly 500 KB and refuses one byte more", async () => {
    const at = new Uint8Array(500 * 1024);
    at.set(JPEG);
    expect((await checkBanner(file(at))).ok).toBe(true);
    const over = new Uint8Array(500 * 1024 + 1);
    over.set(JPEG);
    expect(await checkBanner(file(over))).toEqual({ ok: false, message: "The banner must be 500 KB or smaller." });
  });
  it("refuses an empty file", async () => {
    expect((await checkBanner(file([]))).ok).toBe(false);
  });
});
describe("storeBanner and discardBanner", () => {
  beforeEach(() => vi.resetAllMocks());
  it("stores under a random name with the extension from the detected type, never the uploaded name", async () => {
    m.storeBannerObject.mockImplementation(async (path: string) => ({ url: `https://x/${path}`, path }));
    const a = await storeBanner({ bytes: new Uint8Array(PNG), type: "image/png" });
    const b = await storeBanner({ bytes: new Uint8Array(PNG), type: "image/png" });
    expect(a.path).toMatch(/^[0-9a-f-]{36}\.png$/);
    expect(a.path).not.toBe(b.path);
    expect(m.storeBannerObject).toHaveBeenCalledWith(a.path, expect.any(Uint8Array), "image/png", "event-banners");
  });
  it("discardBanner never throws", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    m.removeBannerObject.mockRejectedValue(new Error("down"));
    await expect(discardBanner("a.png")).resolves.toBeUndefined();
  });
});
describe("ownBannerPath", () => {
  const base = "https://demo.supabase.co/storage/v1/object/public/event-banners";
  const name = "11111111-2222-4333-8444-555555555555.webp";
  it("returns the file name of a banner we stored", () => {
    expect(ownBannerPath(`${base}/${name}`, "https://demo.supabase.co")).toBe(name);
  });
  it.each([
    ["no banner", null],
    ["another site", `https://example.com/storage/v1/object/public/event-banners/${name}`],
    ["another bucket", `https://demo.supabase.co/storage/v1/object/public/other/${name}`],
    ["a name that is not ours", `${base}/logo.png`],
    ["a sub-folder path", `${base}/x/${name}`],
    ["a traversal attempt", `${base}/..%2F${name}`],
  ])("returns null for %s", (_n, url) => {
    expect(ownBannerPath(url, "https://demo.supabase.co")).toBeNull();
  });
});
