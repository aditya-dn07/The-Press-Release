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
      await page.evaluate(async()=>{await document.fonts.ready;});
      const typography = await page.getByRole('heading',{level:1}).evaluate(el=>({
        family:getComputedStyle(el).fontFamily,style:getComputedStyle(el).fontStyle,
        downloaded:performance.getEntriesByType('resource').some(entry=>/\.(woff2?|ttf|otf)(\?|$)/.test(entry.name)),
      }));
      expect(typography.family).toContain('Georgia');
      expect(typography.style).toBe('normal');
      expect(typography.downloaded).toBe(true);
    }
    expect(errors).toEqual([]);
  });
}
