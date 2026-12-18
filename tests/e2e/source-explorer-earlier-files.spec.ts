import {expect,test} from "@playwright/test";

const storeKey="windows-os:vfs:guest:v1";
const documents="/EXTERNAL/computer/drive0/Users/Guest/Documents";

test("mounted Computer exposes earlier saved files without moving or inventing disks",async({page})=>{
  // Exact pre-mounted adapter snapshot shape. The normal Guest mount
  // initialization must preserve these files while adding its real volume.
  await page.addInitScript(key=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({
      version:1,entries:[
        {uri:"/Earlier note.txt",type:"file",mtime:1,content:"Preserve this earlier document"},
        {uri:"/Earlier folder",type:"directory",mtime:1},
        {uri:"/Earlier folder/inside.txt",type:"file",mtime:1,content:"Nested file"}
      ]
    }));
  },storeKey);
  await page.goto("/?theme=win10");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  const nav=win.locator(".explorer-navigation");
  const earlier=nav.getByRole("button",{name:"Earlier saved files",exact:true});
  const home=nav.getByRole("button",{name:"Computer",exact:true});
  await expect(win.locator("[data-test-computer-mounted-disk]")).toHaveCount(1);
  await expect(earlier).toBeVisible();
  await earlier.click();
  await expect(earlier).toHaveAttribute("aria-current","location");
  await expect(win.getByRole("textbox",{name:"Folder address"})).toHaveValue("Earlier saved files");
  await expect(win.locator("[data-test-computer-mounted-disk]")).toHaveCount(0);
  await expect(win.getByRole("button",{name:"New folder",exact:true})).toHaveCount(0);
  await expect(win.getByRole("button",{name:"Upload",exact:true})).toHaveCount(0);
  await expect(win.locator('input[type="file"][aria-label="Upload files"]')).toBeDisabled();
  const mount=win.locator('[data-test-explorer-item="EXTERNAL"]');
  await mount.click();
  await win.getByRole("button",{name:"Organize",exact:true}).click();
  for(const label of ["Cut","Copy","Rename","Delete"])
    await expect(win.getByRole("menu",{name:"Organize"}).getByRole("menuitem",{name:label,exact:true})).toBeDisabled();
  await page.keyboard.press("Escape");
  const old=win.locator('[data-test-explorer-item="Earlier note.txt"]');
  await old.click();
  await win.getByRole("button",{name:"Organize",exact:true}).click();
  await win.getByRole("menu",{name:"Organize"}).getByRole("menuitem",{name:"Copy",exact:true}).click();
  await nav.getByRole("button",{name:"Documents",exact:true}).click();
  await win.locator(".explorer-content").press("Control+v");
  await expect(win.locator('[data-test-explorer-item="Earlier note.txt"]')).toBeVisible();
  const contents=await page.evaluate(({key,documents})=>{
    const entries=JSON.parse(localStorage.getItem(key)!).entries as {uri:string;content?:string}[];
    return ["/Earlier note.txt",documents+"/Earlier note.txt","/Earlier folder/inside.txt"].map(uri=>entries.find(entry=>entry.uri===uri)?.content);
  },{key:storeKey,documents});
  expect(contents).toEqual(["Preserve this earlier document","Preserve this earlier document","Nested file"]);
  await earlier.click();
  await win.locator('[data-test-explorer-item="Earlier folder"]').dblclick();
  await expect(win.locator('[data-test-explorer-item="inside.txt"]')).toBeVisible();
  await home.click();
  await expect(win.locator("[data-test-computer-mounted-disk]")).toHaveCount(1);
});

test("clean mounted Guest does not get an invented earlier-files shortcut",async({page})=>{
  await page.goto("/?theme=win10");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await expect(win.locator("[data-test-computer-mounted-disk]")).toHaveCount(1);
  await expect(win.locator("[data-test-explorer-earlier-files]")).toHaveCount(0);
});
