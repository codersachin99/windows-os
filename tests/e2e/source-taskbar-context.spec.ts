import {expect,test,type Page} from "@playwright/test";
import {openTaskbarBackgroundContext} from "./taskbarBackground";
async function logon(page:Page,theme:"win7"|"winxp"|"win11"="win7"){
  await page.goto("/?theme="+theme);
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
}
test("source pinned app item context can Open/Unpin and running app can Close",async({page})=>{
  await logon(page,"winxp");
  const desktop=page.locator('[data-test-desktop-icon="computer"]');
  await desktop.click({button:"right"});
  await page.locator('[data-test-desktop-item-action="pin"]').click();
  const pin=page.locator('[data-test-taskbar-pin="computer"]');
  await expect(pin).toBeVisible();
  await pin.click({button:"right"});
  let menu=page.locator('[data-test-taskbar-context="item"]');
  await expect(menu.locator("[data-test-taskbar-context-action]"))
    .toHaveText(["Open","Unpin from taskbar"]);
  await expect(menu.locator('[data-test-taskbar-context-action="open"] img')).toHaveAttribute("src","/assets/images/computer-winxp.8cbae9da.webp");
  await expect(menu.locator('[data-test-taskbar-context-action="pin"] img')).toHaveAttribute("src","/assets/images/pin.356eaf87.webp");
  await expect(menu).toHaveAttribute("data-test-taskbar-popup","");
  await menu.locator('[data-test-taskbar-context-action="open"]').click();
  await expect(page.locator('[data-test-window="computer"]')).toBeVisible();
  await pin.click({button:"right"});
  menu=page.locator('[data-test-taskbar-context="item"]');
  await expect(menu.locator("[data-test-taskbar-context-action]"))
    .toHaveText(["Unpin from taskbar","Close window"]);
  await expect(menu.locator('[data-test-taskbar-context-action="close"] img')).toHaveAttribute("src","/assets/images/close.15c502bb.webp");
  await expect.poll(()=>menu.locator("img").evaluateAll(nodes=>nodes.every(node=>(node as HTMLImageElement).complete&&(node as HTMLImageElement).naturalWidth>0))).toBe(true);
  await menu.locator('[data-test-taskbar-context-action="close"]').click();
  await expect(page.locator('[data-test-window="computer"]')).toHaveCount(0);
  await expect(pin).toBeVisible();
  await pin.click({button:"right"});
  await page.locator('[data-test-taskbar-context-action="pin"]').click();
  await expect(pin).toHaveCount(0);
});
test("source taskbar background menu keeps unavailable controls disabled",async({page})=>{
  await logon(page,"win11");
  await openTaskbarBackgroundContext(page);
  let menu=page.locator('[data-test-taskbar-context="background"]');
  await expect(menu.locator("[data-test-taskbar-context-action]")).toHaveText([
    "Toolbars","Cascade windows","Show windows stacked",
    "Show windows side by side","Show desktop","Start Task Manager","Properties"
  ]);
  for(const action of ["toolbar","cascade","stack","side"]){
    await expect(menu.locator('[data-test-taskbar-context-action="'+action+'"]'))
      .toBeDisabled();
  }
  await menu.locator('[data-test-taskbar-context-action="taskmgr"]').click();
  await expect(page.locator('[data-test-window="taskmgr"]')).toBeVisible();
  await expect(menu).toHaveCount(0);
  await openTaskbarBackgroundContext(page);
  menu=page.locator('[data-test-taskbar-context="background"]');
  await menu.locator('[data-test-taskbar-context-action="show-desktop"]').click();
  await expect(page.locator('[data-test-window="taskmgr"]')).not.toBeVisible();
});
test("source taskbar context dismisses on Escape and outside pointer",async({page})=>{
  await logon(page);
  const taskbar=page.locator(".windows-taskbar__running");
  await taskbar.click({button:"right",position:{x:15,y:5}});
  await expect(page.locator("[data-test-taskbar-context]")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-test-taskbar-context]")).toHaveCount(0);
  await taskbar.click({button:"right",position:{x:15,y:5}});
  await page.locator("#desktop-icons").click({position:{x:320,y:220}});
  await expect(page.locator("[data-test-taskbar-context]")).toHaveCount(0);
});

