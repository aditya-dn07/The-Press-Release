import { expect, type Page } from "@playwright/test";

export async function expectSubmission(page: Page) {
  await expect(page).toHaveURL("/publisher/releases", { timeout: 15000 });
  const receipt = page.getByRole("alert").filter({
    hasText: "Your article has been sent for review.",
  });
  await expect(receipt).toBeVisible();
  await expect(page.getByRole("heading", { name: "Organisation releases" })).toBeVisible();
  await expect(receipt.getByRole("link", { name: "View article status" }))
    .toHaveAttribute("href", /^\/publisher\/releases\/[a-f0-9-]+$/);
  return receipt;
}
