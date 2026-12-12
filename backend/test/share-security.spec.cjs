const { clientAddress, ShareLimiter } = require("../dist/shares/security.js");
const { redact } = require("../../scripts/privacy-log.cjs");
const { randomBytes, createHash } = require("node:crypto");
function req(peer, forwarded) {
  return {
    socket: { remoteAddress: peer },
    headers: { "x-preview-client-address": forwarded },
  };
}
it("trusts a single validated forwarded address only from loopback and normalises mapped peers", () => {
  expect(clientAddress(req("127.0.0.1", "203.0.113.1"))).toBe("203.0.113.1");
  expect(clientAddress(req("::ffff:127.0.0.1", "203.0.113.2"))).toBe(
    "203.0.113.2",
  );
  expect(clientAddress(req("203.0.113.3", "203.0.113.4"))).toBe("203.0.113.3");
  for (const value of ["one", "203.0.113.4, 203.0.113.5", ["203.0.113.1"]])
    expect(clientAddress(req("::1", value))).toBe("::1");
});
it("separates clients, refuses spoofing and returns a positive retry delay", () => {
  const budget = new ShareLimiter();
  const take = (r) => budget.take(clientAddress(r));
  for (let i = 0; i < 30; i++) take(req("::1", "203.0.113.1"));
  expect(() => take(req("::1", "203.0.113.1"))).toThrow("Too many requests");
  expect(() => take(req("::1", "203.0.113.2"))).not.toThrow();
  for (let i = 0; i < 30; i++) take(req("198.51.100.1", "203.0.113.3"));
  try {
    take(req("198.51.100.1", "203.0.113.4"));
    throw Error("Expected limit");
  } catch (e) {
    expect(e.retryAfter).toBeGreaterThan(0);
  }
});
it("redacts raw capability paths, values and SHA-256 digests", () => {
  const token = randomBytes(32).toString("base64url"),
    hash = createHash("sha256").update(token).digest("hex");
  const result = redact(
    "/preview/" +
      token +
      " /api/preview/" +
      token +
      "/media/opaque/hero " +
      token +
      " " +
      hash,
  );
  expect(result).not.toContain(token);
  expect(result).not.toContain(hash);
});

it("redacts capability bytes split across both process output streams", () => {
  const { spawnSync } = require("node:child_process");
  const token = randomBytes(32).toString("base64url"),
    hash = createHash("sha256").update(token).digest("hex");
  const code = `require('../scripts/privacy-log.cjs').install();process.stdout.write(${JSON.stringify(token.slice(0, 17))});process.stdout.write(${JSON.stringify(token.slice(17))}+String.fromCharCode(10));process.stdout.write('x'.repeat(8193)+${JSON.stringify(token.slice(0, 17))});process.stdout.write(${JSON.stringify(token.slice(17))}+String.fromCharCode(10));process.stderr.write(${JSON.stringify(hash)});`;
  const result = spawnSync(process.execPath, ["-e", code], {
    encoding: "utf8",
  });
  expect(result.status).toBe(0);
  expect(result.stdout).not.toContain(token);
  expect(result.stdout).not.toContain(token.slice(17));
  expect(result.stdout).toContain("redacted");
  expect(result.stderr).not.toContain(hash);
  expect(result.stderr).toContain("redacted");
});
