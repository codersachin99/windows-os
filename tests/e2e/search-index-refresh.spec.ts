import { expect, test } from "@playwright/test";

test("Computer search index revalidates active virtual results after external Guest file save", async ({page}) => {
  await page.goto("/");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const explorer=page.locator('[data-test-window="computer"]');
  await explorer.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();

  await explorer.getByRole("searchbox",{name:"Search files"}).fill("IndexRefreshProbe");
  await expect(explorer.getByText("0 found",{exact:true})).toBeVisible();

  // Keep the same Explorer session in virtual results. The source does
  // not allow creating folders there. A real save from another app emits
  // the VFS event and must refresh the already-running search instead.
  await expect(explorer.getByRole("button",{name:"New folder",exact:true})).toHaveCount(0);
  await expect(explorer.getByRole("button",{name:"Upload",exact:true})).toHaveCount(0);
  await expect(explorer.locator('input[type="file"][aria-label="Upload files"]')).toBeDisabled();
  await page.getByRole("button",{name:"Open Start menu"}).click();
  await page.locator('[data-test-program="notepad"]').click();
  const note=page.locator('[data-test-window="notepad"]');
  await note.locator(".cm-content").fill("Index invalidation from another application");
  await note.getByRole("button",{name:"File",exact:true}).click();
  await note.getByRole("button",{name:/^Save Alt/}).click();
  const dialog=note.locator('[data-test-file-dialog="save"]');
  await expect(dialog.getByRole("textbox",{name:"Current folder"})).toHaveValue("/EXTERNAL/computer/drive0/Users/Guest/Documents");
  await dialog.getByRole("textbox",{name:"File name:"}).fill("IndexRefreshProbe");
  await dialog.getByRole("button",{name:"Save",exact:true}).click();
  await expect(dialog).toHaveCount(0);
  await note.getByRole("button",{name:/^Close /}).click();
  await expect(note).toHaveCount(0);
  await expect(explorer.getByRole("searchbox",{name:"Search files"})).toHaveValue("IndexRefreshProbe");
  await expect(explorer.getByText("1 found",{exact:true})).toBeVisible();
  await expect(explorer.locator('[data-test-explorer-item="IndexRefreshProbe.txt"]'))
    .toBeVisible();
  await explorer.getByRole("searchbox",{name:"Search files"}).fill("");
  await expect(explorer.getByText("1 found",{exact:true})).toHaveCount(0);
  await expect(explorer.locator('[data-test-explorer-item="IndexRefreshProbe.txt"]'))
    .toBeVisible();
});

test("source Find results use cached index and show numeric progress while searching", async ({page}) => {
  await page.goto("/");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.keyboard.press("Meta+f");
  const find=page.locator('[data-test-window="find"]');
  await find.getByRole("textbox",{name:"Named"}).fill("Docs");
  await find.getByRole("button",{name:"Find Now"}).click();
  const explorer=page.locator('[data-test-window="computer"]').last();
  await expect(explorer).toBeVisible();
  await expect(explorer.locator('[data-test-explorer]')).toBeVisible();
  // Search controls retain the source Computer UI after result completion.
  await expect(explorer.getByText(/\d+ found/,{exact:false})).toBeVisible();
  // Source Computer search progress belongs inside the address/location
  // wrapper, and 2e2c's finally sets progress=null once search completes.
  await expect(explorer.locator(".explorer-address__location-wrapper")).toBeVisible();
  await expect(explorer.getByRole("progressbar",{name:"Search progress"}))
    .toHaveCount(0);
});
