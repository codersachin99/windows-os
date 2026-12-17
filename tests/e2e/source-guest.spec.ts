import { expect, test } from "@playwright/test";

test("first-run Guest has source System C: and special folders in Computer", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-test-avatar="win7"]').click({ timeout: 12000 });
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const explorer = page.locator('[data-test-window="computer"]');
  await expect(explorer.locator(".explorer-navigation").getByRole("button", { name: "System (C:)",exact:true })).toBeVisible();
  await expect(explorer.locator(".explorer-navigation").getByRole("button", { name: "Desktop",exact:true })).toBeVisible();
  await expect(explorer.locator(".explorer-navigation").getByRole("button", { name: "Documents",exact:true })).toBeVisible();
  await expect(explorer.locator(".explorer-navigation").getByRole("button", { name: "DVD RW Drive (Z:)",exact:true })).toBeDisabled();

  await explorer.locator(".explorer-navigation").getByRole("button", { name: "System (C:)",exact:true }).click();
  await expect(explorer.getByRole("textbox", { name: "Folder address" }))
    .toHaveValue("/EXTERNAL/computer/drive0");
  await expect(explorer.locator('[data-test-explorer-item="Program Files"]')).toBeVisible();
  await expect(explorer.locator('[data-test-explorer-item="Users"]')).toBeVisible();
  await expect(explorer.locator('[data-test-explorer-item="Windows"]')).toBeVisible();

  await explorer.locator(".explorer-navigation").getByRole("button", { name: "Documents",exact:true }).click();
  await expect(explorer.getByRole("textbox", { name: "Folder address" }))
    .toHaveValue("/EXTERNAL/computer/drive0/Users/Guest/Documents");
  await explorer.getByRole("button", { name: "Back" }).click();
  await expect(explorer.getByRole("textbox", { name: "Folder address" }))
    .toHaveValue("/EXTERNAL/computer/drive0");
});

test("Explorer background and item context menus use shared folder commands", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-test-avatar="win7"]').click({ timeout: 12000 });
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const explorer = page.locator('[data-test-window="computer"]');
  await explorer.locator(".explorer-navigation").getByRole("button", { name: "Documents",exact:true }).click();

  await explorer.getByRole("region", { name: "Folder contents" }).click({ button: "right", position: { x: 180, y: 80 } });
  const menu = explorer.locator('[data-test-explorer-context="background"]');
  // Pinned Computer source uses a nested New > Folder command, unlike
  // the separate toolbar's backwards-compatible New folder dialog.
  await menu.locator("[data-test-explorer-context-new]").click();
  const create=menu.locator('[data-test-explorer-context-new-kind="folder"]');
  await expect(create).toBeVisible();
  await create.click();
  const inline=explorer.locator('[data-test-explorer-item="New folder"] [data-test-source-listview-rename]');
  await expect(inline).toBeVisible();
  await inline.fill("Archive");
  await inline.press("Enter");
  const item = explorer.locator('[data-test-explorer-item="Archive"]');
  await expect(item).toBeVisible();

  await item.click({ button: "right" });
  const actions = explorer.locator('[data-test-explorer-context="item"]');
  await expect(actions.getByRole("menuitem", { name: "Open" })).toBeVisible();
  await expect(actions.getByRole("menuitem", { name: "Copy" })).toBeVisible();
  await actions.getByRole("menuitem", { name: "Rename" }).click();
  // Legacy Win7 0616 uses an inline text field with Enter/blur commit.
  const rename = explorer.locator('[data-test-source-listview-rename]');
  await expect(rename).toBeVisible();
  await rename.fill("Renamed Archive");
  await rename.press("Enter");
  await expect(rename).toHaveCount(0);
  await expect(explorer.locator('[data-test-explorer-item="Renamed Archive"]')).toBeVisible();
  await expect(item).toHaveCount(0);

  await explorer.locator('[data-test-explorer-item="Renamed Archive"]').click({ button: "right" });
  await page.keyboard.press("Escape");
  await expect(explorer.locator('[data-test-explorer-context]')).toHaveCount(0);
});
