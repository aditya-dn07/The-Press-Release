// APPROVED local-development placeholders; revisit before launch.
export const mediaLimits = Object.freeze({
  fileBytes: 5 * 1024 * 1024,
  multipartOverhead: 64 * 1024,
  dimension: 6000,
  pixels: 24_000_000,
  releaseWidth: 600,
  releaseHeight: 315,
  logoWidth: 128,
  logoHeight: 128,
  images: 6,
  assets: 100,
  storageBytes: 200 * 1024 * 1024,
  uploadsPerHour: 30,
  alt: 250,
  caption: 200,
  credit: 100,
  thumbWidth: 480,
  heroWidth: 1600,
  socialWidth: 1200,
  socialHeight: 630,
  logoMaxWidth: 400,
  videoLength: 300,
});
export const rightsVersion = "media-rights-v1-placeholder";
export const rightsWording =
  "I own this image or have permission to use it for this release, and anyone identifiable in it has agreed where required.";
export function uploadLimit() {
  const n = Number(process.env.LOCAL_UPLOAD_MAX_BYTES ?? mediaLimits.fileBytes);
  if (!Number.isSafeInteger(n) || n <= 0 || n > mediaLimits.fileBytes)
    throw Error("Invalid LOCAL_UPLOAD_MAX_BYTES");
  return n;
}
export function videoLink(value: string) {
  if (!value) return null;
  const u = new URL(value);
  if (
    value.length > mediaLimits.videoLength ||
    u.protocol !== "https:" ||
    u.username ||
    u.password ||
    u.port ||
    ![
      "youtube.com",
      "www.youtube.com",
      "youtu.be",
      "vimeo.com",
      "www.vimeo.com",
    ].includes(u.hostname)
  )
    throw Error("Invalid video URL");
  u.hash = "";
  return u.href;
}

// Share-preview placeholders live beside the other Phase 4C limits. No TTL env override.
export const shareLimits = Object.freeze({
  active: 3,
  lookupsPerMinute: 30,
  createsPerHour: 10,
  defaultHours: 72,
  hours: [24, 72, 168] as readonly number[],
  lastAccessIntervalSeconds: 60,
});
