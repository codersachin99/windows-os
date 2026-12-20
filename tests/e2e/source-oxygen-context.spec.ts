import {test,expect,type Locator} from "@playwright/test";
async function paint(menu:Locator){
  await expect(menu).toBeVisible();
  await expect(menu).toHaveCSS("background-color","rgb(42, 46, 50)");
  await expect(menu).toHaveCSS("background-image",/linear-gradient/);
  await expect(menu).toHaveCSS("border-top-left-radius","4px");
  await expect(menu).toHaveCSS("border-top-color","rgb(71, 76, 85)");
}
test("Oxygen source desktop, Explorer and portaled Start menus",async({page})=>{
  await page.goto("/?theme=oxygen");
  await page.locator('[data-test-source-logon-avatar="oxygen"]').click({timeout:12000});
  const desktop=page.locator("#desktop-icons");
  const area=(await desktop.boundingBox())!;
  await desktop.click({button:"right",position:{x:Math.min(260,area.width-12),y:Math.min(200,area.height-12)}});
  const root=desktop.locator("[data-test-desktop-menu]");
  await paint(root);
  await root.getByRole("menuitem",{name:"Refresh",exact:true}).focus();
  await expect(root.getByRole("menuitem",{name:"Refresh",exact:true})).toHaveCSS("background-color","rgb(179, 225, 101)");
  await root.locator("[data-test-desktop-view]").click();
  await paint(desktop.locator("[data-test-desktop-background-submenu]"));
  await page.keyboard.press("Escape");
  await expect(root).toHaveCount(0);
  for(const id of ["computer","bin"]){
    await desktop.locator('[data-test-desktop-icon="'+id+'"]').dblclick();
    const win=page.locator('[data-test-window="'+id+'"]').first();
    await expect(win.locator(".explorer-navigation")).toHaveCSS("background-color","rgb(42, 46, 50)");
    await expect(win.locator(".explorer-content")).toHaveCSS("background-color","rgb(42, 46, 50)");
    await expect(win.locator(".explorer-address__location-wrapper")).toHaveCSS("background-color","rgb(42, 46, 50)");
    const content=win.locator(".explorer-content");
    await expect(content).toBeVisible();
    // Hit-test visible blank space, not an item or a clipped mobile window edge.
    const point=await content.evaluate(el=>{
      const rect=el.getBoundingClientRect();
      const left=Math.max(0,rect.left),top=Math.max(0,rect.top);
      const right=Math.min(innerWidth,rect.right),bottom=Math.min(innerHeight,rect.bottom);
      for(let y=bottom-8;y>top+4;y-=8){
        for(let x=right-8;x>left+4;x-=8){
          const hit=document.elementFromPoint(x,y);
          if(hit&&el.contains(hit)&&!hit.closest(".explorer-item,button,input,select,textarea,[role=menu],.explorer-columns"))
            return {x,y};
        }
      }
      return null;
    });
    expect(point,"Visible Explorer background must be reachable").not.toBeNull();
    await page.mouse.click(point!.x,point!.y,{button:"right"});
    const menu=win.locator('[data-test-explorer-context="background"]');
    await paint(menu);
    await menu.locator("[data-test-explorer-context-view]").click();
    await paint(menu.locator("[data-test-explorer-background-submenu]"));
    await page.keyboard.press("Escape");
    await win.locator('[data-source-window-control="close"]').click();
  }
  await page.locator("[data-test-start-button]").click();
  const start=page.locator("[data-test-oxygen-start]");
  await start.locator("[data-test-start-search]").fill("Notepad");
  await start.locator('[data-test-start-group="apps"] [data-test-program="notepad"]').click({button:"right"});
  const popup=page.locator('body > [data-test-start-program-context="notepad"]');
  await paint(popup);
  await popup.locator('[data-test-start-context-action="open"]').click();
  await expect(page.locator('[data-test-window="notepad"]')).toBeVisible();
});
