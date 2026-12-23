import { expect, test, type Locator } from "@playwright/test";

async function createFolder(explorer:Locator, name:string) {
  await explorer.getByRole("button",{name:"New folder"}).click();
  const dialog=explorer.getByRole("dialog",{name:"New folder"});
  await dialog.getByRole("textbox",{name:"New folder name"}).fill(name);
  await dialog.getByRole("button",{name:"OK"}).click();
  await expect(explorer.locator('[data-test-explorer-item="'+name+'"]')).toBeVisible();
}

test("source Find Computer scope searches mounted drive0 but excludes non-disk Computer node",async({page})=>{
  await page.goto("/");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const explorer=page.locator('[data-test-window="computer"]').first();

  // Seed an ordinary non-mounted sibling at the persisted VFS boundary.
  // The source Computer overview intentionally cannot navigate to its
  // adapter ancestors or create files there.
  await page.evaluate(()=>{
    const key="windows-os:vfs:guest:v1";
    const snapshot=JSON.parse(localStorage.getItem(key)!);
    snapshot.entries.push({uri:"/EXTERNAL/computer/MountedScopeProbeOutside",type:"directory",mtime:Date.now()});
    localStorage.setItem(key,JSON.stringify(snapshot));
  });
  await page.reload();
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  await explorer.locator(".explorer-navigation").getByRole("button",{name:"System (C:)",exact:true}).click();
  await createFolder(explorer,"MountedScopeProbeInside");

  await page.keyboard.press("Meta+f");
  const find=page.locator('[data-test-window="find"]');
  await expect(find).toBeVisible();
  await find.getByRole("combobox",{name:"Look in"}).selectOption({label:"Computer"});
  await find.getByRole("textbox",{name:"Named"}).fill("Mountedscopeprobe");
  await find.getByRole("button",{name:"Find Now"}).click();
  const windows=page.locator('[data-test-window="computer"]');
  await expect(windows).toHaveCount(2);
  const results=windows.last();
  await expect(results.locator('[data-test-explorer-item="MountedScopeProbeInside"]'))
    .toBeVisible();
  await expect(results.locator('[data-test-explorer-item="MountedScopeProbeOutside"]'))
    .toHaveCount(0);
  await expect(results.getByText("1 found",{exact:true})).toBeVisible();
});
