import sharp from "sharp";
import { mediaLimits as limits, uploadLimit } from "./policy.js";

// Enforce exact container boundaries: decoders alone commonly accept appended payloads.
function container(bytes: Buffer) {
  if (bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) {
    let at = 8,
      first = true;
    while (at + 12 <= bytes.length) {
      const length = bytes.readUInt32BE(at),
        end = at + 12 + length;
      if (end > bytes.length) throw Error();
      const kind = bytes.toString("ascii", at + 4, at + 8);
      if (
        (first && (kind !== "IHDR" || length !== 13)) ||
        ["acTL", "fcTL", "fdAT"].includes(kind)
      )
        throw Error();
      let crc = 0xffffffff;
      for (const b of bytes.subarray(at + 4, end - 4)) {
        crc ^= b;
        for (let i = 0; i < 8; i++)
          crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
      }
      if ((crc ^ 0xffffffff) >>> 0 !== bytes.readUInt32BE(end - 4))
        throw Error();
      first = false;
      at = end;
      if (kind === "IEND") {
        if (length || at !== bytes.length) throw Error();
        return "png";
      }
    }
    throw Error();
  }
  if (
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP"
  ) {
    if (bytes.readUInt32LE(4) + 8 !== bytes.length) throw Error();
    let at = 12;
    while (at + 8 <= bytes.length) {
      const kind = bytes.toString("ascii", at, at + 4),
        length = bytes.readUInt32LE(at + 4);
      if (
        ["ANIM", "ANMF"].includes(kind) ||
        (kind === "VP8X" && bytes[at + 8] & 2)
      )
        throw Error();
      at += 8 + length + (length % 2);
    }
    if (at !== bytes.length) throw Error();
    return "webp";
  }
  if (bytes[0] === 255 && bytes[1] === 216) {
    let at = 2,
      scan = false;
    while (at < bytes.length) {
      if (scan) {
        while (at < bytes.length && bytes[at] !== 255) at++;
      }
      if (bytes[at++] !== 255) throw Error();
      while (bytes[at] === 255) at++;
      const marker = bytes[at++];
      if (scan && (marker === 0 || (marker >= 208 && marker <= 215))) continue;
      if (marker === 217) {
        if (at !== bytes.length) throw Error();
        return "jpeg";
      }
      if (marker === 216 || at + 2 > bytes.length) throw Error();
      const length = bytes.readUInt16BE(at);
      if (length < 2 || at + length > bytes.length) throw Error();
      at += length;
      scan = marker === 218;
    }
  }
  throw Error();
}
export type ProcessedVariant = {
  bytes: Buffer;
  width: number;
  height: number;
  mime: string;
};
export async function processImage(
  bytes: Buffer,
  kind: "release" | "logo" = "release",
) {
  try {
    if (!bytes.length || bytes.length > uploadLimit()) throw Error();
    const format = container(bytes);
    const input = sharp(bytes, {
      limitInputPixels: limits.pixels,
      failOn: "warning",
      animated: false,
    });
    const meta = await input.metadata();
    if (
      meta.format !== format ||
      !meta.width ||
      !meta.height ||
      meta.width > limits.dimension ||
      meta.height > limits.dimension ||
      meta.width * meta.height > limits.pixels ||
      (meta.pages ?? 1) !== 1
    )
      throw Error();
    const decoded = await input
      .rotate()
      .toColourspace("srgb")
      .raw()
      .toBuffer({ resolveWithObject: true });
    const { width, height, channels } = decoded.info;
    if (
      width < (kind === "logo" ? limits.logoWidth : limits.releaseWidth) ||
      height < (kind === "logo" ? limits.logoHeight : limits.releaseHeight)
    )
      throw Error();
    const results: Record<string, ProcessedVariant> = {};
    const sizes =
      kind === "logo"
        ? { logo: { width: limits.logoMaxWidth, withoutEnlargement: true } }
        : {
            thumb: { width: limits.thumbWidth },
            hero: { width: limits.heroWidth, withoutEnlargement: true },
            social: {
              width: limits.socialWidth,
              height: limits.socialHeight,
              fit: "cover" as const,
            },
          };
    for (const [name, resize] of Object.entries(sizes)) {
      // Starting from decoded pixels prevents inherited EXIF/XMP/GPS/ICC/thumbnail metadata.
      const v = await sharp(decoded.data, { raw: { width, height, channels } })
        .resize(resize)
        .webp({ quality: 85 })
        .toBuffer({ resolveWithObject: true });
      results[name] = {
        bytes: v.data,
        width: v.info.width,
        height: v.info.height,
        mime: "image/webp",
      };
    }
    return { width, height, variants: results };
  } catch {
    throw Error(
      "Use a valid static JPEG, PNG or WebP within the image size and dimension limits.",
    );
  }
}
