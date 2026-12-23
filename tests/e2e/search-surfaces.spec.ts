import { expect, test } from "@playwright/test";

async function desktop(page: import("@playwright/test").Page, theme: "win31" | "winxp") {
  await page.goto("/?theme=" + theme);
  await page.locator('[data-test-avatar="win7"]').click({ timeout: 12000 });
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  return page.locator('[data-test-window="computer"]');
}
async function newFolder(explorer: import("@playwright/test").Locator, label: string) {
  await explorer.getByRole("button", { name: "New folder" }).click();
  const dialog = explorer.getByRole("dialog", { name: "New folder" });
  await dialog.getByRole("textbox", { name: "New folder name" }).fill(label);
  await dialog.getByRole("button", { name: "OK" }).click();
  await expect(explorer.locator('[data-test-explorer-item="' + label + '"]')).toBeVisible();
}

test("original child Search Dialog searches parent Computer without another window", async ({ page }) => {
  const explorer = await desktop(page, "win31");
  await explorer.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  await newFolder(explorer, "DialogOnlyTarget");
  await explorer.getByRole("button", { name: "Search dialog" }).click();
  const search = explorer.locator('[data-test-search-dialog]');
  await expect(search).toBeVisible();
  await expect(search.getByRole("textbox", { name: "Search for" })).toHaveValue("*.*");
  await expect(search.getByRole("textbox", { name: "Search for" })).toBeFocused();
  await expect(search.getByRole("checkbox", { name: "Search all subdirectories" })).toBeChecked();
  await expect(search.getByRole("button", { name: /Minimize|Maximize/ })).toHaveCount(0);
  await search.getByRole("button", { name: "Cancel" }).click();
  await expect(search).toHaveCount(0);
  await explorer.getByRole("button", { name: "Search dialog" }).click();
  await search.getByRole("textbox", { name: "Search for" }).fill("dialogonlytarget");
  await search.getByRole("button", { name: "OK" }).click();
  await expect(search).toHaveCount(0);
  await expect(page.locator('[data-test-window="computer"]')).toHaveCount(1);
  await expect(explorer.locator('[data-test-explorer-item="DialogOnlyTarget"]')).toBeVisible();
  await expect(explorer.getByText("1 found", { exact: true })).toBeVisible();
});

test("original Search Companion sidebar replaces navigation and searches same Computer", async ({ page }) => {
  const explorer = await desktop(page, "winxp");
  await explorer.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  await newFolder(explorer, "CompanionOnlyTarget");
  await explorer.getByRole("button", { name: "Search Companion" }).click();
  const companion = explorer.locator('[data-test-search-companion]');
  await expect(companion).toBeVisible();
  await expect(explorer.locator(".explorer-navigation")).toHaveCount(0);
  await expect(companion.getByRole("textbox", { name: "All or part of the file name" })).toHaveValue("");
  await companion.getByRole("textbox", { name: "All or part of the file name" }).fill("companiononlytarget");
  await companion.getByText("When was it modified?").click();
  await expect(companion.getByRole("radio", { name: "Don't remember" }).first()).toBeChecked();
  await companion.getByText("What size is it?").click();
  await companion.getByText("More advanced options").click();
  await expect(companion.getByRole("checkbox", { name: "Search subfolders" })).toBeChecked();
  await companion.getByRole("button", { name: "Search", exact: true }).click();
  await expect(explorer.locator('[data-test-explorer-item="CompanionOnlyTarget"]')).toBeVisible();
  await expect(explorer.getByText("1 found", { exact: true })).toBeVisible();
  await expect(page.locator('[data-test-window="computer"]')).toHaveCount(1);
  await companion.getByRole("button", { name: "Back" }).click();
  await expect(companion).toHaveCount(0);
  await expect(explorer.locator(".explorer-navigation")).toBeVisible();
});


test("original Win95 theme routes Explorer Find to standalone window, not parent search", async ({page}) => {
  await page.goto("/?theme=win95");
  await page.locator('[data-test-avatar="win7"]').click({ timeout: 12000 });
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const explorer = page.locator('[data-test-window="computer"]');
  await expect(explorer.getByRole("button", { name:"Search Companion" })).toHaveCount(0);
  await expect(explorer.getByRole("button", { name:"Search dialog" })).toHaveCount(0);
  await explorer.getByRole("button", { name:"Advanced Find" }).click();
  const find = page.locator('[data-test-window="find"]');
  await expect(find).toBeVisible();
  await expect(find.getByRole("tab", { name:"Name & Location" })).toHaveAttribute("aria-selected","true");
  await expect(explorer).toBeVisible();
});


