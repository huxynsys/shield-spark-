import "server-only";
import { BANNER_BUCKET } from "@/lib/banner";
import { getSupabaseAdmin } from "@/server/supabase/admin";
/** Uploads to a public image bucket (banners by default) and returns the public URL. Never overwrites an existing file. */
export async function storeBannerObject(path: string, bytes: Uint8Array, contentType: string, bucketName = BANNER_BUCKET): Promise<{ url: string; path: string }> {
  const bucket = getSupabaseAdmin().storage.from(bucketName);
  const { error } = await bucket.upload(path, bytes, { contentType, upsert: false, cacheControl: "31536000" });
  if (error) throw new Error("Could not store the banner.", { cause: error });
  return { url: bucket.getPublicUrl(path).data.publicUrl, path };
}
export async function removeBannerObject(path: string, bucketName = BANNER_BUCKET): Promise<void> {
  const { error } = await getSupabaseAdmin().storage.from(bucketName).remove([path]);
  if (error) throw new Error("Could not remove the banner.", { cause: error });
}
