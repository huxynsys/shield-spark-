const STORAGE_PATH = "/storage/v1/object/public/";

/**
 * True only for images in our own Supabase Storage bucket. Those are the only remote images
 * next.config.ts allows, so anything else (a pasted link) shows the default banner instead of failing to render.
 */
export function isOwnStorageImage(imageUrl: string | null, supabaseUrl: string | undefined): boolean {
  if (!imageUrl || !supabaseUrl) return false;
  try {
    const image = new URL(imageUrl);
    const own = new URL(supabaseUrl);
    return image.protocol === "https:" && image.hostname === own.hostname && image.pathname.startsWith(STORAGE_PATH);
  } catch {
    return false;
  }
}