// Frozen taskbar-menu watcher anchors the background popup to the pointer;
// the separate running-program jump menu remains centered on its button.
test("source taskbar background context anchors to pointer and preserves divider order",async({page})=>{
  await logon(page,"win7");
  const lane=page.locator(".windows-taskbar__running");
  const bounds=await lane.boundingBox();
  expect(bounds).not.toBeNull();
  const viewport=page.viewportSize()!;
  const x=Math.round(bounds!.x+15),y=Math.round(bounds!.y+5);
  await page.mouse.click(x,y,{button:"right"});
  const menu=page.locator('[data-test-taskbar-context="background"]');
  await expect(menu).toBeVisible();
  const divider=menu.locator("[data-test-taskbar-context-divider]");
  await expect(divider).toHaveCount(2);
  expect(await divider.evaluateAll(nodes=>nodes.map(node=>node.previousElementSibling?.getAttribute("data-test-taskbar-context-action")))).toEqual(["toolbar","show-desktop"]);
  await expect.poll(async()=>{
    const box=await menu.boundingBox();
    if(!box)return Infinity;
    const left=Math.max(0,Math.min(x+box.width<viewport.width?x:x-box.width,viewport.width-box.width));
    return Math.max(Math.abs(box.x-left),Math.abs(box.y+box.height-y));
  }).toBeLessThanOrEqual(2);
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
});

test("Onebit original context palette applies to desktop, taskbar and Explorer children",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=onebit");
  await page.locator('[data-test-source-logon-avatar="onebit"]').click({timeout:12000});
  const desktop=page.locator("#desktop-icons");
  async function paint(menu:ReturnType<Page["locator"]>){
    await expect(menu).toBeVisible();
    await expect(menu).toHaveCSS("background-color","rgb(230, 212, 191)");
    await expect(menu).toHaveCSS("border-top-left-radius","0px");
    await expect(menu).toHaveCSS("box-shadow","rgb(230, 212, 191) 0px 0px 0px 2px, rgb(53, 43, 48) 0px 0px 0px 2px inset");
  }
  await desktop.click({button:"right",position:{x:260,y:200}});
  const root=desktop.locator("[data-test-desktop-menu]");
  await paint(root);
  const refresh=root.getByRole("menuitem",{name:"Refresh",exact:true});
  await refresh.focus();
  await expect(refresh).toHaveCSS("background-color","rgb(53, 43, 48)");
  await expect(refresh).toHaveCSS("color","rgb(230, 212, 191)");
  await root.locator("[data-test-desktop-view]").click();
  await paint(desktop.locator("[data-test-desktop-background-submenu]"));
  await page.keyboard.press("Escape");
  await expect(root).toHaveCount(0);
  await openTaskbarBackgroundContext(page);
  const taskbar=page.locator('[data-test-taskbar-context="background"]');
  await paint(taskbar);
  await page.keyboard.press("Escape");
  for(const id of ["computer","bin"]){
    await desktop.locator('[data-test-desktop-icon="'+id+'"]').dblclick();
    const win=page.locator('[data-test-window="'+id+'"]');
    const content=win.locator(".explorer-content"),box=(await content.boundingBox())!;
    await content.click({button:"right",position:{x:Math.max(10,box.width-12),y:Math.max(10,box.height-12)}});
    const menu=win.locator('[data-test-explorer-context="background"]');
    await paint(menu);
    await menu.locator("[data-test-explorer-context-view]").click();
    await paint(menu.locator("[data-test-explorer-background-submenu]"));
    await page.keyboard.press("Escape");
    await win.locator('[data-source-window-control="close"]').click();
  }
});

test("Onebit checked desktop menu indicators use original radio and checkbox artwork",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=onebit");
  await page.locator('[data-test-source-logon-avatar="onebit"]').click({timeout:12000});
  const desktop=page.locator("#desktop-icons");
  await desktop.click({button:"right",position:{x:260,y:200}});
  await desktop.locator("[data-test-desktop-view]").click();
  const menu=desktop.locator("[data-test-desktop-background-submenu]");
  const radio=menu.locator('[role="menuitemradio"][aria-checked="true"]');
  const checkbox=menu.locator('[role="menuitemcheckbox"][aria-checked="true"]').first();
  for(const item of [radio,checkbox]){
    const glyph=item.locator(".source-onebit-menu-indicator");
    await expect(glyph).toHaveCSS("background-image",/data:image\/svg\+xml/);
    await expect(glyph).toHaveCSS("width","16px");
    await item.focus();
    await expect(glyph).toHaveCSS("filter","none");
  }
  await expect(menu.locator('[role="menuitemradio"][aria-checked="false"]').first().locator(".source-onebit-menu-indicator")).toHaveCSS("background-image","none");
  await menu.getByRole("menuitemradio",{name:"Large icons",exact:true}).click();
  await desktop.click({button:"right",position:{x:260,y:200}});
  await desktop.locator("[data-test-desktop-view]").click();
  await expect(menu.getByRole("menuitemradio",{name:"Large icons",exact:true})).toHaveAttribute("aria-checked","true");
});

