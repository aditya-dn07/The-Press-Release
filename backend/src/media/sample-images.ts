import "dotenv/config";
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

if (process.env.NODE_ENV !== "development")
  throw Error("Sample images require NODE_ENV=development");
const directory = fileURLToPath(
  new URL("../../.local/sample-images/", import.meta.url),
);
await mkdir(directory, { recursive: true });
const image = () =>
  sharp({
    create: {
      width: 1200,
      height: 800,
      channels: 4,
      background: { r: 40, g: 90, b: 130, alpha: 0.8 },
    },
  });
await writeFile(
  join(directory, "sample-release.png"),
  await image().png().toBuffer(),
);
await writeFile(
  join(directory, "sample-fake-gps.jpg"),
  await image()
    .withExif({
      IFD0: { Artist: "LOCAL DEMO PLACEHOLDER" },
      IFD3: {
        GPSLatitudeRef: "N",
        GPSLatitude: "1/1 2/1 3/1",
        GPSLongitudeRef: "E",
        GPSLongitude: "4/1 5/1 6/1",
      },
    })
    .jpeg()
    .toBuffer(),
);
await writeFile(
  join(directory, "sample-logo.png"),
  await sharp({
    create: {
      width: 256,
      height: 256,
      channels: 4,
      background: { r: 40, g: 90, b: 130, alpha: 0.5 },
    },
  })
    .png()
    .toBuffer(),
);
console.info("Harmless local sample images written to", directory);
