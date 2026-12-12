// Process output boundary: never emit capability paths, tokens or digests.
const { StringDecoder } = require("node:string_decoder");
function redact(text) {
  return text
    .replace(/\/(?:api\/)?preview\/[^\s"'<>?\/]+/g, "/preview/[redacted]")
    .replace(/[a-fA-F0-9]{64}/g, "[redacted-digest]")
    .replace(/[A-Za-z0-9_-]{43,}/g, "[redacted-capability]");
}
function install() {
  for (const stream of [process.stdout, process.stderr]) {
    const original = stream.write.bind(stream),
      decoder = new StringDecoder("utf8");
    let pending = "",
      suppress = false;
    const flush = () => {
      if (pending) {
        original(redact(pending));
        pending = "";
      }
    };
    stream.write = (chunk, encoding, callback) => {
      if (typeof encoding === "function") callback = encoding;
      let text = typeof chunk === "string" ? chunk : decoder.write(chunk);
      if (suppress) {
        const newline = text.indexOf(String.fromCharCode(10));
        if (newline < 0) {
          if (callback) queueMicrotask(callback);
          return true;
        }
        text = text.slice(newline + 1);
        suppress = false;
      }
      pending += text;
      let pos;
      while ((pos = pending.indexOf("\n")) !== -1) {
        original(redact(pending.slice(0, pos + 1)));
        pending = pending.slice(pos + 1);
      }
      if (pending.length > 8192) {
        original("[oversize log line suppressed]\n");
        pending = "";
        suppress = true;
      }
      if (callback) queueMicrotask(callback);
      return true;
    };
    process.on("exit", flush);
  }
}
module.exports = { redact, install };
