import { expect, test } from "@playwright/test";

test("Win7 source search types directly into scoped results without Find button", async ({page}) => {
  await page.goto("/?theme=win7");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const explorer=page.locator('[data-test-window="computer"]');
  const search=explorer.getByRole("searchbox",{name:"Search files"});
  await expect(explorer.getByRole("button",{name:"Find files"})).toHaveCount(0);
  await expect(search).toHaveAttribute("placeholder","Search Computer");
  await explorer.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  await expect(search).toHaveAttribute("placeholder","Search Documents");
  await explorer.getByRole("button",{name:"New folder"}).click();
  const dialog=explorer.getByRole("dialog",{name:"New folder"});
  await dialog.getByRole("textbox",{name:"New folder name"}).fill("InstantSearchProbe");
  await dialog.getByRole("button",{name:"OK"}).click();
  await expect(explorer.locator('[data-test-explorer-item="InstantSearchProbe"]')).toBeVisible();
  await search.fill("InstantSearchProbe");
  await expect(explorer.getByText("1 found",{exact:true})).toBeVisible();
  await expect(explorer.getByRole("navigation",{name:"Folder path"})
    .getByText("Search Results in Documents",{exact:true})).toBeVisible();
  await expect(explorer.locator('[data-test-explorer-item="InstantSearchProbe"]')).toBeVisible();
  await search.fill("");
  await expect(explorer.getByText("1 found",{exact:true})).toHaveCount(0);
  await expect(explorer.getByRole("navigation",{name:"Folder path"})
    .getByRole("button",{name:"Documents",exact:true})).toBeVisible();
  await expect(explorer.locator('[data-test-explorer-item="InstantSearchProbe"]')).toBeVisible();
});

test("Win7 source instant search debounces typing and follows current folder scope", async ({page}) => {
  await page.goto("/?theme=win7");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const explorer=page.locator('[data-test-window="computer"]');
  await explorer.locator(".explorer-navigation").getByRole("button",{name:"System (C:)",exact:true}).click();
  const search=explorer.getByRole("searchbox",{name:"Search files"});
  await expect(search).toHaveAttribute("placeholder","Search System (C:)");
  await search.fill("usr");
  await search.fill("Users");
  await expect(explorer.getByText("1 found",{exact:true})).toBeVisible();
  await expect(explorer.getByRole("navigation",{name:"Folder path"})
    .getByText("Search Results in System (C:)",{exact:true})).toBeVisible();
  await expect(explorer.locator('[data-test-explorer-item="Users"]')).toBeVisible();
  await search.fill("");
  await expect(explorer.getByRole("navigation",{name:"Folder path"})
    .getByRole("button",{name:"System (C:)",exact:true})).toBeVisible();
  await expect(explorer.getByRole("button",{name:"Find files"})).toHaveCount(0);
});


test("Win7 mounted Computer instant search starts at actual disk roots",async({page})=>{
  await page.goto("/?theme=win7");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const explorer=page.locator('[data-test-window="computer"]');
  await expect(explorer.locator("[data-test-computer-mounted-disk]")).toHaveCount(1);
  const search=explorer.getByRole("searchbox",{name:"Search files"});
  await expect(search).toHaveAttribute("placeholder","Search Computer");
  await search.fill("Users");
  await expect(explorer.locator('[data-test-explorer-item="Users"]')).toBeVisible();
  await expect(explorer.getByText("1 found",{exact:true})).toBeVisible();
  await expect(explorer.getByRole("navigation",{name:"Folder path"}).getByText("Search Results in Computer",{exact:true})).toBeVisible();
  await expect(explorer.getByRole("button",{name:"New folder",exact:true})).toHaveCount(0);
  await search.fill("");
  await expect(explorer.locator("[data-test-computer-mounted-disk]")).toHaveCount(1);
});

for(const theme of ["win7","win8","win81","win10","win11","win11dark",
  "base","aero-1","aero-2","aero-3","aero-4","basic-1","basic-2","basic-3","basic-4",
  "macos","chromeos","ubuntu","kubuntu","aeroNoir","oxygen","onebit"] as const){
  test(theme+" virtual instant search replaces queries, protects writes and restores folder history",async({page})=>{
    await page.setViewportSize({width:1280,height:900});
    await page.goto("/?theme="+theme);
    await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
    await page.locator('[data-test-desktop-icon="computer"]').dblclick();
    const win=page.locator('[data-test-window="computer"]');
    await win.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
    const search=win.getByRole("searchbox",{name:"Search files"});
    const crumbs=win.getByRole("navigation",{name:"Folder path"});
    const history=win.getByRole("navigation",{name:"Folder history"});
    await expect(search).toHaveAttribute("placeholder","Search Documents");
    await expect(win.getByRole("button",{name:"Find files"})).toHaveCount(0);
    await win.getByRole("button",{name:"New folder",exact:true}).click();
    const dialog=win.getByRole("dialog",{name:"New folder"});
    await dialog.getByRole("textbox",{name:"New folder name"}).fill("ModernSearchProbe");
    await dialog.getByRole("button",{name:"OK"}).click();
    const item=win.locator('[data-test-explorer-item="ModernSearchProbe"]');
    await expect(item).toBeVisible();
    await search.fill("ModernSearchProbe");
    await expect(win.getByText("1 found",{exact:true})).toBeVisible();
    await expect(crumbs.getByText("Search Results in Documents",{exact:true})).toBeVisible();
    await expect(win.getByRole("button",{name:"New folder",exact:true})).toHaveCount(0);
    await expect(win.getByRole("button",{name:"Upload",exact:true})).toHaveCount(0);
    await expect(win.locator('input[type="file"][aria-label="Upload files"]')).toBeDisabled();
    await expect(win.locator(".explorer-content")).not.toHaveAttribute("data-windows-os-drop-directory",/.+/);
    await expect(win.getByRole("button",{name:"Save search",exact:true})).toBeDisabled();
    await search.fill("NoSuchModernSearchProbe");
    await expect(win.getByText("0 found",{exact:true})).toBeVisible();
    await expect(item).toHaveCount(0);
    await history.getByRole("button",{name:"Back",exact:true}).click();
    await expect(crumbs.getByRole("button",{name:"Documents",exact:true})).toHaveAttribute("aria-current","location");
    await expect(search).toHaveValue("");
    await expect(item).toBeVisible();
    await history.getByRole("button",{name:"Forward",exact:true}).click();
    await expect(search).toHaveValue("NoSuchModernSearchProbe");
    await expect(win.getByText("0 found",{exact:true})).toBeVisible();
    await search.fill("");
    await expect(crumbs.getByRole("button",{name:"Documents",exact:true})).toHaveAttribute("aria-current","location");
    await expect(item).toBeVisible();
    await expect(win.getByRole("button",{name:"New folder",exact:true})).toBeEnabled();
  });
}
