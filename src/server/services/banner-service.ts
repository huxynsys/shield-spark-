import "server-only";
import { randomUUID } from "node:crypto";
import { BANNER_EXTENSIONS, BANNER_MAX_BYTES, type BannerType } from "@/lib/banner";
import { removeBannerObject, storeBannerObject } from "@/server/repositories/banner-repository";
const startsWith = (bytes: Uint8Array, signature: number[], offset = 0) => signature.every((value, i) => bytes[offset + i] === value);
/** The real image type from the file's first bytes. The type the browser claims is never trusted. */
export function detectImageType(bytes: Uint8Array): BannerType | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  return null;
}
export type CheckedBanner = { ok: true; bytes: Uint8Array; type: BannerType } | { ok: false; message: string };
/** Checks size and real type. Returns the bytes to store, or a message for the admin. */
export async function checkBanner(file: File): Promise<CheckedBanner> {
  if (file.size === 0) return { ok: false, message: "The banner file is empty." };
  if (file.size > BANNER_MAX_BYTES) return { ok: false, message: "The banner must be 500 KB or smaller." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectImageType(bytes);
  if (!type) return { ok: false, message: "The banner must be a JPEG, PNG or WebP image." };
  return { ok: true, bytes, type };
}
export type StoredBanner = { url: string; path: string };
/** Stores a checked banner under a random name (the uploaded file name is never used). */
export function storeBanner({ bytes, type }: { bytes: Uint8Array; type: BannerType }): Promise<StoredBanner> {
  const path = `${randomUUID()}.${BANNER_EXTENSIONS[type]}`;
  return storeBannerObject(path, bytes, type);
}
/** Removes a stored banner. Never throws: it is cleanup after another step failed. */
export async function discardBanner(path: string): Promise<void> {
  try {
    await removeBannerObject(path);
  } catch {
    console.error("banner: could not remove an unused banner.");
  }
}
