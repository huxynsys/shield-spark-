/** Event banner rules, shared by the server checks and the admin form. */
export const BANNER_MAX_BYTES = 700 * 1024;
export const BANNER_MAX_LABEL = "700 KB";
export const BANNER_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type BannerType = (typeof BANNER_TYPES)[number];
export const BANNER_EXTENSIONS: Record<BannerType, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const BANNER_BUCKET = "event-banners";
/** Team photos follow the same image rules, in their own bucket. */
export const TEAM_PHOTO_BUCKET = "team-photos";
/** Pictures of shields, awards and certificates. */
export const ACHIEVEMENT_IMAGE_BUCKET = "achievement-images";
