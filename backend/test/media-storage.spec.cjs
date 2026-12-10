const fs = require("node:fs/promises"),
  os = require("node:os"),
  path = require("node:path");
const { Buffer } = require("node:buffer");
it("deletes only an opaque storage object, rejects traversal and tolerates repeated deletion", async () => {
  const { LocalStorage } = await import("../dist/media/storage.js");
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "media-delete-"));
  try {
    const storage = new LocalStorage(dir),
      saved = await storage.put(
        Buffer.from("89504e470d0a1a0a", "hex"),
        "image/png",
      );
    for (const key of [
      "../secret",
      "..\\secret",
      "/absolute",
      "C:\\private",
      saved.key + "/x",
    ])
      await expect(storage.remove(key)).rejects.toThrow(/key/);
    expect(await fs.readdir(dir)).toEqual([saved.key]);
    await storage.remove(saved.key);
    await storage.remove(saved.key);
    expect(await fs.readdir(dir)).toEqual([]);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
