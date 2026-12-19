import { expect, test } from "@playwright/test";

async function openBin(page: import("@playwright/test").Page) {
  await page.goto("/?theme=win7");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="bin"]').dblclick();
  return page.locator('[data-test-window="bin"]');
}

const sourceLabels=[
  "Cut","Copy","Paste","Undo","Redo","Select all","Layout",
  "Folder and search options","Delete","Rename",
  "Remove properties","Properties","Close"
];

test("source bin.js inherits Computer Organize menu and Close shell lifecycle", async ({page}) => {
  const bin=await openBin(page);
  await expect(bin).toBeVisible();
  const trigger=bin.getByRole("button",{name:"Organize",exact:true});
  await expect(trigger).toBeEnabled();
  await trigger.click();
  const menu=bin.getByRole("menu",{name:"Organize"});
  await expect(menu.getByRole("menuitem")).toHaveText(sourceLabels);
  await expect(menu.getByRole("separator")).toHaveCount(4);
  for(const label of sourceLabels.filter(x=>x!=="Close")) {
    await expect(menu.getByRole("menuitem",{name:label,exact:true})).toBeDisabled();
  }
  await menu.getByRole("menuitem",{name:"Close"}).click();
  await expect(bin).toHaveCount(0);
});

test("Bin Organize Delete confirms permanent deletion and protects Restore/clipboard", async ({page}) => {
  const bin=await openBin(page);
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const computer=page.locator('[data-test-window="computer"]');
  await computer.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  await computer.getByRole("button",{name:"New folder"}).click();
  const create=computer.getByRole("dialog",{name:"New folder"});
  await create.getByRole("textbox",{name:"New folder name"}).fill("BinMenuDeleteProbe");
  await create.getByRole("button",{name:"OK"}).click();
  const original=computer.locator('[data-test-explorer-item="BinMenuDeleteProbe"]');
  await original.click();
  await computer.getByRole("button",{name:"Organize",exact:true}).click();
  await computer.getByRole("menu",{name:"Organize"}).getByRole("menuitem",{name:"Delete",exact:true}).click();
  await computer.getByRole("alertdialog",{name:"Confirm file operation"})
    .getByRole("button",{name:"Yes"}).click();
  await expect(original).toHaveCount(0);
  // Computer was opened after Bin, so it is the top window. Dismiss it
  // through the already-migrated Organize -> Close lifecycle before
  // interacting with the Bin behind it; do not bypass pointer hit-testing.
  await computer.getByRole("button",{name:"Organize",exact:true}).click();
  await computer.getByRole("menu",{name:"Organize"})
    .getByRole("menuitem",{name:"Close",exact:true}).click();
  await expect(computer).toHaveCount(0);
  const recycled=bin.locator('[data-test-explorer-item="BinMenuDeleteProbe"]');
  await expect(recycled).toBeVisible();
  await recycled.click();

  const trigger=bin.getByRole("button",{name:"Organize",exact:true});
  await trigger.click();
  const menu=bin.getByRole("menu",{name:"Organize"});
  for(const label of ["Cut","Copy","Paste","Rename"]) {
    await expect(menu.getByRole("menuitem",{name:label,exact:true})).toBeDisabled();
  }
  await expect(menu.getByRole("menuitem",{name:"Delete",exact:true})).toBeEnabled();
  await menu.getByRole("menuitem",{name:"Delete",exact:true}).click();
  const confirm=bin.getByRole("alertdialog",{name:"Confirm file operation"});
  await expect(confirm).toContainText("Permanently delete");
  await confirm.getByRole("button",{name:"No"}).click();
  await expect(recycled).toBeVisible();
  await recycled.click({button:"right"});
  const itemMenu=bin.locator('[data-test-explorer-context="item"]');
  await expect(itemMenu.getByRole("menuitem",{name:"Restore",exact:true})).toBeEnabled();
  await page.keyboard.press("Escape");
  await expect(itemMenu).toHaveCount(0);

  await trigger.click();
  await menu.getByRole("menuitem",{name:"Delete",exact:true}).click();
  await confirm.getByRole("button",{name:"Yes"}).click();
  await expect(recycled).toHaveCount(0);
  await trigger.click();
  await expect(menu.getByRole("menuitem",{name:"Delete",exact:true})).toBeDisabled();
});

for(const theme of ["win7","base","aero-1","winvista","aeroNoir","win11","chromeos","macos"]){
  test(theme+" Bin Organize fits its frame and mirrors logical-start alignment",async({page})=>{
    await page.goto("/?theme="+theme);
    await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
    await page.locator('[data-test-desktop-icon="bin"]').dblclick();
    const bin=page.locator('[data-test-window="bin"]');
    const trigger=bin.getByRole("button",{name:"Organize",exact:true});
    const menu=bin.getByRole("menu",{name:"Organize"});
    for(const dir of ["ltr","rtl"] as const){
      await page.locator("html").evaluate((el,d)=>el.setAttribute("dir",d),dir);
      await trigger.click();
      await expect(menu.getByRole("menuitem")).toHaveText(sourceLabels);
      await expect.poll(()=>menu.evaluate(el=>{
        const b=el.getBoundingClientRect();
        const anchor=el.parentElement!.querySelector("button")!.getBoundingClientRect();
        const owner=el.closest(".windows-window")!;
        const framed=getComputedStyle(owner).backdropFilter!=="none"||
          !!el.closest('.is-source-vista,[data-theme="aeroNoir"]');
        const frame=framed?owner.getBoundingClientRect():null;
        const left=Math.max(0,frame?.left??0),right=Math.min(innerWidth,frame?.right??innerWidth);
        const top=Math.max(0,frame?.top??0),bottom=Math.min(innerHeight,frame?.bottom??innerHeight);
        const rtl=getComputedStyle(el).direction==="rtl";
        const expected=Math.max(left+4,Math.min(rtl?anchor.right-b.width:anchor.left,right-4-b.width));
        return b.left>=left-1&&b.right<=right+1&&b.top>=top-1&&b.bottom<=bottom+1&&Math.abs(b.left-expected)<=2;
      })).toBe(true);
      await expect(menu.getByRole("menuitem",{name:"Delete",exact:true})).toBeDisabled();
      await expect(menu.getByRole("menuitem",{name:"Close",exact:true})).toBeEnabled();
      if(dir==="ltr"){
        await page.keyboard.press("Escape");
        await expect(menu).toHaveCount(0);
        await expect(trigger).toBeFocused();
      }else{
        // Real actionability check, including scroll-to-item in short frames.
        await menu.getByRole("menuitem",{name:"Close",exact:true}).click();
        await expect(bin).toHaveCount(0);
      }
    }
  });
}
