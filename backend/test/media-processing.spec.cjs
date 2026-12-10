const sharp = require("sharp");
const { Buffer } = require("node:buffer");
let processImage, videoLink;
beforeAll(async () => {
  ({ processImage } = await import("../dist/media/process.js"));
  ({ videoLink } = await import("../dist/media/policy.js"));
});
const image = (width = 640, height = 400) =>
  sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { r: 20, g: 80, b: 120, alpha: 0.5 },
    },
  });
it("strips EXIF including fake GPS, rotates pixels and creates fixed metadata-free variants", async () => {
  const bytes = await image(640, 800)
    .withMetadata({ orientation: 6 })
    .withExifMerge({
      IFD0: { Artist: "fixture" },
      IFD3: {
        GPSLatitudeRef: "N",
        GPSLatitude: "1/1 2/1 3/1",
        GPSLongitudeRef: "E",
        GPSLongitude: "4/1 5/1 6/1",
      },
    })
    .jpeg()
    .toBuffer();
  expect((await sharp(bytes).metadata()).exif).toBeDefined();
  const result = await processImage(bytes);
  expect([result.width, result.height]).toEqual([800, 640]);
  expect(Object.keys(result.variants)).toEqual(["thumb", "hero", "social"]);
  for (const [name, v] of Object.entries(result.variants)) {
    const meta = await sharp(v.bytes).metadata();
    for (const key of ["exif", "xmp", "icc", "iptc", "orientation"])
      expect(meta[key]).toBeUndefined();
    expect(meta.format).toBe("webp");
    expect(meta.width).toBe(v.width);
    expect(meta.height).toBe(v.height);
    if (name === "thumb") expect(v.width).toBe(480);
    if (name === "hero") expect([v.width, v.height]).toEqual([800, 640]);
    if (name === "social") expect([v.width, v.height]).toEqual([1200, 630]);
  }
});
it("preserves alpha and aspect in a processed logo", async () => {
  const result = await processImage(
    await image(800, 400).png().toBuffer(),
    "logo",
  );
  expect(Object.keys(result.variants)).toEqual(["logo"]);
  expect([result.variants.logo.width, result.variants.logo.height]).toEqual([
    400, 200,
  ]);
  expect((await sharp(result.variants.logo.bytes).metadata()).hasAlpha).toBe(
    true,
  );
});
it.each(["png", "jpeg", "webp"])(
  "accepts valid static %s at the minimum release dimensions",
  async (format) => {
    const r = await processImage(await image(600, 315)[format]().toBuffer());
    expect(r.width).toBe(600);
  },
);
it.each(["png", "jpeg", "webp"])(
  "rejects appended-script polyglots even with a second end marker: %s",
  async (format) => {
    const b = await image()[format]().toBuffer();
    await expect(
      processImage(
        Buffer.concat([
          b,
          Buffer.from("<script>alert(1)</script>"),
          b.subarray(-2),
        ]),
      ),
    ).rejects.toThrow();
  },
);
it.each([
  "empty",
  "html",
  "svg",
  "gif",
  "truncated",
  "corrupt",
  "small-width",
  "small-height",
  "dimension",
  "pixels",
  "oversize",
  "animated-webp",
])("rejects %s before storing any bytes", async (kind) => {
  let b;
  if (kind === "empty") b = Buffer.alloc(0);
  if (kind === "html")
    b = Buffer.from("<html><script>alert(1)</script></html>");
  if (kind === "svg")
    b = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400"/>',
    );
  if (kind === "gif") b = await image().gif().toBuffer();
  if (kind === "truncated")
    b = (await image().jpeg().toBuffer()).subarray(0, 100);
  if (kind === "corrupt") {
    b = await image().png().toBuffer();
    b[40] ^= 255;
  }
  if (kind === "small-width") b = await image(599, 315).png().toBuffer();
  if (kind === "small-height") b = await image(600, 314).png().toBuffer();
  if (kind === "dimension") b = await image(6001, 315).png().toBuffer();
  if (kind === "pixels") b = await image(5000, 5000).png().toBuffer();
  if (kind === "oversize") b = Buffer.alloc(5 * 1024 * 1024 + 1);
  if (kind === "animated-webp") {
    const raw = Buffer.alloc(640 * 800 * 3);
    for (let i = 0; i < raw.length; i += 3)
      raw[i + (i < raw.length / 2 ? 0 : 1)] = 255;
    b = await sharp(raw, {
      raw: { width: 640, height: 800, channels: 3, pageHeight: 400 },
    })
      .webp({ loop: 0, delay: [100, 100] })
      .toBuffer();
    expect((await sharp(b).metadata()).pages).toBe(2);
  }
  await expect(processImage(b)).rejects.toThrow();
});
it.each([
  "https://youtube.com/watch?v=demo",
  "https://www.youtube.com/watch?v=demo",
  "https://youtu.be/demo",
  "https://vimeo.com/123",
  "https://www.vimeo.com/123",
])("canonicalises a text-only video link %s", (url) =>
  expect(videoLink(url + "#fragment")).toBe(url),
);
it.each([
  "javascript:alert(1)",
  "data:text/html,x",
  "http://youtube.com/x",
  "https://youtube.com.evil.example/x",
  "https://youtube.com@evil.example/x",
  "https://fixture:placeholder@youtube.com/x",
  "https://youtube.com:444/x",
  "https://youtu.be/" + "x".repeat(301),
])("rejects video URL %s", (url) => expect(() => videoLink(url)).toThrow());

it("accepts the exact dimension and 24-megapixel ceiling", async () => {
  const r = await processImage(await image(6000, 4000).png().toBuffer());
  expect([r.width, r.height]).toEqual([6000, 4000]);
});
