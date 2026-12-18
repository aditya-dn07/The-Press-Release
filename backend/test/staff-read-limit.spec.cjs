it("keeps staff navigation separate from login while limiting both", async () => {
  const { SessionGuard } = await import("../dist/auth/http-security.js");
  const guard = new SessionGuard();
  const take = (path, method = "GET") => guard.limit({
    method, path, headers: {}, socket: { remoteAddress: "127.0.0.1" },
  });
  for (let i = 0; i < 120; i++) take("/admin/context");
  expect(() => take("/admin/releases")).toThrow("Rate limited");
  take("/auth/login", "POST");
  for (let i = 1; i < 120; i++) take("/admin/pages", "POST");
  expect(() => take("/auth/login", "POST")).toThrow("Rate limited");
});
