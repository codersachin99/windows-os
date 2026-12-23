import { expect, test } from "@playwright/test";

async function openSourceExplorer(page: import("@playwright/test").Page, app: "computer" | "bin") {
  await page.goto("/?theme=win7");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="' + app + '"]').dblclick();
  const window=page.locator('[data-test-window="' + app + '"]');
  await expect(window).toBeVisible();
  return window;
}

const modes=[
  "Extra large icons","Large icons","Medium icons","Small icons",
  "List","Details","Tiles","Content"
];

test("Win7 Computer uses source View popup with eight modes and 0-7 slider", async ({page}) => {
  const computer=await openSourceExplorer(page,"computer");
  const view=computer.getByRole("button",{name:"View",exact:true});
  await expect(view).toBeVisible();
  await expect(view.locator("img")).toHaveAttribute("src",/view-tiles\.c4008351\.webp$/);
  await expect(computer.getByRole("combobox",{name:"Explorer view"})).toHaveCount(0);
  await view.click();
  const popup=computer.getByRole("menu",{name:"View options"});
  await expect(popup).toBeVisible();
  await expect(popup.getByRole("menuitemradio")).toHaveText(modes);
  const slider=popup.getByRole("slider",{name:"View size"});
  await expect(slider).toHaveAttribute("min","0");
  await expect(slider).toHaveAttribute("max","7");
  await expect(slider).toHaveValue("6"); // original cb81 defaults to Tiles at slot six
  await expect(popup.getByRole("menuitemradio",{name:"Tiles"}))
    .toHaveAttribute("aria-checked","true");
  await popup.getByRole("menuitemradio",{name:"Extra large icons"}).click();
  await expect.poll(()=>computer.locator(".explorer-list").evaluateAll(lists=>lists.length>0&&lists.every(list=>list.classList.contains("is-extra")))).toBe(true);
  await expect(view.locator("img")).toHaveAttribute("src",/view-xl-icons\.98501d90\.webp$/);
  await expect(popup).toHaveCount(0);
  await view.click();
  await expect(slider).toHaveValue("0");
  await slider.press("End");
  await expect(slider).toHaveValue("7");
  await expect.poll(()=>computer.locator(".explorer-list").evaluateAll(lists=>lists.length>0&&lists.every(list=>list.classList.contains("has-content")))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(popup).toHaveCount(0);
  await expect(view).toBeFocused();
});

test("Win7 Bin inherits View popup and retains safe Recycle Bin actions", async ({page}) => {
  const bin=await openSourceExplorer(page,"bin");
  const view=bin.getByRole("button",{name:"View",exact:true});
  await view.click();
  const popup=bin.getByRole("menu",{name:"View options"});
  await expect(popup.getByRole("menuitemradio")).toHaveText(modes);
  await popup.getByRole("menuitemradio",{name:"Tiles"}).click();
  await expect(bin.locator(".explorer-list")).toHaveClass(/has-tiles/);
  const content=bin.locator(".explorer-content");
  const bounds=(await content.boundingBox())!;
  await content.click({button:"right",position:{x:Math.max(10,bounds.width-12),y:Math.max(10,bounds.height-12)}});
  const background=bin.locator('[data-test-explorer-context="background"]');
  await expect(background.getByRole("menuitem",{name:"Empty Recycle Bin",exact:true})).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(background).toHaveCount(0);
  await view.click();
  await expect(popup).toBeVisible();
  await bin.getByRole("searchbox",{name:"Search files"}).click();
  await expect(popup).toHaveCount(0);
});

test("XP Computer uses the source View popup and retains view selection", async ({page}) => {
  await page.goto("/?theme=winxp");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const computer=page.locator('[data-test-window="computer"]');
  await expect(computer.getByRole("combobox",{name:"Explorer view"})).toHaveCount(0);
  await computer.getByRole("button",{name:"View",exact:true}).click();
  const popup=computer.getByRole("menu",{name:"View options"});
  await expect(popup.getByRole("menuitemradio")).toHaveText(modes);
  await popup.getByRole("menuitemradio",{name:"Tiles",exact:true}).click();
  await expect.poll(()=>computer.locator(".explorer-list").evaluateAll(lists=>lists.length>0&&lists.every(list=>list.classList.contains("has-tiles")))).toBe(true);
});


const sliderFamilies=[
  {themes:["win7","aero-1","aero-2","aero-3","aero-4","basic-1"],track:3,thumb:19},
  {themes:["winvista"],track:4,thumb:19},
  {themes:["winxp","winxpE","winxpG","winxpN","winxpR","winxpS","winxpZ","basic-2","basic-3","basic-4","win95","win98","win2k"],track:4,thumb:21},
  {themes:["win31"],track:14,thumb:16},
  {themes:["winLS","winLP","winW"],track:4,thumb:23},
  {themes:["base"],track:4,thumb:16},
  {themes:["win8","win81"],track:6,thumb:19},
  {themes:["win10"],track:6,thumb:28},
  {themes:["win11","win11dark"],track:4,thumb:28},
  {themes:["macos"],track:4,thumb:20},
  {themes:["chromeos"],track:2,thumb:12},
  {themes:["ubuntu"],track:4,thumb:15},
  {themes:["kubuntu","oxygen"],track:6,thumb:15},
  {themes:["aeroNoir"],track:4,thumb:17},
  {themes:["onebit"],track:6,thumb:20}
];
for(const family of sliderFamilies)for(const theme of family.themes){
  test(`${theme} View slider follows source 192px rotated range in LTR and RTL`,async({page})=>{
    await page.goto("/?theme="+theme);
    await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
    await page.locator('[data-test-desktop-icon="computer"]').dblclick();
    const win=page.locator('[data-test-window="computer"]');
    const view=win.getByRole("button",{name:"View",exact:true});
    const popup=win.getByRole("menu",{name:"View options"});
    const slider=popup.getByRole("slider",{name:"View size"});
    for(const dir of ["ltr","rtl"] as const){
      await page.locator("html").evaluate((el,d)=>el.setAttribute("dir",d),dir);
      await view.click();
      await expect(slider).toHaveCSS("width","192px");
      await expect(slider).toHaveCSS("writing-mode","horizontal-tb");
      await expect(slider).toHaveCSS("direction",dir);
      // Source View attaches at logical end; clamp using the actual skin
      // dimensions, not the old hard-coded 220x238 popup.
      const placement=await popup.evaluate(el=>{
        const box=el.getBoundingClientRect();
        const anchor=el.parentElement!.querySelector(".explorer-view__trigger")!.getBoundingClientRect();
        const owner=el.closest(".windows-window")!;
        const framed=getComputedStyle(owner).backdropFilter!=="none"||
          !!el.closest('.is-source-vista,[data-theme="aeroNoir"]');
        const frame=framed?owner.getBoundingClientRect():null;
        const minX=Math.max(0,frame?.left??0)+4;
        const maxX=Math.min(innerWidth,frame?.right??innerWidth)-4-box.width;
        const rtl=getComputedStyle(el).direction==="rtl";
        const expected=Math.max(minX,Math.min(rtl?anchor.left:anchor.right-box.width,maxX));
        return {error:Math.abs(box.left-expected),inViewport:box.left>=-1&&box.right<=innerWidth+1&&box.top>=-1&&box.bottom<=innerHeight+1};
      });
      expect(placement.error).toBeLessThanOrEqual(2);
      expect(placement.inViewport).toBe(true);
      const width=await popup.evaluate(el=>{
        const rect=el.getBoundingClientRect();
        const style=getComputedStyle(el);
        const rows=Array.from(el.querySelectorAll<HTMLButtonElement>('button[role="menuitemradio"]'));
        return {
          actual:rect.width,min:style.minWidth,
          labelsFit:rows.every(row=>{
            const text=Array.from(row.childNodes).find(node=>node.nodeType===Node.TEXT_NODE&&node.textContent?.trim());
            if(!text)return false;
            const range=document.createRange();
            range.selectNodeContents(text);
            const label=range.getBoundingClientRect(),button=row.getBoundingClientRect();
            return label.left>=button.left-1&&label.right<=button.right+1;
          })
        };
      });
      if(theme==="chromeos"){
        expect(width.actual).toBeCloseTo(200,0);
        expect(width.min).toBe("0px");
      }else{
        const minimum=theme==="macos"?220:180;
        expect(width.min).toBe(minimum+"px");
        expect(width.actual).toBeGreaterThanOrEqual(minimum-1);
      }
      expect(width.labelsFit).toBe(true);
      const insets=await popup.getByRole("menuitemradio").evaluateAll(items=>items.map(row=>{
        const icon=row.querySelector("img")!;
        const b=row.getBoundingClientRect(),i=icon.getBoundingClientRect();
        const style=getComputedStyle(row),iconStyle=getComputedStyle(icon);
        const rtl=style.direction==="rtl";
        const border=parseFloat(rtl?style.borderRightWidth:style.borderLeftWidth);
        const text=Array.from(row.childNodes).find(node=>node.nodeType===Node.TEXT_NODE&&node.textContent?.trim())!;
        const range=document.createRange();range.selectNodeContents(text);
        const label=range.getBoundingClientRect();
        return {
          padding:[style.paddingBlockStart,style.paddingInlineStart,style.paddingInlineEnd],
          iconSize:[iconStyle.width,iconStyle.height],
          iconOffset:Math.round((rtl?b.right-i.right:i.left-b.left)-border),
          iconCentered:Math.abs((i.top+i.bottom-b.top-b.bottom)/2)<=1,
          labelAfterIcon:rtl?label.right<=i.left+1:label.left>=i.right-1,
          pointerEvents:iconStyle.pointerEvents
        };
      }));
      // Source theme row insets (not inferred from the React styles).
      const wideStart=["win7","aero-1","aero-2","aero-3","aero-4","basic-1","winvista","win11","win11dark"].includes(theme);
      const tallPad=["win11","win11dark","macos","chromeos"].includes(theme);
      const rowEnd=theme==="macos"?12:["win11","win11dark","chromeos"].includes(theme)?6:8;
      expect(insets).toEqual(Array(8).fill({
        padding:[tallPad?"6px":"4px",wideStart?"32px":"28px",rowEnd+"px"],
        iconSize:["16px","16px"],iconOffset:6,iconCentered:true,
        labelAfterIcon:true,pointerEvents:"none"
      }));
      const rows=await popup.getByRole("menuitemradio").evaluateAll(items=>{
        const rects=items.map(el=>el.getBoundingClientRect());
        const lane=items[0]?.closest(".explorer-view__menu")
          ?.querySelector(".explorer-view__slider-wrap")?.getBoundingClientRect();
        return {
          heights:items.map(el=>getComputedStyle(el).height),
          offsets:rects.map(rect=>Math.round(rect.top-rects[0].top)),
          laneWidth:Math.round(lane?.width??0),
          laneHeight:Math.round(lane?.height??0),
          laneBeforeRows:!!lane&&(getComputedStyle(items[0]).direction==="rtl"
            ?lane.left>=rects[0].right-1:lane.right<=rects[0].left+1)
        };
      });
      expect(rows).toEqual({
        heights:Array(8).fill("26px"),
        offsets:[0,26,52,78,104,130,156,182],
        laneWidth:28,laneHeight:208,laneBeforeRows:true
      });
      const metrics=await slider.evaluate(el=>{
        const b=el.getBoundingClientRect(),style=getComputedStyle(el);
        return {height:b.height,width:b.width,track:style.getPropertyValue("--slider-height").trim(),thumb:style.getPropertyValue("--slider-thumb-height").trim()};
      });
      const sourceBox=await slider.evaluate(el=>{
        const menu=el.closest(".explorer-view__menu")!;
        const style=getComputedStyle(menu);
        const b=menu.getBoundingClientRect();
        const range=el.getBoundingClientRect();
        const lane=el.parentElement!.getBoundingClientRect();
        const rtl=getComputedStyle(el).direction==="rtl";
        const expectedTop=parseFloat(style.borderTopWidth)+.75*parseFloat(getComputedStyle(document.documentElement).fontSize);
        return {
          padding:[style.paddingTop,style.paddingRight,style.paddingBottom,style.paddingLeft],
          topError:Math.abs(range.top-b.top-expectedTop),
          leadingError:Math.abs(rtl?range.right-lane.right:range.left-lane.left),
          inLane:range.left>=lane.left-1&&range.right<=lane.right+1,
          shadow:style.boxShadow
        };
      });
      // Frozen menu padding exceptions, independent of target CSS.
      const pad=theme==="win31"?0:
        ["winW","ubuntu"].includes(theme)?3:
        theme==="macos"?4:
        ["win11","win11dark"].includes(theme)?6:
        theme==="chromeos"?8:2;
      const inlinePad=theme==="chromeos"?0:pad;
      expect(sourceBox.padding).toEqual([pad,inlinePad,pad,inlinePad].map(value=>value+"px"));
      expect(sourceBox.topError).toBeLessThanOrEqual(1);
      expect(sourceBox.leadingError).toBeLessThanOrEqual(1);
      expect(sourceBox.inLane).toBe(true);
      if(["win7","aero-1","aero-2","aero-3","aero-4","basic-1","winvista"].includes(theme)){
        expect(sourceBox.shadow).toContain(dir==="rtl"?"-4px 4px 3px -2px":"4px 4px 3px -2px");
      }
      expect(metrics.height).toBeCloseTo(192,0);
      expect(metrics.width).toBeLessThan(28);
      expect(metrics.track).toBe(family.track+"px");
      expect(metrics.thumb).toBe(family.thumb+"px");
      // A rotated horizontal range must still increase from top to bottom.
      const hitArea=await slider.evaluate(el=>{
        const b=el.getBoundingClientRect();
        const owner=el.closest(".windows-window")!;
        const frame=owner.getBoundingClientRect();
        const framed=getComputedStyle(owner).backdropFilter!=="none"||
          !!el.closest('.is-source-vista,[data-theme="aeroNoir"]');
        const popup=el.closest(".explorer-view__menu")!.getBoundingClientRect();
        return {
          insideFrame:!framed||(popup.left>=Math.max(0,frame.left)-1 &&
            popup.right<=Math.min(innerWidth,frame.right)+1 &&
            popup.top>=Math.max(0,frame.top)-1 &&
            popup.bottom<=Math.min(innerHeight,frame.bottom)+1),
          topHit:document.elementFromPoint(b.left+b.width/2,b.top+2)===el,
          bottomHit:document.elementFromPoint(b.left+b.width/2,b.bottom-2)===el
        };
      });
      expect(hitArea).toEqual({insideFrame:true,topHit:true,bottomHit:true});
      const bounds=(await slider.boundingBox())!;
      await page.mouse.click(bounds.x+bounds.width/2,bounds.y+2);
      await expect(slider).toHaveValue("0");
      await page.mouse.click(bounds.x+bounds.width/2,bounds.y+bounds.height-2);
      await expect(slider).toHaveValue("7");
      await slider.press("Home");
      await expect(slider).toHaveValue("0");
      await expect(popup.getByRole("menuitemradio",{name:"Extra large icons",exact:true})).toHaveAttribute("aria-checked","true");
      await slider.press("End");
      await expect(slider).toHaveValue("7");
      await expect(popup.getByRole("menuitemradio",{name:"Content",exact:true})).toHaveAttribute("aria-checked","true");
      await page.keyboard.press("Escape");
      await expect(view).toBeFocused();
      await expect(popup).toHaveCount(0);
    }
  });
}

test("Onebit View uses original SVGs for every mode and trigger in both apps",async({page})=>{
  await page.goto("/?theme=onebit");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  const files=["view-xl-onebit.045fa89d.svg","view-lg-onebit.911fe704.svg","view-md-onebit.31d2d421.svg","view-sm-onebit.bf5a8b40.svg","view-list-onebit.500434c4.svg","view-details-onebit.b2adff5a.svg","view-tiles-onebit.8249a42e.svg","view-content-onebit.cabd7aeb.svg"];
  for(const app of ["computer","bin"] as const){
    await page.locator(`[data-test-desktop-icon="${app}"]`).dblclick();
    const win=page.locator(`[data-test-window="${app}"]`);
    const view=win.getByRole("button",{name:"View",exact:true});
    await view.click();
    const popup=win.getByRole("menu",{name:"View options"});
    const icons=popup.getByRole("menuitemradio").locator("img");
    await expect(icons).toHaveCount(8);
    for(let i=0;i<files.length;i++){
      await expect(icons.nth(i)).toHaveAttribute("src","/assets/images/"+files[i]);
    }
    await expect.poll(()=>icons.evaluateAll(items=>items.every(el=>el instanceof HTMLImageElement&&el.complete&&el.naturalWidth>0))).toBe(true);
    await popup.getByRole("menuitemradio",{name:"Details",exact:true}).click();
    await expect(view.locator("img")).toHaveAttribute("src","/assets/images/"+files[5]);
    await win.locator('[data-source-window-control="close"]').click();
  }
});

test("Win7 open View popup remeasures when viewport narrows",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  const win=await openSourceExplorer(page,"computer");
  const view=win.getByRole("button",{name:"View",exact:true});
  await view.click();
  const popup=win.getByRole("menu",{name:"View options"});
  await expect(popup).toBeVisible();
  await page.setViewportSize({width:640,height:600});
  await expect.poll(()=>popup.evaluate(el=>{
    const box=el.getBoundingClientRect();
    const anchor=el.parentElement!.querySelector(".explorer-view__trigger")!.getBoundingClientRect();
    const owner=el.closest(".windows-window")!;
    const frame=getComputedStyle(owner).backdropFilter!=="none"?owner.getBoundingClientRect():null;
    const left=Math.max(0,frame?.left??0),right=Math.min(innerWidth,frame?.right??innerWidth);
    const top=Math.max(0,frame?.top??0),bottom=Math.min(innerHeight,frame?.bottom??innerHeight);
    const expected=Math.max(left+4,Math.min(anchor.right-box.width,right-4-box.width));
    return box.left>=left-1&&box.right<=right+1&&box.top>=top-1&&box.bottom<=bottom+1&&Math.abs(box.left-expected)<=2;
  })).toBe(true);
  const slider=popup.getByRole("slider",{name:"View size"});
  await slider.press("End");
  await expect(slider).toHaveValue("7");
  await page.keyboard.press("Escape");
  await expect(popup).toHaveCount(0);
});
