import { expect, test } from "@playwright/test";

test("Explorer recursively finds real documents from Notepad with source-style filename patterns", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-test-avatar="win7"]').click({ timeout: 12000 });
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const explorer = page.locator('[data-test-window="computer"]');
  await explorer.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  await explorer.getByRole("button", { name: "New folder" }).click();
  const folder = explorer.getByRole("dialog", { name: "New folder" });
  await folder.getByRole("textbox", { name: "New folder name" }).fill("Documents");
  await folder.getByRole("button", { name: "OK" }).click();
  await expect(explorer.locator('[data-test-explorer-item="Documents"]')).toBeVisible();

  await page.getByRole("button", { name: "Open Start menu" }).click();
  await page.locator('[data-test-program="notepad"]').click();
  const note = page.locator('[data-test-window="notepad"]');
  await note.locator(".cm-content").fill("Saved in an Explorer subfolder");
  await note.getByRole("button", { name: "File", exact: true }).click();
  await note.getByRole("button", { name: /^Save Alt/ }).click();
  const dialog = note.locator('[data-test-file-dialog="save"]');
  await expect(dialog.getByRole("textbox",{name:"Current folder"})).toHaveValue("/EXTERNAL/computer/drive0/Users/Guest/Documents");
  await dialog.getByRole("button", { name: "Folder Documents" }).click();
  await dialog.getByRole("textbox", { name: "File name:" }).fill("Report");
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  // The floating Notepad window is above Computer. Close it before interacting
  // with Explorer's search controls; the saved file remains in shared storage.
  await note.getByRole("button", { name: /^Close / }).click();
  await expect(note).toHaveCount(0);

  const recursive=explorer.getByRole("checkbox", { name: "Search subfolders" });
  // Original ordinary shell:search recurses by default. The retained
  // compatibility checkbox still lets the user narrow the search.
  await expect(recursive).toBeChecked();
  await explorer.getByRole("searchbox", { name: "Search files" }).fill("report");
  await expect(explorer.locator('[data-test-explorer-item="Report.txt"]')).toBeVisible();
  await expect(explorer.getByText("1 found", { exact: true })).toBeVisible();
  await recursive.uncheck();
  await expect(explorer.getByText("0 found", { exact: true })).toBeVisible();
  await expect(explorer.locator('[data-test-explorer-item="Report.txt"]')).toHaveCount(0);
  await recursive.check();
  await expect(explorer.getByText("1 found", { exact: true })).toBeVisible();
  await expect(explorer.locator('[data-test-explorer-item="Report.txt"]')).toBeVisible();
  await explorer.getByRole("textbox", { name: "File name pattern" }).fill("*.pdf");
  await expect(explorer.getByText("0 found", { exact: true })).toBeVisible();
  await expect(explorer.locator('[data-test-explorer-item="Report.txt"]')).toHaveCount(0);
  await explorer.getByRole("textbox", { name: "File name pattern" }).fill("*.txt");
  await expect(explorer.getByText("1 found", { exact: true })).toBeVisible();
  await expect(explorer.locator('[data-test-explorer-item="Report.txt"]')).toBeVisible();
});