test("source Search Dialog Start From navigates within the same Computer session", async ({page}) => {
  const explorer = await desktop(page,"win31");
  await explorer.getByRole("button", {name:"Search dialog"}).click();
  const dialog = explorer.locator('[data-test-search-dialog]');
  await dialog.getByRole("combobox", {name:"Start from"}).selectOption({label:"Documents"});
  await dialog.getByRole("button", {name:"OK"}).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('[data-test-window="computer"]')).toHaveCount(1);
  await expect(explorer.getByRole("textbox", {name:"Folder address"})).toHaveValue(/Documents$/);
  await expect(explorer.getByText(/\d+ found/, {exact:false})).toBeVisible();
});

/** Frozen Computer address search slot and classicSearchItem dispatch. */
for(const [theme,style,label,visibleLabel] of [
  ["win31","dialog","Search dialog","Search..."],
  ["win95","find","Advanced Find","Find"],["win98","find","Advanced Find","Find"],
  ...(["win2k","winxp","winxpE","winxpG","winxpN","winxpR","winxpS","winxpZ","winLS","winLP","winW"] as const)
    .map(theme=>[theme,"companion","Search Companion","Search"] as const)
] as const){
  test(theme+" classic search omits address slot and uses original toolbar entry",async({page})=>{
    await page.goto("/?theme="+theme);
    await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
    await page.locator('[data-test-desktop-icon="computer"]').dblclick();
    const computer=page.locator('[data-test-window="computer"]');
    const address=computer.locator(".explorer-address");
    const command=computer.locator(".explorer-command");
    await expect(address.getByRole("searchbox",{name:"Search files"})).toHaveCount(0);
    await expect(address.getByRole("button",{name:"Find files"})).toHaveCount(0);
    await expect(computer.locator(".explorer-search-controls")).toHaveCount(0);
    const trigger=command.getByRole("button",{name:label,exact:true});
    await expect(trigger).toHaveAttribute("data-test-explorer-classic-search",style);
    await expect(trigger).toHaveText(visibleLabel);
    await trigger.click();
    if(style==="companion"){
      await expect(computer.locator('[data-test-search-companion]')).toBeVisible();
      await trigger.click();
      await expect(computer.locator('[data-test-search-companion]')).toHaveCount(0);
    }else if(style==="dialog"){
      const dialog=computer.locator('[data-test-search-dialog]');
      await expect(dialog).toBeVisible();
      await dialog.getByRole("button",{name:"Cancel"}).click();
    }else{
      const find=page.locator('[data-test-window="find"]');
      await expect(find).toBeVisible();
      await find.getByRole("button",{name:/^Close /}).click();
    }
    await page.locator('[data-test-desktop-icon="bin"]').dblclick();
    const bin=page.locator('[data-test-window="bin"]');
    await expect(bin).toBeVisible();
    await expect(bin.locator(".explorer-address").getByRole("searchbox",{name:"Search files"})).toHaveCount(0);
    await expect(bin.locator(".explorer-search-controls")).toHaveCount(0);
    if(style==="companion"||style==="dialog"){
      const binTrigger=bin.locator(".explorer-command").getByRole("button",{name:label,exact:true});
      await binTrigger.click();
      const scope=bin.getByRole("combobox",{name:style==="companion"?"Look in":"Start from"});
      await expect(scope).toBeDisabled();
      await expect(scope.locator("option")).toHaveCount(1);
      await expect(scope.locator("option")).toHaveText("Recycle Bin");
      if(style==="companion")await binTrigger.click();
      else await bin.locator("[data-test-search-dialog]").getByRole("button",{name:"Cancel"}).click();
    }else{
      await bin.locator(".explorer-command").getByRole("button",{name:"Advanced Find",exact:true}).click();
      const find=page.locator('[data-test-window="find"]');
      const scope=find.getByRole("combobox",{name:"Look in"});
      await expect(scope).toBeDisabled();
      await expect(scope.locator("option")).toHaveCount(1);
      await expect(scope.locator("option")).toHaveText("Recycle Bin");
      await find.getByRole("button",{name:/^Close /}).click();
    }
  });
}

