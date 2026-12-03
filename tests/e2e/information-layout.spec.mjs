import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page, request }) => {
  await request.post("/__test/reset");
  await page.goto("/login?handoff=fixture-handoff");
  await expect(page.getByRole("heading", { name: "Your workspace", exact: true })).toBeVisible();
});
test("generation presents measured progress and failure counts separately at phone width", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.route("**/v1/generation-jobs*", (route) =>
    route.fulfill({
      json: {
        data: [
          {
            id: "visual-job",
            client_id: "client-a",
            client_name: "Client A",
            client_status: "active",
            status: "rendering",
            stage: "graphics",
            graphics_completed: 2,
            graphics_total: 4,
            graphics_failed: 1,
          },
        ],
        nextCursor: null,
      },
    }),
  );
  await page.goto("/generation");
  await expect(
    page.getByRole("progressbar", { name: "Graphics progress", exact: true }),
  ).toHaveAttribute("aria-valuenow", "50");
  await expect(
    page.getByText("Completed", { exact: true }).locator("..").getByText("2", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Failed", { exact: true }).locator("..").getByText("1", { exact: true }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test("secondary campaign guidance expands without losing draft fields", async ({ page }) => {
  await page.goto("/campaigns/fixture-campaign");
  const notes = page.getByLabel("Notes", { exact: true });
  await notes.fill("Keep this draft while reading help");
  const help = page.getByRole("button", { name: "How campaign delivery works", exact: true });
  await expect(help).toHaveAttribute("aria-expanded", "false");
  await help.click();
  await expect(
    page.getByText("Only active campaigns can schedule or deliver posts.", { exact: false }),
  ).toBeVisible();
  await help.click();
  await expect(notes).toHaveValue("Keep this draft while reading help");
});
test("critical artwork warnings remain visible without opening help", async ({ page, request }) => {
  await request.post("/__test/source-preview");
  await page.goto("/posts/fixture-post");
  await expect(page.getByRole("alert").filter({ hasText: "Final artwork required" })).toBeVisible();
  await expect(page.getByLabel("Caption", { exact: true })).toBeEditable();
  await expect(page.getByRole("button", { name: "Approve post", exact: true })).toBeDisabled();
});