test("Onebit Start menu uses original surface and portaled context actions",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=onebit");
  await page.locator('[data-test-source-logon-avatar="onebit"]').click({timeout:12000});
  await page.locator("[data-test-start-button]").click();
  const start=page.locator("[data-test-start-menu]");
  await expect(start).toHaveCSS("background-color","rgb(230, 212, 191)");
  await expect(start).toHaveCSS("gap","4px");
  await expect(start).toHaveCSS("padding-top","4px");
  for(const pane of [".windows-startmenu__left",".windows-startmenu__right"]){
    await expect(start.locator(pane)).toHaveCSS("background-color","rgb(53, 43, 48)");
  }
  await expect(start.locator(".windows-startmenu__avatar")).toBeHidden();
  await expect(start.locator(".windows-startmenu__right hr").first()).toHaveCSS("height","3px");
  await start.locator("[data-test-startmenu-search]").fill("Notepad");
  const program=start.locator('[data-test-program="notepad"]');
  await expect(program).toBeVisible();
  await program.focus();
  await expect(program).toHaveCSS("box-shadow","rgb(230, 212, 191) 0px 0px 0px 2px");
  await program.click({button:"right"});
  const popup=page.locator('body > [data-test-start-program-context="notepad"]');
  await expect(popup).toHaveCSS("background-color","rgb(230, 212, 191)");
  const open=popup.locator('[data-test-start-context-action="open"]');
  await open.focus();
  await expect(open).toHaveCSS("background-color","rgb(53, 43, 48)");
  await open.click();
  await expect(page.locator('[data-test-window="notepad"]')).toBeVisible();
  await expect(popup).toHaveCount(0);
});

test("Onebit source default StartMenuBase exposes libraries, recent apps and configured power",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=onebit");
  await page.locator('[data-test-source-logon-avatar="onebit"]').click({timeout:12000});
  const startButton=page.locator("[data-test-start-button]");
  await startButton.click();
  const start=page.locator("[data-test-start-menu]");
  for(const folder of ["documents","pictures","music"]){
    await expect(start.locator('[data-test-startmenu-link="'+folder+'"]')).toBeVisible();
  }
  await expect(start.locator("[data-test-startmenu-power-action]")).toBeVisible();
  await start.locator("[data-test-startmenu-search]").fill("Notepad");
  await start.locator('[data-test-program="notepad"]').click();
  const notepad=page.locator('[data-test-window="notepad"]');
  await expect(notepad).toBeVisible();
  await notepad.locator('[data-source-window-control="close"]').click();
  await startButton.click();
  await expect(start.locator('[data-test-recent-program="notepad"]')).toBeVisible();
  await start.locator('[data-test-startmenu-link="documents"]').click();
  await expect(page.locator('[data-test-window="computer"]')).toBeVisible();
});


// Actual Guest trash mutations, not mocked icon state or direct storage edits.
async function recycleArtworkFixture(page:Page,name:string){
  await page.locator("[data-test-desktop-upload-input]").setInputFiles({
    name,mimeType:"text/plain",buffer:Buffer.from("Bin artwork state fixture")
  });
  const file=page.locator('[data-test-desktop-file="/EXTERNAL/computer/drive0/Users/Guest/Desktop/'+name+'"]');
  await expect(file).toBeVisible();
  await file.click({button:"right"});
  await page.locator('[data-test-desktop-item-action="delete"]').click();
  await page.getByRole("alertdialog",{name:"Confirm desktop deletion"}).getByRole("button",{name:"Yes",exact:true}).click();
  await expect(file).toHaveCount(0);
  return file;
}