for(const theme of ["win31","winxp"] as const){
  test(theme+" classic Bin search stays in trash, refreshes after restore and excludes live matches",async({page})=>{
    await page.setViewportSize({width:1280,height:900});
    const computer=await desktop(page,theme);
    const nav=computer.locator(".explorer-navigation");
    await nav.getByRole("button",{name:"Documents",exact:true}).click();
    await newFolder(computer,"ClassicBinProbe");
    const item=computer.locator('[data-test-explorer-item="ClassicBinProbe"]');
    await item.click();
    await computer.getByRole("button",{name:"Organize",exact:true}).click();
    await computer.getByRole("menu",{name:"Organize"}).getByRole("menuitem",{name:"Delete",exact:true}).click();
    await computer.getByRole("alertdialog",{name:"Confirm file operation"}).getByRole("button",{name:"Yes"}).click();
    await expect(item).toHaveCount(0);
    await nav.getByRole("button",{name:"Desktop",exact:true}).click();
    await newFolder(computer,"ClassicBinProbe");
    await page.locator('[data-test-desktop-icon="bin"]').dblclick();
    const bin=page.locator('[data-test-window="bin"]');
    const trigger=bin.getByRole("button",{name:theme==="winxp"?"Search Companion":"Search dialog",exact:true});
    await trigger.click();
    const surface=bin.locator(theme==="winxp"?"[data-test-search-companion]":"[data-test-search-dialog]");
    const scope=surface.getByRole("combobox",{name:theme==="winxp"?"Look in":"Start from"});
    await expect(scope).toBeDisabled();
    await expect(scope.locator("option")).toHaveText("Recycle Bin");
    await surface.getByRole("textbox",{name:theme==="winxp"?"All or part of the file name":"Search for"}).fill("ClassicBinProbe");
    await surface.getByRole("button",{name:theme==="winxp"?"Search":"OK",exact:true}).click();
    await expect(bin.getByText("1 found",{exact:true})).toBeVisible();
    await expect(bin.getByRole("navigation",{name:"Folder path"}).getByText("Search Results",{exact:true})).toBeVisible();
    if(theme==="winxp")await trigger.click();
    const history=bin.getByRole("navigation",{name:"Folder history"});
    await history.getByRole("button",{name:"Back",exact:true}).click();
    await expect(bin.getByRole("navigation",{name:"Folder path"}).getByRole("button",{name:"Recycle Bin",exact:true})).toBeVisible();
    await expect(bin.getByText("1 found",{exact:true})).toHaveCount(0);
    await history.getByRole("button",{name:"Forward",exact:true}).click();
    await expect(bin.getByText("1 found",{exact:true})).toBeVisible();
    const trashed=bin.locator('[data-test-explorer-item="ClassicBinProbe"]');
    await expect(trashed).toBeVisible();
    await trashed.click({button:"right"});
    await bin.locator('[data-test-explorer-context="item"]').getByRole("menuitem",{name:"Restore",exact:true}).click();
    await expect(bin.getByText("0 found",{exact:true})).toBeVisible();
    await expect(trashed).toHaveCount(0);
    await bin.getByRole("button",{name:"Clear results",exact:true}).click();
    await expect(bin.getByRole("navigation",{name:"Folder path"}).getByRole("button",{name:"Recycle Bin",exact:true})).toBeVisible();
    await expect(item).toBeVisible();
  });
}

