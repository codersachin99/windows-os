// Consolidated theme paint verification: KDE focused run 50635606988 passed 97 browser tests; this suite additionally covers Organize across the catalog.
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

// Every selectable theme uses the same source command inventory.
const organizeThemes=[
  "win7","aero-1","aero-2","aero-3","aero-4","basic-1","winvista",
  "winxp","winxpE","winxpG","winxpN","winxpR","winxpS","winxpZ",
  "basic-2","basic-3","basic-4","win95","win98","win2k","win31",
  "winLS","winLP","winW","base","win8","win81","win10","win11","win11dark",
  "macos","chromeos","ubuntu","kubuntu","oxygen","aeroNoir","onebit"
];
for(const theme of organizeThemes){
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
      const geometry=await menu.evaluate(el=>{
        const s=getComputedStyle(el),b=el.getBoundingClientRect();
        const rows=Array.from(el.querySelectorAll<HTMLButtonElement>('button[role="menuitem"]'));
        return {
          width:b.width,min:s.minWidth,
          padding:[s.paddingTop,s.paddingRight,s.paddingBottom,s.paddingLeft],
          rows:rows.map(row=>{
            const c=getComputedStyle(row);
            return [c.paddingBlockStart,c.paddingInlineStart,c.paddingInlineEnd];
          }),
          icons:rows.flatMap(row=>{
            const icon=row.querySelector("img");
            if(!icon)return [];
            const i=icon.getBoundingClientRect(),r=row.getBoundingClientRect(),c=getComputedStyle(row),style=getComputedStyle(icon);
            const rtl=c.direction==="rtl";
            return [{
              width:style.width,height:style.height,
              offset:Math.round((rtl?r.right-i.right:i.left-r.left)-parseFloat(rtl?c.borderRightWidth:c.borderLeftWidth)),
              centered:Math.abs((i.top+i.bottom-r.top-r.bottom)/2)<=1,
              pointerEvents:style.pointerEvents
            }];
          })
        };
      });
      const pad=theme==="win31"?0:["winW","ubuntu"].includes(theme)?3:theme==="macos"?4:
        ["win11","win11dark"].includes(theme)?6:theme==="chromeos"?8:2;
      const inline=theme==="chromeos"?0:pad;
      expect(geometry.padding).toEqual([pad,inline,pad,inline].map(x=>x+"px"));
      if(theme==="chromeos"){
        expect(geometry.width).toBeCloseTo(200,0);
        expect(geometry.min).toBe("0px");
      }else{
        const minimum=theme==="macos"?220:180;
        expect(geometry.min).toBe(minimum+"px");
        expect(geometry.width).toBeGreaterThanOrEqual(minimum-1);
      }
      const wide=["win7","aero-1","aero-2","aero-3","aero-4","basic-1","winvista","win11","win11dark"].includes(theme);
      const tall=["win11","win11dark","macos","chromeos"].includes(theme);
      const end=theme==="macos"?12:["win11","win11dark","chromeos"].includes(theme)?6:8;
      expect(geometry.rows).toEqual(Array(13).fill([tall?"6px":"4px",wide?"32px":"28px",end+"px"]));
      for(const icon of geometry.icons)expect(icon).toEqual({width:"16px",height:"16px",offset:6,centered:true,pointerEvents:"none"});
      // Win7/Aero/Basic1 share the original gray WinUI menu skin.
      if(["win7","aero-1","aero-2","aero-3","aero-4","basic-1"].includes(theme)){
        await expect(menu).toHaveCSS("background-color","rgb(241, 241, 241)");
        await expect(menu).toHaveCSS("border-top-color","rgb(151, 151, 151)");
        await expect(menu).toHaveCSS("border-top-left-radius","0px");
        await expect(menu).toHaveCSS("box-shadow",dir==="rtl"?/-4px 4px 3px -2px/:/ 4px 4px 3px -2px/);
        const gutter=await menu.evaluate(el=>{
          const style=getComputedStyle(el,"::before");
          return {width:style.width,start:style.insetInlineStart,pointer:style.pointerEvents};
        });
        expect(gutter).toEqual({width:"2px",start:"30px",pointer:"none"});
        const disabled=menu.getByRole("menuitem",{name:"Delete",exact:true});
        await expect(disabled).toHaveCSS("color","rgb(109, 109, 109)");
        await expect(disabled).toHaveCSS("opacity","1");
        await disabled.hover();
        await expect(disabled).toHaveCSS("border-top-color","rgb(212, 211, 211)");
        const close=menu.getByRole("menuitem",{name:"Close",exact:true});
        await close.hover();
        await expect(close).toHaveCSS("border-top-color","rgb(170, 221, 250)");
      }
      if(["basic-2","basic-3","basic-4","win95","win98","win2k","win31"].includes(theme)){
        const skin=await menu.evaluate(el=>{
          const s=getComputedStyle(el);
          const probe=document.createElement("span");
          el.appendChild(probe);
          probe.style.color="var(--theme-surface)";
          const surface=getComputedStyle(probe).color;
          probe.style.color="var(--theme-accent)";
          const accent=getComputedStyle(probe).color;
          probe.style.color="var(--text-color--disabled,#7b7b7b)";
          const disabledColor=getComputedStyle(probe).color;
          probe.remove();
          return {surface,accent,disabledColor,shadow:s.boxShadow};
        });
        const disabled=menu.getByRole("menuitem",{name:"Delete",exact:true});
        await expect(menu).toHaveCSS("background-color",theme==="win31"?"rgb(255, 255, 255)":skin.surface);
        await expect(menu).toHaveCSS("border-top-width",theme==="win31"?"1px":"0px");
        await expect(menu).toHaveCSS("border-top-left-radius","0px");
        if(theme==="win31"){
          expect(skin.shadow).toContain(dir==="rtl"?"-1px 1px 0px 0px":"1px 1px 0px 0px");
          await expect(disabled).toHaveCSS("opacity","0.5");
          await expect(disabled).toHaveCSS("font-weight","700");
        }else{
          expect(skin.shadow).toContain(dir==="rtl"?"1px -1px 0px 0px inset":"-1px -1px 0px 0px inset");
          await expect(disabled).toHaveCSS("color",skin.disabledColor);
          await expect(disabled).toHaveCSS("opacity","1");
          await expect(disabled).toHaveCSS("text-shadow",dir==="rtl"?/-1px 1px 0px/:/ 1px 1px 0px/);
        }
        const close=menu.getByRole("menuitem",{name:"Close",exact:true});
        await close.hover();
        await expect(close).toHaveCSS("background-color",skin.accent);
        await expect(close).toHaveCSS("color","rgb(255, 255, 255)");
      }
      if(["win11","win11dark"].includes(theme)){
        const dark=theme==="win11dark";
        await expect(menu).toHaveCSS("background-color",dark?"rgb(36, 36, 36)":"rgb(249, 249, 249)");
        await expect(menu).toHaveCSS("border-top-color",dark?"rgba(255, 255, 255, 0.067)":"rgba(0, 0, 0, 0.067)");
        await expect(menu).toHaveCSS("border-top-left-radius","6px");
        await expect(menu).toHaveCSS("box-shadow","rgba(0, 0, 0, 0.2) 0px 4px 6px 0px");
        const disabled=menu.getByRole("menuitem",{name:"Delete",exact:true});
        await expect(disabled).toHaveCSS("opacity","0.5");
        await expect(disabled).toHaveCSS("filter","grayscale(1)");
        const close=menu.getByRole("menuitem",{name:"Close",exact:true});
        await close.hover();
        await expect(close).toHaveCSS("background-color",dark?"rgba(255, 255, 255, 0.067)":"rgb(240, 240, 240)");
        await expect(close).toHaveCSS("border-top-left-radius","3px");
      }
      if(["win8","win81","win10"].includes(theme)){
        await expect(menu).toHaveCSS("box-shadow",dir==="rtl"?/-4px 4px 3px -2px/:/ 4px 4px 3px -2px/);
        if(theme==="win10"){
          const close=menu.getByRole("menuitem",{name:"Close",exact:true});
          await close.hover();
          await expect(close).toHaveCSS("background-color","rgb(144, 200, 246)");
        }else{
          const gutter=await menu.evaluate(el=>{
            const style=getComputedStyle(el,"::before");
            return {width:style.width,start:style.insetInlineStart,background:style.backgroundColor,pointer:style.pointerEvents};
          });
          expect(gutter).toEqual({width:"1px",start:"28px",background:"rgb(215, 215, 215)",pointer:"none"});
        }
      }
      if(["winxp","winxpE","winxpG","winxpN","winxpR","winxpS","winxpZ"].includes(theme)){
        await expect(menu).toHaveCSS("background-color","rgb(255, 255, 255)");
        await expect(menu).toHaveCSS("border-top-color","rgb(172, 168, 153)");
        await expect(menu).toHaveCSS("border-top-left-radius","0px");
        await expect(menu).toHaveCSS("box-shadow",dir==="rtl"?/-4px 4px 2px -2px/:/ 4px 4px 2px -2px/);
        const disabled=menu.getByRole("menuitem",{name:"Delete",exact:true});
        await expect(disabled).toHaveCSS("color","rgb(172, 168, 153)");
        await expect(disabled).toHaveCSS("opacity","1");
        const close=menu.getByRole("menuitem",{name:"Close",exact:true});
        const accent=await close.evaluate(el=>{
          const probe=document.createElement("span");
          el.appendChild(probe);
          probe.style.color="var(--source-accent,#316ac5)";
          const color=getComputedStyle(probe).color;
          probe.remove();
          return color;
        });
        await close.hover();
        await expect(close).toHaveCSS("background-color",accent);
        await expect(close).toHaveCSS("color","rgb(255, 255, 255)");
        await expect(close).toHaveCSS("box-shadow","none");
        await expect(close).toHaveCSS("text-shadow","none");
      }
      if(theme==="ubuntu" || theme==="kubuntu"){
        const ubuntu=theme==="ubuntu";
        await expect(menu).toHaveCSS("background-color",ubuntu?"rgb(29, 29, 29)":"rgba(42, 46, 50, 0.867)");
        await expect(menu).toHaveCSS("border-top-left-radius",ubuntu?"10px":"3px");
        const close=menu.getByRole("menuitem",{name:"Close",exact:true});
        const disabled=menu.getByRole("menuitem",{name:"Delete",exact:true});
        await expect(close).toHaveCSS("border-top-left-radius",ubuntu?"6px":"3px");
        await expect(disabled).toHaveCSS("color",ubuntu?"rgb(255, 255, 255)":"rgb(119, 119, 119)");
        if(ubuntu) await expect(disabled).toHaveCSS("opacity","0.5");
        await close.hover();
        await expect(close).toHaveCSS("color","rgb(255, 255, 255)");
        if(ubuntu){
          await expect(close).toHaveCSS("background-color","rgb(62, 62, 62)");
        }else{
          const accent=await close.evaluate(el=>{
            const probe=document.createElement("span");
            el.appendChild(probe);
            probe.style.color="var(--kubuntu-menu-accent,var(--theme-color,#5986ca))";
            const color=getComputedStyle(probe).color;
            probe.remove();
            return color;
          });
          await expect(close).toHaveCSS("border-top-color",accent);
        }
      }
      if(theme==="oxygen" || theme==="aeroNoir"){
        const oxygen=theme==="oxygen";
        await expect(menu).toHaveCSS("border-top-left-radius","4px");
        await expect(menu).toHaveCSS("background-image",oxygen?/rgb\(64, 70, 77\).*rgb\(47, 52, 56\)/:/rgb\(85, 85, 85\).*rgb\(51, 51, 51\)/);
        const close=menu.getByRole("menuitem",{name:"Close",exact:true});
        await close.hover();
        await expect(close).toHaveCSS("color","rgb(255, 255, 255)");
        if(oxygen){
          await expect(menu.getByRole("menuitem",{name:"Delete",exact:true})).toHaveCSS("opacity","0.3");
          await expect(close).toHaveCSS("box-shadow",/inset.*inset/);
        }else{
          await expect(menu).toHaveCSS("box-shadow",dir==="rtl"?/-1px 1px 3px/:/ 1px 1px 3px/);
          expect(await close.evaluate(el=>getComputedStyle(el,"::before").opacity)).toBe("0.6");
          expect(await close.evaluate(el=>getComputedStyle(el,"::before").filter)).toBe("brightness(0.7)");
        }
      }
      if(theme==="macos" || theme==="chromeos"){
        const mac=theme==="macos";
        await expect(menu).toHaveCSS("background-color",mac?"rgb(45, 45, 45)":"rgb(255, 255, 255)");
        await expect(menu).toHaveCSS("border-top-left-radius",mac?"8px":"2px");
        await expect(menu.getByRole("menuitem",{name:"Delete",exact:true})).toHaveCSS("opacity","0.5");
        const close=menu.getByRole("menuitem",{name:"Close",exact:true});
        await expect(close).toHaveCSS("border-top-left-radius",mac?"3px":"0px");
        await close.hover();
        await expect(close).toHaveCSS("background-color",mac?"rgb(4, 81, 208)":"rgba(0, 0, 0, 0.067)");
        await expect(close).toHaveCSS("box-shadow","none");
      }
      if(theme==="winLS"||theme==="winLP"){
        const separators=menu.locator(".explorer-organize__separator");
        expect(await separators.count()).toBeGreaterThan(0);
        for(const separator of await separators.all()){
          await expect(separator).toHaveCSS("height","1px");
          await expect(separator).toHaveCSS("background-color","rgba(0, 0, 0, 0.133)");
          await expect(separator).toHaveCSS("border-top-width","0px");
          await expect(separator).toHaveCSS("margin-top","4px");
          await expect(separator).toHaveCSS("margin-bottom","4px");
          await expect(separator).toHaveCSS("box-shadow","none");
        }
      }
      if(["win95","win98","win2k","basic-2","basic-3","basic-4","win31","winW","winxp","winxpE","winxpG","winxpN","winxpR","winxpS","winxpZ"].includes(theme)){
        const classic=["win95","win98","win2k","basic-2","basic-3","basic-4"].includes(theme);
        const separators=menu.locator(".explorer-organize__separator");
        expect(await separators.count()).toBeGreaterThan(0);
        for(const separator of await separators.all()){
          await expect(separator).toHaveCSS("height",classic?"2px":"1px");
          await expect(separator).toHaveCSS("border-top-width","0px");
          await expect(separator).toHaveCSS("margin-top","4px");
          await expect(separator).toHaveCSS("margin-bottom","4px");
          if(classic){
            await expect(separator).toHaveCSS("background-color","rgba(0, 0, 0, 0.133)");
            await expect(separator).toHaveCSS("box-shadow",/inset.*inset/);
          }else{
            await expect(separator).toHaveCSS("box-shadow","none");
            const color=theme==="win31"?"rgb(0, 0, 0)":theme==="winW"?"rgb(144, 144, 144)":await separator.evaluate(el=>{
              const probe=document.createElement("span");
              el.appendChild(probe);
              probe.style.color="var(--text-color--disabled,#aca899)";
              const color=getComputedStyle(probe).color;
              probe.remove();
              return color;
            });
            await expect(separator).toHaveCSS("background-color",color);
          }
        }
      }
      if(["win7","aero-1","aero-2","aero-3","aero-4","basic-1","win8","win81","win10","win11","win11dark","onebit"].includes(theme)){
        const separators=menu.locator(".explorer-organize__separator");
        expect(await separators.count()).toBeGreaterThan(0);
        const embossed=["win7","aero-1","aero-2","aero-3","aero-4","basic-1"].includes(theme);
        const flat=theme==="win8"||theme==="win81";
        for(const separator of await separators.all()){
          await expect(separator).toHaveCSS("height",theme==="onebit"?"2px":"1px");
          await expect(separator).toHaveCSS("border-top-width","0px");
          await expect(separator).toHaveCSS("margin-top","4px");
          await expect(separator).toHaveCSS("margin-bottom","4px");
          if(embossed||flat){
            const offset=await separator.evaluate(el=>parseFloat(getComputedStyle(el).getPropertyValue("--menu-offset"))||28);
            await expect(separator).toHaveCSS("margin-inline-start",(offset+(embossed?2:1))+"px");
            await expect(separator).toHaveCSS("margin-inline-end","0px");
          }
          if(embossed){
            await expect(separator).toHaveCSS("background-color","rgba(0, 0, 0, 0)");
            await expect(separator).toHaveCSS("box-shadow",/inset/);
          }else{
            await expect(separator).toHaveCSS("box-shadow","none");
            if(flat)await expect(separator).toHaveCSS("background-color","rgb(215, 215, 215)");
            else if(theme==="win10"){
              await expect(separator).toHaveCSS("background-color","rgb(145, 145, 145)");
              await expect(separator).toHaveCSS("margin-inline-start","8px");
              await expect(separator).toHaveCSS("margin-inline-end","8px");
            }else{
              const color=await separator.evaluate((el,onebit)=>{
                const probe=document.createElement("span");
                el.appendChild(probe);
                probe.style.color=onebit?"var(--theme-accent,var(--onebit-explorer-dark,#352b30))":"var(--border-color--bright,#ddd)";
                const color=getComputedStyle(probe).color;
                probe.remove();
                return color;
              },theme==="onebit");
              await expect(separator).toHaveCSS("background-color",color);
            }
          }
        }
      }
      if(["kubuntu","oxygen","aeroNoir"].includes(theme)){
        const separators=menu.locator(".explorer-organize__separator");
        expect(await separators.count()).toBeGreaterThan(0);
        for(const separator of await separators.all()){
          await expect(separator).toHaveCSS("border-top-width","0px");
          if(theme==="oxygen"){
            await expect(separator).toHaveCSS("height","2px");
            await expect(separator).toHaveCSS("margin-top","0px");
            await expect(separator).toHaveCSS("box-shadow","none");
            await expect(separator).toHaveCSS("background-image",dir==="rtl"?/linear-gradient\\(to left.*rgb\\(74, 81, 88\\).*linear-gradient\\(to left/:/linear-gradient\\(to right.*rgb\\(74, 81, 88\\).*linear-gradient\\(to right/);
            await expect(separator).toHaveCSS("background-size","100% 1px, 100% 1px");
          }else{
            await expect(separator).toHaveCSS("height","1px");
            await expect(separator).toHaveCSS("background-color","rgba(0, 0, 0, 0.133)");
            await expect(separator).toHaveCSS("margin-top","4px");
            await expect(separator).toHaveCSS("box-shadow",/0px 1px 0px 0px/);
          }
        }
      }
      if(["base","ubuntu","macos","chromeos"].includes(theme)){
        const separators=menu.locator(".explorer-organize__separator");
        expect(await separators.count()).toBeGreaterThan(0);
        const color=theme==="base"?"rgb(221, 221, 221)":theme==="ubuntu"?"rgb(75, 75, 75)":theme==="macos"?"rgba(255, 255, 255, 0.2)":"rgb(219, 219, 219)";
        for(const separator of await separators.all()){
          await expect(separator).toHaveCSS("background-color",color);
          await expect(separator).toHaveCSS("height","1px");
          await expect(separator).toHaveCSS("border-top-width","0px");
          await expect(separator).toHaveCSS("box-shadow","none");
          await expect(separator).toHaveCSS("margin-top","4px");
          await expect(separator).toHaveCSS("margin-bottom","4px");
        }
      }
      if(theme==="base"){
        await expect(menu).toHaveCSS("background-color","rgb(255, 255, 255)");
        await expect(menu).toHaveCSS("border-top-width","0px");
        await expect(menu).toHaveCSS("border-top-left-radius","0px");
        await expect(menu).toHaveCSS("box-shadow","rgba(0, 0, 0, 0.2) 0px 1px 20px 0px");
        const disabled=menu.getByRole("menuitem",{name:"Delete",exact:true});
        await expect(disabled).toHaveCSS("opacity","0.5");
        await expect(disabled).toHaveCSS("filter","grayscale(1)");
        const close=menu.getByRole("menuitem",{name:"Close",exact:true});
        await close.hover();
        await expect(close).toHaveCSS("background-color","rgba(0, 0, 0, 0.067)");
        await expect(close).toHaveCSS("box-shadow","none");
      }
      if(theme==="onebit"){
        const palette=await menu.evaluate(el=>{
          const probe=document.createElement("span");
          el.appendChild(probe);
          probe.style.color="var(--onebit-explorer-light,#e6d4bf)";
          const light=getComputedStyle(probe).color;
          probe.style.color="var(--onebit-explorer-dark,#352b30)";
          const dark=getComputedStyle(probe).color;
          probe.remove();
          return {light,dark};
        });
        await expect(menu).toHaveCSS("background-color",palette.light);
        await expect(menu).toHaveCSS("color",palette.dark);
        await expect(menu).toHaveCSS("border-top-width","0px");
        await expect(menu).toHaveCSS("border-top-left-radius","0px");
        await expect(menu).toHaveCSS("box-shadow",/0px 0px 0px 2px.*0px 0px 0px 2px inset/);
        const close=menu.getByRole("menuitem",{name:"Close",exact:true});
        await close.hover();
        await expect(close).toHaveCSS("background-color",palette.dark);
        await expect(close).toHaveCSS("color",palette.light);
        await expect(close).toHaveCSS("box-shadow","none");
      }
      if(["winLP","winLS","winW"].includes(theme)){
        const border=theme==="winLP"?"rgb(65, 101, 159)":theme==="winLS"?"rgb(124, 124, 124)":"rgb(144, 144, 144)";
        await expect(menu).toHaveCSS("border-top-color",border);
        const close=menu.getByRole("menuitem",{name:"Close",exact:true});
        if(theme==="winLP"){
          await expect(menu).toHaveCSS("background-image","linear-gradient(rgb(99, 163, 224), rgb(56, 91, 126))");
          await expect(close).toHaveCSS("text-shadow",dir==="rtl"?/-1px 1px 0px/:/ 1px 1px 0px/);
        }else{
          if(theme==="winLS")await expect(menu).toHaveCSS("background-color","rgb(255, 255, 255)");
          await expect(menu).toHaveCSS("box-shadow",theme==="winLS"?(dir==="rtl"?/-3px 5px 2px/:/ 3px 5px 2px/):(dir==="rtl"?/-2px 2px 3px/:/ 2px 2px 3px/));
        }
        await close.hover();
        await expect(close).toHaveCSS("border-top-color",theme==="winLP"?"rgb(44, 104, 161)":theme==="winLS"?"rgb(201, 200, 203)":"rgb(56, 101, 154)");
        if(theme==="winW")await expect(close).toHaveCSS("background-color","rgb(205, 211, 225)");
      }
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
