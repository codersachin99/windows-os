import { expect, test } from "@playwright/test";

async function openComputer(page: import("@playwright/test").Page) {
  await page.goto("/");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const explorer=page.locator('[data-test-window="computer"]');
  await explorer.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  return explorer;
}

test("source Organize menu has original commands, separators, and selection gates", async ({page}) => {
  const explorer=await openComputer(page);
  const toolbar=explorer.locator(".explorer-command");
  for(const label of ["Cut","Copy","Rename","Delete"])
    await expect(toolbar.getByRole("button",{name:label,exact:true})).toHaveCount(0);
  const trigger=explorer.getByRole("button",{name:"Organize",exact:true});
  await trigger.click();
  const menu=explorer.getByRole("menu",{name:"Organize"});
  await expect(menu).toBeVisible();
  const expected=["Cut","Copy","Paste","Undo","Redo","Select all","Layout",
    "Folder and search options","Delete","Rename","Remove properties","Properties","Close"];
  await expect(menu.getByRole("menuitem")).toHaveText(expected);
  await expect(menu.getByRole("separator")).toHaveCount(4);
  for(const item of ["Cut","Copy","Paste","Undo","Redo","Select all","Layout",
    "Folder and search options","Delete","Rename","Remove properties","Properties"]) {
    await expect(menu.getByRole("menuitem",{name:item,exact:true})).toBeDisabled();
  }
  await expect(menu.getByRole("menuitem",{name:"Close"})).toBeEnabled();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);

  await explorer.getByRole("button",{name:"New folder"}).click();
  const prompt=explorer.getByRole("dialog",{name:"New folder"});
  await prompt.getByRole("textbox",{name:"New folder name"}).fill("SourceOrganizeProbe");
  await prompt.getByRole("button",{name:"OK"}).click();
  const folder=explorer.locator('[data-test-explorer-item="SourceOrganizeProbe"]');
  await expect(folder).toBeVisible();
  await folder.click();
  await trigger.click();
  for(const item of ["Cut","Copy","Delete","Rename"]) {
    await expect(menu.getByRole("menuitem",{name:item,exact:true})).toBeEnabled();
  }
  await expect(menu.getByRole("menuitem",{name:"Paste"})).toBeDisabled();
  await menu.getByRole("menuitem",{name:"Copy"}).click();
  await expect(menu).toHaveCount(0);
  await expect(explorer.getByText("copy 1",{exact:false})).toBeVisible();
  await trigger.click();
  await expect(menu.getByRole("menuitem",{name:"Paste"})).toBeEnabled();
  await menu.getByRole("menuitem",{name:"Rename"}).click();
  // Win7 source 0616 renames in the list-item itself instead of a modal.
  const rename=explorer.locator('[data-test-source-listview-rename]');
  await expect(rename).toBeVisible();
  await rename.fill("OrganizeRenamed");
  await rename.press("Enter");
  await expect(rename).toHaveCount(0);
  await expect(explorer.locator('[data-test-explorer-item="OrganizeRenamed"]')).toBeVisible();
});

test("source Organize Delete uses existing confirmation; Close uses shell lifecycle", async ({page}) => {
  const explorer=await openComputer(page);
  await explorer.getByRole("button",{name:"New folder"}).click();
  const create=explorer.getByRole("dialog",{name:"New folder"});
  await create.getByRole("textbox",{name:"New folder name"}).fill("OrganizeDeleteProbe");
  await create.getByRole("button",{name:"OK"}).click();
  const folder=explorer.locator('[data-test-explorer-item="OrganizeDeleteProbe"]');
  await folder.click();
  await explorer.getByRole("button",{name:"Organize",exact:true}).click();
  await explorer.getByRole("menu",{name:"Organize"})
    .getByRole("menuitem",{name:"Delete"}).click();
  const dialog=explorer.getByRole("alertdialog",{name:"Confirm file operation"});
  await expect(dialog).toContainText("Recycle Bin");
  await dialog.getByRole("button",{name:"Yes"}).click();
  await expect(folder).toHaveCount(0);

  await explorer.getByRole("button",{name:"Organize",exact:true}).click();
  await explorer.getByRole("menu",{name:"Organize"})
    .getByRole("menuitem",{name:"Close"}).click();
  await expect(explorer).toHaveCount(0);
});

test("Organize supports keyboard arrows, Escape, and outside click dismissal", async ({page}) => {
  const explorer=await openComputer(page);
  const trigger=explorer.getByRole("button",{name:"Organize",exact:true});
  await trigger.click();
  const menu=explorer.getByRole("menu",{name:"Organize"});
  await expect(menu.getByRole("menuitem",{name:"Close"})).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(menu.getByRole("menuitem",{name:"Close"})).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await trigger.click();
  await explorer.getByRole("searchbox",{name:"Search files"}).click();
  await expect(menu).toHaveCount(0);
});


for(const theme of ["win7","winvista","winxp","win11dark","macos","onebit"]){
  test(`source ${theme} Organize artwork resolves in Computer and Bin`,async({page})=>{
    await page.goto("/?theme="+theme);
    await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
    const files=theme==="onebit"?["cut-base.ea70039a.svg","copy-base.110e9c5c.svg","clipboard-base.f3e91e1c.svg","close-base.eb916f52.svg"]:["ribbon-cut.66d81b25.webp","ribbon-copy.61d2c117.webp","ribbon-paste.8ac99a52.webp","ribbon-delete.48923dea.webp"];
    for(const app of ["computer","bin"] as const){
      if(theme==="macos"&&app==="bin")await page.locator('[data-test-macos-dock-item="bin"]').click();
      else await page.locator(`[data-test-desktop-icon="${app}"]`).dblclick();
      const win=page.locator(`[data-test-window="${app}"]`);
      const trigger=win.getByRole("button",{name:"Organize",exact:true});
      await trigger.click();
      const menu=win.getByRole("menu",{name:"Organize"});
      const icons=menu.locator(".explorer-organize__icon");
      await expect(icons).toHaveCount(4);
      for(let i=0;i<files.length;i++)await expect(icons.nth(i)).toHaveAttribute("src","/assets/images/"+files[i]);
      await expect.poll(()=>icons.evaluateAll(items=>items.every(el=>el instanceof HTMLImageElement&&el.complete&&el.naturalWidth>0))).toBe(true);
      for(const label of ["Cut","Copy","Paste","Delete"])await expect(menu.getByRole("menuitem",{name:label,exact:true})).toBeDisabled();
      for(const dir of ["ltr","rtl"]){
        await menu.evaluate((el,d)=>el.setAttribute("dir",d),dir);
        await expect.poll(()=>icons.evaluateAll(items=>items.every(el=>{
          const a=el.getBoundingClientRect(),b=el.closest("button")!.getBoundingClientRect();
          return a.width===16&&a.height===16&&(getComputedStyle(el).direction==="rtl"?b.right-a.right<=20:a.left-b.left<=20)&&a.left>=b.left&&a.right<=b.right;
        }))).toBe(true);
      }
      await page.keyboard.press("Escape");
      await expect(trigger).toBeFocused();
      await win.locator('[data-source-window-control="close"]').click();
    }
  });
}