for(const theme of ["win95","win98"] as const){
  test(theme+" Bin Find opens a hoisted result window and never searches live matching files",async({page})=>{
    await page.setViewportSize({width:1280,height:900});
    await page.goto("/?theme="+theme);
    await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
    await page.locator('[data-test-desktop-icon="computer"]').dblclick();
    const computer=page.locator('[data-test-window="computer"]').first();
    const nav=computer.locator(".explorer-navigation");
    await nav.getByRole("button",{name:"Documents",exact:true}).click();
    await newFolder(computer,"ClassicFindBinProbe");
    const deleted=computer.locator('[data-test-explorer-item="ClassicFindBinProbe"]');
    await deleted.click();
    await computer.getByRole("button",{name:"Organize",exact:true}).click();
    await computer.getByRole("menu",{name:"Organize"}).getByRole("menuitem",{name:"Delete",exact:true}).click();
    await computer.getByRole("alertdialog",{name:"Confirm file operation"}).getByRole("button",{name:"Yes"}).click();
    await expect(deleted).toHaveCount(0);
    await nav.getByRole("button",{name:"Desktop",exact:true}).click();
    await newFolder(computer,"ClassicFindBinProbe");
    // Reuse the already-open ordinary Find singleton, but switch its scope boundary.
    await computer.getByRole("button",{name:"Advanced Find",exact:true}).click();
    const find=page.locator('[data-test-window="find"]');
    await expect(find.getByRole("combobox",{name:"Look in"})).toBeEnabled();
    await find.getByRole("button",{name:/^Minimize /}).click();
    await page.locator('[data-test-desktop-icon="bin"]').dblclick();
    const bin=page.locator('[data-test-window="bin"]');
    await bin.getByRole("button",{name:"Advanced Find",exact:true}).click();
    await expect(find).toHaveCount(1);
    const scope=find.getByRole("combobox",{name:"Look in"});
    await expect(scope).toBeDisabled();
    await expect(scope.locator("option")).toHaveCount(1);
    await expect(scope.locator("option")).toHaveText("Recycle Bin");
    await find.getByRole("textbox",{name:"Named"}).fill("ClassicFindBinProbe");
    await find.getByRole("button",{name:"Find Now"}).click();
    await expect(page.locator('[data-test-window="computer"]')).toHaveCount(2);
    const results=page.locator('[data-test-window="computer"]').last();
    await expect(results.getByText("1 found",{exact:true})).toBeVisible();
    await expect(results.getByRole("navigation",{name:"Folder path"}).getByText("Search Results",{exact:true})).toBeVisible();
    await expect(results.getByRole("button",{name:"New folder",exact:true})).toHaveCount(0);
    await expect(results.getByRole("button",{name:"Upload",exact:true})).toHaveCount(0);
    const item=results.locator('[data-test-explorer-item="ClassicFindBinProbe"]');
    await item.click({button:"right"});
    await results.locator('[data-test-explorer-context="item"]').getByRole("menuitem",{name:"Restore",exact:true}).click();
    await expect(results.getByText("0 found",{exact:true})).toBeVisible();
    await expect(item).toHaveCount(0);
    await results.getByRole("button",{name:"Clear results",exact:true}).click();
    await expect(results.getByRole("navigation",{name:"Folder path"}).getByRole("button",{name:"Recycle Bin",exact:true})).toBeVisible();
  });
}

test("XP classic search retains submitted filters across Back and Forward and protects the virtual folder",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  const computer=await desktop(page,"winxp");
  await computer.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  await newFolder(computer,"ClassicHistoryAlpha");
  await newFolder(computer,"ClassicHistoryBeta");
  const trigger=computer.getByRole("button",{name:"Search Companion",exact:true});
  await trigger.click();
  const companion=computer.locator("[data-test-search-companion]");
  const field=companion.getByRole("textbox",{name:"All or part of the file name"});
  await field.fill("ClassicHistoryAlpha");
  await companion.getByRole("button",{name:"Search",exact:true}).click();
  await expect(computer.getByText("1 found",{exact:true})).toBeVisible();
  const alpha=computer.locator('[data-test-explorer-item="ClassicHistoryAlpha"]');
  const beta=computer.locator('[data-test-explorer-item="ClassicHistoryBeta"]');
  await expect(alpha).toBeVisible();
  await expect(beta).toHaveCount(0);
  await expect(computer.getByRole("button",{name:"New folder",exact:true})).toHaveCount(0);
  await expect(computer.getByRole("button",{name:"Upload",exact:true})).toHaveCount(0);
  await expect(computer.locator('input[type="file"][aria-label="Upload files"]')).toBeDisabled();
  await field.fill("ClassicHistoryBeta");
  await companion.getByRole("button",{name:"Search",exact:true}).click();
  await expect(beta).toBeVisible();
  await expect(alpha).toHaveCount(0);
  const history=computer.getByRole("navigation",{name:"Folder history"});
  await history.getByRole("button",{name:"Back",exact:true}).click();
  await expect(alpha).toBeVisible();
  await expect(beta).toHaveCount(0);
  await history.getByRole("button",{name:"Back",exact:true}).click();
  await expect(beta).toBeVisible();
  await expect(computer.getByRole("button",{name:"New folder",exact:true})).toBeEnabled();
  await history.getByRole("button",{name:"Forward",exact:true}).click();
  await expect(alpha).toBeVisible();
  await expect(beta).toHaveCount(0);
  await history.getByRole("button",{name:"Forward",exact:true}).click();
  await expect(beta).toBeVisible();
  await expect(alpha).toHaveCount(0);
});
