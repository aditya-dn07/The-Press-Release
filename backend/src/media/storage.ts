import { uploadLimit } from "./policy.js";
import { createHash, randomUUID } from "node:crypto";
import type { PrismaService } from "../prisma.service.js";
import type { ProcessedVariant } from "./process.js";
import { lstat, mkdir, open, readFile, realpath, rm } from "node:fs/promises";
import { isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";

export type StoredMedia = { key: string; mime: string; size: number };
export abstract class StoragePort {
  abstract get(key: string): Promise<Buffer>;
  abstract remove(key: string): Promise<void>;
}

const uploads = fileURLToPath(
  new URL("../../.local/uploads/", import.meta.url),
);
const uuid =
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
function detectedType(bytes: Buffer) {
  if (bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")))
    return "image/png";
  if (bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])))
    return "image/jpeg";
  if (
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP"
  )
    return "image/webp";
}

export class LocalStorage extends StoragePort {
  constructor(
    private readonly directory = process.env.NODE_ENV === "test" &&
    process.env.TEST_UPLOAD_DIRECTORY
      ? process.env.TEST_UPLOAD_DIRECTORY
      : process.env.MEDIA_STORAGE_DIRECTORY || uploads,
    private readonly maxBytes = uploadLimit(),
  ) {
    super();
    if (!Number.isSafeInteger(maxBytes) || maxBytes <= 0)
      throw new Error("Invalid LOCAL_UPLOAD_MAX_BYTES");
    if (!isAbsolute(this.directory)) throw new Error('Media storage requires an absolute directory');
  }
  async put(bytes: Buffer, mime: string) {
    if (!bytes.length || bytes.length > this.maxBytes)
      throw new Error("Invalid upload size");
    if (!mime || detectedType(bytes) !== mime)
      throw new Error("Invalid upload MIME type");
    await mkdir(this.directory, { recursive: true, mode: 0o700 });
    const key = randomUUID();
    const file = join(this.directory, key);
    const handle = await open(file, "wx", 0o600);
    try {
      try {
        await handle.writeFile(bytes);
      } finally {
        await handle.close();
      }
    } catch (error) {
      await rm(file, { force: true });
      throw error;
    }
    return { key, mime, size: bytes.length };
  }
  async remove(key: string) {
    if (!uuid.test(key)) throw new Error("Invalid storage key");
    try {
      const base = await realpath(this.directory);
      const file = join(base, key);
      if (!(await lstat(file)).isFile() || (await realpath(file)) !== file)
        throw new Error("Invalid storage object");
      await rm(file);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
  async get(key: string) {
    if (!uuid.test(key)) throw new Error("Invalid storage key");
    const base = await realpath(this.directory);
    const file = join(base, key);
    if (!(await lstat(file)).isFile() || (await realpath(file)) !== file)
      throw new Error("Invalid storage object");
    return readFile(file);
  }
}

// Nested creates commit with the asset. A failed upload rolls back all variants.
export function assetFiles(input: Record<string, ProcessedVariant>) {
  const objects = [];
  const variants: Record<string, {
    key: string; size: number; mime: string; width: number; height: number; etag: string;
  }> = {};
  for (const [name, { bytes, mime, width, height }] of Object.entries(input)) {
    if (mime !== "image/webp" || detectedType(bytes) !== mime || bytes.length > uploadLimit())
      throw new Error("Invalid processed image");
    const key = randomUUID();
    objects.push({ key, bytes: new Uint8Array(bytes) });
    variants[name] = {
      key, mime, width, height, size: bytes.length,
      etag: createHash("sha256").update(bytes).digest("hex"),
    };
  }
  return { variants, objects: { create: objects } };
}

export class DatabaseStorage extends StoragePort {
  constructor(private readonly db: PrismaService, private readonly legacy = new LocalStorage()) {
    super();
  }
  async get(key: string) {
    if (!uuid.test(key)) throw new Error("Invalid storage key");
    const stored = await this.db.mediaObject.findUnique({ where: { key }, select: { bytes: true } });
    if (stored) return Buffer.from(stored.bytes);
    // Support previously stored files and local demo seeds during the transition.
    return this.legacy.get(key);
  }
  remove(key: string) {
    // New objects are deleted atomically by the asset foreign key.
    return this.legacy.remove(key);
  }
}
