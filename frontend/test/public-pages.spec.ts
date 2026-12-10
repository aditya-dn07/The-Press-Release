import { expect, test } from "@playwright/test";

const publicPages = [
  "/", "/article", "/contact", "/editorial-guidelines", "/faqs", "/featured",
  "/how-it-works", "/industries", "/locations", "/press-releases", "/pricing",
  "/privacy", "/terms", "/why-us",
];

for (const path of publicPages) {
  test(`renders ${path} for an anonymous visitor`, async ({ context, page, baseURL }) => {
    const origin = new URL(baseURL!).origin;
    await context.route("**/*", route =>
      new URL(route.request().url()).origin === origin ? route.continue() : route.abort()
    );
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));

    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();

    if (path === "/") {
      const fontsLoaded = await page.evaluate(async () => {
        const fonts = await Promise.all(["Inter Variable", "Playfair Display Variable", "JetBrains Mono Variable"]
          .map(family => document.fonts.load(`16px "${family}"`, "Māori")));
        return fonts.every(faces => faces.length > 0 && faces.every(face => face.status === "loaded"));
      });
      expect(fontsLoaded).toBe(true);
    }
    expect(errors).toEqual([]);
  });
}
