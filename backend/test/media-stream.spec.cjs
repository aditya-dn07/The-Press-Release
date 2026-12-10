const { Readable } = require("node:stream");
const { Buffer } = require("node:buffer");
let readUpload;
beforeAll(async () => {
  ({ readUpload } = await import("../dist/media/multipart.js"));
});
function req(file, fields = "rights", extra = false) {
  const boundary = "fixture-boundary",
    parts = [
      Buffer.from(
        "--" +
          boundary +
          '\r\nContent-Disposition: form-data; name="revision"\r\n\r\n0\r\n--' +
          boundary +
          '\r\nContent-Disposition: form-data; name="' +
          fields +
          '"\r\n\r\ntrue\r\n--' +
          boundary +
          '\r\nContent-Disposition: form-data; name="file"; filename="ignored.jpg"\r\nContent-Type: text/html\r\n\r\n',
      ),
      file,
      Buffer.from("\r\n"),
    ];
  if (extra)
    parts.push(
      Buffer.from(
        "--" +
          boundary +
          '\r\nContent-Disposition: form-data; name="file"; filename="second.jpg"\r\n\r\nx\r\n',
      ),
    );
  parts.push(Buffer.from("--" + boundary + "--\r\n"));
  const stream = Readable.from(parts);
  stream.headers = {
    "content-type": "multipart/form-data; boundary=" + boundary,
  };
  return stream;
}
it("accepts exactly 5 MiB at the streaming transport boundary", async () => {
  const bytes = Buffer.alloc(5 * 1024 * 1024, 1);
  expect((await readUpload(req(bytes))).bytes).toHaveLength(bytes.length);
});
it("rejects one byte over while streaming with no Content-Length", async () => {
  await expect(
    readUpload(req(Buffer.alloc(5 * 1024 * 1024 + 1, 1))),
  ).rejects.toMatchObject({ status: 413 });
});
it("rejects an excessive declared length before reading the body", async () => {
  const r = req(Buffer.alloc(1));
  r.headers["content-length"] = String(6 * 1024 * 1024);
  await expect(readUpload(r)).rejects.toMatchObject({ status: 413 });
});
it("rejects multiple files and client-supplied identity fields", async () => {
  await expect(
    readUpload(req(Buffer.alloc(1), "rights", true)),
  ).rejects.toMatchObject({ status: 400 });
  await expect(
    readUpload(req(Buffer.alloc(1), "organisationId")),
  ).rejects.toMatchObject({ status: 404 });
});