test("Vista pinned Bin, taskbar Open and hover preview follow original artwork state",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  const desktop=page.locator('[data-test-desktop-icon="bin"]');
  const empty="/assets/images/bin.7193a1d7.webp",full="/assets/images/bin-full.02b99cab.webp";
  await desktop.click({button:"right"});
  await page.locator('[data-test-desktop-item-action="pin"]').click();
  const pin=page.locator('[data-test-taskbar-pin="bin"]');
  const pinImage=pin.locator("img");
  await expect(pinImage).toHaveAttribute("src",empty);
  const name="VistaPinnedBinArt.txt";
  const file=await recycleArtworkFixture(page,name);
  await expect(pinImage).toHaveAttribute("src",full);
  await pin.click({button:"right"});
  const menu=page.locator('[data-test-taskbar-context="item"]');
  const open=menu.locator('[data-test-taskbar-context-action="open"]');
  await expect(open.locator("img")).toHaveAttribute("src",full);
  await open.click();
  const bin=page.locator('[data-test-window="bin"]');
  const row=bin.locator('[data-test-explorer-item="'+name+'"]');
  await expect(row).toBeVisible();
  const preview=page.locator('[data-test-taskbar-preview-group="bin"]');
  if(!(await page.evaluate(()=>matchMedia("(hover: none)").matches))){
    await pin.hover();
    await expect(preview).toBeVisible({timeout:3500});
    await expect(preview.locator(".windows-taskbar__preview-titlebar img")).toHaveAttribute("src",full);
    await expect(preview.locator(".is-preview-clone .windows-window__titlebar > img")).toHaveAttribute("src",full);
    await preview.locator("[data-test-taskbar-preview-activate]").click();
    await expect(preview).toHaveCount(0);
  }
  await row.click({button:"right"});
  await bin.locator('[data-test-explorer-context="item"]').getByRole("menuitem",{name:"Restore",exact:true}).click();
  await expect(row).toHaveCount(0);
  await expect(pinImage).toHaveAttribute("src",empty);
  if(!(await page.evaluate(()=>matchMedia("(hover: none)").matches))){
    await pin.hover();
    await expect(preview).toBeVisible({timeout:3500});
    await expect(preview.locator(".windows-taskbar__preview-titlebar img")).toHaveAttribute("src",empty);
    await expect(preview.locator(".is-preview-clone .windows-window__titlebar > img")).toHaveAttribute("src",empty);
    await preview.locator("[data-test-taskbar-preview-activate]").click();
    await expect(preview).toHaveCount(0);
  }
  await bin.locator('[data-source-window-control="close"]').click();
  await expect(file).toBeVisible();
  await pin.click({button:"right"});
  await expect(open.locator("img")).toHaveAttribute("src",empty);
  await menu.locator('[data-test-taskbar-context-action="pin"]').click();
  await expect(pin).toHaveCount(0);
});

for(const theme of ["macos","ubuntu"] as const){
  test(theme+" dock Bin artwork follows deletion and restoration in the same Guest session",async({page})=>{
    await page.setViewportSize({width:1280,height:900});
    await page.goto("/?theme="+theme);
    await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
    const dock=page.locator(theme==="macos"?'[data-test-macos-dock-item="bin"]':'[data-source-ubuntu-dock-id="bin"]');
    const desktop=page.locator('[data-test-desktop-icon="bin"] .desktop__icon-icon');
    const empty=theme==="macos"?"/assets/images/bin-mac.499e907b.webp":"/assets/images/bin-ubuntu.509f78ac.webp";
    const full=theme==="macos"?"/assets/images/bin-full-mac.67e3d272.webp":"/assets/images/bin-full-ubuntu.2faf5a4b.webp";
    const image=dock.locator("img");
    // Original Ubuntu dock has recents/running apps, not a fixed Trash item.
    if(theme==="ubuntu"){
      await expect(dock).toHaveCount(0);
      await page.locator('[data-test-desktop-icon="bin"]').dblclick();
      const initialBin=page.locator('[data-test-window="bin"]');
      await expect(initialBin).toBeVisible();
      await expect(image).toHaveAttribute("src",empty);
      await initialBin.locator('[data-source-window-control="minimize"]').click();
    }
    await expect(image).toHaveAttribute("src",empty);
    const name=theme+"DockBinArt.txt";
    const file=await recycleArtworkFixture(page,name);
    await expect(image).toHaveAttribute("src",full);
    await expect(desktop).toHaveAttribute("src",full);
    await dock.click();
    const bin=page.locator('[data-test-window="bin"]');
    const row=bin.locator('[data-test-explorer-item="'+name+'"]');
    await expect(row).toBeVisible();
    await expect(bin.locator(".windows-window__titlebar > img")).toHaveAttribute("src",full);
    await row.click({button:"right"});
    await bin.locator('[data-test-explorer-context="item"]').getByRole("menuitem",{name:"Restore",exact:true}).click();
    await expect(row).toHaveCount(0);
    await expect(image).toHaveAttribute("src",empty);
    await expect(desktop).toHaveAttribute("src",empty);
    await expect(bin.locator(".windows-window__titlebar > img")).toHaveAttribute("src",empty);
    await bin.locator('[data-source-window-control="close"]').click();
    await expect(file).toBeVisible();
  });
}
