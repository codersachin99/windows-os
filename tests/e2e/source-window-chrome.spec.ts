import {zipSync} from "fflate";
import {readFile} from "node:fs/promises";
import {expect,test,type Page} from "@playwright/test";

/** Original WindowMain and WindowControl source:
 * legacy-win7@4e63290d/src/modules/themes/theme-{win7,winxp,win11}-scss.js.
 * Verify actual rendered frame/control metrics and active shell lifecycle,
 * not CSS text alone. */
async function guestWindow(page:Page,theme:"win7"|"winxp"|"win11"|"basic-1"|"basic-2"|"basic-3"|"basic-4"){
  await page.goto("/?theme="+theme);
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await expect(win).toBeVisible();
  await expect(win).toHaveAttribute("data-source-window-active","true");
  return win;
}
const chrome=[
  {theme:"win7",radius:"7px",border:"rgb(0, 0, 0)",height:20,close:48,taskbar:40},
  {theme:"winxp",radius:"8px",border:"rgb(0, 85, 230)",height:24,close:24,taskbar:36},
  {theme:"win11",radius:"8px",border:"rgba(0, 0, 0, 0.2)",height:30,close:44,taskbar:48}
] as const;
for(const rule of chrome){
  test(rule.theme+" source window frame/caption controls follow pinned geometry",async({page})=>{
    const win=await guestWindow(page,rule.theme);
    await expect(win).toHaveCSS("border-top-left-radius",rule.radius);
    await expect(win).toHaveCSS("border-top-color",rule.border);
    const controls=win.locator(".windows-window__buttons button");
    await expect(controls).toHaveCount(3);
    const measure=await controls.evaluateAll(buttons=>buttons.map(button=>({
      width:button.getBoundingClientRect().width,
      height:button.getBoundingClientRect().height
    })));
    expect(measure.map(c=>c.height)).toEqual([
      rule.height,rule.height,rule.height
    ]);
    expect(measure[2].width).toBe(rule.close);
    if(rule.theme==="winxp"){
      await expect(win.locator(".windows-window__title")).toHaveCSS("font-weight","700");
      await expect(win).toHaveCSS("background-image",/linear-gradient/);
      await expect(controls.last()).toHaveCSS("background-color","rgb(230, 106, 77)");
    }
    if(rule.theme==="win7"){
      await expect(win).toHaveCSS("background-image",/linear-gradient/);
      await expect(win).toHaveCSS("padding-top","6px");
      await expect(controls.last()).toHaveCSS("background-color","rgb(213, 79, 54)");
    }
    if(rule.theme==="win11"){
      await expect(win).toHaveCSS("background-color","rgb(240, 240, 240)");
      await expect(win).toHaveCSS("padding-top","0px");
      const close=win.getByRole("button",{name:"Close Computer"});
      await close.hover();
      await expect(close).toHaveCSS("background-color","rgb(196, 43, 28)");
    }
    await win.getByRole("button",{name:"Maximize Computer"}).click();
    await expect(win).toHaveClass(/is-maximized/);
    await expect(win).toHaveCSS("border-top-left-radius","0px");
    const edges=await win.boundingBox();
    const viewport=page.viewportSize()!;
    expect(edges).not.toBeNull();
    expect(Math.abs(viewport.height-edges!.y-edges!.height-rule.taskbar))
      .toBeLessThanOrEqual(2);
    await win.getByRole("button",{name:"Maximize Computer"}).click();
    await expect(win).not.toHaveClass(/is-maximized/);
    await win.getByRole("button",{name:"Close Computer"}).click();
    await expect(win).toHaveCount(0);
  });
}
test("source focused window chrome follows actual nonminimized z-order",async({page})=>{
  const computer=await guestWindow(page,"win7");
  await page.locator('[data-test-desktop-icon="bin"]').dblclick();
  const bin=page.locator('[data-test-window="bin"]');
  await expect(bin).toBeVisible();
  await expect(bin).toHaveAttribute("data-source-window-active","true");
  await expect(computer).toHaveAttribute("data-source-window-active","false");
  await page.getByRole("button",{name:"Switch to Computer"}).click();
  await expect(computer).toHaveAttribute("data-source-window-active","true");
  await expect(bin).toHaveAttribute("data-source-window-active","false");
  await page.getByRole("button",{name:"Minimize Computer"}).click();
  await expect(bin).toHaveAttribute("data-source-window-active","true");
  await page.getByRole("button",{name:"Switch to Computer"}).click();
  await expect(computer).toHaveAttribute("data-source-window-active","true");
});

test("source eight-direction window resizing preserves opposite edges and restore bounds",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  const win=await guestWindow(page,"win7");
  const handles=win.locator("[data-test-window-resize]");
  await expect(handles).toHaveCount(8);
  const original=(await win.boundingBox())!;
  async function resize(edge:string,dx:number,dy:number){
    const handle=win.locator('[data-test-window-resize="'+edge+'"]');
    const box=(await handle.boundingBox())!;
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
    await page.mouse.down();
    await page.mouse.move(box.x+box.width/2+dx,box.y+box.height/2+dy,{steps:5});
    await page.mouse.up();
  }
  await resize("se",40,30);
  const expanded=(await win.boundingBox())!;
  expect(Math.abs(expanded.width-original.width-40)).toBeLessThanOrEqual(2);
  expect(Math.abs(expanded.height-original.height-30)).toBeLessThanOrEqual(2);
  expect(expanded.x).toBe(original.x);
  expect(expanded.y).toBe(original.y);
  await resize("nw",20,15);
  const reduced=(await win.boundingBox())!;
  expect(Math.abs(reduced.x-expanded.x-20)).toBeLessThanOrEqual(2);
  expect(Math.abs(reduced.y-expanded.y-15)).toBeLessThanOrEqual(2);
  expect(Math.abs(reduced.x+reduced.width-expanded.x-expanded.width)).toBeLessThanOrEqual(2);
  expect(Math.abs(reduced.y+reduced.height-expanded.y-expanded.height)).toBeLessThanOrEqual(2);
  await win.getByRole("button",{name:"Maximize Computer"}).click();
  await expect(handles).toHaveCount(0);
  await win.getByRole("button",{name:"Maximize Computer"}).click();
  await expect(handles).toHaveCount(8);
  expect(await win.boundingBox()).toEqual(reduced);
});

test("source titlebar drag snaps left and right, restores and maximizes",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  const win=await guestWindow(page,"win7");
  const original=(await win.boundingBox())!;
  const preview=page.locator("[data-test-window-snap-preview]");
  async function dragTo(x:number,y:number,mode:string|null){
    const title=win.locator(".windows-window__title");
    const box=(await title.boundingBox())!;
    await page.mouse.move(box.x+Math.min(80,box.width/2),box.y+box.height/2);
    await page.mouse.down();
    await page.mouse.move(x,y,{steps:8});
    if(mode)await expect(preview).toHaveAttribute("data-test-window-snap-preview",mode);
    else await expect(preview).toHaveCount(0);
    await page.mouse.up();
    await expect(preview).toHaveCount(0);
  }
  await dragTo(3,300,"left");
  await expect(win).toHaveAttribute("data-source-window-snapped","left");
  expect(await win.boundingBox()).toEqual({x:0,y:0,width:640,height:860});
  await dragTo(700,300,null);
  await expect(win).not.toHaveAttribute("data-source-window-snapped",/./);
  const restored=(await win.boundingBox())!;
  expect(restored.width).toBe(original.width);
  expect(restored.height).toBe(original.height);
  await dragTo(1277,300,"right");
  await expect(win).toHaveAttribute("data-source-window-snapped","right");
  expect(await win.boundingBox()).toEqual({x:640,y:0,width:640,height:860});
  await dragTo(700,3,"maximize");
  await expect(win).toHaveClass(/is-maximized/);
  await dragTo(700,300,null);
  await expect(win).not.toHaveClass(/is-maximized/);
  const final=(await win.boundingBox())!;
  expect(final.width).toBe(original.width);
  expect(final.height).toBe(original.height);
});
test("source top resize handle double click toggles vertical stretch",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  const win=await guestWindow(page,"win7");
  const original=(await win.boundingBox())!;
  const handle=win.locator('[data-test-window-resize="n"]');
  await handle.dblclick();
  await expect(win).toHaveAttribute("data-source-window-snapped","vertical");
  expect(await win.boundingBox()).toEqual({x:original.x,y:0,width:original.width,height:860});
  await handle.dblclick();
  await expect(win).not.toHaveAttribute("data-source-window-snapped",/./);
  expect(await win.boundingBox()).toEqual(original);
});

test("source Alt arrow window commands cycle sides, restore, maximize and minimize",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  const win=await guestWindow(page,"win7");
  const original=(await win.boundingBox())!;
  await page.keyboard.press("Alt+ArrowLeft");
  await expect(win).toHaveAttribute("data-source-window-snapped","left");
  expect(await win.boundingBox()).toEqual({x:0,y:0,width:640,height:860});
  await page.keyboard.press("Alt+ArrowLeft");
  await expect(win).toHaveAttribute("data-source-window-snapped","right");
  await page.keyboard.press("Alt+ArrowLeft");
  await expect(win).not.toHaveAttribute("data-source-window-snapped",/./);
  expect(await win.boundingBox()).toEqual(original);
  await page.keyboard.press("Alt+ArrowUp");
  await expect(win).toHaveClass(/is-maximized/);
  await page.keyboard.press("Alt+ArrowUp");
  await expect(win).toHaveClass(/is-maximized/);
  await page.keyboard.press("Alt+ArrowDown");
  await expect(win).not.toHaveClass(/is-maximized/);
  await page.keyboard.press("Alt+ArrowDown");
  await expect(win).toHaveCount(0);
  await page.getByRole("button",{name:"Switch to Computer"}).click();
  await expect(win).toBeVisible();
  await page.keyboard.press("Alt+4");
  await expect(win).toHaveCount(0);
});
test("source middle resize handle drag previews and commits vertical snap",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  const win=await guestWindow(page,"win7");
  const original=(await win.boundingBox())!;
  const handle=win.locator('[data-test-window-resize="n"]');
  const box=(await handle.boundingBox())!;
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
  await page.mouse.down();
  await page.mouse.move(box.x+box.width/2,3,{steps:5});
  await expect(page.locator('[data-test-window-snap-preview="vertical"]')).toBeVisible();
  await page.mouse.up();
  await expect(win).toHaveAttribute("data-source-window-snapped","vertical");
  expect(await win.boundingBox()).toEqual({x:original.x,y:0,width:original.width,height:860});
  await expect(page.locator("[data-test-window-snap-preview]")).toHaveCount(0);
  await handle.dblclick();
  expect(await win.boundingBox()).toEqual(original);
});

test("source Explorer shared placement survives reopening and Guest reload",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  const win=await guestWindow(page,"win7");
  const handle=win.locator('[data-test-window-resize="se"]');
  const box=(await handle.boundingBox())!;
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
  await page.mouse.down();
  await page.mouse.move(box.x+box.width/2+35,box.y+box.height/2+25,{steps:5});
  await page.mouse.up();
  const resized=(await win.boundingBox())!;
  await expect.poll(()=>page.evaluate(()=>{
    const data=JSON.parse(localStorage.getItem("windows-os:guest:window-placements:v1")??"{}");
    return data.explorer;
  })).toEqual({x:resized.x,y:resized.y,width:resized.width,height:resized.height,maximized:false});
  await win.getByRole("button",{name:"Close Computer"}).click();
  await page.locator('[data-test-desktop-icon="bin"]').dblclick();
  const bin=page.locator('[data-test-window="bin"]');
  await expect(bin).toBeVisible();
  expect(await bin.boundingBox()).toEqual(resized);
  await page.reload();
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  await expect(win).toBeVisible();
  expect(await win.boundingBox()).toEqual(resized);
});

/** Reopening saved Guest windows must respect each real source shell's
 * work-area edges, including top bars and side/bottom docks. */
for(const {theme,avatar,minimumX,minimumY,bottom} of [
  {theme:"ubuntu",avatar:"ubuntu",minimumX:64,minimumY:32,bottom:0},
  {theme:"macos",avatar:"macos",minimumX:0,minimumY:28,bottom:74},
  {theme:"win11",avatar:"win7",minimumX:0,minimumY:0,bottom:48},
  {theme:"win10",avatar:"win7",minimumX:0,minimumY:0,bottom:48},
  {theme:"winvista",avatar:"win7",minimumX:0,minimumY:0,bottom:32},
  {theme:"onebit",avatar:"onebit",minimumX:0,minimumY:0,bottom:48},
  {theme:"chromeos",avatar:"win7",minimumX:0,minimumY:0,bottom:48},
  {theme:"win95",avatar:"win7",minimumX:0,minimumY:0,bottom:36},
  {theme:"basic-2",avatar:"win7",minimumX:0,minimumY:0,bottom:52},
  {theme:"basic-3",avatar:"win7",minimumX:0,minimumY:0,bottom:52},
  {theme:"basic-4",avatar:"win7",minimumX:0,minimumY:0,bottom:52}
]){
  test(theme+" saved Guest window respects source work-area edges",async({page})=>{
    await page.setViewportSize({width:1000,height:750});
    await page.addInitScript(()=>{
      localStorage.setItem("windows-os:guest:window-placements:v1",
        JSON.stringify({explorer:{x:0,y:0,width:960,height:800,maximized:false}}));
    });
    await page.goto("/?theme="+theme);
    await page.locator(avatar==="win7"?'[data-test-avatar="win7"]':
      '[data-test-source-logon-avatar="'+avatar+'"]').click({timeout:12000});
    await page.locator('[data-test-desktop-icon="computer"]').dblclick();
    const win=page.locator('[data-test-window="computer"]');
    await expect(win).toBeVisible();
    const bounds=(await win.boundingBox())!;
    expect(bounds.x).toBeGreaterThanOrEqual(minimumX-1);
    expect(bounds.y).toBeGreaterThanOrEqual(minimumY-1);
    expect(bounds.x+bounds.width).toBeLessThanOrEqual(1001);
    expect(bounds.y+bounds.height).toBeLessThanOrEqual(750-bottom+1);
  });
}

/** Vista and Win7 use identical source preview paint; XP keeps the outline. */
for(const theme of ["winvista","win7","winxp"] as const){
  test(theme+" source snap preview paint follows theme family",async({page})=>{
    await page.setViewportSize({width:1280,height:900});
    await page.goto("/?theme="+theme);
    await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
    await page.locator('[data-test-desktop-icon="computer"]').dblclick();
    const win=page.locator('[data-test-window="computer"]');
    await expect(win).toBeVisible();
    const title=(await win.locator(".windows-window__title").boundingBox())!;
    await page.mouse.move(title.x+Math.min(80,title.width/2),title.y+title.height/2);
    await page.mouse.down();
    await page.mouse.move(3,300,{steps:8});
    const preview=page.locator('[data-test-window-snap-preview="left"]');
    await expect(preview).toBeVisible();
    if(theme==="winxp"){
      await expect(preview).toHaveCSS("border-top-color","rgb(255, 255, 255)");
      await expect(preview).toHaveCSS("background-image","none");
    }else{
      await expect(preview).toHaveCSS("border-top-left-radius","6px");
      await expect(preview).toHaveCSS("background-image",/linear-gradient/);
    }
    await page.mouse.up();
    await expect(preview).toHaveCount(0);
    await expect(win).toHaveAttribute("data-source-window-snapped","left");
  });
}

test("source maximized frame tracks viewport changes and restores normal geometry",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  const win=await guestWindow(page,"win7");
  const original=(await win.boundingBox())!;
  await win.getByRole("button",{name:"Maximize Computer"}).click();
  await expect(win).toHaveClass(/is-maximized/);
  for(const size of [{width:1001,height:751},{width:1440,height:960},{width:1280,height:900}]){
    await page.setViewportSize(size);
    await expect.poll(()=>win.boundingBox()).toEqual({x:0,y:0,width:size.width,height:size.height-40});
  }
  await win.getByRole("button",{name:"Maximize Computer"}).click();
  await expect(win).not.toHaveClass(/is-maximized/);
  expect(await win.boundingBox()).toEqual(original);
});

test("source active half-screen preview follows resized work area",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  const win=await guestWindow(page,"win7");
  const title=(await win.locator(".windows-window__title").boundingBox())!;
  await page.mouse.move(title.x+Math.min(80,title.width/2),title.y+title.height/2);
  await page.mouse.down();
  await page.mouse.move(3,300,{steps:8});
  const preview=page.locator('[data-test-window-snap-preview="left"]');
  await expect(preview).toBeVisible();
  await expect.poll(()=>preview.boundingBox()).toEqual({x:0,y:0,width:640,height:860});
  await page.setViewportSize({width:1000,height:750});
  await expect.poll(()=>preview.boundingBox()).toEqual({x:0,y:0,width:500,height:710});
  await page.mouse.up();
  await expect(preview).toHaveCount(0);
  await expect.poll(()=>win.boundingBox()).toEqual({x:0,y:0,width:500,height:710});
});

/** Injected transform is a test fixture, not a personalization option. */
test("shell-relative pointer drag and resize preserve local geometry at 75 percent scale",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  const win=await guestWindow(page,"win7");
  await page.locator(".windows-desktop").evaluate(node=>{
    node.style.transformOrigin="top left";
    node.style.transform="translate(20px, 30px) scale(0.75)";
  });
  const original=(await win.boundingBox())!;
  const title=(await win.locator(".windows-window__title").boundingBox())!;
  const x=title.x+Math.min(60,title.width/2),y=title.y+title.height/2;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x+30,y+24,{steps:5});
  await page.mouse.up();
  const moved=(await win.boundingBox())!;
  expect(Math.abs(moved.x-original.x-30)).toBeLessThanOrEqual(1);
  expect(Math.abs(moved.y-original.y-24)).toBeLessThanOrEqual(1);
  expect(Math.abs(moved.width-original.width)).toBeLessThanOrEqual(1);
  expect(Math.abs(moved.height-original.height)).toBeLessThanOrEqual(1);
  const handle=(await win.locator('[data-test-window-resize="se"]').boundingBox())!;
  const hx=handle.x+handle.width/2,hy=handle.y+handle.height/2;
  await page.mouse.move(hx,hy);
  await page.mouse.down();
  await page.mouse.move(hx+24,hy+18,{steps:5});
  await page.mouse.up();
  const resized=(await win.boundingBox())!;
  expect(Math.abs(resized.width-moved.width-24)).toBeLessThanOrEqual(1);
  expect(Math.abs(resized.height-moved.height-18)).toBeLessThanOrEqual(1);
  expect(Math.abs(resized.x-moved.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(resized.y-moved.y)).toBeLessThanOrEqual(1);
});

test("source RTL snap commands retain physical left and right sides and mirror preview paint",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  const win=await guestWindow(page,"win7");
  await page.locator("html").evaluate(el=>el.setAttribute("dir","rtl"));
  await expect(win).toHaveCSS("direction","rtl");
  const original=(await win.boundingBox())!;
  const title=(await win.locator(".windows-window__title").boundingBox())!;
  await page.mouse.move(title.x+title.width/2,title.y+title.height/2);
  await page.mouse.down();
  await page.mouse.move(3,300,{steps:8});
  const preview=page.locator('[data-test-window-snap-preview="left"]');
  await expect(preview).toBeVisible();
  expect(await preview.boundingBox()).toEqual({x:0,y:0,width:640,height:860});
  const rtlPaint=await preview.evaluate(el=>getComputedStyle(el).backgroundImage);
  await page.locator("html").evaluate(el=>el.setAttribute("dir","ltr"));
  await expect(preview).not.toHaveCSS("background-image",rtlPaint);
  await page.locator("html").evaluate(el=>el.setAttribute("dir","rtl"));
  await page.mouse.up();
  await expect(win).toHaveAttribute("data-source-window-snapped","left");
  expect(await win.boundingBox()).toEqual({x:0,y:0,width:640,height:860});
  await page.keyboard.press("Alt+ArrowLeft");
  await expect(win).toHaveAttribute("data-source-window-snapped","right");
  expect(await win.boundingBox()).toEqual({x:640,y:0,width:640,height:860});
  await page.keyboard.press("Alt+ArrowLeft");
  await expect(win).not.toHaveAttribute("data-source-window-snapped",/./);
  expect(await win.boundingBox()).toEqual(original);
});

/** Real Chromium touch input, not synthetic DOM pointer events. The frozen
 * wrapper uses a 48px touch edge margin versus 8px for a mouse. */
test("source touch titlebar snap uses the wider edge threshold",async({page},info)=>{
  test.skip(info.project.name!=="chromium-mobile","Requires the touch-enabled Chromium project");
  await page.setViewportSize({width:1280,height:900});
  const win=await guestWindow(page,"win7");
  const title=(await win.locator(".windows-window__title").boundingBox())!;
  const client=await page.context().newCDPSession(page);
  const preview=page.locator('[data-test-window-snap-preview]');
  try{
    await client.send("Input.dispatchTouchEvent",{type:"touchStart",
      touchPoints:[{x:title.x+title.width/2,y:title.y+title.height/2}]});
    await client.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:60,y:300}]});
    await expect(preview).toHaveCount(0);
    await client.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:30,y:300}]});
    await expect(preview).toHaveAttribute("data-test-window-snap-preview","left");
    await expect.poll(()=>preview.boundingBox()).toEqual({x:0,y:0,width:640,height:860});
    await client.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    await expect(preview).toHaveCount(0);
    await expect(win).toHaveAttribute("data-source-window-snapped","left");
    expect(await win.boundingBox()).toEqual({x:0,y:0,width:640,height:860});
  }finally{
    await client.detach();
  }
});

test("cancelled touch snap clears the preview and allows a fresh gesture",async({page},info)=>{
  test.skip(info.project.name!=="chromium-mobile","Requires the touch-enabled Chromium project");
  await page.setViewportSize({width:1280,height:900});
  const win=await guestWindow(page,"win7");
  const client=await page.context().newCDPSession(page);
  const preview=page.locator('[data-test-window-snap-preview]');
  async function start(){
    const title=(await win.locator(".windows-window__title").boundingBox())!;
    await client.send("Input.dispatchTouchEvent",{type:"touchStart",
      touchPoints:[{x:title.x+title.width/2,y:title.y+title.height/2}]});
  }
  try{
    await start();
    await client.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:30,y:300}]});
    await expect(preview).toHaveAttribute("data-test-window-snap-preview","left");
    await client.send("Input.dispatchTouchEvent",{type:"touchCancel",touchPoints:[]});
    await expect(preview).toHaveCount(0);
    await expect(win).not.toHaveAttribute("data-source-window-snapped",/./);
    await start();
    await client.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:1250,y:300}]});
    await expect(preview).toHaveAttribute("data-test-window-snap-preview","right");
    await client.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    await expect(preview).toHaveCount(0);
    await expect(win).toHaveAttribute("data-source-window-snapped","right");
    expect(await win.boundingBox()).toEqual({x:640,y:0,width:640,height:860});
  }finally{
    await client.detach();
  }
});

test("source touch middle resize handle snaps vertically within its edge threshold",async({page},info)=>{
  test.skip(info.project.name!=="chromium-mobile","Requires the touch-enabled Chromium project");
  await page.setViewportSize({width:1280,height:900});
  const win=await guestWindow(page,"win7");
  const original=(await win.boundingBox())!;
  const handle=(await win.locator('[data-test-window-resize="n"]').boundingBox())!;
  const x=handle.x+handle.width/2;
  const client=await page.context().newCDPSession(page);
  const preview=page.locator('[data-test-window-snap-preview="vertical"]');
  try{
    await client.send("Input.dispatchTouchEvent",{type:"touchStart",
      touchPoints:[{x,y:handle.y+handle.height/2}]});
    await client.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x,y:30}]});
    await expect(preview).toBeVisible();
    expect(await preview.boundingBox()).toEqual({x:original.x,y:0,width:original.width,height:860});
    await client.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    await expect(preview).toHaveCount(0);
    await expect(win).toHaveAttribute("data-source-window-snapped","vertical");
    expect(await win.boundingBox()).toEqual({x:original.x,y:0,width:original.width,height:860});
  }finally{
    await client.detach();
  }
});

/** Use actual migrated shell work-area reservations, not hardcoded Win7
 * coordinates for the macOS top/bottom and Ubuntu top/left dock shells. */
for(const {theme,left,top,bottom} of [
  {theme:"macos",left:0,top:28,bottom:74},
  {theme:"ubuntu",left:64,top:32,bottom:0}
]){
  test(theme+" snap preview and committed bounds exclude reserved bars and docks",async({page})=>{
    await page.setViewportSize({width:1280,height:900});
    await page.goto("/?theme="+theme);
    await page.locator('[data-test-source-logon-avatar="'+theme+'"]').click({timeout:12000});
    await page.locator('[data-test-desktop-icon="computer"]').dblclick();
    const win=page.locator('[data-test-window="computer"]');
    await expect(win).toBeVisible();
    const preview=page.locator("[data-test-window-snap-preview]");
    const half=(1280-left)/2,height=900-top-bottom;
    for(const mode of ["left","right","maximize"] as const){
      const title=(await win.locator(".windows-window__title").boundingBox())!;
      await page.mouse.move(title.x+title.width/2,title.y+title.height/2);
      await page.mouse.down();
      await page.mouse.move(mode==="left"?left+3:mode==="right"?1277:700,
        mode==="maximize"?top+3:300,{steps:8});
      await expect(preview).toHaveAttribute("data-test-window-snap-preview",mode);
      const bounds={x:mode==="right"?left+half:left,y:top,
        width:mode==="maximize"?1280-left:half,height};
      await expect.poll(()=>preview.boundingBox()).toEqual(bounds);
      await page.mouse.up();
      await expect(preview).toHaveCount(0);
      await expect.poll(()=>win.boundingBox()).toEqual(bounds);
    }
  });
}
test("active drag reevaluates snap thresholds after viewport shrink",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  const win=await guestWindow(page,"win7");
  const title=(await win.locator(".windows-window__title").boundingBox())!;
  await page.mouse.move(title.x+title.width/2,title.y+title.height/2);
  await page.mouse.down();
  await page.mouse.move(900,300,{steps:5});
  const preview=page.locator("[data-test-window-snap-preview]");
  await expect(preview).toHaveCount(0);
  await page.setViewportSize({width:1000,height:750});
  await page.mouse.move(997,300,{steps:5});
  await expect(preview).toHaveAttribute("data-test-window-snap-preview","right");
  await page.mouse.up();
  await expect.poll(()=>win.boundingBox()).toEqual({x:500,y:0,width:500,height:710});
});

test("normal macOS window drag honors live top bar and dock reservations",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=macos");
  await page.locator('[data-test-source-logon-avatar="macos"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await expect(win).toBeVisible();
  // Deliberate fixture: model a live reservation change without inventing a
  // dock customization feature or relying on a particular physical screen.
  await page.locator(".windows-desktop").evaluate(node=>{
    node.style.setProperty("--source-macos-dock-reserve","120px");
  });
  const title=(await win.locator(".windows-window__title").boundingBox())!;
  await page.mouse.move(title.x+title.width/2,title.y+title.height/2);
  await page.mouse.down();
  await page.mouse.move(700,770,{steps:8});
  await page.mouse.up();
  await expect(win).not.toHaveAttribute("data-source-window-snapped",/./);
  const bounds=(await win.boundingBox())!;
  expect(Math.abs(bounds.y+bounds.height-780)).toBeLessThanOrEqual(1);
});

/** Basic 1 inherits .win7 preview rules; Basic 2–4 use .win7-classic. */
for(const theme of ["basic-1","basic-2","basic-3","basic-4"] as const){
  test(theme+" snap preview inherits the original Win7 family paint",async({page})=>{
    await page.setViewportSize({width:1280,height:900});
    const win=await guestWindow(page,theme);
    const title=(await win.locator(".windows-window__title").boundingBox())!;
    await page.mouse.move(title.x+title.width/2,title.y+title.height/2);
    await page.mouse.down();
    await page.mouse.move(3,300,{steps:8});
    const preview=page.locator('[data-test-window-snap-preview="left"]');
    await expect(preview).toBeVisible();
    if(theme==="basic-1"){
      await expect(preview).toHaveCSS("border-top-left-radius","6px");
      await expect(preview).toHaveCSS("background-image",/linear-gradient/);
      const shell=page.locator(".windows-desktop");
      await shell.evaluate(el=>el.removeAttribute("data-effect-enable-glass"));
      await expect(preview).toHaveCSS("backdrop-filter","none");
      await expect(preview).toHaveCSS("background-image",/linear-gradient/);
      await shell.evaluate(el=>el.setAttribute("data-effect-enable-glass",""));
      await expect(preview).toHaveCSS("backdrop-filter","blur(4px)");
      await expect(preview).toHaveCSS("background-attachment","scroll, scroll, fixed");
    }else{
      await expect(preview).toHaveCSS("border-top-left-radius","0px");
      await expect(preview).toHaveCSS("border-top-color","rgb(255, 255, 255)");
      await expect(preview).toHaveCSS("background-image","none");
    }
    await page.mouse.up();
    await expect(preview).toHaveCount(0);
    await expect(win).toHaveAttribute("data-source-window-snapped","left");
  });
}

test("Win10 original 48px taskbar shares the maximized and Start workspace boundary",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=win10");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  const taskbar=page.locator('[data-test-taskbar="base"]');
  await expect(taskbar).toHaveCSS("height","48px");
  const start=page.locator("[data-test-start-button]");
  await expect(start).toHaveCSS("width","48px");
  await start.click();
  const menu=page.locator("[data-test-start-menu]");
  await expect(menu).toBeVisible();
  const mb=(await menu.boundingBox())!;
  expect(Math.abs(mb.y+mb.height-852)).toBeLessThanOrEqual(1);
  await start.click();
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await win.getByRole("button",{name:"Maximize Computer"}).click();
  await expect.poll(()=>win.boundingBox()).toEqual({x:0,y:0,width:1280,height:852});
});

for(const theme of ["winxp","winxpE","winxpG","winxpN","winxpR","winxpS","winxpZ"]){
  test(theme+" source 36px taskbar and maximized work area agree",async({page})=>{
    await page.setViewportSize({width:1280,height:900});
    await page.goto("/?theme="+theme);
    await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
    await expect(page.locator('[data-test-taskbar="base"]')).toHaveCSS("height","36px");
    const start=page.locator("[data-test-start-button]");
    await expect(start).toHaveCSS("height","36px");
    await start.click();
    const menu=page.locator("[data-test-start-menu]");
    await expect(menu).toBeVisible();
    const box=(await menu.boundingBox())!;
    expect(Math.abs(box.y+box.height-864)).toBeLessThanOrEqual(1);
    await start.click();
    await page.locator('[data-test-desktop-icon="computer"]').dblclick();
    const win=page.locator('[data-test-window="computer"]');
    await win.getByRole("button",{name:"Maximize Computer"}).click();
    await expect(win).toHaveClass(/is-maximized/);
    await expect.poll(()=>win.boundingBox()).toEqual({x:0,y:0,width:1280,height:864});
  });
}

test("Vista original 32px taskbar and Start workspace boundary agree",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  const shell=page.locator(".windows-desktop");
  const canvas=page.locator("[data-test-magnify-target]");
  const bar=page.locator('[data-test-taskbar="base"]');
  await expect(bar).toHaveCSS("height","32px");
  await expect(shell).toHaveCSS("overflow-y","clip");
  const start=page.locator("[data-test-start-button]");
  async function stableOrigin(){
    await expect.poll(()=>shell.evaluate(el=>({x:el.scrollLeft,y:el.scrollTop}))).toEqual({x:0,y:0});
    await expect.poll(()=>canvas.boundingBox()).toEqual({x:0,y:0,width:1280,height:900});
    await expect.poll(()=>bar.boundingBox()).toEqual({x:0,y:868,width:1280,height:32});
  }
  await stableOrigin();
  // The source 46px orb protrudes beyond the 32px lane; the desktop
  // must not pan even when the browser tries to reveal a focused control.
  await start.focus();
  await start.scrollIntoViewIfNeeded();
  await shell.evaluate(el=>{el.scrollLeft=100;el.scrollTop=100});
  await stableOrigin();
  for(let attempt=0;attempt<3;attempt++){
    await start.click();
    const menu=page.locator("[data-test-start-menu]");
    await expect(menu).toBeVisible();
    await expect.poll(async()=>{
      const box=(await menu.boundingBox())!;
      return box.y+box.height;
    }).toBe(868);
    await stableOrigin();
    await start.click();
    await expect(menu).toHaveCount(0);
    await stableOrigin();
  }
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await win.getByRole("button",{name:"Maximize Computer"}).click();
  await expect(win).toHaveClass(/is-maximized/);
  await expect.poll(()=>win.boundingBox()).toEqual({x:0,y:0,width:1280,height:868});
  await stableOrigin();
});

test("Onebit original 48px taskbar and maximized work area agree",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=onebit");
  await page.locator('[data-test-source-logon-avatar="onebit"]').click({timeout:12000});
  await expect(page.locator(".windows-taskbar")).toHaveCSS("height","48px");
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await win.getByRole("button",{name:"Maximize Computer"}).click();
  await expect(win).toHaveClass(/is-maximized/);
  const bounds=(await win.boundingBox())!;
  expect(bounds).toMatchObject({x:0,width:1280,height:852});
  expect(Math.abs(bounds.y)).toBeLessThanOrEqual(1);
});

test("Onebit taskbar inherits original two-color wrapper and active program paint",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=onebit");
  await page.locator('[data-test-source-logon-avatar="onebit"]').click({timeout:12000});
  const taskbar=page.locator(".windows-taskbar");
  await expect(taskbar).toHaveCSS("background-color","rgb(53, 43, 48)");
  await expect(taskbar).toHaveCSS("border-top-width","4px");
  await expect(taskbar).toHaveCSS("border-top-color","rgb(230, 212, 191)");
  const start=page.locator("[data-test-start-button]");
  await expect(start).toHaveCSS("background-color","rgb(230, 212, 191)");
  await expect(start.locator("img")).toHaveCSS("width","24px");
  await start.click();
  await expect(start).toHaveClass(/is-active/);
  await start.click();
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const program=page.locator('[data-test-taskbar-pin="computer"],[data-test-taskbar-running-group="computer"]').first();
  await expect(program).toHaveClass(/is-active/);
  await expect(program).toHaveCSS("background-color","rgb(230, 212, 191)");
  await expect(program.locator("img")).toHaveCSS("width","24px");
  await page.locator('[data-test-window="computer"]').getByRole("button",{name:"Minimize Computer"}).click();
  await expect(program).not.toHaveClass(/is-active/);
  await expect(program).toHaveCSS("background-color","rgba(0, 0, 0, 0)");
});

test("Onebit original window frame inverts on focus and retains caption lifecycle",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=onebit");
  await page.locator('[data-test-source-logon-avatar="onebit"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await expect(win).toHaveCSS("background-color","rgb(230, 212, 191)");
  await expect(win).toHaveCSS("border-top-left-radius","0px");
  await expect(win).toHaveCSS("padding-top","4px");
  await expect(win).toHaveCSS("box-shadow","rgb(53, 43, 48) 0px 0px 0px 4px, rgb(230, 212, 191) 0px 0px 0px 8px");
  await expect(win.locator(".windows-window__title")).toHaveCSS("font-weight","600");
  await expect(win.locator(".windows-window__titlebar>img")).toBeHidden();
  const buttons=win.locator(".windows-window__buttons");
  await expect(buttons).toHaveCSS("gap","4px");
  for(const button of await buttons.locator("button").all()){
    await expect(button).toHaveCSS("width","28px");
    await expect(button).toHaveCSS("height","28px");
  }
  await page.locator('[data-test-desktop-icon="bin"]').dblclick();
  const bin=page.locator('[data-test-window="bin"]');
  await expect(bin).toHaveCSS("background-color","rgb(230, 212, 191)");
  await expect(win).toHaveCSS("background-color","rgb(53, 43, 48)");
  await bin.getByRole("button",{name:/Close/}).click();
  await expect(win).toHaveCSS("background-color","rgb(230, 212, 191)");
  const original=(await win.boundingBox())!;
  const maximize=win.getByRole("button",{name:"Maximize Computer"});
  await maximize.click();
  await expect(win).toHaveClass(/is-maximized/);
  await expect(maximize).toHaveAttribute("data-source-window-control","restore");
  await maximize.click();
  await expect.poll(()=>win.boundingBox()).toEqual(original);
});

test("Onebit Explorer inherits dark source regions and inverted navigation selection",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=onebit");
  await page.locator('[data-test-source-logon-avatar="onebit"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  const explorer=win.locator("[data-test-explorer]");
  await expect(explorer).toBeVisible();
  for(const selector of [".explorer-address",".explorer-content",".explorer-status"]){
    await expect(explorer.locator(selector)).toHaveCSS("background-color","rgb(53, 43, 48)");
    await expect(explorer.locator(selector)).toHaveCSS("color","rgb(230, 212, 191)");
  }
  await expect(explorer.locator(".explorer-address")).toHaveCSS("gap","8px");
  const nav=explorer.locator(".explorer-navigation");
  await expect(nav).toHaveCSS("border-right-width","2px");
  const desktop=nav.getByRole("button",{name:"Desktop",exact:true});
  await desktop.click();
  await expect(desktop).toHaveAttribute("aria-current","location");
  await expect(desktop).toHaveCSS("background-color","rgb(230, 212, 191)");
  await expect(desktop).toHaveCSS("color","rgb(53, 43, 48)");
});

test("Vista original Start orb uses 60x46 sprite with idle hover and active frames",async({page},info)=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  const start=page.locator("[data-test-start-button]");
  const sprite=start.locator("[data-test-source-start-sprite]");
  await expect(start).toHaveCSS("width","60px");
  await expect(start).toHaveCSS("height","46px");
  await expect(start).toHaveCSS("top","-10px");
  await expect(page.locator(".windows-taskbar")).toHaveCSS("height","32px");
  await expect(sprite).toHaveCSS("background-image",/start-button-winvista\.f48c809a\.webp/);
  await page.mouse.move(350,200);
  await expect(sprite).toHaveCSS("background-position-y","0px");
  if(info.project.name!=="chromium-mobile"){
    await start.hover();
    await expect(sprite).toHaveCSS("background-position-y","-46px");
  }
  await start.click();
  await expect(sprite).toHaveCSS("background-position-y","-92px");
  await expect(page.locator("[data-test-start-menu]")).toBeVisible();
  await start.click();
  await expect(page.locator("[data-test-start-menu]")).toHaveCount(0);
  await page.locator("html").evaluate(el=>el.setAttribute("dir","rtl"));
  await expect(sprite).toHaveCSS("background-position-x","100%");
});

test("Vista original taskbar gradient and running program paint follow glass and focus",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  const shell=page.locator(".windows-desktop");
  const bar=page.locator(".windows-taskbar");
  const pseudo=()=>bar.evaluate(el=>{
    const paint=getComputedStyle(el,"::before");
    return {background:paint.backgroundImage,opacity:paint.opacity,border:paint.borderTopColor};
  });
  await expect(bar).toHaveCSS("height","32px");
  await shell.evaluate(el=>el.removeAttribute("data-effect-enable-glass"));
  await expect(bar).toHaveCSS("backdrop-filter","none");
  const opaque=await pseudo();
  expect(opaque.background).toContain("rgb(139, 140, 140)");
  expect(opaque.background).toContain("rgb(19, 20, 21)");
  expect(opaque.border).toBe("rgb(84, 84, 84)");
  expect(opaque.opacity).toBe("1");
  await shell.evaluate(el=>el.setAttribute("data-effect-enable-glass",""));
  await expect(bar).toHaveCSS("backdrop-filter","blur(4px)");
  expect((await pseudo()).opacity).toBe("0.8");
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const program=page.locator('[data-test-taskbar-pin="computer"],[data-test-taskbar-running-group="computer"]').first();
  await expect(program).toHaveClass(/is-active/);
  await expect(program).toHaveCSS("border-top-color","rgba(0, 0, 0, 0.8)");
  await expect(program.locator("img")).toHaveCSS("width","24px");
  await expect(program.locator("img")).toHaveCSS("transform","matrix(1, 0, 0, 1, 1, 1)");
  await page.locator("html").evaluate(el=>el.setAttribute("dir","rtl"));
  await expect(program.locator("img")).toHaveCSS("transform","matrix(1, 0, 0, 1, -1, 1)");
  await page.locator('[data-test-window="computer"]').getByRole("button",{name:"Minimize Computer"}).click();
  await expect(program).not.toHaveClass(/is-active/);
  await expect(program).toHaveCSS("border-top-color","rgba(0, 0, 0, 0.4)");
});

test("Vista source frame follows focus, glass, shadows and maximized border geometry",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  const shell=page.locator(".windows-desktop");
  const close=win.getByRole("button",{name:"Close Computer"});
  await expect(win).toHaveCSS("padding-top","6px");
  await expect(win).toHaveCSS("border-top-left-radius","7px");
  await expect(close).toHaveCSS("width","48px");
  await expect(close).toHaveCSS("height","20px");
  await expect(close).toHaveCSS("background-color","rgb(213, 79, 54)");
  await expect(win.locator(".windows-window__buttons")).toHaveCSS("top","-5px");
  await shell.evaluate(el=>{
    el.removeAttribute("data-effect-enable-glass");
    el.removeAttribute("data-effect-show-window-shadows");
  });
  await expect(win).toHaveCSS("backdrop-filter","none");
  await expect(win).toHaveCSS("box-shadow","none");
  await shell.evaluate(el=>{
    el.setAttribute("data-effect-enable-glass","");
    el.setAttribute("data-effect-show-window-shadows","");
  });
  await expect(win).toHaveCSS("backdrop-filter","blur(4px)");
  await expect(win).toHaveCSS("box-shadow",/2px 2px 15px 1px/);
  await page.locator('[data-test-desktop-icon="bin"]').dblclick();
  const bin=page.locator('[data-test-window="bin"]');
  await expect(bin).toBeVisible();
  await expect(win).toHaveCSS("border-top-left-radius","6px");
  await expect(close).toHaveCSS("background-image","none");
  await bin.locator('[data-source-window-control="close"]').click();
  await expect(win).toHaveCSS("border-top-left-radius","7px");
  await win.getByRole("button",{name:"Maximize Computer"}).click();
  await expect(win).toHaveClass(/is-maximized/);
  await expect(win).toHaveCSS("padding-top","0px");
  await expect(win).toHaveCSS("border-top-width","0px");
  await expect(win.locator(".windows-window__buttons")).toHaveCSS("top","0px");
  await expect(win.locator(".windows-window__body")).toHaveCSS("border-left-width","0px");
});

test("Vista original caption hover and pressed overlays preserve SVG and maximize action",async({page},info)=>{
  test.skip(info.project.name==="chromium-mobile","Mouse hover and held pointer");
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  const maximize=win.getByRole("button",{name:"Maximize Computer"});
  const close=win.getByRole("button",{name:"Close Computer"});
  const overlay=(button:ReturnType<Page["locator"]>,pseudo:"::before"|"::after")=>button.evaluate((el,p)=>{
    const c=getComputedStyle(el,p);return {opacity:c.opacity,paint:c.backgroundImage,shadow:c.boxShadow};
  },pseudo);
  await page.mouse.move(10,10);
  expect((await overlay(maximize,"::before")).opacity).toBe("0");
  await close.hover();
  await expect.poll(async()=>(await overlay(close,"::before")).opacity).toBe("1");
  expect((await overlay(close,"::before")).paint).toContain("rgb(212, 40, 9)");
  await maximize.hover();
  await expect.poll(async()=>(await overlay(maximize,"::before")).opacity).toBe("1");
  expect((await overlay(maximize,"::before")).paint).toContain("rgb(26, 108, 161)");
  await page.mouse.down();
  await expect.poll(async()=>(await overlay(maximize,"::after")).opacity).toBe("1");
  expect((await overlay(maximize,"::after")).paint).toContain("rgb(9, 39, 71)");
  await expect(maximize.locator("svg")).toHaveCSS("z-index","1");
  await page.mouse.up();
  await expect(win).toHaveClass(/is-maximized/);
  await expect(maximize).toHaveAttribute("data-source-window-control","restore");
});


test("Vista Computer navigation uses original treeview paint and real location selection",async({page},info)=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const nav=page.locator('[data-test-window="computer"] .explorer-navigation');
  await expect(nav).toBeVisible();
  const navigationHost=nav.locator("..");
  await expect(navigationHost).toHaveCSS("width","200px");
  await expect(nav).toHaveCSS("background-color","rgb(255, 255, 255)");
  await expect(nav).toHaveCSS("overflow-y","auto");
  const computer=nav.getByRole("button",{name:"Computer",exact:true});
  const desktop=nav.getByRole("button",{name:"Desktop",exact:true});
  await expect(computer).toHaveAttribute("aria-current","location");
  await expect(computer).toHaveCSS("border-top-color","rgb(125, 162, 206)");
  await expect(computer).toHaveCSS("background-image",/rgb\(193, 220, 252\)/);
  await expect(desktop).toHaveCSS("border-top-left-radius","3px");
  if(info.project.name!=="chromium-mobile"){
    await desktop.hover();
    await expect(desktop).toHaveCSS("border-top-color","rgb(184, 214, 252)");
    await expect(desktop).toHaveCSS("background-image",/rgb\(242, 247, 254\)/);
  }
  await desktop.click();
  await expect(desktop).toHaveAttribute("aria-current","location");
  await expect(desktop).toHaveCSS("border-top-color","rgb(125, 162, 206)");
  await expect(computer).not.toHaveAttribute("aria-current","location");
  await page.locator("html").evaluate(el=>el.setAttribute("dir","rtl"));
  await expect(nav).toHaveCSS("padding-right","8px");
  await expect(navigationHost).toHaveCSS("border-left-width","1px");
  await page.setViewportSize({width:390,height:844});
  await expect(nav).toHaveCSS("overflow-x","auto");
  await expect(nav).toHaveCSS("min-width","0px");
  await expect(desktop).toHaveAttribute("aria-current","location");
});


test("Vista Computer treeview disclosures preserve real folder selection",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const nav=page.locator('[data-test-window="computer"] .explorer-navigation');
  const quick=nav.locator('[data-test-vista-navigation-group="Quick access"]');
  const computer=nav.locator('[data-test-vista-navigation-group="Computer"]');
  const quickToggle=quick.getByRole("button",{name:"Toggle Quick access treeview"});
  const computerToggle=computer.getByRole("button",{name:"Toggle Computer treeview"});
  await expect(quick.locator(".explorer-vista-group-body button")).toHaveText([
    "Desktop","Downloads","Documents","Music","Pictures","Videos","Games"
  ]);
  const favorite=quick.locator(".explorer-vista-group-label img");
  await expect(favorite).toHaveAttribute("src","/assets/images/favorites.dd995bcb.webp");
  await expect.poll(()=>favorite.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  const glyph=quickToggle.locator("svg");
  await expect(glyph).toHaveAttribute("viewBox","0 0 576 1280");
  await expect(glyph.locator("path")).toHaveAttribute("transform","translate(576 0) scale(-1 1)");
  await expect(glyph).toHaveCSS("transform","matrix(0.707107, 0.707107, -0.707107, 0.707107, 0, 0)");
  const desktop=quick.getByRole("button",{name:"Desktop",exact:true});
  const home=computer.getByRole("button",{name:"Computer",exact:true});
  const drive=computer.locator(".explorer-vista-group-body button:not(:disabled)").first();
  const dvd=computer.getByRole("button",{name:"DVD RW Drive (Z:)",exact:true});
  await expect(drive).toHaveText("System (C:)");
  await expect(dvd).toBeDisabled();
  for(const [button,filename] of [
    [desktop,"desktop.96562ad8.webp"],
    [drive,"disk-os.1f1c9bad.webp"],
    [dvd,"disk-cd.4027c51c.webp"]
  ] as const){
    const image=button.locator("img");
    await expect(image).toHaveAttribute("src","/assets/images/"+filename);
    await expect.poll(()=>image.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
  for(const filename of ["disk-data.592813cc.webp","disk-connected.429ce7d2.webp","disk-disconnected.e00e808d.webp"]){
    const response=await page.request.get("/assets/images/"+filename);
    expect(response.ok()).toBe(true);
  }
  await expect(quickToggle).toHaveAttribute("aria-expanded","true");
  await expect(computerToggle).toHaveAttribute("aria-expanded","true");
  await desktop.click();
  await expect(desktop).toHaveAttribute("aria-current","location");
  await quickToggle.click();
  await expect(quickToggle).toHaveAttribute("aria-expanded","false");
  await expect(glyph).toHaveCSS("transform","none");
  await expect(quick.locator(".explorer-vista-group-body")).toBeHidden();
  await expect(quick.locator('button[aria-current="location"]')).toHaveCount(1);
  await expect(drive).toBeVisible();
  await computerToggle.click();
  await expect(computerToggle).toHaveAttribute("aria-expanded","false");
  await expect(computer.locator(".explorer-vista-group-body")).toBeHidden();
  await expect(home).toBeVisible();
  await quickToggle.click();
  await expect(desktop).toBeVisible();
  await expect(desktop).toHaveAttribute("aria-current","location");
  await home.click();
  await expect(home).toHaveAttribute("aria-current","location");
  await expect(computerToggle).toHaveAttribute("aria-expanded","false");
  await computerToggle.click();
  await expect(drive).toBeVisible();
  await drive.click();
  await expect(drive).toHaveAttribute("aria-current","location");
  await page.setViewportSize({width:390,height:844});
  await expect(nav).toHaveCSS("overflow-x","auto");
  await computerToggle.click();
  await expect(computer.locator(".explorer-vista-group-body")).toBeHidden();
  await expect(computer.locator('button[aria-current="location"]')).toHaveCount(1);
  await computerToggle.click();
  await expect(drive).toHaveAttribute("aria-current","location");
});


test("Vista original history sprites and breadcrumb addressbar navigate real Guest folders",async({page},info)=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  const address=win.locator(".explorer-address");
  const history=address.getByRole("navigation",{name:"Folder history"});
  const back=history.getByRole("button",{name:"Back",exact:true});
  const forward=history.getByRole("button",{name:"Forward",exact:true});
  const crumbs=address.getByRole("navigation",{name:"Folder path"});
  const location=address.locator(".explorer-address__location-wrapper");
  const search=address.getByRole("searchbox",{name:"Search files"});
  const refresh=address.getByRole("button",{name:"Reload current folder"});
  await expect(address.getByRole("button",{name:"Up",exact:true})).toHaveCount(0);
  await expect(history).toHaveCSS("gap","0px");
  await expect(back).toHaveCSS("width","27px");
  await expect(back).toHaveCSS("height","27px");
  await expect(back).toHaveCSS("background-image",/data:image\/webp;base64,/);
  await expect(back).toBeDisabled();
  await expect(back).toHaveCSS("background-position-y","-81px");
  await expect(forward).toHaveCSS("transform","matrix(-1, 0, 0, 1, 0, 0)");
  await expect(location).toHaveCSS("height","25px");
  await expect(search).toHaveCSS("height","25px");
  await expect(search).toHaveCSS("max-width","200px");
  await expect(search).toHaveCSS("flex-basis","200px");
  expect(await search.evaluate(el=>getComputedStyle(el,"::placeholder").fontStyle)).toBe("italic");
  const wideSearch=(await search.boundingBox())!;
  expect(wideSearch.width).toBeGreaterThan(0);
  expect(wideSearch.width).toBeLessThanOrEqual(200);
  await expect(refresh).toHaveCSS("border-left-color","rgb(85, 93, 99)");
  await expect(crumbs.getByRole("button",{name:"Computer",exact:true})).toBeVisible();
  const nav=win.locator(".explorer-navigation");
  await nav.getByRole("button",{name:"Documents",exact:true}).click();
  const documents=crumbs.getByRole("button",{name:"Documents",exact:true});
  await expect(documents).toHaveAttribute("aria-current","location");
  await expect(documents).toHaveCSS("line-height","22px");
  await expect(back).toBeEnabled();
  if(info.project.name!=="chromium-mobile"){
    await back.hover();
    await expect(back).toHaveCSS("background-position-y","-27px");
  }
  await back.click();
  await expect(crumbs.getByRole("button",{name:"Computer",exact:true})).toHaveAttribute("aria-current","location");
  await expect(forward).toBeEnabled();
  await forward.click();
  await expect(documents).toHaveAttribute("aria-current","location");
  await refresh.click();
  await expect(documents).toHaveAttribute("aria-current","location");
  await search.focus();
  await expect(search).toHaveCSS("background-color","rgb(255, 255, 255)");
  await page.locator("html").evaluate(el=>el.setAttribute("dir","rtl"));
  await expect(refresh).toHaveCSS("border-right-color","rgb(85, 93, 99)");
  await page.setViewportSize({width:390,height:844});
  await expect(address).toBeVisible();
  await expect(search).toBeVisible();
  await expect(search).toHaveCSS("flex-basis","80px");
  const narrowSearch=(await search.boundingBox())!;
  const narrowAddress=(await address.boundingBox())!;
  expect(narrowSearch.width).toBeGreaterThan(0);
  expect(narrowSearch.x).toBeGreaterThanOrEqual(narrowAddress.x-1);
  expect(narrowSearch.x+narrowSearch.width).toBeLessThanOrEqual(narrowAddress.x+narrowAddress.width+1);
  await expect(crumbs).toHaveCSS("overflow-x","auto");
  const options=address.getByRole("button",{name:"Search options",exact:true});
  const panel=win.locator(".explorer-vista-search-options");
  await options.click();
  await expect(panel).toBeVisible();
  const panelBox=(await panel.boundingBox())!;
  const windowBox=(await win.boundingBox())!;
  expect(panelBox.x).toBeGreaterThanOrEqual(windowBox.x-1);
  expect(panelBox.y).toBeGreaterThanOrEqual(windowBox.y-1);
  expect(panelBox.x+panelBox.width).toBeLessThanOrEqual(windowBox.x+windowBox.width+1);
  expect(panelBox.y+panelBox.height).toBeLessThanOrEqual(windowBox.y+windowBox.height+1);
  const pattern=panel.getByRole("textbox",{name:"File name pattern"});
  await pattern.fill("*.txt");
  await search.click();
  await expect(panel).toBeHidden();
  await options.click();
  await expect(pattern).toHaveValue("*.txt");
  await pattern.fill("");
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(options).toBeFocused();
});


test("Vista instant search uses real Guest results and clears virtual location",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await win.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  const search=win.getByRole("searchbox",{name:"Search files"});
  const crumbs=win.getByRole("navigation",{name:"Folder path"});
  await expect(search).toHaveAttribute("placeholder","Search Documents");
  const options=win.getByRole("button",{name:"Search options",exact:true});
  const panel=win.locator(".explorer-vista-search-options");
  await expect(options).toHaveAttribute("aria-expanded","false");
  await expect(panel).toBeHidden();
  const addressBox=(await win.locator(".explorer-address").boundingBox())!;
  const toolbarBox=(await win.locator(".explorer-command").boundingBox())!;
  expect(Math.abs(toolbarBox.y-addressBox.y-addressBox.height)).toBeLessThan(1);
  await options.click();
  await expect(panel).toBeVisible();
  await expect(panel.getByRole("textbox",{name:"File name pattern"})).toBeVisible();
  await expect(panel.getByRole("checkbox",{name:"Search subfolders"})).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(options).toBeFocused();
  await expect(win.locator(".explorer-status")).toHaveCount(0);
  const saveSearch=win.getByRole("button",{name:"Save search",exact:true});
  await expect(saveSearch).toHaveCount(0);
  await expect(win.getByRole("button",{name:"Find files",exact:true})).toHaveCount(0);
  await win.locator('input[aria-label="Upload files"]').setInputFiles([
    {name:"vista-instant-alpha.txt",mimeType:"text/plain",buffer:Buffer.from("alpha")},
    {name:"vista-instant-beta.txt",mimeType:"text/plain",buffer:Buffer.from("beta")}
  ]);
  const alpha=win.locator('[data-test-explorer-item="vista-instant-alpha.txt"]');
  const beta=win.locator('[data-test-explorer-item="vista-instant-beta.txt"]');
  await expect(alpha).toBeVisible();
  await expect(beta).toBeVisible();
  await search.fill("vista-instant-alpha");
  await expect(saveSearch).toBeDisabled();
  await expect(crumbs.getByText("Search Results in Documents",{exact:true})).toBeVisible();
  await expect(win.getByRole("status").filter({hasText:/^1 found/})).toBeVisible();
  await expect(alpha).toBeVisible();
  const highlight=alpha.locator(".listview__item-highlight");
  await expect(highlight).toHaveText("vista-instant-alpha");
  await expect(highlight).toHaveCSS("background-color","rgb(255, 243, 140)");
  await expect(beta).toHaveCount(0);
  await expect(win.getByRole("button",{name:"Save search",exact:true})).toBeDisabled();
  await search.fill("vista-instant-beta");
  await expect(saveSearch).toBeDisabled();
  await search.fill("");
  await expect(saveSearch).toHaveCount(0);
  await expect(crumbs.getByRole("button",{name:"Documents",exact:true})).toBeVisible();
  await expect(alpha).toBeVisible();
  await expect(beta).toBeVisible();
  // A cleared query must not be resurrected by a pending debounce or result.
  await page.waitForTimeout(400);
  await expect(crumbs.getByRole("button",{name:"Documents",exact:true})).toBeVisible();
  await expect(alpha).toBeVisible();
  await expect(beta).toBeVisible();
  await win.locator('[data-source-window-control="close"]').click();
  await page.locator('[data-test-desktop-icon="bin"]').dblclick();
  const bin=page.locator('[data-test-window="bin"]');
  const binSearch=bin.getByRole("searchbox",{name:"Search files"});
  const binCrumbs=bin.getByRole("navigation",{name:"Folder path"});
  await expect(binSearch).toHaveAttribute("placeholder","Search Recycle Bin");
  await expect(bin.locator(".explorer-status")).toHaveCount(0);
  const binSaveSearch=bin.getByRole("button",{name:"Save search",exact:true});
  await expect(binSaveSearch).toHaveCount(0);
  await expect(bin.getByRole("button",{name:"Find files",exact:true})).toHaveCount(0);
  await binSearch.fill("vista-nonexistent-search-fixture");
  await expect(binSaveSearch).toBeDisabled();
  await expect(binCrumbs.getByText("Search Results in Recycle Bin",{exact:true})).toBeVisible();
  await expect(bin.getByRole("status").filter({hasText:/^0 found/})).toBeVisible();
  await binSearch.fill("");
  await expect(binSaveSearch).toHaveCount(0);
  await expect(binCrumbs.getByRole("button",{name:"Recycle Bin",exact:true})).toBeVisible();
});


test("Vista Computer and Bin inherit original menubar paint and actionable View",async({page},info)=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  for(const app of ["computer","bin"]){
    await page.locator('[data-test-desktop-icon="'+app+'"]').dblclick();
    const win=page.locator('[data-test-window="'+app+'"]');
    const toolbar=win.locator(".explorer-command");
    await expect(toolbar).toHaveCSS("background-image",/rgb\(127, 166, 191\).*rgb\(57, 118, 156\).*rgb\(4, 73, 117\).*rgb\(74, 145, 170\)/);
    await expect(toolbar).toHaveCSS("border-top-color","rgb(176, 200, 216)");
    await expect(toolbar).toHaveCSS("border-bottom-color","rgb(2, 40, 65)");
    await expect(toolbar).toHaveCSS("border-bottom-width","0px");
    await expect(toolbar).toHaveCSS("gap","0px");
    await expect(toolbar).toHaveCSS("padding-left","0px");
    await expect(toolbar).toHaveCSS("padding-top","0px");
    await expect(toolbar).toHaveCSS("min-height","0px");
    await expect(toolbar).toHaveCSS("align-items","stretch");
    const organize=toolbar.getByRole("button",{name:"Organize",exact:true});
    const view=toolbar.getByRole("button",{name:"View",exact:true});
    await expect(organize).toHaveCSS("padding-top","4px");
    await expect(view).toHaveCSS("padding-left","8px");
    await expect(view).toHaveCSS("min-width","0px");
    const barBox=(await toolbar.boundingBox())!;
    const orgBox=(await organize.boundingBox())!;
    const viewBox=(await view.boundingBox())!;
    expect(Math.abs(orgBox.x-barBox.x-1)).toBeLessThan(1);
    expect(Math.abs(barBox.x+barBox.width-viewBox.x-viewBox.width-1)).toBeLessThan(1);
    expect(Math.abs(orgBox.height-viewBox.height)).toBeLessThan(1);
    await expect(toolbar.getByRole("button",{name:"Refresh",exact:true})).toHaveCount(0);
    await expect(toolbar.getByRole("button",{name:"Cut",exact:true})).toHaveCount(0);
    await expect(toolbar.getByRole("button",{name:"Copy",exact:true})).toHaveCount(0);
    for(const label of ["Rename","Delete","Delete permanently","Upload","Paste","Restore","Empty Recycle Bin"]){
      await expect(toolbar.getByRole("button",{name:label,exact:true})).toHaveCount(0);
    }
    await expect(win.getByRole("button",{name:"Reload current folder",exact:true})).toBeEnabled();
    await expect(organize).toHaveCSS("color","rgb(255, 255, 255)");
    await expect(view).toHaveCSS("color","rgb(255, 255, 255)");
    for(const caret of [organize.locator(".explorer-organize__caret"),view.locator(".explorer-view__arrow")]){
      await expect(caret).toHaveCSS("border-top-width","4px");
      await expect(caret).toHaveCSS("border-top-color","rgb(255, 255, 255)");
      await expect(caret).toHaveCSS("border-bottom-color","rgba(0, 0, 0, 0)");
      await expect(caret).toHaveCSS("margin-left","5px");
      await expect(caret).toHaveCSS("font-size","0px");
      await caret.evaluate(el=>el.setAttribute("dir","rtl"));
      await expect(caret).toHaveCSS("margin-right","5px");
      await caret.evaluate(el=>el.removeAttribute("dir"));
    }
    await expect(view.locator(".explorer-view__icon")).toHaveCSS("margin-right","4px");
    if(info.project.name!=="chromium-mobile"){
      await organize.hover();
      await expect(organize).toHaveCSS("box-shadow",/rgba\(255, 255, 255, 0.333\).*inset|inset.*rgba\(255, 255, 255, 0.333\)/);
    }
    await organize.click();
    const menu=toolbar.getByRole("menu",{name:"Organize",exact:true});
    await expect(menu).toBeVisible();
    const organizeBounds=(await menu.boundingBox())!;
    const organizeFrame=(await win.boundingBox())!;
    expect(organizeBounds.x).toBeGreaterThanOrEqual(organizeFrame.x);
    expect(organizeBounds.y).toBeGreaterThanOrEqual(organizeFrame.y);
    expect(organizeBounds.x+organizeBounds.width).toBeLessThanOrEqual(organizeFrame.x+organizeFrame.width);
    expect(organizeBounds.y+organizeBounds.height).toBeLessThanOrEqual(organizeFrame.y+organizeFrame.height);
    const close=menu.getByRole("menuitem",{name:"Close",exact:true});
    const undo=menu.getByRole("menuitem",{name:"Undo",exact:true});
    await expect(menu.getByRole("separator")).toHaveCount(4);
    expect(await menu.getByRole("separator").evaluateAll(elements=>
      elements.map(el=>el.previousElementSibling?.textContent?.trim())
    )).toEqual(["Redo","Select all","Folder and search options","Properties"]);
    await expect(close).toHaveCSS("color","rgb(27, 57, 86)");
    await expect(menu).toHaveCSS("background-color","rgb(241, 241, 241)");
    await expect(menu).toHaveCSS("border-top-color","rgb(151, 151, 151)");
    await expect(menu).toHaveCSS("padding-top","2px");
    await expect(close).toHaveCSS("padding-left","32px");
    await expect(close).toHaveCSS("border-radius","3px");
    await expect(undo).toBeDisabled();
    await expect(undo).toHaveCSS("color","rgb(109, 109, 109)");
    const icons=menu.locator(".explorer-organize__icon");
    await expect(icons).toHaveCount(4);
    for(const [label,file] of [["Cut","ribbon-cut.66d81b25.webp"],["Copy","ribbon-copy.61d2c117.webp"],["Paste","ribbon-paste.8ac99a52.webp"],["Delete","ribbon-delete.48923dea.webp"]]){
      const icon=menu.getByRole("menuitem",{name:label,exact:true}).locator("img");
      await expect(icon).toHaveAttribute("src","/assets/images/"+file);
      await expect(icon).toHaveCSS("width","16px");
      await expect(icon).toHaveCSS("left","6px");
      await expect(icon).toHaveCSS("filter","grayscale(1)");
      await expect.poll(()=>icon.evaluate((el:HTMLImageElement)=>el.complete&&el.naturalWidth>0)).toBe(true);
    }
    await expect(undo.locator("img")).toHaveCount(0);
    await expect.poll(()=>menu.evaluate(el=>getComputedStyle(el,"::before").width)).toBe("2px");
    await page.keyboard.press("End");
    await expect(close).toBeFocused();
    await expect(close).toHaveCSS("border-top-color","rgb(170, 221, 250)");
    await menu.evaluate(el=>el.setAttribute("dir","rtl"));
    await expect(close).toHaveCSS("padding-right","32px");
    await expect(icons.first()).toHaveCSS("right","6px");
    await expect.poll(()=>menu.evaluate(el=>getComputedStyle(el,"::before").right)).toBe("30px");
    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
    await view.click();
    const options=toolbar.getByRole("menu",{name:"View options"});
    await expect(options).toHaveCSS("background-color","rgb(241, 241, 241)");
    await expect(options).toHaveCSS("border-top-color","rgb(151, 151, 151)");
    await expect(options.getByRole("menuitemradio")).toHaveCount(8);
    // Glass-backed windows establish a fixed containing block. The entire
    // menu must remain within its clipping frame, not merely the LTR lane.
    const popupBounds=(await options.boundingBox())!;
    const frameBounds=(await win.boundingBox())!;
    expect(popupBounds.x).toBeGreaterThanOrEqual(frameBounds.x);
    expect(popupBounds.y).toBeGreaterThanOrEqual(frameBounds.y);
    expect(popupBounds.x+popupBounds.width).toBeLessThanOrEqual(frameBounds.x+frameBounds.width);
    expect(popupBounds.y+popupBounds.height).toBeLessThanOrEqual(frameBounds.y+frameBounds.height);
    const slider=options.getByRole("slider");
    await expect(slider).toHaveAttribute("max","7");
    await expect(slider).toHaveCSS("width","192px");
    await expect(slider).toHaveCSS("height","24px"); // shared source 4px track + 20px padding
    await expect(options.getByRole("menuitemradio").first()).toHaveCSS("height","26px");
    // The original rotated horizontal range increases from top to bottom.
    const assertSliderHit=async()=>{
      const bounds=await slider.evaluate(el=>{
        const r=el.getBoundingClientRect();
        const lane=el.parentElement!.getBoundingClientRect();
        return {
          leadingOffset:Math.abs(getComputedStyle(el).direction==="rtl"?r.right-lane.right:r.left-lane.left),
          inLane:r.left>=lane.left&&r.right<=lane.right,
          upperHit:document.elementFromPoint((r.left+r.right)/2,r.top+2)===el,
          lowerHit:document.elementFromPoint((r.left+r.right)/2,r.bottom-2)===el,
          upperTarget:document.elementFromPoint((r.left+r.right)/2,r.top+2)?.outerHTML.slice(0,180),
          lowerTarget:document.elementFromPoint((r.left+r.right)/2,r.bottom-2)?.outerHTML.slice(0,180)
        };
      });
      expect(bounds.leadingOffset).toBeLessThan(1);
      expect(bounds).toMatchObject({inLane:true,upperHit:true,lowerHit:true});
    };
    await assertSliderHit();
    const box=(await slider.boundingBox())!;
    await page.mouse.click(box.x+box.width/2,box.y+2);
    await expect(slider).toHaveValue("0");
    await expect(options.getByRole("menuitemradio",{name:"Extra large icons",exact:true})).toHaveAttribute("aria-checked","true");
    await page.mouse.click(box.x+box.width/2,box.y+box.height-2);
    await expect(slider).toHaveValue("7");
    await expect(options.getByRole("menuitemradio",{name:"Content",exact:true})).toHaveAttribute("aria-checked","true");
    await options.evaluate(el=>el.setAttribute("dir","rtl"));
    await assertSliderHit();
    const rtlBox=(await slider.boundingBox())!;
    await page.mouse.click(rtlBox.x+rtlBox.width/2,rtlBox.y+2);
    await expect(slider).toHaveValue("0");
    await page.mouse.click(rtlBox.x+rtlBox.width/2,rtlBox.y+rtlBox.height-2);
    await expect(slider).toHaveValue("7");
    await options.getByRole("menuitemradio",{name:"Details",exact:true}).click();
    if(app==="computer")await expect(win.locator(".explorer-list").first()).toHaveClass(/has-details/);
    else{
      await expect(win.locator("[data-test-computer-empty]")).toHaveText("This folder is empty");
      await expect(win.locator(".explorer-list")).toHaveCount(0);
      await expect(win.locator("[data-test-listview-columnheader]")).toHaveCount(0);
    }
    await view.click();
    await expect(options.getByRole("menuitemradio",{name:"Details",exact:true})).toHaveAttribute("aria-checked","true");
    await options.getByRole("menuitemradio",{name:"Tiles",exact:true}).click();
    if(app==="computer")await expect(win.locator(".explorer-list").first()).toHaveClass(/has-tiles/);
    else{
      await expect(win.locator("[data-test-computer-empty]")).toHaveText("This folder is empty");
      await expect(win.locator(".explorer-list")).toHaveCount(0);
      await expect(win.locator("[data-test-listview-columnheader]")).toHaveCount(0);
    }
    await organize.click();
    await expect(menu).toBeVisible();
    await close.click();
    await expect(win).toHaveCount(0);
  }
});


test("Vista Computer root displays the real mounted System disk",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.addInitScript(()=>{
    Object.defineProperty(navigator.storage,"estimate",{configurable:true,value:async()=>({})});
  });
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  const disk=win.locator('[data-test-vista-mounted-disk="/EXTERNAL/computer/drive0"]');
  await expect(disk).toBeVisible();
  await expect(disk).toHaveAttribute("aria-label","System (C:)");
  await expect(disk).toHaveAttribute("data-source-icon-type","disk-os");
  await expect(disk.locator("img")).toHaveAttribute("src","/assets/images/disk-os.1f1c9bad.webp");
  await expect(disk.getByRole("meter")).toHaveCount(0);
  await win.locator(".explorer-command").getByRole("button",{name:"View",exact:true}).click();
  await win.getByRole("menuitemradio",{name:"Details",exact:true}).click();
  await expect(win.locator(".explorer-columns")).toContainText("Total size");
  await expect(win.locator(".explorer-columns")).toContainText("Free space");
  await disk.dblclick();
  await expect(win.getByRole("navigation",{name:"Folder path"}).getByRole("button",{name:"System (C:)",exact:true})).toHaveAttribute("aria-current","location");
  await expect(win.locator('[data-test-explorer-item="Users"]')).toBeVisible();
  await expect(disk).toHaveCount(0);
  await win.getByRole("button",{name:"Back",exact:true}).click();
  await expect(disk).toBeVisible();
});

test("Vista Computer disk groups collapse independently without mounting optical media",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  const internal=win.locator('[data-test-vista-disk-group="Hard Disk Drives"]');
  const external=win.locator('[data-test-vista-disk-group="Devices with Removable Storage"]');
  const hdd=internal.getByRole("button",{name:"Hard Disk Drives (1)",exact:true});
  const removable=external.getByRole("button",{name:"Devices with Removable Storage (1)",exact:true});
  const disk=internal.locator('[data-test-vista-mounted-disk]');
  const dvd=external.locator('[data-test-vista-optical-device]');
  await expect(hdd).toHaveAttribute("aria-expanded","true");
  await expect(removable).toHaveAttribute("aria-expanded","true");
  await expect(hdd).toHaveCSS("color","rgb(0, 51, 153)");
  await expect(dvd).toBeDisabled();
  await expect(dvd.locator("img")).toHaveAttribute("src","/assets/images/disk-cd.4027c51c.webp");
  await expect(dvd).not.toHaveAttribute("data-windows-os-drop-directory",/.+/);
  await expect(dvd.getByRole("meter")).toHaveCount(0);
  await hdd.click();
  await expect(disk).toBeHidden();
  await expect(dvd).toBeVisible();
  await removable.click();
  await expect(dvd).toBeHidden();
  await hdd.click();
  await expect(disk).toBeVisible();
  await expect(removable).toHaveAttribute("aria-expanded","false");
  await disk.dblclick();
  await expect(win.locator('[data-test-vista-disk-group]')).toHaveCount(0);
  await expect(win.locator('[data-test-explorer-item="Users"]')).toBeVisible();
  await win.getByRole("button",{name:"Back",exact:true}).click();
  await expect(hdd).toHaveAttribute("aria-expanded","true");
  await expect(removable).toHaveAttribute("aria-expanded","true");
});

test("Vista Computer shows estimated browser quota and updates on reload",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.addInitScript(()=>{
    Object.defineProperty(navigator.storage,"estimate",{configurable:true,value:async()=>({quota:4096,usage:1024})});
  });
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  const disk=win.locator('[data-test-vista-mounted-disk="/EXTERNAL/computer/drive0"]');
  const meter=disk.getByRole("meter");
  await expect(meter).toHaveAttribute("aria-valuenow","25");
  await expect(meter).toHaveCSS("height","15px");
  await expect(meter).toHaveCSS("max-width","90%");
  await expect(meter).toHaveCSS("background-color","rgb(255, 255, 255)");
  await expect(meter).toHaveCSS("border-top-color","rgb(142, 143, 143)");
  await expect(meter).toHaveCSS("border-top-left-radius","3px");
  const fill=meter.locator(":scope > span");
  await expect(fill).toHaveCSS("background-color","rgb(6, 158, 180)");
  await expect(fill).toHaveCSS("background-image",/linear-gradient.*radial-gradient.*radial-gradient.*linear-gradient.*linear-gradient/);
  const group=win.locator('[data-test-vista-disk-group="Hard Disk Drives"]');
  await expect(group.locator(".explorer-vista-disk-group-body")).toHaveCSS("padding-top","0px");
  expect(await group.locator(".explorer-vista-disk-group-heading").evaluate(el=>getComputedStyle(el,"::after").borderTopColor)).toBe("rgba(0, 0, 0, 0.2)");

  await expect(disk).toContainText("3.0 KB free of 4.0 KB");
  await expect(meter).toHaveAttribute("title",/not physical disk capacity/);
  await page.evaluate(()=>{
    Object.defineProperty(navigator.storage,"estimate",{configurable:true,value:async()=>({quota:10240,usage:9216})});
  });
  await win.getByRole("button",{name:"Reload current folder"}).click();
  await expect(meter).toHaveAttribute("aria-valuenow","90");
  await expect(meter).toHaveClass(/is-full/);
  await expect(fill).toHaveCSS("background-color","rgb(239, 0, 0)");
  await win.locator(".explorer-command").getByRole("button",{name:"View",exact:true}).click();
  await win.getByRole("menuitemradio",{name:"Content",exact:true}).click();
  await expect(disk.locator(".listview__item-info").getByRole("meter")).toBeVisible();
  await expect(meter).toHaveCSS("height","15px");

  await expect(disk).toContainText("1.0 KB free of 10.0 KB");
  await win.locator(".explorer-command").getByRole("button",{name:"View",exact:true}).click();
  await win.getByRole("menuitemradio",{name:"Details",exact:true}).click();
  await expect(disk).toContainText("10.0 KB");
  await expect(disk).toContainText("1.0 KB");
  await page.evaluate(()=>{
    Object.defineProperty(navigator.storage,"estimate",{configurable:true,value:async()=>{throw new Error("unavailable")}});
  });
  await win.getByRole("button",{name:"Reload current folder"}).click();
  await expect(disk).not.toContainText("10.0 KB");
  await win.locator(".explorer-command").getByRole("button",{name:"View",exact:true}).click();
  await win.getByRole("menuitemradio",{name:"Tiles",exact:true}).click();
  await expect(meter).toHaveCount(0);
  await expect(win.locator('[data-test-vista-optical-device]').getByRole("meter")).toHaveCount(0);
});


test("Vista Explorer source list paint follows real selection and keyboard focus",async({page},info)=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await win.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  await win.locator('input[aria-label="Upload files"]').setInputFiles([
    {name:"vista-paint-alpha.txt",mimeType:"text/plain",buffer:Buffer.from("alpha")},
    {name:"vista-paint-beta.txt",mimeType:"text/plain",buffer:Buffer.from("beta")}
  ]);
  const alpha=win.locator('[data-test-explorer-item="vista-paint-alpha.txt"]');
  const beta=win.locator('[data-test-explorer-item="vista-paint-beta.txt"]');
  await expect(alpha).toBeVisible();
  await expect(beta).toBeVisible();
  await expect(alpha).toHaveCSS("border-top-left-radius","3px");
  await alpha.click();
  await expect(alpha).toHaveClass(/is-selected/);
  await expect(alpha).toHaveCSS("border-top-color","rgb(125, 162, 206)");
  await expect(alpha).toHaveCSS("background-image",/rgb\(193, 220, 252\).*rgb\(220, 235, 252\)/);
  await expect(alpha).toHaveCSS("box-shadow",/rgba\(255, 255, 255, 0\.667\).*inset/);
  if(info.project.name!=="chromium-mobile"){
    await beta.hover();
    await expect(beta).toHaveCSS("border-top-color","rgb(184, 214, 252)");
    await expect(beta).toHaveCSS("background-image",/rgb\(242, 247, 254\).*rgb\(252, 253, 254\)/);
  }
  await beta.focus();
  await expect(beta).toBeFocused();
  await expect(beta).toHaveCSS("border-top-color","rgb(125, 162, 206)");
  await expect(beta).toHaveCSS("background-image",/rgb\(193, 220, 252\).*rgb\(220, 235, 252\)/);
  await expect(alpha).toHaveClass(/is-selected/);
  await beta.click();
  await expect(beta).toHaveClass(/is-selected/);
  await expect(alpha).not.toHaveClass(/is-selected/);
  const view=win.locator(".explorer-command").getByRole("button",{name:"View",exact:true});
  await view.click();
  await win.getByRole("menuitemradio",{name:"Details",exact:true}).click();
  await expect(win.locator(".explorer-columns")).toHaveCSS("background-image",/rgb\(255, 255, 255\).*rgb\(247, 248, 250\).*rgb\(241, 242, 244\)/);
  await expect(win.locator(".explorer-columns")).toHaveCSS("border-bottom-color","rgb(213, 213, 213)");
  await view.click();
  await win.getByRole("menuitemradio",{name:"Content",exact:true}).click();
  const first=win.locator(".explorer-list .explorer-item").first();
  expect(await first.evaluate(el=>getComputedStyle(el,"::after").backgroundColor)).toBe("rgba(0, 0, 0, 0.133)");
  await expect(first).toHaveCSS("position","relative");
  const separator=await first.evaluate(el=>{
    const style=getComputedStyle(el,"::after");
    return {height:style.height,bottom:style.bottom,left:style.left,right:style.right};
  });
  expect(separator).toEqual({height:"1px",bottom:"-1px",left:"0px",right:"0px"});
  const last=win.locator(".explorer-list .explorer-item").last();
  expect(await last.evaluate(el=>getComputedStyle(el,"::after").content)).toBe("none");
});


test("Vista Details uses source column geometry for mounted disks and ordinary files",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  const view=win.locator(".explorer-command").getByRole("button",{name:"View",exact:true});
  await view.click();
  await win.getByRole("menuitemradio",{name:"Details",exact:true}).click();
  const columns=win.locator(".explorer-columns .listview__header-column");
  const disk=win.locator('[data-test-vista-mounted-disk="/EXTERNAL/computer/drive0"]');
  const dvd=win.locator('[data-test-vista-optical-device]');
  await expect(columns).toHaveCount(4);
  await expect(columns.nth(2)).toContainText("Total size");
  await expect(columns.nth(3)).toContainText("Free space");
  for(const column of await columns.all())await expect(column).toHaveCSS("width","220px");
  for(const row of [disk,dvd]){
    await expect(row.locator(".listview__item-iconbox")).toHaveCSS("width","16px");
    await expect(row.locator(".listview__item-iconbox")).toHaveCSS("height","16px");
    await expect(row.locator(".listview__item-label")).toHaveCSS("width","204px");
    const extras=row.locator(".listview__item-extra");
    await expect(extras).toHaveCount(3);
    for(const extra of await extras.all())await expect(extra).toHaveCSS("width","220px");
  }
  await expect(dvd).toBeDisabled();
  await disk.dblclick();
  await expect(columns.nth(1)).toContainText("Date modified");
  await expect(columns.nth(3)).toContainText("Size");
  const users=win.locator('[data-test-explorer-item="Users"]');
  await expect(users.locator(".listview__item-iconbox")).toHaveCSS("width","16px");
  const label=users.locator(".listview__item-label");
  await expect(label).toHaveCSS("width","204px");
  await expect(users.locator(".listview__item-extra")).toHaveCount(3);
  await expect(label).toHaveCSS("border-left-width","1px");
  await page.locator(".windows-desktop").evaluate(el=>el.setAttribute("dir","rtl"));
  await expect(label).toHaveCSS("border-right-width","1px");
  await expect(label).toHaveCSS("border-left-width","0px");
  await page.locator(".windows-desktop").evaluate(el=>el.removeAttribute("dir"));
  const content=win.locator(".explorer-content");
  expect(await content.evaluate(el=>el.scrollWidth>=880)).toBe(true);
  await page.setViewportSize({width:390,height:844});
  await expect(columns.nth(1)).toBeHidden();
  await expect(columns.nth(2)).toBeHidden();
  await expect(columns.nth(3)).toBeVisible();
  await expect(users).toBeVisible();
});


test("Vista Tiles and Content share original file and drive information geometry",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.addInitScript(()=>{
    Object.defineProperty(navigator.storage,"estimate",{configurable:true,value:async()=>({quota:4096,usage:1024})});
  });
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  const view=win.locator(".explorer-command").getByRole("button",{name:"View",exact:true});
  const changeView=async(name:string)=>{
    await view.click();
    await win.getByRole("menuitemradio",{name,exact:true}).click();
  };
  const disk=win.locator('[data-test-vista-mounted-disk="/EXTERNAL/computer/drive0"]');
  const info=disk.locator(".listview__item-info");
  await changeView("Tiles");
  await expect(disk).toHaveCSS("display","flex");
  await expect(disk).toHaveCSS("min-width","256px");
  await expect(disk).toHaveCSS("gap","8px");
  await expect(disk.locator(".listview__item-iconbox")).toHaveCSS("width","48px");
  await expect(info).toHaveCSS("flex-direction","column");
  await expect(info).toHaveCSS("gap","2px");
  await expect(info.getByRole("meter")).toBeVisible();
  await expect(info.locator(".listview__item-extra")).toHaveCount(1);
  await changeView("Content");
  await expect(info).toHaveCSS("display","grid");
  await expect(info).toHaveCSS("gap","6px");
  await expect(info.locator(".listview__item-extra")).toHaveCount(2);
  await expect(info.locator(".listview__item-extra").first()).toHaveText("");
  await expect(info.locator(".listview__item-extra").last()).toHaveText("3.0 KB free of 4.0 KB");
  const meter=info.getByRole("meter");
  const positions=await info.evaluate(el=>Array.from(el.children).map(child=>{
    const r=child.getBoundingClientRect();return {x:r.x,y:r.y};
  }));
  expect(positions[2].x).toBe(positions[0].x);
  expect(positions[3].x).toBe(positions[1].x);
  expect(positions[2].y).toBeGreaterThan(positions[0].y);
  await expect(meter).toBeVisible();
  await disk.dblclick();
  const users=win.locator('[data-test-explorer-item="Users"]');
  await expect(users.locator(".listview__item-info")).toHaveCSS("display","grid");
  await changeView("Tiles");
  await expect(users.locator(".listview__item-info")).toHaveCSS("flex-direction","column");
  await expect(users.locator(".listview__item-extra")).toHaveText("File folder");
  await page.setViewportSize({width:390,height:844});
  await expect(users).toHaveCSS("min-width","0px");
});


test("Vista Explorer preserves selection and location across all eight source views",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await win.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  await win.locator('input[aria-label="Upload files"]').setInputFiles({
    name:"vista-eight-view-regression-long-file-name.txt",mimeType:"text/plain",buffer:Buffer.from("eight views")
  });
  const item=win.locator('[data-test-explorer-item="vista-eight-view-regression-long-file-name.txt"]');
  await expect(item).toBeVisible();
  await item.click();
  const view=win.locator(".explorer-command").getByRole("button",{name:"View",exact:true});
  const modes=[
    {name:"Extra large icons",icon:196,width:212,clamp:true},
    {name:"Large icons",icon:128,width:144,clamp:true},
    {name:"Medium icons",icon:88,width:96,clamp:true},
    {name:"Small icons",icon:16,min:160},
    {name:"List",icon:16,min:300},
    {name:"Details",icon:16,min:880},
    {name:"Tiles",icon:48,min:256},
    {name:"Content",icon:48}
  ];
  for(const [index,mode] of modes.entries()){
    await view.click();
    await win.getByRole("menuitemradio",{name:mode.name,exact:true}).click();
    await expect(item).toBeVisible();
    await expect(item).toHaveClass(/is-selected/);
    await expect(item.locator(".listview__item-iconbox")).toHaveCSS("width",mode.icon+"px");
    await expect(item.locator(".listview__item-iconbox")).toHaveCSS("height",mode.icon+"px");
    // Frozen 0616 ListviewItem supplies the same file icon to BaseIcon
    // independently of the view's CSS icon-box dimensions.
    await expect(item).toHaveAttribute("data-source-icon-artwork","original");
    const image=item.locator(".listview__item-iconbox img");
    await expect(image).toHaveAttribute("src","/assets/images/text.76e36c46.webp");
    await expect(image).toHaveCSS("width",mode.icon+"px");
    await expect(image).toHaveCSS("height",mode.icon+"px");
    await expect.poll(()=>image.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    if(mode.width!==undefined)await expect(item).toHaveCSS("width",mode.width+"px");
    if(mode.min!==undefined)await expect(item).toHaveCSS("min-width",mode.min+"px");
    if(mode.clamp)await expect(item.locator(".listview__item-label")).toHaveCSS("-webkit-line-clamp","4");
    await expect(win.getByRole("navigation",{name:"Folder path"}).getByRole("button",{name:"Documents",exact:true})).toBeVisible();
    await view.click();
    await expect(win.getByRole("menuitemradio",{name:mode.name,exact:true})).toHaveAttribute("aria-checked","true");
    await expect(win.getByRole("slider",{name:"View size"})).toHaveValue(String(index));
    await page.keyboard.press("Escape");
  }
  await view.click();
  await win.getByRole("menuitemradio",{name:"List",exact:true}).click();
  await page.setViewportSize({width:390,height:844});
  await expect(item).toHaveCSS("min-width","0px");
  await expect(item).toBeVisible();
});


test("Vista mounted System drive cannot be renamed or removed through ordinary file actions",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  const disk=win.locator('[data-test-vista-mounted-disk="/EXTERNAL/computer/drive0"]');
  await expect(disk).toBeVisible();
  await disk.click();
  await expect(disk).toHaveAttribute("draggable","false");
  await disk.press("F2");
  await disk.press("Delete");
  await expect(disk).toBeVisible();
  await disk.click({button:"right"});
  const menu=win.locator('[data-test-explorer-context="item"]');
  for(const id of ["cut","copy","delete","rename"])
    await expect(menu.locator('[data-test-explorer-item-action="'+id+'"]')).toBeDisabled();
  await expect(menu.locator('[data-test-explorer-item-action="open"]')).toBeEnabled();
  await menu.locator('[data-test-explorer-item-action="open"]').click();
  await expect(win.locator('[data-test-explorer-item="Users"]')).toBeVisible();
  await win.getByRole("button",{name:"Back",exact:true}).click();
  await expect(disk).toBeVisible();
});


test("Vista source inline rename preserves the file extension and supports cancellation",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await win.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  await win.locator('input[aria-label="Upload files"]').setInputFiles({
    name:"VistaBefore.txt",mimeType:"text/plain",buffer:Buffer.from("Vista inline rename preserves bytes")
  });
  const before=win.locator('[data-test-explorer-item="VistaBefore.txt"]');
  await expect(before).toBeVisible();
  const view=win.locator(".explorer-command").getByRole("button",{name:"View",exact:true});
  await view.click();
  await win.getByRole("menuitemradio",{name:"Details",exact:true}).click();
  await before.click();
  await before.press("F2");
  const rename=win.locator('[data-test-source-listview-rename]');
  await expect(rename).toBeFocused();
  await expect(rename).toHaveValue("VistaBefore");
  await expect(rename).toHaveAttribute("maxlength","30");
  await expect(rename).toHaveCSS("width","204px");
  await rename.fill("VistaCancelled");
  await rename.press("Escape");
  await expect(rename).toHaveCount(0);
  await expect(before).toBeVisible();
  await before.click({button:"right"});
  await win.getByRole("menuitem",{name:"Rename",exact:true}).click();
  await expect(rename).toBeFocused();
  await rename.press("Escape");
  await expect(before).toBeVisible();
  await before.click();
  await win.getByRole("button",{name:"Organize",exact:true}).click();
  await win.getByRole("menu",{name:"Organize",exact:true}).getByRole("menuitem",{name:"Rename",exact:true}).click();
  await expect(rename).toBeFocused();
  await rename.fill("VistaAfter");
  await rename.press("Enter");
  await expect(before).toHaveCount(0);
  const after=win.locator('[data-test-explorer-item="VistaAfter.txt"]');
  await expect(after).toBeVisible();
  await after.dblclick();
  await expect(page.locator('[data-test-window="notepad"] .cm-content')).toContainText("Vista inline rename preserves bytes");
});


test("Vista Computer overview and search results are not writable folders",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  const nav=win.locator(".explorer-navigation");
  const toolbar=win.locator(".explorer-command");
  const content=win.locator(".explorer-content");
  const upload=win.locator('input[aria-label="Upload files"]');
  const disk=win.locator('[data-test-vista-mounted-disk="/EXTERNAL/computer/drive0"]');
  await expect(disk).toBeVisible();
  await expect(toolbar.getByRole("button",{name:"New folder",exact:true})).toHaveCount(0);
  await expect(toolbar.getByRole("button",{name:"Upload",exact:true})).toHaveCount(0);
  await expect(toolbar.getByRole("button",{name:"Paste",exact:true})).toHaveCount(0);
  const menu=win.locator('[data-test-explorer-context="background"]');
  const background=async()=>{
    const bounds=(await content.boundingBox())!;
    await content.click({button:"right",position:{x:Math.max(10,bounds.width-12),y:Math.max(10,bounds.height-12)}});
  };
  await background();
  await expect(menu.getByRole("menuitem",{name:"Upload Files",exact:true})).toBeDisabled();
  await expect(menu.getByRole("menuitem",{name:"Paste",exact:true})).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(upload).toBeDisabled();
  await expect(content).not.toHaveAttribute("data-windows-os-drop-directory",/.+/);
  await expect(disk).toHaveAttribute("data-windows-os-drop-directory","/EXTERNAL/computer/drive0");
  await nav.getByRole("button",{name:"Documents",exact:true}).click();
  await expect(upload).toBeEnabled();
  await background();
  const chooserPromise=page.waitForEvent("filechooser");
  await menu.getByRole("menuitem",{name:"Upload Files",exact:true}).click();
  const chooser=await chooserPromise;
  await chooser.setFiles({name:"vista-write-target.txt",mimeType:"text/plain",buffer:Buffer.from("safe")});
  const file=win.locator('[data-test-explorer-item="vista-write-target.txt"]');
  await expect(file).toBeVisible();
  await file.click();
  const organize=toolbar.getByRole("button",{name:"Organize",exact:true});
  const organizeMenu=toolbar.getByRole("menu",{name:"Organize",exact:true});
  await organize.click();
  await expect(organizeMenu.getByRole("menuitem",{name:"Cut",exact:true})).toBeEnabled();
  await organizeMenu.getByRole("menuitem",{name:"Cut",exact:true}).click();
  await expect(organizeMenu).toHaveCount(0);
  await expect(file).toBeVisible(); // Cut prepares the clipboard, not a deletion.
  await organize.click();
  await expect(organizeMenu.getByRole("menuitem",{name:"Paste",exact:true})).toBeEnabled();
  await organizeMenu.getByRole("menuitem",{name:"Copy",exact:true}).click();
  await expect(organizeMenu).toHaveCount(0);
  await toolbar.getByRole("button",{name:"New folder",exact:true}).click();
  const create=win.getByRole("dialog",{name:"New folder"});
  await create.getByRole("textbox",{name:"New folder name"}).fill("VistaPasteTarget");
  await create.getByRole("button",{name:"OK",exact:true}).click();
  await win.locator('[data-test-explorer-item="VistaPasteTarget"]').dblclick();
  await background();
  await expect(menu.getByRole("menuitem",{name:"Paste",exact:true})).toBeEnabled();
  await menu.getByRole("menuitem",{name:"Paste",exact:true}).click();
  await expect(file).toBeVisible();
  await nav.getByRole("button",{name:"Computer",exact:true}).click();
  await content.focus();
  await page.keyboard.press("Control+v");
  await expect(file).toHaveCount(0);
  await background();
  await expect(menu.getByRole("menuitem",{name:"Paste",exact:true})).toBeDisabled();
  await expect(menu.locator("[data-test-explorer-context-new]")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await nav.getByRole("button",{name:"Documents",exact:true}).click();
  const search=win.getByRole("searchbox",{name:"Search files"});
  await search.fill("vista-write-target");
  await expect(win.getByRole("navigation",{name:"Folder path"})).toContainText("Search Results");
  await expect(toolbar.getByRole("button",{name:"New folder",exact:true})).toHaveCount(0);
  await expect(upload).toBeDisabled();
  await content.focus();
  await page.keyboard.press("Control+v");
  await background();
  await expect(menu).toHaveCount(0);
  await expect(file.first()).toBeVisible();
  await search.fill("");
  await expect(toolbar.getByRole("button",{name:"New folder",exact:true})).toBeVisible();
  await expect(upload).toBeEnabled();
  await expect(content).toHaveAttribute("data-windows-os-drop-directory","/EXTERNAL/computer/drive0/Users/Guest/Documents");
});


test("Vista Sort by cascade orders real files and retains sort radio state",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await win.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  await win.locator('input[aria-label="Upload files"]').setInputFiles([
    {name:"VistaSort-a.txt",mimeType:"text/plain",buffer:Buffer.from("longest")},
    {name:"VistaSort-b.txt",mimeType:"text/plain",buffer:Buffer.from("x")},
    {name:"VistaSort-c.txt",mimeType:"text/plain",buffer:Buffer.from("mid")}
  ]);
  const entries=win.locator('[data-test-explorer-item^="VistaSort-"]');
  await expect(entries).toHaveCount(3);
  const content=win.locator(".explorer-content");
  const submenu=win.getByRole("menu",{name:"Sort by",exact:true});
  const openSort=async()=>{
    await content.click({button:"right",position:{x:Math.max(10,(await content.boundingBox())!.width-12),y:Math.max(10,(await content.boundingBox())!.height-12)}});
    await win.locator('[data-test-explorer-context-sort]').click();
    await expect(submenu).toBeVisible();
    await expect(submenu.getByRole("menuitemradio")).toHaveCount(6);
  };
  const order=async()=>entries.evaluateAll(rows=>rows.map(row=>row.getAttribute("data-test-explorer-item")));
  await content.click({button:"right",position:{x:Math.max(10,(await content.boundingBox())!.width-12),y:Math.max(10,(await content.boundingBox())!.height-12)}});
  await win.locator("[data-test-explorer-context-new]").click();
  const newMenu=win.getByRole("menu",{name:"New",exact:true});
  await expect(newMenu).toBeVisible();
  await expect(newMenu).toHaveCSS("min-width","180px");
  await expect(newMenu.getByRole("menuitem")).toHaveText(["Folder","Rich Text Document","Text Document"]);
  for(const [kind,path] of [["folder","folder-s.4debcf84.webp"],["richtext","wordpad.580596f1.webp"],["text","text-s.3a41b2f4.webp"]]){
    const img=newMenu.locator('[data-test-explorer-context-new-kind="'+kind+'"] img');
    await expect(img).toHaveAttribute("src","/assets/images/"+path);
    await expect(img).toHaveCSS("width","16px");
    await expect(img).toHaveCSS("height","16px");
    await expect(img).toHaveCSS("left","6px");
    await expect.poll(()=>img.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
  await page.keyboard.press("Escape");
  await expect(newMenu).toHaveCount(0);
  await openSort();
  const root=win.getByRole("menu",{name:"Folder actions",exact:true});
  await expect(root.locator(":scope > .explorer-context-separator").first()).toHaveCSS("height","1px");
  await expect(root.locator(":scope > .explorer-context-separator").first()).toHaveCSS("margin-top","4px");
  for(const popup of [root,submenu]){
    await expect(popup).toHaveCSS("min-width","180px");
    await expect(popup).toHaveCSS("background-color","rgb(241, 241, 241)");
    await expect(popup).toHaveCSS("border-top-color","rgb(151, 151, 151)");
    await expect(popup).toHaveCSS("padding-top","2px");
    const gutter=await popup.evaluate(el=>{
      const style=getComputedStyle(el,"::before");
      return {width:style.width,offset:style.insetInlineStart};
    });
    expect(gutter).toEqual({width:"2px",offset:"30px"});
  }
  await expect(root.locator('[data-test-explorer-context-sort]')).toHaveCSS("padding-left","32px");
  await expect(submenu).toHaveCSS("width","180px");
  await expect(submenu.getByRole("menuitemradio").first()).toHaveCSS("white-space","nowrap");
  await expect(submenu.getByRole("separator")).toHaveCSS("height","1px");
  await expect(submenu.getByRole("separator")).toHaveCSS("margin-top","4px");
  const selectedRadio=submenu.locator('[data-test-explorer-sort-key="name"]');
  await expect(selectedRadio).toHaveAttribute("aria-checked","true");
  await expect(selectedRadio).toHaveText("Name");
  const radioPaint=await selectedRadio.evaluate(el=>{
    const badge=getComputedStyle(el,"::before"),dot=getComputedStyle(el,"::after");
    return {badgeWidth:badge.width,badgeHeight:badge.height,dotWidth:dot.width,
      dotColor:dot.borderTopColor,dotOffset:dot.insetInlineStart,dotPaint:dot.backgroundImage};
  });
  expect(radioPaint).toMatchObject({badgeWidth:"22px",badgeHeight:"22px",dotWidth:"6px",dotColor:"rgb(26, 20, 144)",dotOffset:"8px"});
  expect(radioPaint.dotPaint).toContain("radial-gradient");
  expect(await submenu.locator('[data-test-explorer-sort-key="size"]').evaluate(el=>getComputedStyle(el,"::after").content)).toBe("none");
  const arrowPaint=()=>root.locator('[data-test-explorer-context-sort]').evaluate(el=>{
    const style=getComputedStyle(el,"::after");
    return {left:style.borderLeftColor,right:style.borderRightColor,offset:style.insetInlineEnd};
  });
  await expect(root.locator('[data-test-explorer-context-sort]')).toHaveText("Sort by");
  expect(await arrowPaint()).toEqual({left:"rgb(0, 0, 0)",right:"rgba(0, 0, 0, 0)",offset:"2px"});
  await page.locator("html").evaluate(el=>el.setAttribute("dir","rtl"));
  await expect.poll(arrowPaint).toEqual({left:"rgba(0, 0, 0, 0)",right:"rgb(0, 0, 0)",offset:"2px"});
  await page.locator("html").evaluate(el=>el.removeAttribute("dir"));
  await expect.poll(arrowPaint).toEqual({left:"rgb(0, 0, 0)",right:"rgba(0, 0, 0, 0)",offset:"2px"});
  await submenu.locator('[data-test-explorer-sort-key="size"]').click();
  expect(await order()).toEqual(["VistaSort-b.txt","VistaSort-c.txt","VistaSort-a.txt"]);
  await openSort();
  await expect(submenu.locator('[data-test-explorer-sort-key="size"]')).toHaveAttribute("aria-checked","true");
  await submenu.locator('[data-test-explorer-sort-key="size"]').click();
  expect(await order()).toEqual(["VistaSort-a.txt","VistaSort-c.txt","VistaSort-b.txt"]);
  await openSort();
  await submenu.locator('[data-test-explorer-sort-key="name"]').click();
  expect(await order()).toEqual(["VistaSort-a.txt","VistaSort-b.txt","VistaSort-c.txt"]);
  await openSort();
  await submenu.locator('[data-test-explorer-sort-direction="desc"]').click();
  expect(await order()).toEqual(["VistaSort-c.txt","VistaSort-b.txt","VistaSort-a.txt"]);
  await win.getByRole("button",{name:"Reload current folder",exact:true}).click();
  await expect(entries).toHaveCount(3);
  expect(await order()).toEqual(["VistaSort-c.txt","VistaSort-b.txt","VistaSort-a.txt"]);
});


test("Vista range selection follows displayed sorted order and resets on background click",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  const nav=win.locator(".explorer-navigation");
  await nav.getByRole("button",{name:"Documents",exact:true}).click();
  await win.locator('input[aria-label="Upload files"]').setInputFiles(
    ["a","b","c","d"].map(name=>({name:"VistaRange-"+name+".txt",mimeType:"text/plain",buffer:Buffer.from(name)}))
  );
  const rows=win.locator('[data-test-explorer-item^="VistaRange-"]');
  await expect(rows).toHaveCount(4);
  const content=win.locator(".explorer-content");
  await content.click({button:"right",position:{x:Math.max(10,(await content.boundingBox())!.width-12),y:Math.max(10,(await content.boundingBox())!.height-12)}});
  await win.locator('[data-test-explorer-context-sort]').click();
  await win.locator('[data-test-explorer-sort-direction="desc"]').click();
  const row=(name:string)=>win.locator('[data-test-explorer-item="VistaRange-'+name+'.txt"]');
  const selected=()=>win.locator('[data-test-explorer-item^="VistaRange-"].is-selected');
  await row("d").click();
  await row("b").click({modifiers:["Shift"]});
  await expect(selected()).toHaveCount(3);
  await expect(row("c")).toHaveClass(/is-selected/);
  await row("c").click({modifiers:["Shift"]});
  await expect(selected()).toHaveCount(2);
  await row("a").click({modifiers:["Control"]});
  await expect(selected()).toHaveCount(3);
  await row("b").click({modifiers:["Control","Shift"]});
  await expect(selected()).toHaveCount(4);
  await content.dispatchEvent("click",{ctrlKey:true});
  await expect(selected()).toHaveCount(4);
  await content.dispatchEvent("click");
  await expect(selected()).toHaveCount(0);
  await row("c").click({modifiers:["Shift"]});
  await expect(selected()).toHaveCount(1);
  await nav.getByRole("button",{name:"Computer",exact:true}).click();
  await nav.getByRole("button",{name:"Documents",exact:true}).click();
  await row("b").click({modifiers:["Shift"]});
  await expect(selected()).toHaveCount(1);
});


test("Vista source rubber band selects files from a blank pane and preserves additive base",async({page},info)=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await win.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  await win.locator('input[aria-label="Upload files"]').setInputFiles([
    {name:"VistaBand-a.txt",mimeType:"text/plain",buffer:Buffer.from("a")},
    {name:"VistaBand-b.txt",mimeType:"text/plain",buffer:Buffer.from("b")}
  ]);
  const rows=win.locator('[data-test-explorer-item^="VistaBand-"]');
  await expect(rows).toHaveCount(2);
  await win.locator(".explorer-command").getByRole("button",{name:"View",exact:true}).click();
  await win.getByRole("menuitemradio",{name:"Details",exact:true}).click();
  const content=win.locator(".explorer-content");
  await expect(content).toHaveCSS("touch-action","none");
  const horizontal=content.locator("..").locator('[data-test-scrollbar="horizontal"]');
  await expect(horizontal).toBeVisible();
  const coarse=await page.evaluate(()=>matchMedia("(pointer:coarse)").matches&&!document.documentElement.classList.contains("has-touchpad"));
  await expect(horizontal).toHaveCSS("height",coarse?"22px":"18px");
  await expect(content).toHaveCSS("scrollbar-width","none");
  const thumb=horizontal.getByRole("scrollbar",{name:"Horizontal scroll"});
  await page.mouse.move(2,2);
  await expect(thumb).toHaveCSS("border-top-color","rgb(142, 143, 143)");
  await expect(thumb).toHaveCSS("border-top-left-radius","2px");
  expect(await thumb.evaluate(el=>getComputedStyle(el).backgroundImage)).toContain("data:image/webp;base64,");
  await horizontal.getByRole("button",{name:"Scroll right"}).click();
  await expect.poll(()=>content.evaluate(el=>el.scrollLeft)).toBe(20);
  await thumb.focus();
  await page.keyboard.press("End");
  await expect.poll(()=>content.evaluate(el=>el.scrollWidth-el.clientWidth-el.scrollLeft)).toBe(0);
  await page.keyboard.press("Home");
  await expect.poll(()=>content.evaluate(el=>el.scrollLeft)).toBe(0);
  await thumb.click({button:"right"});
  const scrollMenu=page.getByRole("menu",{name:"Scrollbar actions"});
  await expect(scrollMenu).toBeVisible();
  await expect(scrollMenu.getByRole("menuitem")).toHaveText(["Scroll here","Left edge","Right edge","Page left","Page right","Scroll left","Scroll right"]);
  await expect(scrollMenu.getByRole("separator")).toHaveCount(3);
  await expect(scrollMenu).toHaveCSS("width","180px");
  await expect(scrollMenu.getByRole("menuitem").first()).toHaveCSS("padding-top","4px");
  await expect(scrollMenu.getByRole("separator").first()).toHaveCSS("height","1px");
  await expect(scrollMenu.getByRole("separator").first()).toHaveCSS("margin-top","4px");
  const gutter=await scrollMenu.evaluate(el=>{
    const style=getComputedStyle(el,"::before");
    return {width:style.width,offset:style.insetInlineStart,shadow:style.boxShadow};
  });
  expect(gutter.width).toBe("2px");
  expect(gutter.offset).toBe("30px");
  expect(gutter.shadow).not.toBe("none");
  await scrollMenu.getByRole("menuitem",{name:"Right edge"}).click();
  await expect(scrollMenu).toHaveCount(0);
  await expect.poll(()=>content.evaluate(el=>el.scrollWidth-el.clientWidth-el.scrollLeft)).toBe(0);
  await thumb.click({button:"right"});
  await scrollMenu.getByRole("menuitem",{name:"Left edge"}).click();
  await expect.poll(()=>content.evaluate(el=>el.scrollLeft)).toBe(0);
  await thumb.click({button:"right"});
  await page.keyboard.press("Escape");
  await expect(scrollMenu).toHaveCount(0);
  await expect(thumb).toBeFocused();
  const box=(await content.boundingBox())!;
  const first=(await rows.first().boundingBox())!;
  const last=(await rows.last().boundingBox())!;
  const band=win.locator("[data-test-explorer-band]");
  const x=box.x+box.width-35;
  const y=box.y+box.height-35;
  const endX=box.x+35;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x,y-2);
  await expect(band).toHaveCount(0);
  await page.mouse.move(endX,Math.min(first.y,last.y)+5,{steps:8});
  await expect(band).toBeVisible();
  await expect(band).toHaveCSS("border-top-color","rgb(51, 153, 255)");
  await expect(rows.first()).toHaveClass(/is-selected/);
  await expect(rows.last()).toHaveClass(/is-selected/);
  await page.mouse.up();
  await expect(band).toHaveCount(0);
  await expect(rows.first()).toHaveClass(/is-selected/);
  await rows.first().click();
  await page.keyboard.down("Control");
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(endX,last.y+5,{steps:8});
  await page.mouse.up();
  await page.keyboard.up("Control");
  await expect(rows.first()).toHaveClass(/is-selected/);
  await expect(rows.last()).toHaveClass(/is-selected/);
  if(info.project.name==="chromium-mobile"){
    await page.mouse.click(x,y);
    await expect(win.locator(".explorer-item.is-selected")).toHaveCount(0);
    const client=await page.context().newCDPSession(page);
    try{
      await client.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
      await client.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x-12,y:y-12}]});
      await client.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:endX,y:Math.min(first.y,last.y)+5}]});
      await expect(band).toBeVisible();
      await expect(rows.first()).toHaveClass(/is-selected/);
      await expect(rows.last()).toHaveClass(/is-selected/);
      await client.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
      await expect(band).toHaveCount(0);
      await expect(rows.first()).toHaveClass(/is-selected/);
      await expect(rows.last()).toHaveClass(/is-selected/);
    }finally{
      await client.send("Input.dispatchTouchEvent",{type:"touchCancel",touchPoints:[]}).catch(()=>{});
      await client.detach();
    }
  }
  // Source Details is wider than the pane. Exercise real negative RTL
  // scrollLeft and check physical rectangle placement, not just selection.
  await page.locator("html").evaluate(el=>el.setAttribute("dir","rtl"));
  const scroll=await content.evaluate(el=>{
    el.scrollLeft=-Math.min(60,(el.scrollWidth-el.clientWidth)/2);
    return {left:el.scrollLeft,width:el.clientWidth,offset:el.clientLeft};
  });
  expect(scroll.left).toBeLessThan(0);
  const rtlBox=(await content.boundingBox())!;
  const rtlFirst=(await rows.first().boundingBox())!;
  const rtlStart={x:rtlBox.x+scroll.offset+scroll.width*0.75,y:rtlBox.y+rtlBox.height-35};
  const rtlEnd={x:rtlBox.x+scroll.offset+scroll.width*0.25,y:rtlFirst.y+5};
  await page.mouse.click(rtlStart.x,rtlStart.y);
  await page.mouse.move(rtlStart.x,rtlStart.y);
  await page.mouse.down();
  await page.mouse.move(rtlEnd.x,rtlEnd.y,{steps:8});
  await expect(band).toBeVisible();
  await expect(rows.first()).toHaveClass(/is-selected/);
  await expect(rows.last()).toHaveClass(/is-selected/);
  const rtlBand=(await band.boundingBox())!;
  expect(Math.abs(rtlBand.x-rtlEnd.x)).toBeLessThanOrEqual(2);
  expect(Math.abs(rtlBand.x+rtlBand.width-rtlStart.x)).toBeLessThanOrEqual(2);
  await page.mouse.up();
  await expect(band).toHaveCount(0);
  await page.locator("html").evaluate(el=>el.removeAttribute("dir"));
  await win.locator(".explorer-navigation").getByRole("button",{name:"Computer",exact:true}).click();
  await expect(content).not.toHaveAttribute("data-source-band-enabled","");
});


test("Vista source touch selection keeps disabled checkboxes hidden and overview single-select",async({page},info)=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  const disk=win.locator('[data-test-vista-mounted-disk="/EXTERNAL/computer/drive0"]');
  await expect(disk).toBeVisible();
  await disk.click();
  await expect(disk).toHaveClass(/is-selected/);
  await expect(win.locator("[data-test-item-checkbox]")).toHaveCount(0);
  await win.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  await win.locator('input[aria-label="Upload files"]').setInputFiles([
    {name:"VistaTouch-a.txt",mimeType:"text/plain",buffer:Buffer.from("a")},
    {name:"VistaTouch-b.txt",mimeType:"text/plain",buffer:Buffer.from("b")}
  ]);
  const a=win.locator('[data-test-explorer-item="VistaTouch-a.txt"]');
  const b=win.locator('[data-test-explorer-item="VistaTouch-b.txt"]');
  await expect(a).toBeVisible();
  await expect(b).toBeVisible();
  if(info.project.name==="chromium-mobile"){
    await a.tap();
    await expect(a).toHaveClass(/is-selected/);
    await b.tap();
  }else{
    await a.click();
    await expect(a).toHaveClass(/is-selected/);
    await b.click();
  }
  await expect(b).toHaveClass(/is-selected/);
  await expect(a).not.toHaveClass(/is-selected/);
  await expect(win.locator("[data-test-item-checkbox]")).toHaveCount(0);
  await expect(win.locator("[data-test-explorer-band]")).toHaveCount(0);
  if(info.project.name==="chromium-mobile"){
    const client=await page.context().newCDPSession(page);
    const hold=async(x:number,y:number)=>{
      await client.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
      await page.waitForTimeout(650);
      await client.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    };
    try{
      const item=(await a.boundingBox())!;
      await hold(item.x+item.width/2,item.y+item.height/2);
      const itemMenu=win.getByRole("menu",{name:"File actions",exact:true});
      await expect(itemMenu).toBeVisible();
      await expect(a).toHaveClass(/is-selected/);
      await expect(b).not.toHaveClass(/is-selected/);
      await page.keyboard.press("Escape");
      await expect(itemMenu).toHaveCount(0);
      const box=(await win.locator(".explorer-content").boundingBox())!;
      await hold(box.x+box.width-40,box.y+box.height-40);
      const bg=win.locator('[data-test-explorer-context="background"]');
      await expect(bg).toBeVisible();
      await expect(a).not.toHaveClass(/is-selected/);
      await page.keyboard.press("Escape");
      await expect(bg).toHaveCount(0);
      const x=box.x+box.width-40,y=box.y+box.height-40;
      // More than the original 10px tolerance cancels a hold even if
      // the finger remains down for longer than the 600ms threshold.
      await client.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
      await client.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x-24,y}]});
      await page.waitForTimeout(650);
      await client.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
      await expect(bg).toHaveCount(0);
      await expect(itemMenu).toHaveCount(0);
      await expect(win.locator("[data-test-explorer-band]")).toHaveCount(0);
      // A cancelled short gesture must not leave its timer armed.
      await client.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
      await client.send("Input.dispatchTouchEvent",{type:"touchCancel",touchPoints:[]});
      await page.waitForTimeout(650);
      await expect(bg).toHaveCount(0);
      await expect(itemMenu).toHaveCount(0);
      await b.tap();
      await expect(b).toHaveClass(/is-selected/);
    }finally{
      await client.send("Input.dispatchTouchEvent",{type:"touchCancel",touchPoints:[]}).catch(()=>{});
      await client.detach();
    }
  }
});


test("Vista Bin batch restore continues after a collision and permanent deletion confirms",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const computer=page.locator('[data-test-window="computer"]');
  const desktopBin=page.locator('[data-test-desktop-icon="bin"] .desktop__icon-icon');
  const emptyArt="/assets/images/bin.7193a1d7.webp",fullArt="/assets/images/bin-full.02b99cab.webp";
  await expect(desktopBin).toHaveAttribute("src",emptyArt);
  await computer.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  const upload=computer.locator('input[aria-label="Upload files"]');
  const file=(name:string,body:string)=>({name,mimeType:"text/plain",buffer:Buffer.from(body)});
  const nameA="VistaBin-a.txt",nameB="VistaBin-b.txt",nameC="VistaBin-empty-probe.txt";
  await upload.setInputFiles([file(nameA,"original a"),file(nameB,"original b"),file(nameC,"empty probe")]);
  const row=(name:string)=>computer.locator('[data-test-explorer-item="'+name+'"]');
  await expect(row(nameA)).toBeVisible();
  await expect(row(nameB)).toBeVisible();
  await row(nameA).click();
  await row(nameB).click({modifiers:["Control"]});
  await row(nameC).click({modifiers:["Control"]});
  await expect(computer.locator(".explorer-item.is-selected")).toHaveCount(3);
  await computer.getByRole("button",{name:"Organize",exact:true}).click();
  await computer.getByRole("menu",{name:"Organize",exact:true}).getByRole("menuitem",{name:"Delete",exact:true}).click();
  await computer.getByRole("alertdialog",{name:"Confirm file operation"}).getByRole("button",{name:"Yes",exact:true}).click();
  await expect(row(nameA)).toHaveCount(0);
  await expect(row(nameB)).toHaveCount(0);
  await expect(row(nameC)).toHaveCount(0);
  await expect(desktopBin).toHaveAttribute("src",fullArt);
  await expect.poll(()=>desktopBin.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await upload.setInputFiles(file(nameA,"replacement a"));
  await expect(row(nameA)).toBeVisible();

  await page.locator('[data-test-desktop-icon="bin"]').dblclick();
  const bin=page.locator('[data-test-window="bin"]');
  const recycled=(name:string)=>bin.locator('[data-test-explorer-item="'+name+'"]');
  await expect(recycled(nameA)).toBeVisible();
  await expect(recycled(nameB)).toBeVisible();
  await expect(recycled(nameC)).toBeVisible();
  const navBin=bin.locator(".explorer-navigation__home img").first();
  const addressBin=bin.locator(".explorer-address__source-icon");
  const captionBin=bin.locator(".windows-window__titlebar > img");
  const taskbarBin=page.locator('[data-test-taskbar-running-group="bin"] img, [data-test-taskbar-pin="bin"] img');
  await expect(captionBin).toHaveAttribute("src",fullArt);
  await expect(taskbarBin).toHaveAttribute("src",fullArt);
  await expect(navBin).toHaveAttribute("src",fullArt);
  await expect(addressBin).toHaveAttribute("src",fullArt);
  const binSearch=bin.getByRole("searchbox",{name:"Search files"});
  await binSearch.fill("no-matching-Bin-icon-fixture");
  await expect(bin.getByRole("status").filter({hasText:/^0 found/})).toBeVisible();
  await expect(navBin).toHaveAttribute("src",fullArt);
  await expect(desktopBin).toHaveAttribute("src",fullArt);
  await binSearch.fill("");
  await expect(recycled(nameC)).toBeVisible();
  await expect(addressBin).toHaveAttribute("src",fullArt);
  await bin.locator(".explorer-command").getByRole("button",{name:"View",exact:true}).click();
  await bin.getByRole("menuitemradio",{name:"Details",exact:true}).click();
  await expect(bin.locator("[data-test-listview-columnheader] button")).toHaveText(["Name","Date modified","Type","Size"]);
  await expect(recycled(nameA).locator(".listview__item-extra")).toHaveCount(3);
  await expect(recycled(nameA).locator(".listview__item-extra").nth(1)).toHaveText("TXT File");
  await expect(recycled(nameA)).toHaveAttribute("aria-label",nameA);
  await recycled(nameA).click();
  await recycled(nameB).click({modifiers:["Control"]});
  await expect(bin.locator(".explorer-item.is-selected")).toHaveCount(2);
  await recycled(nameA).click({button:"right"});
  await expect(bin.locator(".explorer-item.is-selected")).toHaveCount(2);
  const binMenu=bin.locator('[data-test-explorer-context="item"]');
  await expect(binMenu.locator(":scope > .explorer-context-separator")).toHaveCount(2);
  await expect(binMenu.getByRole("menuitem")).toHaveText(["Restore","Delete","Properties"]);
  await binMenu.getByRole("menuitem",{name:"Restore",exact:true}).click();
  await expect(recycled(nameB)).toHaveCount(0);
  await expect(desktopBin).toHaveAttribute("src",fullArt);
  await expect(navBin).toHaveAttribute("src",fullArt);
  await expect(recycled(nameA)).toBeVisible();
  await expect(bin.locator(".explorer-error")).toBeVisible();
  await expect(row(nameB)).toHaveCount(1);
  await expect(row(nameA)).toHaveCount(1);

  await recycled(nameA).click({button:"right"});
  await bin.locator('[data-test-explorer-context="item"]').getByRole("menuitem",{name:"Delete",exact:true}).click();
  const confirmation=bin.getByRole("alertdialog",{name:"Confirm Delete"});
  await expect(confirmation).toContainText("Are you sure you want to permanently delete VistaBin-a.txt from the computer?");
  await confirmation.getByRole("button",{name:"No",exact:true}).click();
  await expect(recycled(nameA)).toBeVisible();
  await recycled(nameA).click();
  await bin.getByRole("button",{name:"Organize",exact:true}).click();
  await bin.getByRole("menu",{name:"Organize",exact:true}).getByRole("menuitem",{name:"Delete",exact:true}).click();
  await confirmation.getByRole("button",{name:"Yes",exact:true}).click();
  await expect(recycled(nameA)).toHaveCount(0);
  await expect(recycled(nameC)).toBeVisible();
  const content=bin.locator(".explorer-content");
  const background=async()=>{
    const bounds=(await content.boundingBox())!;
    await content.click({button:"right",position:{x:Math.max(10,bounds.width-12),y:Math.max(10,bounds.height-12)}});
  };
  const emptyAction=bin.locator('[data-test-explorer-context="background"]').getByRole("menuitem",{name:"Empty Recycle Bin",exact:true});
  await background();
  await expect(emptyAction).toBeEnabled();
  const emptyIcon=emptyAction.locator("img");
  await expect(emptyIcon).toHaveAttribute("src","/assets/images/bin.7193a1d7.webp");
  await expect(emptyIcon).toHaveCSS("width","16px");
  await expect.poll(()=>emptyIcon.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await emptyAction.click();
  const emptyConfirm=bin.getByRole("alertdialog",{name:"Confirm file operation"});
  await expect(emptyConfirm).toContainText("Permanently delete every item in the Recycle Bin?");
  await emptyConfirm.getByRole("button",{name:"No",exact:true}).click();
  await expect(recycled(nameC)).toBeVisible();
  await background();
  await emptyAction.click();
  await emptyConfirm.getByRole("button",{name:"Yes",exact:true}).click();
  await expect(recycled(nameC)).toHaveCount(0);
  await expect(desktopBin).toHaveAttribute("src",emptyArt);
  await expect(navBin).toHaveAttribute("src",emptyArt);
  await expect(addressBin).toHaveAttribute("src",emptyArt);
  await expect(captionBin).toHaveAttribute("src",emptyArt);
  await expect(taskbarBin).toHaveAttribute("src",emptyArt);
  const empty=bin.locator("[data-test-computer-empty]");
  await expect(empty).toHaveText("This folder is empty");
  await expect(empty).toHaveCSS("opacity","0.6");
  await expect(empty).toHaveCSS("padding-top","12px");
  await expect(bin.locator("[data-test-listview-columnheader]")).toHaveCount(0);
  await background();
  await expect(emptyAction).toBeDisabled();
  await expect(emptyAction).toHaveCSS("color","rgb(109, 109, 109)");
  await expect(emptyAction).toHaveCSS("opacity","1");
  await expect(bin.locator('[data-test-explorer-context="background"]')).toHaveCSS("background-color","rgb(241, 241, 241)");
  await page.keyboard.press("Escape");
  await bin.locator('[data-source-window-control="close"]').click();
  await row(nameA).dblclick();
  await expect(page.locator('[data-test-window="notepad"] .cm-content')).toContainText("replacement a");
});


test("Vista Search again broadens the same query to Guest and mounted Computer scopes",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  const nav=win.locator(".explorer-navigation");
  const upload=win.locator('input[aria-label="Upload files"]');
  const file=(name:string)=>({name,mimeType:"text/plain",buffer:Buffer.from(name)});
  await nav.getByRole("button",{name:"Downloads",exact:true}).click();
  await upload.setInputFiles(file("VistaBroader-remote.txt"));
  await expect(win.locator('[data-test-explorer-item="VistaBroader-remote.txt"]')).toBeVisible();
  await nav.getByRole("button",{name:"Documents",exact:true}).click();
  await upload.setInputFiles(file("VistaBroader-local.txt"));
  const local=win.locator('[data-test-explorer-item="VistaBroader-local.txt"]');
  const remote=win.locator('[data-test-explorer-item="VistaBroader-remote.txt"]');
  await expect(local).toBeVisible();
  const search=win.getByRole("searchbox",{name:"Search files"});
  const crumbs=win.getByRole("navigation",{name:"Folder path"});
  await search.fill("VistaBroader");
  const panel=win.locator('.computer__search-again');
  await expect(panel).toBeVisible();
  await expect(local).toBeVisible();
  await expect(remote).toHaveCount(0);
  await expect(panel).toContainText("Search again in:");
  const user=panel.locator('[data-test-search-again="user"]');
  await expect(user).toHaveCSS("color","rgb(0, 102, 204)");
  await user.click();
  await expect(remote).toBeVisible();
  await expect(local).toBeVisible();
  await expect(search).toHaveValue("VistaBroader");
  await expect(crumbs).toContainText("Search Results in Guest");
  await panel.locator('[data-test-search-again="computer"]').click();
  await expect(crumbs).toContainText("Search Results in Computer");
  await expect(remote).toBeVisible();
  await expect(local).toBeVisible();
  const back=win.getByRole("button",{name:"Back",exact:true});
  const forward=win.getByRole("button",{name:"Forward",exact:true});
  await back.click();
  await expect(crumbs).toContainText("Search Results in Guest");
  await expect(panel).toBeVisible();
  await expect(remote).toBeVisible();
  await back.click();
  await expect(crumbs).toContainText("Search Results in Documents");
  await expect(panel).toBeVisible();
  await expect(remote).toHaveCount(0);
  await expect(local).toBeVisible();
  await back.click();
  await expect(search).toHaveValue("");
  await expect(panel).toHaveCount(0);
  await expect(crumbs.getByRole("button",{name:"Documents",exact:true})).toBeVisible();
  await forward.click();
  await expect(panel).toBeVisible();
  await expect(search).toHaveValue("VistaBroader");
  await expect(remote).toHaveCount(0);
  await forward.click();
  await expect(crumbs).toContainText("Search Results in Guest");
  await expect(panel).toBeVisible();
  await forward.click();
  await expect(crumbs).toContainText("Search Results in Computer");
  await expect(panel).toBeVisible();
  await expect(remote).toBeVisible();
  await search.fill("");
  await expect(panel).toHaveCount(0);
  await expect(search).toHaveValue("");
  await expect(crumbs.getByRole("button",{name:"Computer",exact:true})).toBeVisible();
  await expect(win.locator('[data-test-vista-mounted-disk="/EXTERNAL/computer/drive0"]')).toBeVisible();
  await search.fill("VistaDoesNotExist999");
  await expect(panel).toBeVisible();
  await expect(win.getByRole("status").filter({hasText:"0 found"})).toBeVisible();
});


test("Vista directly launched classic Find restores its query through folder history",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const original=page.locator('[data-test-window="computer"]').first();
  await original.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  await original.locator('input[aria-label="Upload files"]').setInputFiles({
    name:"VistaDirectFind.txt",mimeType:"text/plain",buffer:Buffer.from("direct find")
  });
  await expect(original.locator('[data-test-explorer-item="VistaDirectFind.txt"]')).toBeVisible();
  await original.getByRole("button",{name:"Search options",exact:true}).click();
  await original.getByRole("button",{name:"Advanced Find"}).click();
  const find=page.locator('[data-test-window="find"]');
  await find.getByRole("textbox",{name:"Named"}).fill("VistaDirectFind.txt");
  await find.getByRole("button",{name:"Find Now"}).click();
  await expect(page.locator('[data-test-window="computer"]')).toHaveCount(2);
  const results=page.locator('[data-test-window="computer"]').last();
  const row=results.locator('[data-test-explorer-item="VistaDirectFind.txt"]');
  const crumbs=results.getByRole("navigation",{name:"Folder path"});
  const back=results.getByRole("button",{name:"Back",exact:true});
  const forward=results.getByRole("button",{name:"Forward",exact:true});
  await expect(row).toBeVisible();
  await expect(crumbs).toContainText("Search Results");
  await expect(back).toBeDisabled();
  await expect(results.locator(".computer__search-again")).toHaveCount(0);
  await results.locator(".explorer-navigation").getByRole("button",{name:"Downloads",exact:true}).click();
  await expect(crumbs.getByRole("button",{name:"Downloads",exact:true})).toBeVisible();
  await expect(row).toHaveCount(0);
  await back.click();
  await expect(row).toBeVisible();
  await expect(crumbs).toContainText("Search Results");
  await forward.click();
  await expect(crumbs.getByRole("button",{name:"Downloads",exact:true})).toBeVisible();
  await back.click();
  await expect(row).toBeVisible();
  await results.getByRole("button",{name:"Search options",exact:true}).click();
  await results.getByRole("button",{name:"Clear search",exact:true}).click();
  await expect(results.locator(".explorer-vista-search-options")).toBeHidden();
  await expect(results.getByRole("button",{name:"Search options",exact:true})).toBeFocused();
  await expect(results.getByRole("button",{name:"Clear search",exact:true})).toHaveCount(0);
  await expect(crumbs.locator(".explorer-address__source-static")).toHaveCount(0);
});


test("Vista ordinary folders use the original empty pane and restore Details headers when populated",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await win.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  const toolbar=win.locator(".explorer-command");
  await toolbar.getByRole("button",{name:"New folder",exact:true}).click();
  const dialog=win.getByRole("dialog",{name:"New folder"});
  await dialog.getByRole("textbox",{name:"New folder name"}).fill("VistaEmptyPane");
  await dialog.getByRole("button",{name:"OK",exact:true}).click();
  const folder=win.locator('[data-test-explorer-item="VistaEmptyPane"]');
  await expect(folder).toBeVisible();
  await folder.dblclick();
  const empty=win.locator("[data-test-computer-empty]");
  await expect(empty).toHaveText("This folder is empty");
  await expect(empty).toHaveCSS("opacity","0.6");
  await expect(empty).toHaveCSS("padding-top","12px");
  await toolbar.getByRole("button",{name:"View",exact:true}).click();
  await win.getByRole("menuitemradio",{name:"Details",exact:true}).click();
  await expect(win.locator("[data-test-listview-columnheader]")).toHaveCount(0);
  await expect(win.locator(".explorer-list")).toHaveCount(0);
  await win.locator('input[aria-label="Upload files"]').setInputFiles({
    name:"VistaPane.txt",mimeType:"text/plain",buffer:Buffer.from("content")
  });
  await expect(win.locator('[data-test-explorer-item="VistaPane.txt"]')).toBeVisible();
  await expect(empty).toHaveCount(0);
  await expect(win.locator("[data-test-listview-columnheader] button")).toHaveText(["Name","Date modified","Type","Size"]);
  const search=win.getByRole("searchbox",{name:"Search files"});
  await search.fill("VistaNoMatch123456");
  await expect(empty).toHaveText("No items match your search.");
  await expect(win.locator("[data-test-listview-columnheader]")).toHaveCount(0);
  await expect(win.locator(".computer__search-again")).toBeVisible();
  await search.fill("");
  await expect(win.locator('[data-test-explorer-item="VistaPane.txt"]')).toBeVisible();
  await expect(win.locator("[data-test-listview-columnheader]")).toBeVisible();
});


test("Vista item context gesture consumes trailing click before a fresh double tap",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await win.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  await win.getByRole("button",{name:"New folder",exact:true}).click();
  const create=win.getByRole("dialog",{name:"New folder"});
  await create.getByRole("textbox",{name:"New folder name"}).fill("VistaHeldFolder");
  await create.getByRole("button",{name:"OK",exact:true}).click();
  const row=win.locator('[data-test-explorer-item="VistaHeldFolder"]');
  await expect(row).toBeVisible();
  await row.click();
  // Reproduce the browser event ordering of a context-menu hold followed
  // by a compatibility click. This is deterministic event-level coverage,
  // not a claim that a physical touch device generated the gesture.
  await row.evaluate(node=>{
    const r=node.getBoundingClientRect();
    const init={bubbles:true,cancelable:true,clientX:r.left+r.width/2,clientY:r.top+r.height/2};
    node.dispatchEvent(new PointerEvent("pointerdown",{...init,pointerType:"touch",pointerId:1,isPrimary:true,button:0}));
    node.dispatchEvent(new MouseEvent("contextmenu",{...init,button:2}));
  });
  const menu=win.getByRole("menu",{name:"File actions",exact:true});
  await expect(menu).toBeVisible();
  await expect(menu).toHaveCSS("background-color","rgb(241, 241, 241)");
  await expect(menu.getByRole("menuitem").first()).toHaveCSS("color","rgb(0, 0, 0)");
  await expect(menu.getByRole("menuitem",{name:"Open",exact:true})).toHaveCSS("font-weight","700");
  await expect(menu.getByRole("menuitem",{name:"Send to",exact:true})).toHaveCount(1);
  await expect(menu.locator(":scope > .explorer-context-separator")).toHaveCount(4);
  await expect(menu.locator(':scope > button[role="menuitem"]')).toHaveText(["Open","Send to","Cut","Copy","Delete","Rename","Properties"]);
  await row.evaluate(node=>(node as HTMLButtonElement).click());
  await expect(menu).toBeVisible();
  await expect(row).toBeVisible();
  await expect(win.getByRole("navigation",{name:"Folder path"})).not.toContainText("VistaHeldFolder");
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await row.dblclick();
  await expect(win.getByRole("navigation",{name:"Folder path"})).toContainText("VistaHeldFolder");
});


test("Vista vertical source scrollbar follows real file overflow and gesture commands",async({page},info)=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await win.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  const content=win.locator(".explorer-content");
  const vertical=content.locator("..").locator('[data-test-scrollbar="vertical"]');
  await win.locator(".explorer-command").getByRole("button",{name:"View",exact:true}).click();
  await win.getByRole("menuitemradio",{name:"Details",exact:true}).click();
  await win.locator('input[aria-label="Upload files"]').setInputFiles(
    Array.from({length:48},(_,i)=>({
      name:"VistaScroll-"+String(i).padStart(2,"0")+".txt",
      mimeType:"text/plain",buffer:Buffer.from("scroll probe")
    }))
  );
  const rows=win.locator('[data-test-explorer-item^="VistaScroll-"]');
  await expect(rows).toHaveCount(48);
  await expect(vertical).toBeVisible();
  const thumb=vertical.getByRole("scrollbar",{name:"Vertical scroll"});
  const down=vertical.getByRole("button",{name:"Scroll down",exact:true});
  const read=()=>content.evaluate(el=>({top:el.scrollTop,range:el.scrollHeight-el.clientHeight,client:el.clientHeight}));
  const reset=async()=>{
    await thumb.focus();
    await page.keyboard.press("Home");
    await expect.poll(async()=>(await read()).top).toBe(0);
  };
  await reset();
  await expect.poll(async()=>(await read()).range).toBeGreaterThan(100);
  await down.click();
  await expect.poll(async()=>(await read()).top).toBe(20);
  const arrow=(await down.boundingBox())!;
  await page.mouse.move(arrow.x+arrow.width/2,arrow.y+arrow.height/2);
  await page.mouse.down();
  await expect.poll(async()=>(await read()).top).toBeGreaterThanOrEqual(80);
  await page.mouse.up();
  const released=(await read()).top;
  await page.waitForTimeout(250);
  expect((await read()).top).toBe(released);
  await reset();
  const track=vertical.locator(".source-scrollbar-track");
  const trackBox=(await track.boundingBox())!;
  const thumbBox=(await thumb.boundingBox())!;
  const travel=trackBox.height-thumbBox.height;
  expect(travel).toBeGreaterThan(0);
  const x=thumbBox.x+thumbBox.width/2,y=thumbBox.y+thumbBox.height/2;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x,y+travel/2,{steps:8});
  await expect(thumb).toHaveClass(/active/);
  await page.mouse.up();
  await expect(thumb).not.toHaveClass(/active/);
  await expect.poll(async()=>{
    const m=await read();
    return Math.abs(m.top/m.range-0.5);
  }).toBeLessThan(0.04);
  await reset();
  await page.mouse.click(trackBox.x+trackBox.width/2,trackBox.y+trackBox.height-2);
  await expect.poll(async()=>{const m=await read();return m.range-m.top;}).toBeLessThanOrEqual(2);
  await reset();
  await thumb.click({button:"right"});
  const menu=page.getByRole("menu",{name:"Scrollbar actions"});
  await expect(menu.getByRole("menuitem")).toHaveText(["Scroll here","Top","Bottom","Page up","Page down","Scroll up","Scroll down"]);
  await expect(menu.getByRole("separator")).toHaveCount(3);
  await menu.getByRole("menuitem",{name:"Bottom",exact:true}).click();
  await expect.poll(async()=>{const m=await read();return m.range-m.top;}).toBe(0);
  await thumb.click({button:"right"});
  await menu.getByRole("menuitem",{name:"Top",exact:true}).click();
  await expect.poll(async()=>(await read()).top).toBe(0);
  await vertical.hover();
  await page.mouse.wheel(0,80);
  await expect.poll(async()=>(await read()).top).toBeGreaterThan(0);
  if(info.project.name==="chromium-mobile"){
    await reset();
    const box=(await thumb.boundingBox())!;
    const client=await page.context().newCDPSession(page);
    const tx=box.x+box.width/2,ty=box.y+box.height/2;
    try{
      await client.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:tx,y:ty}]});
      await client.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:tx,y:ty+travel/2}]});
      await client.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
      await expect.poll(async()=>{
        const m=await read();
        return Math.abs(m.top/m.range-0.5);
      }).toBeLessThan(0.08);
      await expect(thumb).not.toHaveClass(/active/);
    }finally{
      await client.send("Input.dispatchTouchEvent",{type:"touchCancel",touchPoints:[]}).catch(()=>{});
      await client.detach();
    }
  }
  await reset();
  await rows.first().click();
  await thumb.focus();
  await page.keyboard.press("Delete");
  await expect(win.getByRole("alertdialog")).toHaveCount(0);
  await expect(rows).toHaveCount(48);
  await win.getByRole("searchbox",{name:"Search files"}).fill("VistaScroll-no-match");
  await expect(win.locator("[data-test-computer-empty]")).toHaveText("No items match your search.");
  await expect(vertical).toHaveCount(0);
  await win.getByRole("searchbox",{name:"Search files"}).fill("");
  await expect(rows).toHaveCount(48);
  await expect(vertical).toBeVisible();
});


test("Vista navigation source scrollbar is independent of folder contents and compact layout",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  const nav=win.locator(".explorer-navigation");
  const host=nav.locator("..");
  const content=win.locator(".explorer-content");
  const vertical=host.locator('[data-test-scrollbar="vertical"]');
  await expect(host).toHaveClass(/is-custom/);
  await expect(host).toHaveCSS("width","200px");
  // Constrain only the actual navigation host to reliably exercise overflow
  // even on viewports where every real location normally fits.
  await host.evaluate(el=>{el.style.height="110px";el.style.alignSelf="flex-start";});
  await expect(vertical).toBeVisible();
  await expect(nav).toHaveCSS("scrollbar-width","none");
  const thumb=vertical.getByRole("scrollbar",{name:"Vertical scroll"});
  await expect(thumb).toHaveAttribute("aria-controls",(await nav.getAttribute("id"))!);
  const before=await content.evaluate(el=>el.scrollTop);
  await thumb.focus();
  await page.keyboard.press("Home");
  await expect.poll(()=>nav.evaluate(el=>el.scrollTop)).toBe(0);
  await vertical.getByRole("button",{name:"Scroll down",exact:true}).click();
  await expect.poll(()=>nav.evaluate(el=>el.scrollTop)).toBe(20);
  await thumb.click({button:"right"});
  await page.getByRole("menu",{name:"Scrollbar actions"}).getByRole("menuitem",{name:"Bottom",exact:true}).click();
  await expect.poll(()=>nav.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBe(0);
  expect(await content.evaluate(el=>el.scrollTop)).toBe(before);
  await thumb.focus();
  await page.keyboard.press("Home");
  await expect.poll(()=>nav.evaluate(el=>el.scrollTop)).toBe(0);
  // The outer divider and scrollbar swap physical sides under RTL while
  // commands still act on the same navigation pane.
  const barOnLeft=()=>host.evaluate(el=>{
    const bar=el.querySelector('[data-test-scrollbar="vertical"]')!;
    const pane=el.querySelector(".explorer-navigation")!;
    return bar.getBoundingClientRect().left<pane.getBoundingClientRect().left;
  });
  await expect.poll(barOnLeft).toBe(false);
  await page.locator("html").evaluate(el=>el.setAttribute("dir","rtl"));
  await expect.poll(barOnLeft).toBe(true);
  await expect(host).toHaveCSS("border-left-width","1px");
  await vertical.getByRole("button",{name:"Scroll down",exact:true}).click();
  await expect.poll(()=>nav.evaluate(el=>el.scrollTop)).toBe(20);
  expect(await content.evaluate(el=>el.scrollTop)).toBe(before);
  await page.locator("html").evaluate(el=>el.removeAttribute("dir"));
  await expect.poll(barOnLeft).toBe(false);
  await host.evaluate(el=>{el.style.removeProperty("height");el.style.removeProperty("align-self");});
  await page.setViewportSize({width:390,height:844});
  await expect(host).not.toHaveClass(/is-custom/);
  await expect(vertical).toHaveCount(0);
  await expect(nav).toHaveCSS("overflow-x","auto");
  await page.setViewportSize({width:1280,height:900});
  await expect(host).toHaveClass(/is-custom/);
  await nav.getByRole("button",{name:"Documents",exact:true}).click();
  await expect(nav.getByRole("button",{name:"Documents",exact:true})).toHaveAttribute("aria-current","location");
});


test("Vista source scrollbar host releases mutually sustained cross-axis overflow",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await win.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  const content=win.locator(".explorer-content");
  const host=content.locator("..");
  const horizontal=host.locator('[data-test-scrollbar="horizontal"]');
  const vertical=host.locator('[data-test-scrollbar="vertical"]');
  const corner=host.locator(".source-scrollbar-corner");
  // Isolate grid sizing from the file-view's own wrapping and minimum sizes.
  // This controlled overflow fixture uses the real mounted Explorer host.
  await content.evaluate(el=>{
    for(const child of Array.from(el.children))if(child instanceof HTMLElement)child.style.display="none";
    el.style.position="relative";
  });
  await expect(horizontal).toHaveCount(0);
  await expect(vertical).toHaveCount(0);
  const base=await content.evaluate(el=>({width:el.clientWidth,height:el.clientHeight}));
  expect(base.width).toBeGreaterThan(100);
  expect(base.height).toBeGreaterThan(100);
  await content.evaluate((el,size)=>{
    const probe=document.createElement("div");
    probe.dataset.testScrollbarOverflowProbe="";
    Object.assign(probe.style,{position:"absolute",left:"0",top:"0",width:(size.width+100)+"px",height:(size.height-2)+"px"});
    el.append(probe);
  },base);
  await expect(horizontal).toBeVisible();
  await expect(vertical).toBeVisible();
  await expect(corner).toBeVisible();
  await expect.poll(()=>content.evaluate(el=>el.clientWidth)).toBeLessThan(base.width);
  await expect.poll(()=>content.evaluate(el=>el.clientHeight)).toBeLessThan(base.height);
  // The horizontal bar induced the vertical bar; without a full-pane probe
  // both ranges can remain positive after the fixture fits the original pane.
  await content.locator("[data-test-scrollbar-overflow-probe]").evaluate((el,width)=>{
    (el as HTMLElement).style.width=width+"px";
  },base.width-2);
  await expect(horizontal).toHaveCount(0);
  await expect(vertical).toHaveCount(0);
  await expect(corner).toHaveCount(0);
  const paneSize=()=>content.evaluate(el=>({width:el.clientWidth,height:el.clientHeight}));
  await expect.poll(paneSize).toEqual(base);

  // Exercise real caption-control resizing with the same mounted host.
  const maximize=win.locator('[data-source-window-control="maximize"]');
  const restore=win.locator('[data-source-window-control="restore"]');
  await maximize.click();
  await expect(win).toHaveClass(/is-maximized/);
  await expect.poll(async()=>(await paneSize()).width).toBeGreaterThan(base.width+4);
  await expect.poll(async()=>(await paneSize()).height).toBeGreaterThan(base.height+4);
  const expanded=await paneSize();
  await restore.click();
  await expect(win).not.toHaveClass(/is-maximized/);
  await expect.poll(paneSize).toEqual(base);
  const fixture=content.locator("[data-test-scrollbar-overflow-probe]");
  await fixture.evaluate((el,size)=>{
    Object.assign((el as HTMLElement).style,{width:size.width+"px",height:size.height+"px"});
  },{width:Math.floor((base.width+expanded.width)/2),height:Math.floor((base.height+expanded.height)/2)});
  await expect(horizontal).toBeVisible();
  await expect(vertical).toBeVisible();
  await expect(corner).toBeVisible();
  const hThumb=horizontal.getByRole("scrollbar");
  const vThumb=vertical.getByRole("scrollbar");
  await hThumb.focus();
  await page.keyboard.press("End");
  await vThumb.focus();
  await page.keyboard.press("End");
  await expect.poll(()=>content.evaluate(el=>el.scrollWidth-el.clientWidth-el.scrollLeft)).toBe(0);
  await expect.poll(()=>content.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBe(0);
  await maximize.click();
  await expect(win).toHaveClass(/is-maximized/);
  await expect(horizontal).toHaveCount(0);
  await expect(vertical).toHaveCount(0);
  await expect(corner).toHaveCount(0);
  await expect.poll(paneSize).toEqual(expanded);
  await expect.poll(()=>content.evaluate(el=>({left:el.scrollLeft,top:el.scrollTop}))).toEqual({left:0,top:0});
  await restore.click();
  await expect(win).not.toHaveClass(/is-maximized/);
  await expect(horizontal).toBeVisible();
  await expect(vertical).toBeVisible();
  await expect(corner).toBeVisible();
  await expect.poll(()=>content.evaluate(el=>({left:el.scrollLeft,top:el.scrollTop}))).toEqual({left:0,top:0});
});


test("Vista RTL scrollbar axes follow actual window edge resizing",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await win.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  const content=win.locator(".explorer-content");
  const host=content.locator("..");
  const horizontal=host.locator('[data-test-scrollbar="horizontal"]');
  const vertical=host.locator('[data-test-scrollbar="vertical"]');
  const corner=host.locator(".source-scrollbar-corner");
  await page.locator("html").evaluate(el=>el.setAttribute("dir","rtl"));
  await expect(content).toHaveCSS("direction","rtl");
  await content.evaluate(el=>{
    for(const child of Array.from(el.children))if(child instanceof HTMLElement)child.style.display="none";
    el.style.position="relative";
  });
  await expect(horizontal).toHaveCount(0);
  await expect(vertical).toHaveCount(0);
  const paneSize=()=>content.evaluate(el=>({width:el.clientWidth,height:el.clientHeight}));
  const base=await paneSize();
  const original=(await win.boundingBox())!;
  await content.evaluate((el,size)=>{
    const fixture=document.createElement("div");
    // Logical start is the physical right edge in RTL, so overflow
    // extends into the browser's negative scrollLeft coordinate range.
    Object.assign(fixture.style,{position:"absolute",insetInlineStart:"0",top:"0",
      width:(size.width+20)+"px",height:(size.height+20)+"px"});
    el.append(fixture);
  },base);
  await expect(horizontal).toBeVisible();
  await expect(vertical).toBeVisible();
  await expect(corner).toBeVisible();
  const geometry=()=>host.evaluate(el=>{
    const pane=el.querySelector(".explorer-content")!.getBoundingClientRect();
    const v=el.querySelector('[data-test-scrollbar="vertical"]')!.getBoundingClientRect();
    const h=el.querySelector('[data-test-scrollbar="horizontal"]')!.getBoundingClientRect();
    const c=el.querySelector(".source-scrollbar-corner")!.getBoundingClientRect();
    return {left:v.right<=pane.left+1,below:h.top>=pane.bottom-1,
      cornerLeft:Math.abs(c.left-v.left)<=1,cornerBelow:Math.abs(c.top-h.top)<=1};
  });
  await expect.poll(geometry).toEqual({left:true,below:true,cornerLeft:true,cornerBelow:true});
  const thumb=horizontal.getByRole("scrollbar");
  await thumb.focus();
  await page.keyboard.press("Home");
  await expect.poll(()=>content.evaluate(el=>el.scrollLeft+el.scrollWidth-el.clientWidth)).toBe(0);
  await expect(thumb).toHaveAttribute("aria-valuenow","0");
  await thumb.click({button:"right"});
  const menu=page.getByRole("menu",{name:"Scrollbar actions"});
  await expect(menu).toHaveAttribute("dir","rtl");
  const gutter=await menu.evaluate(el=>getComputedStyle(el,"::before").right);
  expect(gutter).toBe("30px");
  await menu.getByRole("menuitem",{name:"Right edge",exact:true}).click();
  await expect.poll(()=>content.evaluate(el=>el.scrollLeft)).toBe(0);
  await expect(thumb).toBeFocused();

  const resize=async(dx:number,dy:number)=>{
    const handle=(await win.locator('[data-test-window-resize="se"]').boundingBox())!;
    const x=handle.x+handle.width/2,y=handle.y+handle.height/2;
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x+dx,y+dy,{steps:8});
    await page.mouse.up();
  };
  await resize(60,60);
  await expect.poll(async()=>(await win.boundingBox())!.width).toBeGreaterThan(original.width+20);
  await expect.poll(async()=>(await win.boundingBox())!.height).toBeGreaterThan(original.height+20);
  await expect(horizontal).toHaveCount(0);
  await expect(vertical).toHaveCount(0);
  await expect(corner).toHaveCount(0);
  await expect.poll(()=>content.evaluate(el=>({left:el.scrollLeft,top:el.scrollTop}))).toEqual({left:0,top:0});
  await resize(-60,-60);
  await expect.poll(async()=>(await win.boundingBox())!.width).toBe(original.width);
  await expect.poll(async()=>(await win.boundingBox())!.height).toBe(original.height);
  await expect(horizontal).toBeVisible();
  await expect(vertical).toBeVisible();
  await expect(corner).toBeVisible();
  await expect.poll(geometry).toEqual({left:true,below:true,cornerLeft:true,cornerBelow:true});
  await thumb.focus();
  await page.keyboard.press("End");
  await expect.poll(()=>content.evaluate(el=>el.scrollLeft)).toBe(0);
});


test("Vista narrow Explorer cascades preserve command inventory and stacked traversal",async({page})=>{
  await page.setViewportSize({width:320,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  expect(await page.evaluate(()=>window.innerWidth)).toBe(320);
  for(const app of ["computer","bin"] as const){
    await page.locator('[data-test-desktop-icon="'+app+'"]').dblclick();
    const win=page.locator('[data-test-window="'+app+'"]');
    const content=win.locator(".explorer-content");
    const root=win.locator('[data-test-explorer-context="background"]');
    const child=root.locator("[data-test-explorer-background-submenu]");
    const background=async()=>{
      // A scrollbar reservation must settle before opening the real menu;
      // sample consecutive frames to catch cross-axis layout oscillation.
      await expect.poll(()=>content.evaluate(async el=>{
        const sizes:string[]=[];
        for(let frame=0;frame<8;frame++){
          await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
          const rect=el.getBoundingClientRect();
          sizes.push([rect.x,rect.y,rect.width,rect.height].join(","));
        }
        return new Set(sizes).size;
      })).toBe(1);
      const bounds=(await content.boundingBox())!;
      await content.click({button:"right",position:{x:Math.max(10,bounds.width-12),y:Math.max(10,bounds.height-12)}});
      await expect(root).toBeVisible();
    };
    const inventory=()=>root.locator(':scope > button[role="menuitem"]');
    const common=["View","Sort by","Refresh",app==="bin"?"Empty Recycle Bin":"Paste","Upload Files","Map Directory"];
    await background();
    await expect(inventory()).toHaveText([...common,"Properties"]);
    await expect(root.getByRole("menuitem",{name:"Map Directory",exact:true})).toBeDisabled();
    await expect(root.getByRole("menuitem",{name:"Properties",exact:true})).toBeDisabled();
    await expect(root.getByRole("menuitem",{name:"Upload Files",exact:true})).toBeDisabled();
    if(app==="computer"){
      await page.keyboard.press("Escape");
      await win.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
      await background();
      await expect(inventory()).toHaveText([...common,"New","Properties"]);
      await expect(root.getByRole("menuitem",{name:"Upload Files",exact:true})).toBeEnabled();
    }
    for(const [id,name] of (app==="computer"?[["sort","Sort by"],["view","View"],["new","New"]]:[["sort","Sort by"],["view","View"]])){
      const trigger=root.locator("[data-test-explorer-context-"+id+"]");
      const before=(await root.boundingBox())!;
      await trigger.click();
      await expect(child).toHaveAttribute("aria-label",name);
      await expect(child).toHaveAttribute("data-cascade","stacked");
      const bounds=await child.boundingBox();
      expect(bounds).not.toBeNull();
      expect(bounds!.x).toBeGreaterThanOrEqual(-1);
      expect(bounds!.y).toBeGreaterThanOrEqual(-1);
      expect(bounds!.x+bounds!.width).toBeLessThanOrEqual(321);
      expect(bounds!.y+bounds!.height).toBeLessThanOrEqual(901);
      expect(Math.abs((await root.boundingBox())!.height-before.height)).toBeLessThan(2);
      await root.getByRole("menuitem",{name:"Refresh",exact:true}).hover();
      await expect(child).toHaveAttribute("aria-label",name);
      await child.getByRole(id==="new"?"menuitem":"menuitemradio").first().focus();
      await page.keyboard.press("ArrowLeft");
      await expect(child).toHaveCount(0);
      await expect(trigger).toBeFocused();
    }
    await page.keyboard.press("Escape");
    await expect(root).toHaveCount(0);
    await win.getByRole("button",{name:/^Close /}).click();
  }
});


test("Vista archive commands round-trip binary Guest bytes and guard virtual destinations",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await win.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  const bytes=Buffer.from([0,255,1,0,100,254,17]);
  const original=win.locator('[data-test-explorer-item="VistaArchive.bin"]');
  const archive=win.locator('[data-test-explorer-item="VistaArchive.zip"]');
  const unsupported=win.locator('[data-test-explorer-item="VistaArchive.rar"]');
  await win.locator('input[aria-label="Upload files"]').setInputFiles([
    {name:"VistaArchive.bin",mimeType:"application/octet-stream",buffer:bytes},
    {name:"VistaArchive.rar",mimeType:"application/octet-stream",buffer:Buffer.from([1,2,3])}
  ]);
  const menu=win.locator('[data-test-explorer-context="item"]');
  await expect(original).toBeVisible();
  await original.click({button:"right"});
  await menu.locator("[data-test-explorer-item-send-to]").click();
  const send=menu.getByRole("menu",{name:"Send to",exact:true});
  await expect(send.getByRole("menuitem")).toHaveText(["Compressed (zipped) folder","Desktop (create shortcut)"]);
  await send.getByRole("menuitem",{name:"Compressed (zipped) folder",exact:true}).click();
  await expect(archive).toBeVisible();
  await unsupported.click({button:"right"});
  await expect(menu.getByRole("menuitem",{name:"Extract here",exact:true})).toHaveCount(0);
  await page.keyboard.press("Escape");
  const search=win.getByRole("searchbox",{name:"Search files"});
  await search.fill("VistaArchive.zip");
  await expect(win.getByRole("navigation",{name:"Folder path"})).toContainText("Search Results");
  await expect(archive).toBeVisible();
  await archive.click({button:"right"});
  await expect(menu.getByRole("menuitem",{name:"Extract here",exact:true})).toBeDisabled();
  await menu.locator("[data-test-explorer-item-send-to]").click();
  await expect(send.getByRole("menuitem",{name:"Compressed (zipped) folder",exact:true})).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await search.fill("");
  await expect(search).toHaveValue("");
  await expect(win.getByRole("navigation",{name:"Folder path"}).getByRole("button",{name:"Documents",exact:true})).toBeVisible();
  await expect(original).toBeVisible();
  await original.click({button:"right"});
  await menu.getByRole("menuitem",{name:"Delete",exact:true}).click();
  await win.getByRole("alertdialog",{name:"Confirm file operation"}).getByRole("button",{name:"Yes",exact:true}).click();
  await expect(original).toHaveCount(0);
  await archive.click({button:"right"});
  await expect(menu.getByRole("menuitem",{name:"Extract here",exact:true})).toBeEnabled();
  await expect(menu.locator(':scope > button[role="menuitem"]')).toHaveText(["Open","Extract here","Send to","Download","Cut","Copy","Delete","Rename","Properties"]);
  await menu.getByRole("menuitem",{name:"Extract here",exact:true}).click();
  await expect(original).toBeVisible();
  await expect(archive).toBeVisible();
  await original.click({button:"right"});
  const downloaded=page.waitForEvent("download");
  await menu.getByRole("menuitem",{name:"Download",exact:true}).click();
  const file=await downloaded;
  expect(file.suggestedFilename()).toBe("VistaArchive.bin");
  expect(await readFile(await file.path())).toEqual(bytes);
});


test("Vista opens ZIP as a read-only Explorer namespace with history and binary downloads",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const computers=page.locator('[data-test-window="computer"]');
  const parent=computers.first();
  const win=computers.nth(1);
  const explorer=win.locator("[data-test-explorer]");
  const nav=parent.locator(".explorer-navigation");
  await nav.getByRole("button",{name:"Documents",exact:true}).click();
  const bytes=Buffer.from([0,255,2,0,123,254]);
  const zip=Buffer.from(zipSync({"Nested/Bytes.bin":new Uint8Array(bytes),"Nested/Empty/":new Uint8Array(0)}));
  const upload=win.locator('input[aria-label="Upload files"]');
  await parent.locator('input[aria-label="Upload files"]').setInputFiles({name:"VistaBrowse.zip",mimeType:"application/zip",buffer:zip});
  const archive=parent.locator('[data-test-explorer-item="VistaBrowse.zip"]');
  const folder=win.locator('[data-test-explorer-item="Nested"]');
  const member=win.locator('[data-test-explorer-item="Bytes.bin"]');
  const menu=win.locator('[data-test-explorer-context="item"]');
  const crumbs=win.getByRole("navigation",{name:"Folder path"});
  await expect(archive).toBeVisible();
  await expect(archive).toHaveAttribute("data-source-icon-type","zip");
  await expect(archive).toHaveAttribute("data-source-icon-artwork","original");
  const zipIcon=archive.locator(".listview__item-iconbox img");
  await expect(zipIcon).toHaveAttribute("src","/assets/images/zip.f4f09d10.webp");
  await expect.poll(()=>zipIcon.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await archive.click({button:"right"});
  await parent.locator('[data-test-explorer-context="item"]').getByRole("menuitem",{name:"Open",exact:true}).click();
  await expect(computers).toHaveCount(2);
  await expect(win.getByRole("button",{name:"Back",exact:true})).toBeDisabled();
  await expect(parent.locator("[data-test-explorer]")).not.toHaveAttribute("data-source-archive-root",/.+/);
  await expect(explorer).toHaveAttribute("data-source-archive-root",/\/VistaBrowse\.zip$/);
  await expect(folder).toBeVisible();
  await expect(crumbs.getByRole("button",{name:"VistaBrowse.zip",exact:true})).toHaveAttribute("aria-current","location");
  await folder.dblclick();
  await expect(member).toBeVisible();
  await expect(crumbs.getByRole("button",{name:"Nested",exact:true})).toHaveAttribute("aria-current","location");
  await expect(upload).toBeDisabled();
  await expect(win.getByRole("searchbox",{name:"Search files"})).toBeDisabled();
  await expect(win.locator("[data-windows-os-drop-directory]")).toHaveCount(0);
  await expect(win.locator(".explorer-command").getByRole("button",{name:"New folder",exact:true})).toHaveCount(0);
  await member.click({button:"right"});
  await expect(menu.locator(':scope > button[role="menuitem"]')).toHaveText(["Open","Download","Cut","Copy","Delete","Properties"]);
  for(const name of ["Cut","Copy","Delete","Properties"]){
    await expect(menu.getByRole("menuitem",{name,exact:true})).toBeDisabled();
  }
  const download=page.waitForEvent("download");
  await menu.getByRole("menuitem",{name:"Download",exact:true}).click();
  const file=await download;
  expect(file.suggestedFilename()).toBe("Bytes.bin");
  expect(await readFile(await file.path())).toEqual(bytes);
  await member.click();
  await page.keyboard.press("F2");
  await page.keyboard.press("Delete");
  await page.keyboard.press("Control+x");
  await page.keyboard.press("Control+v");
  await expect(win.getByRole("alertdialog")).toHaveCount(0);
  await expect(win.locator("[data-test-source-listview-rename]")).toHaveCount(0);
  await expect(member).toBeVisible();
  await win.getByRole("button",{name:"Organize",exact:true}).click();
  const organize=win.getByRole("menu",{name:"Organize",exact:true});
  for(const name of ["Cut","Copy","Paste","Delete","Rename"]){
    await expect(organize.getByRole("menuitem",{name,exact:true})).toBeDisabled();
  }
  await page.keyboard.press("Escape");
  await win.getByRole("button",{name:"Back",exact:true}).click();
  await expect(folder).toBeVisible();
  await win.getByRole("button",{name:"Forward",exact:true}).click();
  await expect(member).toBeVisible();
  await crumbs.getByRole("button",{name:"VistaBrowse.zip",exact:true}).click();
  await expect(folder).toBeVisible();
  await crumbs.getByRole("button",{name:"Documents",exact:true}).click();
  await expect(win.locator('[data-test-explorer-item="VistaBrowse.zip"]')).toBeVisible();
  await expect(folder).toHaveCount(0);
  await expect(explorer).not.toHaveAttribute("data-source-archive-root",/.+/);
  await expect(upload).toBeEnabled();
  await expect(win.getByRole("searchbox",{name:"Search files"})).toBeEnabled();
  await win.locator('[data-source-window-control="close"]').click();
  await expect(computers).toHaveCount(1);
  await expect(archive).toBeVisible();
  await expect(parent.getByRole("navigation",{name:"Folder path"}).getByRole("button",{name:"Documents",exact:true})).toHaveAttribute("aria-current","location");
  await archive.dblclick();
  await expect(computers).toHaveCount(2);
  await expect(folder).toBeVisible();
  await expect(win.getByRole("button",{name:"Back",exact:true})).toBeDisabled();
});


test("Vista inherited file-type artwork loads for real Guest files",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await win.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  const fixtures=[
    ["VistaArt.txt","text","text.76e36c46.webp"],
    ["VistaArt.mp3","media","media.c979578f.webp"],
    ["VistaArt.wpl","wpl","wpl.63bb928d.webp"],
    ["VistaArt.rtf","richtext","richtext.b7aec3b8.webp"],
    ["VistaArt.exe","executable","executable.3634b9ec.webp"]
  ] as const;
  await win.locator('input[aria-label="Upload files"]').setInputFiles(fixtures.map(([name])=>({
    name,mimeType:"application/octet-stream",buffer:Buffer.from("artwork fixture only")
  })));
  for(const [name,type,asset] of fixtures){
    const item=win.locator('[data-test-explorer-item="'+name+'"]');
    await expect(item).toBeVisible();
    await expect(item).toHaveAttribute("data-source-icon-type",type);
    await expect(item).toHaveAttribute("data-source-icon-artwork","original");
    const image=item.locator(".listview__item-iconbox img");
    await expect(image).toHaveAttribute("src","/assets/images/"+asset);
    await expect.poll(()=>image.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
});


test("Vista Bin duplicate display names retain independent restore paths and search highlights",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const computer=page.locator('[data-test-window="computer"]');
  const nav=computer.locator(".explorer-navigation");
  const filename="VistaDuplicate.txt";
  for(const folder of ["Documents","Downloads"]){
    await nav.getByRole("button",{name:folder,exact:true}).click();
    await computer.locator('input[aria-label="Upload files"]').setInputFiles({
      name:filename,mimeType:"text/plain",buffer:Buffer.from(folder)
    });
    const row=computer.locator('[data-test-explorer-item="'+filename+'"]');
    await expect(row).toBeVisible();
    await row.click({button:"right"});
    await computer.locator('[data-test-explorer-context="item"]').getByRole("menuitem",{name:"Delete",exact:true}).click();
    await computer.getByRole("alertdialog",{name:"Confirm file operation"}).getByRole("button",{name:"Yes",exact:true}).click();
    await expect(row).toHaveCount(0);
  }
  await page.locator('[data-test-desktop-icon="bin"]').dblclick();
  const bin=page.locator('[data-test-window="bin"]');
  const rows=bin.getByRole("button",{name:filename,exact:true});
  await expect(rows).toHaveCount(2);
  const keys=await rows.evaluateAll(items=>items.map(el=>el.getAttribute("data-key")));
  expect(new Set(keys).size).toBe(2);
  await expect(bin.locator('[data-test-explorer-item="VistaDuplicate (1).txt"]')).toHaveAttribute("title",filename);
  const search=bin.getByRole("searchbox",{name:"Search files"});
  await search.fill("VistaDuplicate");
  await expect(bin.getByRole("status").filter({hasText:/^2 found/})).toBeVisible();
  await expect(rows.locator(".listview__item-highlight")).toHaveText(["VistaDuplicate","VistaDuplicate"]);
  await search.fill("");
  await expect(rows).toHaveCount(2);
  await rows.first().click();
  await rows.last().click({modifiers:["Control"]});
  await rows.first().click({button:"right"});
  await bin.locator('[data-test-explorer-context="item"]').getByRole("menuitem",{name:"Restore",exact:true}).click();
  await expect(rows).toHaveCount(0);
  await bin.locator('[data-source-window-control="close"]').click();
  for(const folder of ["Documents","Downloads"]){
    await nav.getByRole("button",{name:folder,exact:true}).click();
    const row=computer.locator('[data-test-explorer-item="'+filename+'"]');
    await expect(row).toBeVisible();
    await row.click({button:"right"});
    const download=page.waitForEvent("download");
    await computer.locator('[data-test-explorer-context="item"]').getByRole("menuitem",{name:"Download",exact:true}).click();
    expect(await readFile(await (await download).path(),"utf8")).toBe(folder);
  }
});

test("Vista Bin nested search rejects mixed permanent-delete selections",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const computer=page.locator('[data-test-window="computer"]');
  const nav=computer.locator(".explorer-navigation");
  await nav.getByRole("button",{name:"Documents",exact:true}).click();
  await computer.locator(".explorer-command").getByRole("button",{name:"New folder",exact:true}).click();
  const dialog=computer.getByRole("dialog",{name:"New folder"});
  await dialog.getByRole("textbox",{name:"New folder name"}).fill("VistaNestedBinFolder");
  await dialog.getByRole("button",{name:"OK",exact:true}).click();
  const folder=computer.locator('[data-test-explorer-item="VistaNestedBinFolder"]');
  await folder.dblclick();
  await computer.locator('input[aria-label="Upload files"]').setInputFiles({
    name:"VistaNestedBinChild.txt",mimeType:"text/plain",buffer:Buffer.from("keep child")
  });
  await expect(computer.locator('[data-test-explorer-item="VistaNestedBinChild.txt"]')).toBeVisible();
  await nav.getByRole("button",{name:"Documents",exact:true}).click();
  await folder.click({button:"right"});
  await computer.locator('[data-test-explorer-context="item"]').getByRole("menuitem",{name:"Delete",exact:true}).click();
  await computer.getByRole("alertdialog",{name:"Confirm file operation"}).getByRole("button",{name:"Yes",exact:true}).click();
  await expect(folder).toHaveCount(0);
  await page.locator('[data-test-desktop-icon="bin"]').dblclick();
  const bin=page.locator('[data-test-window="bin"]');
  const root=bin.locator('[data-test-explorer-item="VistaNestedBinFolder"]');
  const child=bin.locator('[data-test-explorer-item="VistaNestedBinChild.txt"]');
  const search=bin.getByRole("searchbox",{name:"Search files"});
  await search.fill("VistaNestedBin");
  await expect(child).toBeVisible();
  await expect(root).toBeVisible();
  await root.click();
  await child.click({modifiers:["Control"]});
  await expect(bin.locator(".explorer-item.is-selected")).toHaveCount(2);
  await child.click({button:"right"});
  const menu=bin.locator('[data-test-explorer-context="item"]');
  await expect(menu.getByRole("menuitem",{name:"Restore",exact:true})).toBeDisabled();
  await expect(menu.getByRole("menuitem",{name:"Delete",exact:true})).toBeDisabled();
  await page.keyboard.press("Escape");
  await bin.getByRole("button",{name:"Organize",exact:true}).click();
  await expect(bin.getByRole("menu",{name:"Organize",exact:true}).getByRole("menuitem",{name:"Delete",exact:true})).toBeDisabled();
  await page.keyboard.press("Escape");
  await child.focus();
  await page.keyboard.press("Delete");
  await expect(bin.getByRole("alertdialog")).toHaveCount(0);
  await expect(child).toBeVisible();
  await expect(root).toBeVisible();
  await search.fill("");
  await expect(child).toHaveCount(0);
  await root.click({button:"right"});
  await menu.getByRole("menuitem",{name:"Restore",exact:true}).click();
  await expect(root).toHaveCount(0);
  await bin.locator('[data-source-window-control="close"]').click();
  await expect(folder).toBeVisible();
  await folder.dblclick();
  await expect(computer.locator('[data-test-explorer-item="VistaNestedBinChild.txt"]')).toBeVisible();
});


test("Vista source Notepad associations open real uploaded UTF-8 documents",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await win.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  const fixtures=[
    {name:"SourceNotes.MD",content:"# Résumé"},
    {name:"SourceData.json",content:'{"guest":"WindowsOS"}'},
    {name:"SourceConfig.xml",content:"<guest>WindowsOS</guest>"},
    {name:"SourcePlaylist.wpl",content:"<smil></smil>"},
    {name:"SourceReadme.readme",content:"Guest readme"},
    {name:"SourcePlain.text",content:"Guest plain text"}
  ];
  await win.locator('input[aria-label="Upload files"]').setInputFiles(
    fixtures.map(({name,content})=>({name,mimeType:"application/octet-stream",buffer:Buffer.from(content)}))
  );
  for(const [index,fixture] of fixtures.entries()){
    const row=win.locator('[data-test-explorer-item="'+fixture.name+'"]');
    await expect(row).toBeVisible();
    if(index===0){
      await row.click({button:"right"});
      await win.locator('[data-test-explorer-context="item"]').getByRole("menuitem",{name:"Open",exact:true}).click();
    }else await row.dblclick();
    const notepad=page.locator('[data-test-window="notepad"]');
    await expect(notepad.locator(".cm-content")).toContainText(fixture.content);
    await notepad.locator('[data-source-window-control="close"]').click();
    await expect(notepad).toHaveCount(0);
  }
});


test("Vista original media associations deliver Guest bytes to the real Player",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await win.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  const fixtures=[
    {name:"SourceAudio.WMA",kind:"audio",mime:"audio/x-ms-wma"},
    {name:"SourceAudio.mid",kind:"audio",mime:"audio/midi"},
    {name:"SourceVideo.ogm",kind:"video",mime:"video/ogg"},
    {name:"SourceVideo.mpg",kind:"video",mime:"video/mpeg"},
    {name:"SourceVideo.MPEG",kind:"video",mime:"video/mpeg"},
    {name:"SourceVideo.wmv",kind:"video",mime:"video/x-ms-wmv"}
  ];
  // Deliberately invalid media bytes: verify association and transfer, not
  // availability of browser codecs or fabricated successful playback.
  const bytes=[0,253,128,65,10];
  await win.locator('input[aria-label="Upload files"]').setInputFiles(
    fixtures.map(({name})=>({name,mimeType:"application/octet-stream",buffer:Buffer.from(bytes)}))
  );
  for(const [index,fixture] of fixtures.entries()){
    const row=win.locator('[data-test-explorer-item="'+fixture.name+'"]');
    await expect(row).toBeVisible();
    if(index===0){
      await row.click({button:"right"});
      await win.locator('[data-test-explorer-context="item"]').getByRole("menuitem",{name:"Open",exact:true}).click();
    }else await row.dblclick();
    const player=page.locator('[data-test-window="player"]');
    await expect(player.locator("[data-test-player-row]")).toContainText(fixture.name);
    const media=player.locator('[data-test-player-'+fixture.kind+']');
    await expect(media).toHaveAttribute("src",/^blob:/);
    const payload=await media.evaluate(async node=>{
      const response=await fetch((node as HTMLMediaElement).src);
      const blob=await response.blob();
      return {mime:blob.type,bytes:Array.from(new Uint8Array(await blob.arrayBuffer()))};
    });
    expect(payload).toEqual({mime:fixture.mime,bytes});
    await expect(player.getByRole("alert")).toContainText(/Browser cannot decode this (audio|video) format/);
    await player.locator('[data-source-window-control="close"]').click();
    await expect(player).toHaveCount(0);
  }
});


test("Vista HTML and HTM associations render isolated Guest documents in Chrome",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await win.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  let remoteRequests=0;
  await page.route("https://guest-preview.invalid/**",route=>{remoteRequests++;return route.abort();});
  const html='<html><body><h1 onclick="parent.document.body.dataset.guestScript=1">Guest HTML heading</h1><p>Résumé</p><script>parent.document.body.dataset.guestScript=1</script><img src="https://guest-preview.invalid/pixel"><iframe src="https://guest-preview.invalid/frame"></iframe><meta http-equiv="refresh" content="0;url=https://guest-preview.invalid/redirect"></body></html>';
  await win.locator('input[aria-label="Upload files"]').setInputFiles(["GuestPreview.HTML","GuestPreview.htm"].map(name=>({name,mimeType:"text/html",buffer:Buffer.from(html)})));
  for(const [index,name] of ["GuestPreview.HTML","GuestPreview.htm"].entries()){
    const row=win.locator('[data-test-explorer-item="'+name+'"]');
    await expect(row).toBeVisible();
    if(index===0){
      await row.click({button:"right"});
      await win.locator('[data-test-explorer-context="item"]').getByRole("menuitem",{name:"Open",exact:true}).click();
    }else await row.dblclick();
    const chrome=page.locator('[data-test-window="chrome"]');
    const local=chrome.locator("[data-test-chrome-local-html]");
    const frame=chrome.frameLocator("[data-test-chrome-local-html]");
    await expect(local).toHaveAttribute("sandbox","");
    await expect(frame.getByRole("heading",{name:"Guest HTML heading"})).toBeVisible();
    await expect(frame.getByText("Résumé")).toBeVisible();
    await expect(frame.locator("h1")).not.toHaveAttribute("onclick",/.+/);
    await expect(frame.locator("script,img,iframe,meta[http-equiv=refresh]")).toHaveCount(0);
    await frame.getByRole("heading",{name:"Guest HTML heading"}).click();
    expect(await page.locator("body").getAttribute("data-guest-script")).toBeNull();
    await expect(chrome.locator(".source-chrome__tab.selected")).toContainText(name);
    await chrome.getByRole("button",{name:"Home",exact:true}).click();
    await expect(chrome.locator("[data-test-chrome-new-tab]")).toBeVisible();
    await chrome.getByRole("button",{name:"Back",exact:true}).click();
    await expect(frame.getByRole("heading",{name:"Guest HTML heading"})).toBeVisible();
    await chrome.getByRole("button",{name:"Reload",exact:true}).click();
    await expect(frame.getByRole("heading",{name:"Guest HTML heading"})).toBeVisible();
    await chrome.locator('[data-source-window-control="close"]').click();
    await expect(chrome).toHaveCount(0);
  }
  expect(remoteRequests).toBe(0);
});


test("Vista WebM association selects real audio or video tracks using metadata",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await win.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  // Tiny original synthetic fixtures: 158ms silent Opus, 200ms blue VP8.
  const fixtures=[
    {name:"GuestAudio.webm",kind:"audio",mime:"audio/webm",base64:"GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQRChYECGFOAZwEAAAAAAAJIEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHWTbuMU6uEElTDZ1OsggFATbuMU6uEHFO7a1OsggIy7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsCrXsYMPQkBNgIxMYXZmNjEuNy4xMDNXQYxMYXZmNjEuNy4xMDNEiYhAY8AAAAAAABZUrmvlrgEAAAAAAABc14EBc8WIArOwaL0MwbecgQAitZyDdW5kiIEAhoZBX09QVVNWqoNjLqBWu4QExLQAg4EC4ZGfgQG1iEDncAAAAAAAYmSBEGOik09wdXNIZWFkAQE4AYC7AAAAAAASVMNn/HNzn2PAgGfImUWjh0VOQ09ERVJEh4xMYXZmNjEuNy4xMDNzc9djwItjxYgCs7BovQzBt2fIokWjh0VOQ09ERVJEh5VMYXZjNjEuMTkuMTAxIGxpYm9wdXNnyKFFo4hEVVJBVElPTkSHkzAwOjAwOjAwLjE1ODAwMDAwMAAfQ7Z17OeBAKOLgQAAgAgL5LmgvISjioEAFYAIB8azDsajioEAKYAIB8azDsajioEAPYAIB8azDsajioEAUYAIB8azDsajioEAZYAIB8azDsajioEAeYAIB8azDsagkqGKgQCNAAgHxrMOxnWigzVn4BxTu2uRu4+zgQC3iveBAfGCAcHwgQM="},
    {name:"GuestVideo.WEBM",kind:"video",mime:"video/webm",base64:"GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAH/EU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHWTbuMU6uEElTDZ1OsggEjTbuMU6uEHFO7a1OsggHp7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsCrXsYMPQkBNgIxMYXZmNjEuNy4xMDNXQYxMYXZmNjEuNy4xMDNEiYhAaQAAAAAAABZUrmvIrgEAAAAAAAA/14EBc8WI4dnDbIfTVa+cgQAitZyDdW5kiIEAhoVWX1ZQOIOBASPjg4QL68IA4JCwgRC6gRCagQJVsIRVuYEBElTDZ/tzc59jwIBnyJlFo4dFTkNPREVSRIeMTGF2ZjYxLjcuMTAzc3PWY8CLY8WI4dnDbIfTVa9nyKFFo4dFTkNPREVSRIeUTGF2YzYxLjE5LjEwMSBsaWJ2cHhnyKFFo4hEVVJBVElPTkSHkzAwOjAwOjAwLjIwMDAwMDAwMAAfQ7Z1weeBAKO8gQAAgLACAJ0BKhAAEAAARwiFhYiFhIgCAgJ1qgP4Agz9KAD+/00S//xYV/FhX8WFf/FhX/z8zu3F/OYAHFO7a5G7j7OBALeK94EB8YIBo/CBAw=="}
  ];
  await win.locator('input[aria-label="Upload files"]').setInputFiles([
    ...fixtures.map(f=>({name:f.name,mimeType:"application/octet-stream",buffer:Buffer.from(f.base64,"base64")})),
    {name:"Broken.webm",mimeType:"video/webm",buffer:Buffer.from([0,1,2,3])}
  ]);
  for(const fixture of fixtures){
    await win.locator('[data-test-explorer-item="'+fixture.name+'"]').dblclick();
    const player=page.locator('[data-test-window="player"]');
    const media=player.locator('[data-test-player-'+fixture.kind+']');
    await expect(media).toHaveAttribute("src",/^blob:/,{timeout:10000});
    await expect(player.locator('[data-test-player-'+(fixture.kind==="audio"?"video":"audio")+']')).toHaveCount(0);
    await expect.poll(()=>media.evaluate(node=>(node as HTMLMediaElement).readyState)).toBeGreaterThanOrEqual(1);
    const payload=await media.evaluate(async node=>{
      const blob=await (await fetch((node as HTMLMediaElement).src)).blob();
      return {mime:blob.type,bytes:Array.from(new Uint8Array(await blob.arrayBuffer()))};
    });
    expect(payload).toEqual({mime:fixture.mime,bytes:Array.from(Buffer.from(fixture.base64,"base64"))});
    await player.locator('[data-source-window-control="close"]').click();
    await expect(player).toHaveCount(0);
  }
  await win.locator('[data-test-explorer-item="Broken.webm"]').dblclick();
  const broken=page.locator('[data-test-window="player"]');
  await expect(broken.getByRole("alert")).toContainText(/WebM metadata/i,{timeout:10000});
  await expect(broken.locator("[data-test-player-audio],[data-test-player-video]")).toHaveCount(0);
  await broken.locator('[data-source-window-control="close"]').click();
  await expect(broken).toHaveCount(0);
});


test("Vista local Chrome opens reuse the existing window and retain independent tabs",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await win.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  const fixtures=[{name:"FirstLocal.html",heading:"First local document"},{name:"SecondLocal.htm",heading:"Second local document"}];
  await win.locator('input[aria-label="Upload files"]').setInputFiles(fixtures.map(f=>({
    name:f.name,mimeType:"text/html",buffer:Buffer.from("<h1>"+f.heading+"</h1>")
  })));
  const open=async(name:string)=>{await win.locator('[data-test-explorer-item="'+name+'"]').dblclick();};
  await open(fixtures[0].name);
  const chrome=page.locator('[data-test-window="chrome"]');
  const tabs=chrome.locator("[data-test-chrome-tab]");
  const selected=chrome.locator(".source-chrome__tab.selected");
  const frame=chrome.frameLocator("[data-test-chrome-local-html]");
  const minimize=()=>chrome.locator('[data-source-window-control="minimize"]').click();
  await expect(tabs).toHaveCount(2);
  await expect(frame.getByRole("heading",{name:fixtures[0].heading})).toBeVisible();
  await minimize();
  await open(fixtures[1].name);
  await expect(chrome).toHaveCount(1);
  await expect(tabs).toHaveCount(3);
  await expect(selected).toContainText(fixtures[1].name);
  await expect(frame.getByRole("heading",{name:fixtures[1].heading})).toBeVisible();
  await tabs.nth(1).locator(".source-chrome__tab-select").click();
  await expect(frame.getByRole("heading",{name:fixtures[0].heading})).toBeVisible();
  await chrome.getByRole("button",{name:"Home",exact:true}).click();
  await expect(chrome.locator("[data-test-chrome-new-tab]")).toBeVisible();
  await minimize();
  await open(fixtures[1].name);
  await expect(chrome).toHaveCount(1);
  await expect(tabs).toHaveCount(4);
  await expect(frame.getByRole("heading",{name:fixtures[1].heading})).toBeVisible();
  await selected.locator('button[aria-label^="Close tab"]').click();
  await expect(tabs).toHaveCount(3);
  await tabs.nth(1).locator(".source-chrome__tab-select").click();
  await expect(chrome.locator("[data-test-chrome-new-tab]")).toBeVisible();
  await chrome.getByRole("button",{name:"Back",exact:true}).click();
  await expect(frame.getByRole("heading",{name:fixtures[0].heading})).toBeVisible();
  await chrome.locator('[data-source-window-control="close"]').click();
  await expect(chrome).toHaveCount(0);
  await open(fixtures[1].name);
  await expect(tabs).toHaveCount(2);
  await expect(frame.getByRole("heading",{name:fixtures[1].heading})).toBeVisible();
});


test("Vista Explorer Escape restores row focus without stealing subsequent search focus",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await win.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  await win.locator('input[aria-label="Upload files"]').setInputFiles({
    name:"FocusArchive.txt",mimeType:"text/plain",buffer:Buffer.from("focus fixture")
  });
  const row=win.locator('[data-test-explorer-item="FocusArchive.txt"]');
  const search=win.getByRole("searchbox",{name:"Search files"});
  const menu=win.locator('[data-test-explorer-context="item"]');
  await expect(row).toBeVisible();
  await row.click({button:"right"});
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(row).toBeFocused();
  await search.fill("FocusArchive");
  await expect(win.getByRole("navigation",{name:"Folder path"})).toContainText("Search Results");
  await expect(row).toBeVisible();
  await row.click({button:"right"});
  await expect(menu).toBeVisible();
  // Model a focus handoff within the same event turn as Escape. The queued
  // animation-frame focus restoration must not overwrite the newer focus.
  await search.evaluate(input=>{
    const active=document.activeElement;
    active?.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true,cancelable:true}));
    (input as HTMLInputElement).focus();
  });
  await expect(menu).toHaveCount(0);
  await search.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  await expect(search).toBeFocused();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Backspace");
  await expect(search).toHaveValue("");
  await expect(win.getByRole("navigation",{name:"Folder path"}).getByRole("button",{name:"Documents",exact:true})).toBeVisible();
  await expect(row).toBeVisible();
});


test("Vista Explorer resolves original installed executable and CPL names without executing Guest bytes",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  const row=(name:string)=>win.locator('[data-test-explorer-item="'+name+'"]');
  const close=async(id:string)=>{
    const app=page.locator('[data-test-window="'+id+'"]');
    await expect(app).toBeVisible();
    await app.locator('[data-source-window-control="close"]').click();
    await expect(app).toHaveCount(0);
  };
  await win.locator('[data-test-vista-mounted-disk="/EXTERNAL/computer/drive0"]').dblclick();
  await row("Windows").dblclick();
  await row("System32").dblclick();
  await row("notepad.exe").dblclick();
  await close("notepad");
  await win.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  const names=["NOTEPAD.EXE","CALC.EXE","SYSDM.CPL","WORDPAD.EXE","UnknownGuest.exe","notepad.exe.txt"];
  await win.locator('input[aria-label="Upload files"]').setInputFiles(names.map(name=>({
    name,mimeType:"application/octet-stream",buffer:Buffer.from("Inert Guest fixture")
  })));
  await expect(row("NOTEPAD.EXE")).toHaveAttribute("data-source-icon-type","notepad");
  await row("NOTEPAD.EXE").click({button:"right"});
  await win.locator('[data-test-explorer-context="item"]').getByRole("menuitem",{name:"Open",exact:true}).click();
  await expect(page.locator('[data-test-window="notepad"] .cm-content')).toHaveText("");
  await close("notepad");
  await row("CALC.EXE").dblclick();
  await close("calc");
  await row("SYSDM.CPL").dblclick();
  await close("system");
  await row("WORDPAD.EXE").dblclick();
  await expect(page.locator('[data-test-window="wordpad"]').getByRole("textbox",{name:"WordPad document"})).toHaveText("");
  await close("wordpad");
  await row("UnknownGuest.exe").dblclick();
  await expect(win.getByRole("alert")).toContainText("No original application association");
  await row("notepad.exe.txt").dblclick();
  await expect(page.locator('[data-test-window="notepad"] .cm-content')).toContainText("Inert Guest fixture");
  await close("notepad");
});


test("WordPad source markup adapter retains rich text without activating imported content",async({page})=>{
  await page.goto("/?theme=winvista");
  let requests=0;
  await page.route("https://wordpad-import.invalid/**",route=>{requests++;return route.abort();});
  const result=await page.evaluate(async modulePath=>{
    const {sourceWordpadMarkup,sourceWordpadPlainTextMarkup}=await import(modulePath);
    const input='<p style="text-align: center; line-height: 1.15; margin-bottom: 10pt"><strong>Résumé</strong> <em>বাংলা</em> <span style="color: rgb(1, 2, 3); font-size: 12pt">text</span></p><ol class="wordpad__editor-list" style="list-style-type: upper-roman"><li><p>Item</p></li></ol>';
    const safe=sourceWordpadMarkup(input);
    const hostile=sourceWordpadMarkup(input+'<p onclick="window.wordpadImportRan=true" style="position: fixed; background-image: url(https://wordpad-import.invalid/pixel)">Safe text</p><script>window.wordpadImportRan=true</script><img src="https://wordpad-import.invalid/img" onerror="window.wordpadImportRan=true"><svg onload="window.wordpadImportRan=true"></svg><a href="https://wordpad-import.invalid/link">Link text</a><iframe src="https://wordpad-import.invalid/frame"></iframe>');
    const host=document.createElement("div");
    host.dataset.testWordpadImport="";host.innerHTML=hostile.html;document.body.append(host);
    return {safe,hostile,roundtrip:sourceWordpadMarkup(safe.html),plain:sourceWordpadPlainTextMarkup("<script>literal</script>\n\nSecond line")};
  },"/@fs"+process.cwd().replace(/\\/g,"/")+"/packages/apps/wordpad/src/markup.ts");
  expect(result.safe.omitted).toBe(false);
  expect(result.roundtrip).toEqual(result.safe);
  expect(result.hostile.omitted).toBe(true);
  expect(result.hostile.html).not.toMatch(/onclick|<script|<img|<svg|<iframe|href=|position:|background-image:/i);
  const host=page.locator("[data-test-wordpad-import]");
  await expect(host.locator("strong")).toHaveText("Résumé");
  await expect(host.locator("em")).toHaveText("বাংলা");
  await expect(host.locator("ol")).toHaveCSS("list-style-type","upper-roman");
  await expect(host).toContainText("Safe text");
  await expect(host).toContainText("Link text");
  expect(result.plain).toBe("<p>&lt;script&gt;literal&lt;/script&gt;</p><p><br></p><p>Second line</p>");
  expect(await page.evaluate(()=>Reflect.get(window,"wordpadImportRan"))).toBeUndefined();
  expect(requests).toBe(0);
});


test("WordPad editor preserves selection for formatting and safely serializes edits",async({page})=>{
  await page.goto("/?theme=winvista");
  await page.evaluate(async modulePath=>{
    const {mountWordpadEditorFixture}=await import(modulePath);
    mountWordpadEditorFixture();
  },"/@fs"+process.cwd().replace(/\\/g,"/")+"/tests/e2e/fixtures/wordpad-editor.tsx");
  const editor=page.getByRole("textbox",{name:"WordPad document"});
  const snapshot=page.locator("[data-test-wordpad-snapshot]");
  await page.getByRole("button",{name:"Load fixture"}).click();
  await expect(editor).toHaveText("Alpha Beta");
  await expect(snapshot).toHaveAttribute("data-omitted","true");
  await expect(editor.locator("script")).toHaveCount(0);
  await editor.evaluate(node=>{
    node.focus();
    const range=document.createRange();
    range.setStart(node.querySelector("p")!.firstChild!,0);
    range.setEnd(node.querySelector("p")!.firstChild!,5);
    const selection=window.getSelection()!;
    selection.removeAllRanges();selection.addRange(range);
    document.dispatchEvent(new Event("selectionchange"));
  });
  await page.getByRole("button",{name:"Bold selection"}).click();
  const bold=editor.locator("b,strong,span[style*='font-weight']").filter({hasText:"Alpha"});
  await expect(bold).toBeVisible();
  await expect(snapshot).toContainText(/font-weight|<b>|<strong>/);
  await expect(snapshot).toHaveAttribute("data-omitted","false");
  await editor.evaluate(node=>{
    node.focus();
    const range=document.createRange();
    range.selectNodeContents(node);range.collapse(false);
    const selection=window.getSelection()!;
    selection.removeAllRanges();selection.addRange(range);
    document.dispatchEvent(new Event("selectionchange"));
    const clipboardData=new DataTransfer();
    clipboardData.setData("text/plain","<img src=x onerror=alert(1)>");
    clipboardData.setData("text/html",'<img src="https://wordpad-import.invalid/pixel">');
    node.dispatchEvent(new ClipboardEvent("paste",{clipboardData,bubbles:true,cancelable:true}));
  });
  await expect(editor).toContainText("<img src=x onerror=alert(1)>");
  await expect(editor.locator("img")).toHaveCount(0);
  await expect(snapshot).toContainText("&lt;img");
  const before=await editor.innerHTML();
  await page.getByRole("button",{name:"Toggle read only"}).click();
  await expect(editor).toHaveAttribute("contenteditable","false");
  await page.getByRole("button",{name:"Insert text"}).click();
  expect(await editor.innerHTML()).toBe(before);
  expect(await page.evaluate(()=>Reflect.get(window,"wordpadEditorRan"))).toBeUndefined();
});


test("WordPad Home ribbon connects supported formatting to the editor",async({page})=>{
  await page.goto("/?theme=winvista");
  await page.evaluate(async modulePath=>{
    const {mountWordpadEditorFixture}=await import(modulePath);
    mountWordpadEditorFixture();
  },"/@fs"+process.cwd().replace(/\\/g,"/")+"/tests/e2e/fixtures/wordpad-editor.tsx");
  await page.getByRole("button",{name:"Load fixture"}).click();
  const editor=page.getByRole("textbox",{name:"WordPad document"});
  const ribbon=page.locator("[data-test-wordpad-ribbon]");
  const snapshot=page.locator("[data-test-wordpad-snapshot]");
  await expect(ribbon.locator(".wordpad-ribbon__label")).toHaveText(["Clipboard","Font","Paragraph","Insert"]);
  await expect(ribbon.getByRole("button",{name:"View",exact:true})).toHaveCount(0);
  await ribbon.getByRole("button",{name:"File",exact:true}).click();
  await expect(ribbon.locator(".wordpad-ribbon__file button")).toHaveCount(5);
  await ribbon.getByRole("button",{name:"Home",exact:true}).click();
  const selectAll=()=>editor.evaluate(node=>{
    node.focus();
    const range=document.createRange();range.selectNodeContents(node);
    const selection=window.getSelection()!;
    selection.removeAllRanges();selection.addRange(range);
    document.dispatchEvent(new Event("selectionchange"));
  });
  await selectAll();
  await ribbon.getByRole("button",{name:"Bold",exact:true}).click();
  await expect(snapshot).toContainText(/font-weight|<b>|<strong>/);
  await selectAll();
  await ribbon.getByRole("combobox",{name:"Font family"}).selectOption("Georgia");
  await expect(snapshot).toContainText(/font-family:\s*Georgia/i);
  await selectAll();
  await ribbon.getByLabel("Text color",{exact:true}).fill("#ff0000");
  await expect(snapshot).toContainText(/color:\s*(rgb\(255, 0, 0\)|#ff0000)/i);
  await selectAll();
  await ribbon.getByRole("button",{name:"Align center",exact:true}).click();
  await expect(snapshot).toContainText(/text-align:\s*center/);
  await expect(editor).toHaveText("Alpha Beta");
  await expect(snapshot).toHaveAttribute("data-omitted","false");
  await expect(ribbon.getByRole("combobox",{name:"Font size"})).toBeEnabled();
  await expect(ribbon.getByRole("button",{name:"Picture",exact:true})).toBeDisabled();
});


test("WordPad document workflow preserves partial imports and guards unsaved changes",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await expect(page.locator('[data-test-desktop-icon="computer"]')).toBeVisible();
  const modulePath="/@fs"+process.cwd().replace(/\\/g,"/")+"/tests/e2e/fixtures/wordpad-workflow.tsx";
  await page.evaluate(async path=>{const mod=await import(path);await mod.mountWordpadWorkflowFixture();},modulePath);
  const app=page.locator("[data-test-wordpad]");
  const editor=app.getByRole("textbox",{name:"WordPad document"});
  const title=page.locator("[data-test-wordpad-workflow-title]");
  const file=async(name:RegExp)=>{
    await app.getByRole("button",{name:"File",exact:true}).click();
    await app.locator(".wordpad-ribbon__file").getByRole("button",{name}).click();
  };
  const read=async(name:string)=>page.evaluate(async({path,name})=>{
    const mod=await import(path);return mod.readWordpadWorkflowFile(name);
  },{path:modulePath,name});
  await expect(editor).toHaveText("Original");
  await expect(title).toHaveText("Original.rtf - WordPad");
  await expect(app.getByRole("status")).toContainText("Save a copy");
  await editor.fill("Edited copy");
  await file(/^Save\s*Alt\+S$/);
  const dialog=app.getByRole("dialog",{name:"Save As"});
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("File name:").fill("SavedCopy.rtf");
  await dialog.getByRole("button",{name:"Save",exact:true}).click();
  await expect(dialog).toHaveCount(0);
  await expect(title).toHaveText("SavedCopy.rtf - WordPad");
  expect(await read("Original.rtf")).toContain("<img");
  expect(await read("Original.rtf")).toContain("<strong>Original</strong>");
  expect(await read("SavedCopy.rtf")).toContain("Edited copy");
  expect(await read("SavedCopy.rtf")).not.toContain("<img");
  await expect(app.getByRole("status")).toHaveCount(0);
  await editor.fill("Unsaved text");
  await file(/^New/);
  const confirm=app.getByRole("alertdialog",{name:"Save WordPad changes"});
  await expect(confirm).toBeVisible();
  await confirm.getByRole("button",{name:"Cancel",exact:true}).click();
  await expect(editor).toHaveText("Unsaved text");
  await file(/^New/);
  await confirm.getByRole("button",{name:"No",exact:true}).click();
  await expect(title).toHaveText("Document - WordPad");
  await expect(editor).toHaveText("");
  await file(/^Open/);
  const open=app.getByRole("dialog",{name:"Open",exact:true});
  await open.getByLabel("File name:").fill("Genuine.rtf");
  await open.getByRole("button",{name:"Open",exact:true}).click();
  await expect(open.getByRole("alert")).toContainText("Standard RTF import");
  await open.getByRole("button",{name:"Cancel",exact:true}).click();
  await expect(title).toHaveText("Document - WordPad");
  await file(/^Open/);
  await open.getByLabel("File name:").fill("SavedCopy.rtf");
  await open.getByRole("button",{name:"Open",exact:true}).click();
  await expect(open).toHaveCount(0);
  await expect(editor).toHaveText("Edited copy");
  await editor.fill("Updated copy");
  await file(/^Save\s*Alt\+S$/);
  await expect.poll(()=>read("SavedCopy.rtf")).toContain("Updated copy");
  await file(/^Exit/);
  await expect(page.locator("[data-test-wordpad-workflow-closed]")).toBeVisible();
});


test("Vista Explorer opens legacy rich-text documents in real WordPad and guards titlebar close",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await win.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  const fixtures=[
    {name:"GuestRich.RTF",content:"<p><strong>Original rich text</strong></p>"},
    {name:"GuestStandard.rtf",content:"{\\rtf1\\ansi Standard RTF}"}
  ];
  await win.locator('input[aria-label="Upload files"]').setInputFiles(fixtures.map(f=>({
    name:f.name,mimeType:"application/octet-stream",buffer:Buffer.from(f.content)
  })));
  const row=(name:string)=>win.locator('[data-test-explorer-item="'+name+'"]');
  const app=page.locator('[data-test-window="wordpad"]');
  const editor=app.getByRole("textbox",{name:"WordPad document"});
  await row(fixtures[0].name).click({button:"right"});
  await win.locator('[data-test-explorer-context="item"]').getByRole("menuitem",{name:"Open",exact:true}).click();
  await expect(editor.locator("strong")).toHaveText("Original rich text");
  await editor.fill("Edited Guest document");
  await app.locator('[data-source-window-control="close"]').click();
  const confirm=app.getByRole("alertdialog",{name:"Save WordPad changes"});
  await expect(confirm).toBeVisible();
  await confirm.getByRole("button",{name:"Cancel",exact:true}).click();
  await expect(editor).toHaveText("Edited Guest document");
  await app.locator('[data-source-window-control="close"]').click();
  await confirm.getByRole("button",{name:"Yes",exact:true}).click();
  await expect(app).toHaveCount(0);
  await row(fixtures[0].name).dblclick();
  await expect(editor).toHaveText("Edited Guest document");
  await app.locator('[data-source-window-control="close"]').click();
  await expect(app).toHaveCount(0);
  await row(fixtures[1].name).dblclick();
  await expect(app.getByRole("alert")).toContainText("Standard RTF import");
  await app.locator('[data-source-window-control="close"]').click();
  await expect(app).toHaveCount(0);
});


test("Vista WordPad Date and time dialog inserts the selected frozen format at the saved caret",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await win.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  await win.locator('input[aria-label="Upload files"]').setInputFiles({
    name:"DateTime.rtf",mimeType:"application/octet-stream",buffer:Buffer.from("<p>Before after</p>")
  });
  await win.locator('[data-test-explorer-item="DateTime.rtf"]').dblclick();
  const app=page.locator('[data-test-window="wordpad"]');
  const editor=app.getByRole("textbox",{name:"WordPad document"});
  await expect(editor).toHaveText("Before after");
  await editor.evaluate(node=>{
    node.focus();
    const range=document.createRange();
    range.setStart(node.querySelector("p")!.firstChild!,7);range.collapse(true);
    const selection=window.getSelection()!;
    selection.removeAllRanges();selection.addRange(range);
    document.dispatchEvent(new Event("selectionchange"));
  });
  const open=()=>app.getByRole("button",{name:"Date and time",exact:true}).click();
  await open();
  const dialog=app.getByRole("dialog",{name:"Date and time"});
  const formats=dialog.getByRole("listbox",{name:"Date and time format"});
  await expect(formats.locator("option")).toHaveCount(11);
  await expect(editor).toHaveAttribute("contenteditable","false");
  await dialog.getByRole("button",{name:"Cancel",exact:true}).click();
  await expect(editor).toHaveText("Before after");
  await open();
  await formats.selectOption("5");
  const chosen=await formats.locator("option").nth(5).textContent();
  expect(chosen).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  await dialog.getByRole("button",{name:"OK",exact:true}).click();
  await expect(dialog).toHaveCount(0);
  await expect(editor).toHaveText("Before "+chosen+"after");
  await app.locator('[data-source-window-control="close"]').click();
  await app.getByRole("alertdialog",{name:"Save WordPad changes"}).getByRole("button",{name:"Yes",exact:true}).click();
  await expect(app).toHaveCount(0);
  await win.locator('[data-test-explorer-item="DateTime.rtf"]').dblclick();
  await expect(editor).toHaveText("Before "+chosen+"after");
});


test("WordPad exact point sizing grows and shrinks a selected text run without changing neighboring text",async({page})=>{
  await page.goto("/?theme=winvista");
  await page.evaluate(async modulePath=>{
    const {mountWordpadEditorFixture}=await import(modulePath);
    mountWordpadEditorFixture();
  },"/@fs"+process.cwd().replace(/\\/g,"/")+"/tests/e2e/fixtures/wordpad-editor.tsx");
  await page.getByRole("button",{name:"Load fixture"}).click();
  const editor=page.getByRole("textbox",{name:"WordPad document"});
  const ribbon=page.locator("[data-test-wordpad-ribbon]");
  const size=ribbon.getByRole("combobox",{name:"Font size"});
  const snapshot=page.locator("[data-test-wordpad-snapshot]");
  await editor.evaluate(node=>{
    node.focus();
    const text=node.querySelector("p")!.firstChild!;
    const range=document.createRange();range.setStart(text,0);range.setEnd(text,5);
    const selection=window.getSelection()!;
    selection.removeAllRanges();selection.addRange(range);
    document.dispatchEvent(new Event("selectionchange"));
  });
  const expectSize=async(points:number)=>{
    await expect(size).toHaveValue(String(points));
    await expect(editor).toHaveText("Alpha Beta");
    await expect.poll(()=>editor.evaluate((node,points)=>{
      const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
      const values:number[]=[];
      let offset=0;
      for(let text=walker.nextNode();text;text=walker.nextNode()){
        const length=text.textContent?.length??0;
        const font=parseFloat(getComputedStyle(text.parentElement!).fontSize);
        if(length&&offset<5)values.push(font);
        offset+=length;
      }
      return values.length&&values.every(v=>Math.abs(v-points*4/3)<0.1);
    },points)).toBe(true);
    await expect(snapshot).toHaveAttribute("data-omitted","false");
    await expect.poll(()=>page.evaluate(()=>window.getSelection()?.toString())).toBe("Alpha");
  };
  await size.selectOption("14");
  await expectSize(14);
  await ribbon.getByRole("button",{name:"Grow font",exact:true}).click();
  await expectSize(16);
  await ribbon.getByRole("button",{name:"Shrink font",exact:true}).click();
  await expectSize(14);
  const tailSize=await editor.evaluate(node=>{
    const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
    let tail:Node|null=null;
    for(let text=walker.nextNode();text;text=walker.nextNode())tail=text;
    return parseFloat(getComputedStyle(tail!.parentElement!).fontSize);
  });
  expect(tailSize).toBeCloseTo(11*4/3,1);
  await editor.evaluate(node=>{
    node.focus();
    const range=document.createRange();range.selectNodeContents(node);range.collapse(false);
    const selection=window.getSelection()!;
    selection.removeAllRanges();selection.addRange(range);
    document.dispatchEvent(new Event("selectionchange"));
  });
  // The caret is now at the plain end of the document, not the earlier
  // 14pt selection. The ribbon follows the actual caret formatting.
  await expect(size).toHaveValue("11");
  const before=await editor.innerHTML();
  await size.selectOption("24");
  await expect(size).toHaveValue("11");
  expect(await editor.innerHTML()).toBe(before);
});


test("WordPad original paragraph controls preserve indentation spacing and custom list markup",async({page})=>{
  await page.goto("/?theme=winvista");
  await page.evaluate(async modulePath=>{
    const {mountWordpadEditorFixture}=await import(modulePath);
    mountWordpadEditorFixture();
  },"/@fs"+process.cwd().replace(/\\/g,"/")+"/tests/e2e/fixtures/wordpad-editor.tsx");
  await page.getByRole("button",{name:"Load fixture"}).click();
  const editor=page.getByRole("textbox",{name:"WordPad document"});
  const ribbon=page.locator("[data-test-wordpad-ribbon]");
  const snapshot=page.locator("[data-test-wordpad-snapshot]");
  await editor.evaluate(node=>{
    node.focus();
    const range=document.createRange();
    range.setStart(node.querySelector("p")!.firstChild!,2);range.collapse(true);
    const selection=window.getSelection()!;
    selection.removeAllRanges();selection.addRange(range);
    document.dispatchEvent(new Event("selectionchange"));
  });
  const p=editor.locator("p");
  for(let i=0;i<8;i++)await ribbon.getByRole("button",{name:"Increase indent",exact:true}).click();
  await expect(p).toHaveCSS("padding-left","224px");
  await ribbon.getByRole("button",{name:"Decrease indent",exact:true}).click();
  await expect(p).toHaveCSS("padding-left","192px");
  await ribbon.getByRole("combobox",{name:"Line spacing"}).selectOption("1.5");
  await expect(snapshot).toContainText("line-height: 1.5");
  await ribbon.getByRole("button",{name:"Toggle 10pt space after paragraphs"}).click();
  await expect(p).toHaveCSS("margin-bottom","0px");
  await ribbon.getByRole("button",{name:"Toggle 10pt space after paragraphs"}).click();
  await expect(p).toHaveCSS("margin-bottom","13px");
  await expect(snapshot).toContainText("padding-left: 192px");
  await expect(snapshot).toHaveAttribute("data-omitted","false");
  const style=ribbon.getByRole("combobox",{name:"List style"});
  await expect(style.locator("option:not([disabled])")).toHaveCount(7);
  await style.selectOption("upper-roman");
  const list=editor.locator("ol");
  await expect(list).toHaveClass("wordpad__editor-list");
  await expect(list).toHaveCSS("list-style-type","upper-roman");
  await style.selectOption("disc");
  await expect(list).toHaveCSS("list-style-type","disc");
  await expect(snapshot).toContainText("list-style-type: disc");
  await expect(editor).toHaveText("Alpha Beta");
  await style.selectOption("none");
  await expect(list).toHaveCount(0);
  await expect(editor).toHaveText("Alpha Beta");
});


test("WordPad toolbar Paste reads literal text only on request and handles permission denial",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await win.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  await win.locator('input[aria-label="Upload files"]').setInputFiles({
    name:"Clipboard.rtf",mimeType:"application/octet-stream",buffer:Buffer.from("<p>Before after</p>")
  });
  await win.locator('[data-test-explorer-item="Clipboard.rtf"]').dblclick();
  const app=page.locator('[data-test-window="wordpad"]');
  const editor=app.getByRole("textbox",{name:"WordPad document"});
  await expect(editor).toHaveText("Before after");
  await page.evaluate(()=>{
    const state={calls:0,text:"<img src=x> বাংলা",deny:false};
    Reflect.set(window,"wordpadClipboardProbe",state);
    Object.defineProperty(navigator,"clipboard",{configurable:true,value:{readText:async()=>{
      state.calls++;
      if(state.deny)throw new Error("denied");
      return state.text;
    }}});
  });
  await editor.evaluate(node=>{
    node.focus();const range=document.createRange();
    range.setStart(node.querySelector("p")!.firstChild!,7);range.collapse(true);
    const selection=window.getSelection()!;selection.removeAllRanges();selection.addRange(range);
    document.dispatchEvent(new Event("selectionchange"));
  });
  const paste=app.getByRole("button",{name:"Paste",exact:true});
  const calls=()=>page.evaluate(()=>Reflect.get(window,"wordpadClipboardProbe").calls);
  expect(await calls()).toBe(0);
  await paste.click();
  await expect(editor).toHaveText("Before <img src=x> বাংলাafter");
  await expect(editor.locator("img")).toHaveCount(0);
  expect(await calls()).toBe(1);
  await page.evaluate(()=>{Reflect.get(window,"wordpadClipboardProbe").deny=true;});
  const before=await editor.innerHTML();
  await paste.click();
  await expect(app.getByRole("alert")).toContainText("Clipboard access was denied");
  expect(await editor.innerHTML()).toBe(before);
  expect(await calls()).toBe(2);
  await page.evaluate(()=>{const state=Reflect.get(window,"wordpadClipboardProbe");state.deny=false;state.text="";});
  await paste.click();
  await expect(paste).toBeEnabled();
  await expect(app.getByRole("alert")).toHaveCount(0);
  expect(await editor.innerHTML()).toBe(before);
  expect(await calls()).toBe(3);
  await app.locator('[data-source-window-control="close"]').click();
  await app.getByRole("alertdialog",{name:"Save WordPad changes"}).getByRole("button",{name:"Yes",exact:true}).click();
  await expect(app).toHaveCount(0);
  await win.locator('[data-test-explorer-item="Clipboard.rtf"]').dblclick();
  await expect(editor).toHaveText("Before <img src=x> বাংলাafter");
  await expect(editor.locator("img")).toHaveCount(0);
});


test("Vista WordPad embeds Guest PNG pictures and preserves original bytes on save and reopen",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  const nav=win.locator(".explorer-navigation");
  const upload=win.locator('input[aria-label="Upload files"]');
  const png="iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAIAAAA2iEnWAAAAFElEQVR4nGM8IWfDwMDAxMDAgKAAFmYBKDyNj44AAAAASUVORK5CYII=";
  await nav.getByRole("button",{name:"Pictures",exact:true}).click();
  await upload.setInputFiles([
    {name:"Embedded.PNG",mimeType:"image/png",buffer:Buffer.from(png,"base64")},
    {name:"Invalid.png",mimeType:"image/png",buffer:Buffer.from("not a picture")},
    {name:"Active.svg",mimeType:"image/svg+xml",buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')}
  ]);
  await expect(win.locator('[data-test-explorer-item="Embedded.PNG"]')).toBeVisible();
  await nav.getByRole("button",{name:"Documents",exact:true}).click();
  await upload.setInputFiles({
    name:"PictureDocument.rtf",mimeType:"application/octet-stream",buffer:Buffer.from("<p>Picture document</p>")
  });
  const row=win.locator('[data-test-explorer-item="PictureDocument.rtf"]');
  await row.dblclick();
  const app=page.locator('[data-test-window="wordpad"]');
  const editor=app.getByRole("textbox",{name:"WordPad document"});
  await expect(editor).toHaveText("Picture document");
  await editor.evaluate(node=>{
    node.focus();const range=document.createRange();
    range.selectNodeContents(node.querySelector("p")!);range.collapse(false);
    const selection=window.getSelection()!;selection.removeAllRanges();selection.addRange(range);
    document.dispatchEvent(new Event("selectionchange"));
  });
  const button=app.getByRole("button",{name:"Picture",exact:true});
  await button.click();
  const dialog=app.getByRole("dialog",{name:"Open",exact:true});
  await dialog.getByRole("button",{name:"File Invalid.png",exact:true}).dblclick();
  await expect(dialog.getByRole("alert")).toContainText("Invalid or oversized picture");
  await dialog.getByRole("button",{name:"File Active.svg",exact:true}).dblclick();
  await expect(dialog.getByRole("alert")).toContainText("PNG and JPEG");
  await expect(editor.locator("img")).toHaveCount(0);
  await dialog.getByRole("button",{name:"File Embedded.PNG",exact:true}).dblclick();
  await expect(dialog).toHaveCount(0);
  const image=editor.locator("img");
  await expect(image).toHaveCount(1);
  await expect(image).toHaveAttribute("src","data:image/png;base64,"+png);
  await expect(image,"Fixture HTML: "+await editor.innerHTML()).toHaveAttribute("width","2");
  await expect(image,"Fixture HTML: "+await editor.innerHTML()).toHaveAttribute("height","3");
  await expect.poll(()=>image.evaluate(node=>(node as HTMLImageElement).naturalWidth)).toBe(2);
  await expect.poll(()=>image.evaluate(node=>(node as HTMLImageElement).naturalHeight)).toBe(3);
  await expect(app.getByRole("status"),"Unexpected omission warning for fixture HTML: "+await editor.innerHTML()).toHaveCount(0);
  await app.locator('[data-source-window-control="close"]').click();
  await app.getByRole("alertdialog",{name:"Save WordPad changes"}).getByRole("button",{name:"Yes",exact:true}).click();
  await expect(app).toHaveCount(0);
  await row.dblclick();
  await expect(editor).toContainText("Picture document");
  await expect(image).toHaveAttribute("src","data:image/png;base64,"+png);
  await expect(image,"Fixture HTML: "+await editor.innerHTML()).toHaveAttribute("width","2");
  await expect(image,"Fixture HTML: "+await editor.innerHTML()).toHaveAttribute("height","3");
  await expect.poll(()=>image.evaluate(node=>(node as HTMLImageElement).naturalWidth)).toBe(2);
  await expect(app.getByRole("status"),"Unexpected omission warning for fixture HTML: "+await editor.innerHTML()).toHaveCount(0);
  // A 2x3 picture still has eight distinct pointer targets, with no
  // changes to persisted dimensions when merely selected.
  await image.click();
  const handles=app.locator("[data-test-wordpad-resize-handle]");
  await expect(handles).toHaveCount(8);
  const targets=await handles.evaluateAll(nodes=>nodes.map(node=>{
    const box=node.getBoundingClientRect(),mark=node.querySelector(".wordpad-picture-resize__mark") as HTMLElement;
    return {width:(node as HTMLElement).offsetWidth,height:(node as HTMLElement).offsetHeight,
      markWidth:mark.offsetWidth,markHeight:mark.offsetHeight,
      hittable:document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)===node};
  }));
  expect(targets).toEqual(Array.from({length:8},()=>({width:12,height:12,markWidth:4,markHeight:4,hittable:true})));
  await expect(image).toHaveAttribute("width","2");
  await expect(image).toHaveAttribute("height","3");
});


test("WordPad picture reconstruction budgets repeated images and rejects remote sources",async({page})=>{
  await page.goto("/?theme=winvista");
  let requests=0;
  await page.route("https://wordpad-import.invalid/**",route=>{requests++;return route.abort();});
  const result=await page.evaluate(async modulePath=>{
    const {sourceWordpadMarkup}=await import(modulePath);
    const src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAIAAAA2iEnWAAAAFElEQVR4nGM8IWfDwMDAxMDAgKAAFmYBKDyNj44AAAAASUVORK5CYII=";
    const tag='<img src="'+src+'" width="2" height="3" alt="Guest picture">';
    const exact=sourceWordpadMarkup("<p>Before</p>"+tag.repeat(32)+"<p>After</p>");
    const excess=sourceWordpadMarkup("<p>Before</p>"+tag.repeat(33)+"<img src='https://wordpad-import.invalid/remote.png'><p>After</p>");
    const attributes=sourceWordpadMarkup('<img src="'+src+'" width="4097" onerror="window.wordpadImageRan=true" srcset="https://wordpad-import.invalid/pixel 2x">');
    const host=document.createElement("div");
    host.dataset.wordpadBudgetProbe="";
    host.innerHTML=excess.html+attributes.html;
    document.body.append(host);
    return {exact:exact.omitted,excess:excess.omitted,attributes:attributes.omitted,roundTrip:sourceWordpadMarkup(excess.html).omitted};
  },"/@fs"+process.cwd().replace(/\\/g,"/")+"/packages/apps/wordpad/src/markup.ts");
  expect(result).toEqual({exact:false,excess:true,attributes:true,roundTrip:false});
  const host=page.locator("[data-wordpad-budget-probe]");
  await expect(host.locator("img")).toHaveCount(33);
  await expect(host.locator("img[width='2'][height='3']")).toHaveCount(32);
  await expect(host.locator("img[srcset],img[onerror],img[width='4097']")).toHaveCount(0);
  await expect(host).toContainText("Before");
  await expect(host).toContainText("After");
  expect(requests).toBe(0);
});


test("WordPad picture markup retains Chromium inherited font size without allowing arbitrary image CSS",async({page})=>{
  await page.goto("/?theme=winvista");
  const result=await page.evaluate(async modulePath=>{
    const {sourceWordpadMarkup}=await import(modulePath);
    const src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAIAAAA2iEnWAAAAFElEQVR4nGM8IWfDwMDAxMDAgKAAFmYBKDyNj44AAAAASUVORK5CYII=";
    const image=(style:string)=>'<p>Picture document<img src="'+src+'" width="2" height="3" alt="" style="'+style+'"></p>';
    const actual=sourceWordpadMarkup(image("font-size: 11pt;"));
    const mixed=sourceWordpadMarkup(image("font-size: 11pt; position: fixed; background-image: url(https://wordpad-import.invalid/probe.png);"));
    const oversized=sourceWordpadMarkup(image("font-size: 201pt;"));
    const important=sourceWordpadMarkup(image("font-size: 11pt !important;"));
    return {actual,mixed,oversized,important,roundTrip:sourceWordpadMarkup(actual.html)};
  },"/@fs"+process.cwd().replace(/\\/g,"/")+"/packages/apps/wordpad/src/markup.ts");
  expect(result.actual.omitted).toBe(false);
  expect(result.actual.html).toContain('style="font-size: 11pt;"');
  expect(result.roundTrip).toEqual(result.actual);
  expect(result.mixed.omitted).toBe(true);
  expect(result.mixed.html).toBe(result.actual.html);
  for(const invalid of [result.oversized,result.important]){
    expect(invalid.omitted).toBe(true);
    expect(invalid.html).not.toContain("style=");
    expect(invalid.html).toContain('width="2" height="3"');
  }
});


test("Vista WordPad eight picture resize handles preserve scaled geometry cancellation and saved dimensions",async({page},info)=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const win=page.locator('[data-test-window="computer"]');
  await win.locator(".explorer-navigation").getByRole("button",{name:"Documents",exact:true}).click();
  const src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAIAAAA2iEnWAAAAFElEQVR4nGM8IWfDwMDAxMDAgKAAFmYBKDyNj44AAAAASUVORK5CYII=";
  await win.locator('input[aria-label="Upload files"]').setInputFiles({
    name:"ResizePicture.rtf",mimeType:"application/octet-stream",
    buffer:Buffer.from('<p>Resize picture</p><p><img src="'+src+'" width="80" height="120" alt=""></p>')
  });
  const row=win.locator('[data-test-explorer-item="ResizePicture.rtf"]');
  await row.dblclick();
  const app=page.locator('[data-test-window="wordpad"]');
  const editor=app.getByRole("textbox",{name:"WordPad document"});
  const image=editor.locator("img");
  await expect.poll(()=>image.evaluate(node=>(node as HTMLImageElement).naturalWidth)).toBe(2);
  await page.locator(".windows-desktop").evaluate(node=>{
    node.style.transformOrigin="top left";
    node.style.transform="translate(20px, 30px) scale(0.75)";
  });
  await image.click();
  const overlay=app.locator("[data-test-wordpad-picture-resize]");
  await expect(overlay.locator("[data-test-wordpad-resize-handle]")).toHaveCount(8);
  const hitSizes=await overlay.locator("[data-test-wordpad-resize-handle]").evaluateAll(nodes=>nodes.map(node=>{
    const handle=node as HTMLElement,mark=handle.querySelector(".wordpad-picture-resize__mark") as HTMLElement;
    return [handle.offsetWidth,handle.offsetHeight,mark.offsetWidth,mark.offsetHeight];
  }));
  expect(hitSizes).toEqual(Array.from({length:8},()=>[36,36,4,4]));
  await expect(editor.locator("button")).toHaveCount(0);
  const handle=overlay.locator('[data-test-wordpad-resize-handle="bottom-right"]');
  const drag=async(cancel:boolean)=>{
    const box=(await handle.boundingBox())!;
    const x=box.x+box.width/2,y=box.y+box.height/2;
    await page.mouse.move(x,y);await page.mouse.down();
    await page.mouse.move(x+30,y+45,{steps:5});
    await expect(overlay.locator(".wordpad-picture-resize__preview")).toBeVisible();
    await expect(image).toHaveAttribute("width","80");
    await expect(image).toHaveAttribute("height","120");
    if(cancel)await page.keyboard.press("Escape");
    await page.mouse.up();
    await expect(overlay.locator(".wordpad-picture-resize__preview")).toHaveCount(0);
  };
  await drag(true);
  await expect(image).toHaveAttribute("width","80");
  await expect(image).toHaveAttribute("height","120");
  await drag(false);
  await expect(image).toHaveAttribute("width","120");
  await expect(image).toHaveAttribute("height","180");
  await expect(image).toHaveAttribute("src",src);
  await expect(app.getByRole("status")).toHaveCount(0);
  // Resize and subsequent text edits share the native history order.
  await editor.evaluate(node=>{
    node.focus();
    const range=document.createRange();range.selectNodeContents(node.querySelector("p")!);range.collapse(false);
    const selection=window.getSelection()!;selection.removeAllRanges();selection.addRange(range);
  });
  await page.keyboard.insertText(" edited");
  await expect(editor.locator("p").first()).toHaveText("Resize picture edited");
  await page.keyboard.press("Control+z");
  await expect(editor.locator("p").first()).toHaveText("Resize picture");
  await expect(image).toHaveAttribute("width","120");
  await page.keyboard.press("Control+z");
  await expect(image).toHaveAttribute("width","80");
  await expect(image).toHaveAttribute("height","120");
  await expect(image).toHaveAttribute("src",src);
  await page.keyboard.press("Control+y");
  await expect(image).toHaveAttribute("width","120");
  await expect(image).toHaveAttribute("height","180");
  await page.keyboard.press("Control+y");
  await expect(editor.locator("p").first()).toHaveText("Resize picture edited");
  await page.keyboard.press("Control+z");
  await expect(editor.locator("p").first()).toHaveText("Resize picture");
  await expect(image).toHaveCount(1);
  await expect(image).toHaveAttribute("src",src);
  await expect(app.getByRole("status")).toHaveCount(0);
  await page.locator(".windows-desktop").evaluate(node=>{node.style.transform="";});
  await app.locator('[data-source-window-control="close"]').click();
  await app.getByRole("alertdialog",{name:"Save WordPad changes"}).getByRole("button",{name:"Yes",exact:true}).click();
  await expect(app).toHaveCount(0);
  await row.dblclick();
  await expect(image).toHaveAttribute("width","120");
  await expect(image).toHaveAttribute("height","180");
  await expect(image).toHaveAttribute("src",src);
  await expect(editor).toContainText("Resize picture");
  await expect(overlay).toHaveCount(0);
  await expect(app.getByRole("status")).toHaveCount(0);

  // Keyboard resizing uses the same geometry after reopening the document.
  await image.click();
  const right=overlay.locator('[data-test-wordpad-resize-handle="right"]');
  await right.press("ArrowRight");
  await expect(image).toHaveAttribute("width","128");
  await expect(image).toHaveAttribute("height","192");
  await right.press("ArrowUp");
  await expect(image).toHaveAttribute("width","128");
  await expect(image).toHaveAttribute("height","192");
  await expect(right,"Resize handle must survive native image replacement").toBeVisible();
  await expect(right).toBeFocused();
  await right.press("ArrowRight");
  await expect(image).toHaveAttribute("width","136");
  await expect(image).toHaveAttribute("height","204");
  await expect(right).toBeVisible();
  await expect(right).toBeFocused();
  await right.press("ArrowLeft");
  await expect(image).toHaveAttribute("width","128");
  await expect(image).toHaveAttribute("height","192");
  await expect(right).toBeVisible();
  await expect(right).toBeFocused();

  await right.press("Control+z");
  await expect(image).toHaveAttribute("width","136");
  await expect(image).toHaveAttribute("height","204");
  await expect(overlay).toHaveCount(0);
  await page.keyboard.press("Control+y");
  await expect(image).toHaveAttribute("width","128");
  await expect(image).toHaveAttribute("height","192");
  await image.click();
  await expect(right).toBeVisible();
  // Exercise trusted touch pointer events on the touch-enabled project,
  // rather than counting the mobile project's mouse gesture as touch.
  if(info.project.name==="chromium-mobile"){
    const client=await page.context().newCDPSession(page);
    const preview=overlay.locator(".wordpad-picture-resize__preview");
    const touchDrag=async(cancel:boolean)=>{
      const box=(await right.boundingBox())!;
      const x=box.x+box.width/2,y=box.y+box.height/2;
      await client.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
      await client.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x+20,y}]});
      await expect(preview).toBeVisible();
      await expect(image).toHaveAttribute("width","128");
      await expect(image).toHaveAttribute("height","192");
      await client.send("Input.dispatchTouchEvent",{type:cancel?"touchCancel":"touchEnd",touchPoints:[]});
      await expect(preview).toHaveCount(0);
    };
    try{
      await touchDrag(true);
      await expect(image).toHaveAttribute("width","128");
      await expect(image).toHaveAttribute("height","192");
      await touchDrag(false);
      await expect(image).toHaveAttribute("width","148");
      await expect(image).toHaveAttribute("height","222");
      await expect(image).toHaveAttribute("src",src);
    }finally{
      await client.send("Input.dispatchTouchEvent",{type:"touchCancel",touchPoints:[]}).catch(()=>{});
      await client.detach();
    }
  }
  await editor.click({position:{x:20,y:20}});
  await expect(overlay).toHaveCount(0);
  await expect(app.getByRole("status")).toHaveCount(0);
});


test("WordPad ribbon reflects selected formatting, mixed runs and paragraph state without mutating documents",async({page})=>{
  await page.goto("/?theme=winvista");
  await page.evaluate(async modulePath=>{
    const {mountWordpadEditorFixture}=await import(modulePath);
    mountWordpadEditorFixture();
  },"/@fs"+process.cwd().replace(/\\/g,"/")+"/tests/e2e/fixtures/wordpad-editor.tsx");
  await page.getByRole("button",{name:"Load formatted fixture"}).click();
  const editor=page.getByRole("textbox",{name:"WordPad document"});
  const ribbon=page.locator("[data-test-wordpad-ribbon]");
  const family=ribbon.getByRole("combobox",{name:"Font family"});
  const size=ribbon.getByRole("combobox",{name:"Font size"});
  const bold=ribbon.getByRole("button",{name:"Bold",exact:true});
  const center=ribbon.getByRole("button",{name:"Align center",exact:true});
  const list=ribbon.getByRole("combobox",{name:"List style"});
  const spacing=ribbon.getByRole("combobox",{name:"Line spacing"});
  const after=ribbon.getByRole("button",{name:"Toggle 10pt space after paragraphs"});
  const original=await editor.innerHTML();
  const select=async(which:string)=>editor.evaluate((node,which)=>{
    node.focus();
    const range=document.createRange();
    const first=node.querySelector("p")!;
    if(which==="plain")range.selectNodeContents(first.lastChild!);
    else if(which==="mixed")range.selectNodeContents(first);
    else if(which==="list")range.selectNodeContents(node.querySelector("li p")!);
    else range.selectNodeContents(first.querySelector("span")!);
    const selection=window.getSelection()!;
    selection.removeAllRanges();selection.addRange(range);
    document.dispatchEvent(new Event("selectionchange"));
  },which);
  await select("bold");
  await expect(family).toHaveValue("Georgia");
  await expect(size).toHaveValue("18");
  await expect(bold).toHaveAttribute("aria-pressed","true");
  await expect(center).toHaveAttribute("aria-pressed","true");
  await expect(spacing).toHaveValue("1.5");
  await expect(after).toHaveAttribute("aria-pressed","false");
  await expect(list).toHaveValue("none");
  await select("plain");
  await expect(family).toHaveValue("Arial");
  await expect(size).toHaveValue("11");
  await expect(bold).toHaveAttribute("aria-pressed","false");
  await select("mixed");
  await expect(family).toHaveValue("");
  await expect(size).toHaveValue("");
  await expect(bold).toHaveAttribute("aria-pressed","mixed");
  await expect(center).toHaveAttribute("aria-pressed","true");
  await expect(ribbon.getByRole("button",{name:"Grow font",exact:true})).toBeDisabled();
  await select("list");
  await expect(list).toHaveValue("upper-roman");
  await expect(spacing).toHaveValue("1.15");
  await expect(after).toHaveAttribute("aria-pressed","true");
  await expect(bold).toHaveAttribute("aria-pressed","false");
  expect(await editor.innerHTML()).toBe(original);
  await page.getByRole("button",{name:"Load fixture",exact:true}).click();
  await expect(list).toHaveValue("none");
  await expect(size).toHaveValue("11");
});


test("WordPad collapsed caret reflects pending typing marks without changing existing text",async({page})=>{
  await page.goto("/?theme=winvista");
  await page.evaluate(async modulePath=>{
    const {mountWordpadEditorFixture}=await import(modulePath);
    mountWordpadEditorFixture();
  },"/@fs"+process.cwd().replace(/\\/g,"/")+"/tests/e2e/fixtures/wordpad-editor.tsx");
  await page.getByRole("button",{name:"Load fixture",exact:true}).click();
  const editor=page.getByRole("textbox",{name:"WordPad document"});
  const ribbon=page.locator("[data-test-wordpad-ribbon]");
  const bold=ribbon.getByRole("button",{name:"Bold",exact:true});
  const italic=ribbon.getByRole("button",{name:"Italic",exact:true});
  const caret=async(atEnd:boolean)=>editor.evaluate((node,end)=>{
    node.focus();const range=document.createRange();
    range.selectNodeContents(node.querySelector("p")!);range.collapse(!end);
    const selection=window.getSelection()!;selection.removeAllRanges();selection.addRange(range);
    document.dispatchEvent(new Event("selectionchange"));
  },atEnd);
  await caret(true);
  const original=await editor.innerHTML();
  await expect(bold).toHaveAttribute("aria-pressed","false");
  await bold.click();
  await expect(bold).toHaveAttribute("aria-pressed","true");
  await italic.click();
  await expect(bold).toHaveAttribute("aria-pressed","true");
  await expect(italic).toHaveAttribute("aria-pressed","true");
  expect(await editor.innerHTML()).toBe(original);
  await page.keyboard.insertText(" Styled");
  await expect(editor).toHaveText("Alpha Beta Styled");
  const marks=await editor.evaluate(node=>{
    const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
    const result:{text:string;bold:boolean;italic:boolean}[]=[];
    for(let text=walker.nextNode();text;text=walker.nextNode()){
      const css=getComputedStyle(text.parentElement!);
      result.push({text:text.textContent??"",bold:Number(css.fontWeight)>=600,italic:css.fontStyle==="italic"});
    }
    return result;
  });
  expect(marks.filter(run=>run.bold&&run.italic).map(run=>run.text).join("")).toBe(" Styled");
  expect(marks.filter(run=>!run.bold&&!run.italic).map(run=>run.text).join("")).toBe("Alpha Beta");
  await caret(false);
  await expect(bold).toHaveAttribute("aria-pressed","false");
  await expect(italic).toHaveAttribute("aria-pressed","false");
  await expect(page.locator("[data-test-wordpad-snapshot]")).toHaveAttribute("data-omitted","false");
});


test("WordPad original font inventory and bundled faces load with selection-aware labels",async({page})=>{
  await page.goto("/?theme=winvista");
  await page.evaluate(async modulePath=>{
    const {mountWordpadEditorFixture}=await import(modulePath);
    mountWordpadEditorFixture();
  },"/@fs"+process.cwd().replace(/\\/g,"/")+"/tests/e2e/fixtures/wordpad-editor.tsx");
  await page.getByRole("button",{name:"Load fixture",exact:true}).click();
  const editor=page.getByRole("textbox",{name:"WordPad document"});
  const ribbon=page.locator("[data-test-wordpad-ribbon]");
  const family=ribbon.getByRole("combobox",{name:"Font family"});
  const snapshot=page.locator("[data-test-wordpad-snapshot]");
  // Exact frozen Vista inherited artwork; native selects retain their semantics.
  for(const [selector,src] of [
    ['label[title="List style"] img',"/assets/images/ribbon-text-list.09baadd4.webp"],
    ['label[title="Line spacing"] img',"/assets/images/ribbon-text-lineheight.98e1e288.webp"],
    ['button[aria-label="Date and time"] img',"/assets/images/ribbon-datetime.70cd13e3.webp"]
  ]){
    const image=ribbon.locator(selector);
    await expect(image).toHaveCount(1);
    await expect(image).toHaveAttribute("src",src);
    await expect.poll(()=>image.evaluate(node=>(node as HTMLImageElement).complete&&(node as HTMLImageElement).naturalWidth>0)).toBe(true);
  }
  await expect(ribbon.getByRole("combobox",{name:"List style"})).toBeEnabled();
  await expect(ribbon.getByRole("combobox",{name:"Line spacing"})).toBeEnabled();
  await expect(family).toHaveValue("Arial");
  await expect(ribbon.getByRole("combobox",{name:"Font size"})).toHaveValue("11");
  // The frozen Home render sets explicit combobox widths and horizontal large Insert controls.
  const geometry=await ribbon.evaluate(node=>{
    const family=node.querySelector('[aria-label="Font family"]')!.getBoundingClientRect();
    const size=node.querySelector('[aria-label="Font size"]')!.getBoundingClientRect();
    const picture=node.querySelector('[aria-label="Picture"]')!.getBoundingClientRect();
    const date=node.querySelector('[aria-label="Date and time"]')!.getBoundingClientRect();
    const art=node.querySelector('[aria-label="Picture"] .wordpad-ribbon__large-art')!.getBoundingClientRect();
    return {family:family.width,size:size.width,pictureTop:picture.top,dateTop:date.top,
      pictureLeft:picture.left,pictureRight:picture.right,dateLeft:date.left,dateRight:date.right,
      artWidth:art.width,artHeight:art.height,pictureHeight:picture.height};
  });
  expect(geometry.family).toBe(128);
  expect(geometry.size).toBe(48);
  expect(geometry.pictureTop).toBe(geometry.dateTop);
  expect(geometry.pictureRight<=geometry.dateLeft||geometry.dateRight<=geometry.pictureLeft).toBe(true);
  expect(geometry.artWidth).toBe(32);
  expect(geometry.artHeight).toBe(32);
  expect(geometry.pictureHeight).toBeGreaterThanOrEqual(64);
  for(const label of ["Picture","Date and time"]){
    const control=ribbon.getByRole("button",{name:label,exact:true});
    await expect(control.locator(":scope > span:last-child")).toHaveText(label);
    await expect(control).toBeDisabled(); // This editor-only fixture deliberately has no insertion callbacks.
  }
  await expect(family.locator("option:not(:disabled)")).toHaveText([
    "Arial","Brush Script MT","Courier New","DOS VGA","Garamond","Georgia",
    "Lucida Console","Segoe Print","Tahoma","Times New Roman","Trebuchet MS","Verdana"
  ]);
  for(const [label,alias] of [["DOS VGA","dos-vga"],["Lucida Console","lucidacons"],["Segoe Print","segoepr"]]){
    await editor.evaluate(node=>{
      node.focus();
      const range=document.createRange();range.selectNodeContents(node.querySelector("p")!);
      const selection=window.getSelection()!;selection.removeAllRanges();selection.addRange(range);
      document.dispatchEvent(new Event("selectionchange"));
    });
    await family.selectOption(label);
    await expect(family).toHaveValue(label);
    await expect(snapshot).toContainText(new RegExp("font-family:\\s*[\"']?"+alias,"i"));
    const loaded=await page.evaluate(async name=>{
      const faces=await document.fonts.load('11pt "'+name+'"',"Alpha Beta");
      return faces.some(face=>face.status==="loaded"&&face.family.replace(/["']/g,"")===name);
    },alias);
    expect(loaded).toBe(true);
    await expect(snapshot).toHaveAttribute("data-omitted","false");
    await expect(editor).toHaveText("Alpha Beta");
  }
});


test("WordPad source paper geometry fills short documents and scrolls long documents",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/?theme=winvista");
  await page.evaluate(async modulePath=>{
    const {mountWordpadEditorFixture}=await import(modulePath);
    mountWordpadEditorFixture();
  },"/@fs"+process.cwd().replace(/\\/g,"/")+"/tests/e2e/fixtures/wordpad-editor.tsx");
  await page.getByRole("button",{name:"Load fixture",exact:true}).click();
  const editor=page.getByRole("textbox",{name:"WordPad document"});
  const measure=()=>editor.evaluate(node=>{
    const paper=node as HTMLElement,scroll=paper.closest(".wordpad__editor-scroll") as HTMLElement;
    const css=getComputedStyle(paper),outer=getComputedStyle(scroll);
    return {width:paper.offsetWidth,height:paper.offsetHeight,
      availableWidth:scroll.clientWidth-parseFloat(outer.paddingLeft)-parseFloat(outer.paddingRight),
      availableHeight:scroll.clientHeight-parseFloat(outer.paddingTop)-parseFloat(outer.paddingBottom),
      padding:[css.paddingTop,css.paddingRight,css.paddingBottom,css.paddingLeft],
      shadow:css.boxShadow,scrollHeight:scroll.scrollHeight,clientHeight:scroll.clientHeight};
  });
  const wide=await measure();
  expect(wide.padding).toEqual(["12px","16px","12px","16px"]);
  expect(wide.shadow).toContain("0px 0px 4px");
  expect(wide.width).toBe(816);
  expect(wide.height).toBeGreaterThanOrEqual(wide.availableHeight-1);
  await page.setViewportSize({width:640,height:640});
  await expect.poll(async()=>{const m=await measure();return Math.abs(m.width-m.availableWidth);}).toBeLessThanOrEqual(1);
  const narrow=await measure();
  expect(narrow.height).toBeGreaterThanOrEqual(narrow.availableHeight-1);
  await editor.evaluate(node=>{
    for(let index=0;index<80;index++){
      const p=document.createElement("p");p.textContent="Paragraph "+index;node.append(p);
    }
  });
  await expect.poll(async()=>{const m=await measure();return m.scrollHeight-m.clientHeight;}).toBeGreaterThan(300);
  await expect(editor).toContainText("Paragraph 79");
});


for(const theme of ["win7","basic-1","win10","win11","win11dark"] as const){
  test(theme+" Explorer navigation uses frozen inherited and theme-specific library artwork",async({page})=>{
    await page.setViewportSize({width:1280,height:900});
    await page.goto("/?theme="+theme);
    await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
    await page.locator('[data-test-desktop-icon="computer"]').dblclick();
    const nav=page.locator('[data-test-window="computer"] .explorer-navigation');
    await expect(nav).toBeVisible();
    const inherited=theme==="win7"||theme==="basic-1";
    const generic=theme==="win10"?"folder-win10.294665f0.webp":"folder-win11.49360b7d.webp";
    const icons:Record<string,string>={
      Desktop:"desktop.96562ad8.webp",
      Music:inherited?"folder-music.13dae089.webp":generic,
      Pictures:inherited?"folder-pics.eb5e2e2d.webp":generic,
      Videos:inherited?"folder-videos.000240aa.webp":generic
    };
    if(inherited){
      icons.Documents="folder-docs.8b560e2f.webp";
      icons.Downloads="folder-downloads.330f8485.webp";
    }else if(theme==="win10"){
      icons.Documents="folder-docs-win10.945f0032.webp";
      icons.Downloads="folder-downloads-win10.edfd2047.webp";
    }else{
      icons.Documents="folder-docs-win11.18b5729b.webp";
      icons.Downloads="folder-downloads-win11.f675795b.webp";
    }
    for(const [label,file] of Object.entries(icons)){
      const button=nav.getByRole("button",{name:label,exact:true});
      const image=button.locator("img");
      await expect(image).toHaveAttribute("src","/assets/images/"+file);
      await expect.poll(()=>image.evaluate(node=>(node as HTMLImageElement).complete&&(node as HTMLImageElement).naturalWidth>0)).toBe(true);
    }
    const disk=nav.getByRole("button",{name:/\(C:\)/});
    const diskArt=disk.locator("img");
    await expect(diskArt).toHaveAttribute("src","/assets/images/"+(inherited?"disk-os.1f1c9bad.webp":theme==="win10"?"disk-os-win10.48489358.webp":"disk-os-win11.4aee0d0a.webp"));
    await expect.poll(()=>diskArt.evaluate(node=>(node as HTMLImageElement).complete&&(node as HTMLImageElement).naturalWidth>0)).toBe(true);
    const documents=nav.getByRole("button",{name:"Documents",exact:true});
    await documents.click();
    await expect(documents).toHaveAttribute("aria-current","location");
    const music=nav.getByRole("button",{name:"Music",exact:true});
    await music.click();
    await expect(music).toHaveAttribute("aria-current","location");
    await expect(documents).not.toHaveAttribute("aria-current","location");
  });
}


for(const theme of ["win31","win95","win98","win2k"] as const){
  test(theme+" Explorer navigation uses classic source artwork and real folders",async({page})=>{
    await page.setViewportSize({width:1280,height:900});
    await page.goto("/?theme="+theme);
    await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
    await page.locator('[data-test-desktop-icon="computer"]').dblclick();
    const nav=page.locator('[data-test-window="computer"] .explorer-navigation');
    await expect(nav).toBeVisible();
    const is31=theme==="win31";
    const docs=is31?"folder-docs-win31.c67d23c2.webp":"folder-docs-win2k.45d68887.webp";
    const downloads=is31?"folder-win31.b89c5077.webp":theme==="win2k"?"folder-win2k.6bea372b.webp":"folder-win95.dde31877.webp";
    const icons={Desktop:is31?"desktop-win31.6a532fb7.webp":"desktop-win2k.fc71d2d0.webp",Documents:docs,Downloads:downloads,Music:docs,Pictures:docs,Videos:docs};
    for(const [label,file] of Object.entries(icons)){
      const img=nav.getByRole("button",{name:label,exact:true}).locator("img");
      await expect(img).toHaveAttribute("src","/assets/images/"+file);
      await expect.poll(()=>img.evaluate(node=>(node as HTMLImageElement).complete&&(node as HTMLImageElement).naturalWidth>0)).toBe(true);
    }
    const disk=nav.getByRole("button",{name:/\(C:\)/}).locator("img");
    await expect(disk).toHaveAttribute("src","/assets/images/"+(is31?"disk-data-win31.ceda1377.webp":"disk-os-win2k.95d46e4b.webp"));
    await expect.poll(()=>disk.evaluate(node=>(node as HTMLImageElement).complete&&(node as HTMLImageElement).naturalWidth>0)).toBe(true);
    const downloadsButton=nav.getByRole("button",{name:"Downloads",exact:true});
    const documentsButton=nav.getByRole("button",{name:"Documents",exact:true});
    await downloadsButton.click();
    await expect(downloadsButton).toHaveAttribute("aria-current","location");
    await documentsButton.click();
    await expect(documentsButton).toHaveAttribute("aria-current","location");
    await expect(downloadsButton).not.toHaveAttribute("aria-current","location");
  });
}


// Exercise the same source navigation contract in every mounted Computer
// overview scenario, without adding another Guest boot for each theme.
async function verifySharedComputerNavigation(page:Page){
  const nav=page.locator('[data-test-window="computer"] .explorer-navigation');
  const quick=nav.locator('[data-test-explorer-navigation-group="Quick access"]');
  const computer=nav.locator('[data-test-explorer-navigation-group="Computer"]');
  const q=quick.getByRole("button",{name:"Toggle Quick access treeview"});
  const d=computer.getByRole("button",{name:"Toggle Computer treeview"});
  const docs=quick.getByRole("button",{name:"Documents",exact:true});
  const drive=computer.getByRole("button",{name:"System (C:)",exact:true});
  const home=computer.getByRole("button",{name:"Computer",exact:true});
  await expect(quick.locator(".treeview__collapse-body button")).toHaveText([
    "Desktop","Downloads","Documents","Music","Pictures","Videos","Games"
  ]);
  await expect(q).toHaveAttribute("aria-expanded","true");
  await expect(d).toHaveAttribute("aria-expanded","true");
  await expect(computer.getByRole("button",{name:"DVD RW Drive (Z:)",exact:true})).toBeDisabled();
  await docs.click();
  await expect(docs).toHaveAttribute("aria-current","location");
  const theme=await page.locator("[data-test-main-screen]").getAttribute("data-theme");

  const games=quick.getByRole("button",{name:"Games",exact:true});
  await expect(games).toBeEnabled();
  const gamesFile=theme==="win31"?"games-win31.40b6ae82.webp":
    theme==="win95"||theme==="win98"||theme==="win2k"?"games-win2k.4f15470b.webp":
    theme?.startsWith("winxp")||theme==="winLP"||theme==="winLS"||theme==="winW"?"games-winxp.7f048588.webp":
    theme==="win10"?"games-win10.63f82076.webp":
    theme==="win11"||theme==="win11dark"?"games-win11.d339e9be.webp":
    theme==="macos"?"games-mac.ab9386a2.webp":
    theme==="chromeos"?"games-chromeos.f10159f6.webp":
    theme==="ubuntu"?"games-ubuntu.e225c0ad.svg":
    theme==="kubuntu"?"games-kubuntu.ecf7fe29.webp":
    theme==="aeroNoir"?"games-aeroNoir.f44a45a2.webp":
    theme==="oxygen"?"games-oxygen.a7191448.webp":
    theme==="onebit"?"games-onebit.22a418cd.svg":"games.e71bd970.webp";
  await expect(games.locator("img")).toHaveAttribute("src","/assets/images/"+gamesFile);
  await expect.poll(()=>games.locator("img").evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await expect(nav.locator('[data-test-explorer-navigation-group="Network"]')).toHaveCount(0);
  const angle=theme==="win10"||theme==="win11"||theme==="win11dark"||theme==="chromeos";
  const glyph=q.locator("[data-test-explorer-disclosure]");
  await expect(glyph).toHaveAttribute("data-test-explorer-disclosure",angle?"angle":"caret");
  if(theme!=="chromeos"){
    await expect(q).toHaveCSS("width","16px");
    await expect(q).toHaveCSS("height","16px");
  }
  if(!theme?.startsWith("winxp")){
    const degrees=()=>glyph.evaluate(el=>{
      const matrix=new DOMMatrix(getComputedStyle(el).transform);
      return Math.round(Math.atan2(matrix.b,matrix.a)*180/Math.PI);
    });
    await expect.poll(degrees).toBe(angle?90:45);
    await q.click();
    await expect(q).toHaveAttribute("aria-expanded","false");
    await expect.poll(degrees).toBe(0);
    await q.click();
    await expect(q).toHaveAttribute("aria-expanded","true");
    await expect.poll(degrees).toBe(angle?90:45);
    await docs.click();
  }
  await expect(docs).toHaveCSS("gap","4px");
  await expect(nav).toHaveCSS("width","200px");
  for(const icon of [quick.locator(".explorer-vista-group-label img"),docs.locator("img"),home.locator("img"),drive.locator("img")]){
    await expect(icon).toHaveCSS("width","16px");
    await expect(icon).toHaveCSS("height","16px");
  }
  const body=quick.locator(".treeview__collapse-body");
  const inset=theme?.startsWith("winxp")?"8px":theme==="chromeos"?"0px":
    await page.locator("html").evaluate(el=>parseFloat(getComputedStyle(el).fontSize)*1.75+"px");
  await expect(body).toHaveCSS("padding-inline-start",inset);

  const favoriteFile=theme==="win10"||theme==="win11"||theme==="win11dark"||theme==="macos"
    ?"favorites-win10.56c1ea37.webp"
    :theme==="chromeos"?"favorites-chromeos.e5a09faa.svg"
    :theme==="ubuntu"||theme==="kubuntu"?"favorite-ubuntu.e5c0b210.svg"
    :theme==="onebit"?"favorites-onebit.29fdee64.svg":"favorites.dd995bcb.webp";
  const favorite=quick.locator(".explorer-vista-group-label img");
  await expect(favorite).toHaveAttribute("src","/assets/images/"+favoriteFile);
  await expect.poll(()=>favorite.evaluate(el=>(el as HTMLImageElement).complete&&(el as HTMLImageElement).naturalWidth>0)).toBe(true);
  if(theme&&["win7","base","aero-1","aero-2","aero-3","aero-4","basic-1"].includes(theme)){
    await expect(docs).toHaveCSS("border-top-color","rgb(125, 162, 206)");
    await expect(docs).toHaveCSS("border-top-left-radius","3px");
    await expect(docs).toHaveCSS("background-image",/rgb\(193, 220, 252\)/);
  }else if(theme==="win10"){
    await expect(docs).toHaveCSS("background-color","rgb(204, 232, 255)");
    await expect(docs).toHaveCSS("border-top-color","rgb(137, 202, 255)");
    await expect(nav).toHaveCSS("padding-right","2px");
    await page.locator("html").evaluate(el=>el.setAttribute("dir","rtl"));
    await expect(nav).toHaveCSS("padding-left","2px");
    await page.locator("html").evaluate(el=>el.setAttribute("dir","ltr"));
  }else if(theme==="win11"||theme==="win11dark"){
    const dark=theme==="win11dark";
    await expect(docs).toHaveCSS("background-color",dark?"rgba(0, 0, 0, 0.133)":"rgb(204, 232, 255)");
    await expect(docs).toHaveCSS("color",dark?"rgb(255, 255, 255)":"rgb(26, 26, 26)");
    await expect(docs).toHaveCSS("border-top-left-radius","2px");
    await expect(nav).toHaveCSS("background-color",dark?"rgb(36, 36, 36)":"rgb(249, 249, 249)");
    const expectedAccent=await docs.evaluate(el=>{
      const probe=document.createElement("span");
      probe.style.color="var(--theme-color,#0078d7)";
      el.append(probe);
      const color=getComputedStyle(probe).color;
      probe.remove();
      return color;
    });
    await expect(docs).toHaveCSS("border-top-color",expectedAccent);
  }else if(theme==="win8"||theme==="win81"){
    await expect(docs).toHaveCSS("background-color","rgba(146, 200, 253, 0.4)");
    await expect(docs).toHaveCSS("box-shadow",/rgb\(88, 177, 252\)/);
    await expect(docs).toHaveCSS("margin-bottom","1px");
  }else if(theme&&["winxp","winxpE","winxpG","winxpN","winxpR","winxpS","winxpZ"].includes(theme)){
    const xpPaint:Record<string,[string,string,string,string]> = {
      winxp:["rgb(49, 106, 197)","rgb(255, 255, 255)","rgb(214, 223, 247)","rgb(192, 211, 247)"],
      winxpE:["rgb(62, 157, 232)","rgb(255, 255, 255)","rgb(235, 239, 242)","rgb(77, 148, 204)"],
      winxpG:["rgb(147, 160, 112)","rgb(255, 255, 255)","rgb(246, 246, 236)","rgb(224, 231, 184)"],
      winxpN:["rgb(94, 129, 188)","rgb(255, 255, 255)","rgb(255, 255, 255)","rgb(125, 137, 147)"],
      winxpR:["rgb(51, 94, 168)","rgb(255, 255, 255)","rgb(255, 255, 255)","rgb(128, 191, 237)"],
      winxpS:["rgb(187, 183, 199)","rgb(0, 0, 0)","rgb(240, 241, 245)","rgb(214, 215, 224)"],
      winxpZ:["rgb(190, 190, 190)","rgb(0, 0, 0)","rgb(241, 238, 233)","rgb(255, 166, 104)"]
    };
    const [accent,selected,body,header]=xpPaint[theme];
    const label=docs.locator(".treeview__button-label");
    await expect(label).toHaveCSS("background-color",accent);
    await expect(label).toHaveCSS("color",selected);
    await expect(docs).toHaveCSS("background-color","rgba(0, 0, 0, 0)");
    await expect(quick.locator(".treeview__collapse-body")).toHaveCSS("background-color",body);
    await expect.poll(()=>quick.locator(".treeview__collapse-header").evaluate(el=>getComputedStyle(el).backgroundImage)).toContain(header);
    await expect(q).toHaveCSS("border-top-left-radius","50%");
    await expect(q).toHaveCSS("transform","matrix(1, 0, 0, -1, 0, 0)");
    await expect(q).toHaveCSS("position","absolute");
    await expect(q).toHaveCSS("right","8px");
    await page.locator("html").evaluate(el=>el.setAttribute("dir","rtl"));
    await expect(q).toHaveCSS("left","8px");
    await page.locator("html").evaluate(el=>el.setAttribute("dir","ltr"));
  }else if(theme&&["basic-2","basic-3","basic-4"].includes(theme)){
    const basicAccent:Record<string,string>={"basic-2":"rgb(10, 36, 106)","basic-3":"rgb(128, 0, 128)","basic-4":"rgb(0, 0, 0)"};
    await expect(docs).toHaveCSS("background-color",basicAccent[theme]);
    await expect(docs).toHaveCSS("color","rgb(255, 255, 255)");
    await expect(docs).toHaveCSS("outline-style","dotted");
    await expect(docs).toHaveCSS("outline-color","rgb(255, 255, 51)");
    if(theme==="basic-3"){
      await expect(nav).toHaveCSS("background-color","rgb(0, 0, 0)");
      await expect(q).toHaveCSS("color","rgb(255, 255, 255)");
    }
    if(theme==="basic-4")await expect(docs).toHaveCSS("font-weight","600");
  }else if(theme==="winLP"||theme==="winLS"||theme==="winW"){
    const historicalPaint={winLP:["rgb(132, 185, 236)","rgb(255, 255, 255)"],winLS:["rgb(241, 193, 138)","rgb(0, 0, 0)"],winW:["rgb(205, 211, 225)","rgb(0, 0, 0)"]};
    const [background,textColor]=historicalPaint[theme];
    await expect(docs).toHaveCSS("background-color",background);
    await expect(docs).toHaveCSS("color",textColor);
    if(theme==="winW")await expect(docs).toHaveCSS("border-top-color","rgb(56, 101, 154)");
  }else if(theme==="macos"){
    await expect(nav).toHaveCSS("background-color","rgb(56, 56, 56)");
    await expect(docs).toHaveCSS("background-color","rgb(4, 81, 208)");
    await expect(docs).toHaveCSS("border-top-left-radius","3px");
    await expect(nav).toHaveCSS("padding-left","8px");
  }else if(theme==="chromeos"){
    await expect(nav).toHaveCSS("background-color","rgb(250, 250, 250)");
    await expect(docs).toHaveCSS("background-color","rgb(216, 223, 240)");
    await expect(docs).toHaveCSS("color","rgb(37, 79, 174)");
    await expect(docs).toHaveCSS("padding-left","30px");
    await expect(q).toHaveCSS("width","30px");
    expect(await docs.evaluate(el=>getComputedStyle(el,"::after").content)).toBe("none");
    await page.locator("html").evaluate(el=>el.setAttribute("dir","rtl"));
    await expect(docs).toHaveCSS("padding-right","30px");
    await page.locator("html").evaluate(el=>el.setAttribute("dir","ltr"));
  }else if(theme==="ubuntu"||theme==="kubuntu"||theme==="aeroNoir"||theme==="oxygen"){
    const accents={ubuntu:"#f0b85b",kubuntu:"#5986ca",aeroNoir:"#6bc35b",oxygen:"#b3e165"};
    const expectedAccent=await docs.evaluate((el,fallback)=>{
      const probe=document.createElement("span");
      probe.style.color="var(--theme-color,"+fallback+")";
      el.append(probe);
      const color=getComputedStyle(probe).color;
      probe.remove();
      return color;
    },accents[theme]);
    await expect(docs).toHaveCSS("color",theme==="ubuntu"?"rgb(249, 249, 249)":"rgb(255, 255, 255)");
    if(theme==="oxygen"){
      const overlay=await docs.evaluate(el=>{
        const style=getComputedStyle(el,"::before");
        return {opacity:style.opacity,background:style.backgroundColor,radius:style.borderTopLeftRadius};
      });
      expect(overlay).toEqual({opacity:"0.7",background:expectedAccent,radius:"4px"});
      await expect(nav).toHaveCSS("background-color","rgb(42, 46, 50)");
    }else{
      await expect(docs).toHaveCSS("background-color",expectedAccent);
      if(theme==="aeroNoir"){
        await expect(docs).toHaveCSS("border-top-color",expectedAccent);
        await expect(docs).toHaveCSS("backdrop-filter","brightness(0.7)");
        await expect(docs).toHaveCSS("border-top-left-radius","3px");
      }else{
        await expect(nav).toHaveCSS("background-color",theme==="ubuntu"?"rgb(44, 44, 44)":"rgb(42, 46, 50)");
      }
    }
  }else if(theme==="onebit"){
    await expect(nav).toHaveCSS("background-color","rgb(53, 43, 48)");
    await expect(docs).toHaveCSS("background-color","rgb(230, 212, 191)");
    await expect(docs).toHaveCSS("color","rgb(53, 43, 48)");
    await expect(docs.locator("img")).toHaveCSS("filter",/brightness/);
    await expect(nav).toHaveCSS("border-right-width","2px");
    await page.locator("html").evaluate(el=>el.setAttribute("dir","rtl"));
    await expect(nav).toHaveCSS("border-left-width","2px");
    await page.locator("html").evaluate(el=>el.setAttribute("dir","ltr"));
  }else if(theme&&["win31","win95","win98","win2k"].includes(theme)){
    const classicAccent:Record<string,string>={win31:"rgb(8, 10, 189)",win95:"rgb(0, 0, 123)",win98:"rgb(6, 8, 166)",win2k:"rgb(8, 39, 103)"};
    await expect(docs).toHaveCSS("background-color",classicAccent[theme]);
    await expect(docs).toHaveCSS("color","rgb(255, 255, 255)");
    await expect(docs).toHaveCSS("outline-style","dotted");
    await expect(docs).toHaveCSS("outline-color","rgb(255, 255, 51)");
  }
  await q.click();
  await expect(q).toHaveAttribute("aria-expanded","false");
  await expect(quick.locator(".treeview__collapse-body")).toBeHidden();
  await expect(quick.locator('button[aria-current="location"]')).toHaveCount(1);
  await expect(drive).toBeVisible();
  await d.click();
  await expect(computer.locator(".treeview__collapse-body")).toBeHidden();
  await q.click();
  await expect(docs).toHaveAttribute("aria-current","location");
  await home.click();
  await expect(home).toHaveAttribute("aria-current","location");
  await expect(d).toHaveAttribute("aria-expanded","false");
  await d.click();
  await drive.click();
  await expect(drive).toHaveAttribute("aria-current","location");
  await page.setViewportSize({width:390,height:844});
  await expect(nav).toHaveCSS("overflow-x","auto");
  await d.click();
  await expect(computer.locator(".treeview__collapse-body")).toBeHidden();
  await expect(computer.locator('button[aria-current="location"]')).toHaveCount(1);
  await d.click();
  await expect(drive).toHaveAttribute("aria-current","location");
  if(theme==="win7"||theme==="winxp"||theme==="win11dark"||theme==="onebit"){
    const win=page.locator('[data-test-window="computer"]');
    await games.click();
    const library=win.locator("[data-test-games-root]");
    await expect(library).toHaveAttribute("data-source-path","shell:games");
    await expect(win.locator("[data-test-explorer]")).toHaveAttribute("data-source-virtual-location","shell:games");
    await expect(win).toHaveAttribute("aria-label","Games");
    await expect(win.locator(".windows-window__title")).toHaveText("Games");
    await expect(win.locator(".windows-window__titlebar img").first()).toHaveAttribute("src","/assets/images/"+gamesFile);
    await expect(page.locator('[data-test-window="games"]')).toHaveCount(0);
    await expect(library.locator('[data-test-offline-game="minesweeper"]')).toBeEnabled();
    await expect(library.locator('[data-test-offline-game="chess"]')).toBeDisabled();
    await expect(library.locator(".windows-games__toolbar button:enabled")).toHaveCount(0);
    await expect(win.locator("[data-windows-os-drop-directory]")).toHaveCount(0);
    await expect(nav).toHaveCount(0);
    await library.getByRole("button",{name:"Back",exact:true}).click();
    await expect(drive).toHaveAttribute("aria-current","location");
    await expect(win).toHaveAttribute("aria-label","Computer");
    await win.getByRole("button",{name:"Forward",exact:true}).click();
    await expect(library).toBeVisible();
    await library.getByRole("button",{name:"Back",exact:true}).click();
    await expect(drive).toHaveAttribute("aria-current","location");
    await expect(win).toHaveAttribute("aria-label","Computer");
    if(theme==="win7"){
      await games.click();
      await library.locator('[data-test-offline-game="minesweeper"]').click();
      await expect(page.locator('[data-test-window="minesweeper"] [data-test-minesweeper]')).toBeVisible();
    }
  }
}

for(const theme of ["win10","win11","win11dark","aero-1","aero-2","aero-3","aero-4","basic-1","basic-2","basic-3","basic-4","base","win7","win8","win81"] as const){
  test(theme+" Computer overview groups actual mounted disks and guards the virtual root",async({page})=>{
    await page.setViewportSize({width:1280,height:900});
    await page.addInitScript(()=>{
      Object.defineProperty(navigator.storage,"estimate",{configurable:true,value:async()=>({quota:4096,usage:1024})});
    });
    await page.goto("/?theme="+theme);
    await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
    await page.locator('[data-test-desktop-icon="computer"]').dblclick();
    const win=page.locator('[data-test-window="computer"]');
    const explorer=win.locator("[data-test-explorer]");
    const disk=win.locator('[data-test-computer-mounted-disk="/EXTERNAL/computer/drive0"]');
    const optical=win.locator("[data-test-computer-optical-device]");
    const toolbar=win.locator(".explorer-command");
    const home=win.locator(".explorer-navigation").getByRole("button",{name:"Computer",exact:true});
    await expect(explorer).toHaveAttribute("data-source-computer-overview","");
    await expect(home).toHaveAttribute("aria-current","location");
    await expect(disk).toHaveAttribute("aria-label","System (C:)");
    const inheritedAddress=theme==="base"||theme.startsWith("aero-")||theme.startsWith("basic-");
    if(inheritedAddress){
      const address=win.locator(".explorer-address");
      const history=address.getByRole("navigation",{name:"Folder history"});
      await expect(history.getByRole("button",{name:"Back",exact:true})).toBeDisabled();
      await expect(history.getByRole("button",{name:"Forward",exact:true})).toBeDisabled();
      await expect(history.getByRole("button",{name:"Back",exact:true})).toHaveCSS("width","27px");
      await expect(history.getByRole("button",{name:"Back",exact:true})).toHaveCSS("background-position-y","-81px");
      await expect(address.getByRole("button",{name:"Up",exact:true})).toHaveCount(0);
      const crumbs=address.getByRole("navigation",{name:"Folder path"});
      await expect(crumbs.getByRole("button",{name:"Computer",exact:true})).toHaveAttribute("aria-current","location");
      await expect(address.locator(".explorer-address__location-wrapper")).toHaveCSS("height","25px");
      const refresh=address.getByRole("button",{name:"Reload current folder"});
      await expect(refresh.locator("img")).toHaveAttribute("src","/assets/images/fileexplorer-refresh.7f376545.webp");
      if(theme==="basic-2"||theme==="basic-3"||theme==="basic-4"){
        await expect(crumbs).toHaveCSS("background-color",theme==="basic-2"?"rgb(212, 208, 200)":theme==="basic-3"?"rgb(0, 0, 0)":"rgb(255, 255, 255)");
        await expect(refresh).toHaveCSS("background-image",/linear-gradient/);
        if(theme==="basic-3")await expect(crumbs.getByRole("button",{name:"Computer",exact:true})).toHaveCSS("color","rgb(255, 255, 255)");
        if(theme==="basic-4")await expect(crumbs.getByRole("button",{name:"Computer",exact:true})).toHaveCSS("font-weight","600");
      }else if(theme==="basic-1"){
        await expect(address.locator(".explorer-address__location-wrapper")).toHaveCSS("border-bottom-color","rgb(169, 180, 191)");
      }else{
        await expect(address.locator(".explorer-address__location-wrapper")).toHaveCSS("border-top-color","rgba(0, 0, 0, 0.667)");
      }
    }
    const modernHistory=theme==="win8"||theme==="win81"||theme==="win10"||theme==="win11"||theme==="win11dark";
    if(modernHistory){
      const address=win.locator(".explorer-address");
      const history=address.getByRole("navigation",{name:"Folder history"});
      await expect(history).toHaveAttribute("data-history-glyph",theme==="win8"||theme==="win81"?"solid":"line");
      const back=history.getByRole("button",{name:"Back",exact:true});
      await expect(back).toBeDisabled();
      await expect(back).toHaveCSS("width",theme==="win11"||theme==="win11dark"?"32px":"26px");
      await expect(address.getByRole("button",{name:"Up",exact:true})).toHaveCount(0);
      await expect(address.getByRole("navigation",{name:"Folder path"}).getByRole("button",{name:"Computer",exact:true})).toHaveAttribute("aria-current","location");
      if(theme==="win11dark"){
        await expect(address.locator(".explorer-address__location-wrapper")).toHaveCSS("background-color","rgb(36, 36, 36)");
        await expect(address.locator(".explorer-address__source-refresh-icon")).toHaveCSS("filter","invert(1)");
      }
    }
    const modern=theme==="win10"||theme==="win11"||theme==="win11dark";
    await expect(disk.locator("img")).toHaveAttribute("src","/assets/images/"+(theme==="win10"?"disk-os-win10.48489358.webp":modern?"disk-os-win11.4aee0d0a.webp":"disk-os.1f1c9bad.webp"));
    await expect(disk.getByRole("meter")).toHaveAttribute("aria-valuenow","25");
    await expect(disk.getByRole("meter")).toHaveAttribute("title",/not physical disk capacity/);
    await expect(disk).toContainText("3.0 KB free of 4.0 KB");
    await expect(optical).toBeDisabled();
    await expect(optical.getByRole("meter")).toHaveCount(0);
    await expect(optical.locator("img")).toHaveAttribute("src","/assets/images/"+(theme==="win10"?"disk-cd-win10.f9648f3c.webp":modern?"disk-cd-win11.84d9e496.webp":"disk-cd.4027c51c.webp"));
    if(theme.startsWith("aero-")||theme==="basic-1"||theme==="base"||theme==="win7"){
      await expect(disk.getByRole("meter")).toHaveCSS("border-top-left-radius","3px");
      await expect(disk.getByRole("meter")).toHaveCSS("background-color","rgb(255, 255, 255)");
    }else if(theme.startsWith("basic-")){
      await expect(disk.getByRole("meter")).toHaveCSS("height","16px");
      await expect(disk.getByRole("meter")).toHaveCSS("border-top-left-radius","0px");
    }
    await expect(toolbar.getByRole("button",{name:"New folder",exact:true})).toHaveCount(0);
    await expect(toolbar.getByRole("button",{name:"Upload",exact:true})).toHaveCount(0);
    await expect(toolbar.locator('input[type="file"][aria-label="Upload files"]')).toBeDisabled();
    await expect(win.locator(".explorer-content")).not.toHaveAttribute("data-windows-os-drop-directory",/.+/);
    const group=win.locator('[data-test-vista-disk-group="Hard Disk Drives"]').getByRole("button",{name:/Hard Disk Drives/});
    if(theme==="win8"||theme==="win81"){
      await expect(group).toHaveCSS("color","rgb(0, 51, 153)");
      await expect(disk.getByRole("meter")).toHaveCSS("background-color","rgb(230, 230, 230)");
      await expect(disk.getByRole("meter")).toHaveCSS("border-top-color","rgb(172, 172, 172)");
    }
    await group.click();
    await expect(group).toHaveAttribute("aria-expanded","false");
    await expect(disk).not.toBeVisible();
    await expect(optical).toBeVisible();
    await group.click();
    await expect(disk).toBeVisible();
    await toolbar.getByRole("button",{name:"View",exact:true}).click();
    await win.getByRole("menu",{name:"View options"}).getByRole("menuitemradio",{name:"Details",exact:true}).click();
    await expect(win.locator(".explorer-columns")).toContainText("Total size");
    await expect(win.locator(".explorer-columns")).toContainText("Free space");
    await expect(disk).toContainText("4.0 KB");
    await expect(disk).toContainText("3.0 KB");
    await disk.dblclick();
    await expect(win.locator('[data-test-explorer-item="Users"]')).toBeVisible();
    await expect(toolbar.getByRole("button",{name:"New folder",exact:true})).toBeVisible();
    await expect(disk).toHaveCount(0);
    if(inheritedAddress||modernHistory){
      const crumbs=win.getByRole("navigation",{name:"Folder path"});
      await expect(crumbs.getByRole("button",{name:"System (C:)",exact:true})).toHaveAttribute("aria-current","location");
      await crumbs.getByRole("button",{name:"Computer",exact:true}).click();
      await expect(disk).toBeVisible();
      await win.getByRole("navigation",{name:"Folder history"}).getByRole("button",{name:"Back",exact:true}).click();
      await expect(crumbs.getByRole("button",{name:"System (C:)",exact:true})).toHaveAttribute("aria-current","location");
    }
    await home.click();
    await expect(disk).toBeVisible();
    await expect(toolbar.getByRole("button",{name:"New folder",exact:true})).toHaveCount(0);
    await verifySharedComputerNavigation(page);
  });
}


for(const [theme,accent] of [["winxp","#3d95ff"],["winxpE","#70b1eb"],["winxpG","#c6d2a2"],["winxpN","#70b1eb"],["winxpR","#70b1eb"],["winxpS","#cdcdcd"],["winxpZ","#747474"]] as const){
  test(theme+" Computer retains XP disk artwork, collapse paint and text-only capacity",async({page})=>{
    await page.setViewportSize({width:1280,height:900});
    await page.addInitScript(()=>Object.defineProperty(navigator.storage,"estimate",{configurable:true,value:async()=>({quota:4096,usage:1024})}));
    await page.goto("/?theme="+theme);
    await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
    await page.locator('[data-test-desktop-icon="computer"]').dblclick();
    const win=page.locator('[data-test-window="computer"]');
    const stage=win.locator("[data-test-explorer]");
    const disk=win.locator('[data-test-computer-mounted-disk="/EXTERNAL/computer/drive0"]');
    const group=win.locator('[data-test-vista-disk-group="Hard Disk Drives"]').getByRole("button",{name:/Hard Disk Drives/});
    const optical=win.locator("[data-test-computer-optical-device]");
    await expect(stage).toHaveAttribute("data-source-computer-overview","");
    await expect(disk).toHaveAttribute("aria-label","System (C:)");
    await expect(disk.locator("img")).toHaveAttribute("src","/assets/images/disk-os-winxp.e3c2a016.webp");
    await expect(disk).toContainText("3.0 KB free of 4.0 KB");
    await expect(disk.locator(".explorer-vista-disk-meter")).toHaveCSS("display","none");
    await expect(group).toHaveCSS("font-weight","700");
    await expect(stage).toHaveCSS("--xp-computer-collapse-title",accent);
    const address=win.locator(".explorer-address");
    const history=address.getByRole("navigation",{name:"Folder history"});
    const crumbs=address.getByRole("navigation",{name:"Folder path"});
    await expect(history).toHaveAttribute("data-history-glyph","solid");
    const back=history.getByRole("button",{name:"Back",exact:true});
    await expect(back).toBeDisabled();
    await expect(back).toHaveCSS("background-image",/rgb\(180, 180, 180\)/);
    await expect(address.getByRole("button",{name:"Up",exact:true})).toHaveCount(0);
    await expect(crumbs.getByRole("button",{name:"Computer",exact:true})).toHaveAttribute("aria-current","location");
    await expect(address.locator(".explorer-address__location-wrapper")).toHaveCSS("background-color","rgb(255, 255, 255)");
    await expect(address.getByRole("button",{name:"Reload current folder"}).locator("img")).toHaveAttribute("src",/fileexplorer-refresh\.7f376545\.webp$/);
    expect(await group.evaluate(el=>getComputedStyle(el,"::after").height)).toBe("2px");
    await expect(optical).toBeDisabled();
    await expect(optical.locator("img")).toHaveAttribute("src","/assets/images/disk-cd-winxp.83ac2166.webp");
    await expect(win.getByRole("button",{name:"New folder",exact:true})).toHaveCount(0);
    await expect(win.getByRole("button",{name:"Upload",exact:true})).toHaveCount(0);
    await expect(win.locator('input[type="file"][aria-label="Upload files"]')).toBeDisabled();
    await group.click();
    await expect(disk).not.toBeVisible();
    await expect(optical).toBeVisible();
    await group.click();
    await expect(disk).toBeVisible();
    await win.locator(".explorer-command").getByRole("button",{name:"View",exact:true}).click();
    await win.getByRole("menuitemradio",{name:"Details",exact:true}).click();
    await expect(win.locator(".explorer-columns")).toContainText("Free space");
    await expect(disk).toContainText("4.0 KB");
    await expect(disk).toContainText("3.0 KB");
    await disk.dblclick();
    await expect(win.locator('[data-test-explorer-item="Users"]')).toBeVisible();
    await expect(win.getByRole("button",{name:"New folder",exact:true})).toBeVisible();
    await expect(crumbs.getByRole("button",{name:"System (C:)",exact:true})).toHaveAttribute("aria-current","location");
    await expect(back).toBeEnabled();
    await expect(back).toHaveCSS("background-image",/rgb\(90, 207, 90\)/);
    await crumbs.getByRole("button",{name:"Computer",exact:true}).click();
    await expect(disk).toBeVisible();
    await back.click();
    await expect(crumbs.getByRole("button",{name:"System (C:)",exact:true})).toHaveAttribute("aria-current","location");
    await crumbs.getByRole("button",{name:"Computer",exact:true}).click();
    await expect(disk).toBeVisible();
    await verifySharedComputerNavigation(page);
  });
}


for(const [theme,fill] of [["win31","rgb(0, 0, 0)"],["win95","rgb(0, 0, 123)"],["win98","rgb(6, 8, 166)"],["win2k","rgb(8, 39, 103)"]] as const){
  test(theme+" Computer uses classic disk groups, capacity and protected root",async({page})=>{
    await page.setViewportSize({width:1280,height:900});
    await page.addInitScript(()=>Object.defineProperty(navigator.storage,"estimate",{configurable:true,value:async()=>({quota:4096,usage:1024})}));
    await page.goto("/?theme="+theme);
    await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
    await page.locator('[data-test-desktop-icon="computer"]').dblclick();
    const win=page.locator('[data-test-window="computer"]');
    const disk=win.locator('[data-test-computer-mounted-disk="/EXTERNAL/computer/drive0"]');
    const optical=win.locator("[data-test-computer-optical-device]");
    const group=win.locator('[data-test-vista-disk-group="Hard Disk Drives"]').getByRole("button",{name:/Hard Disk Drives/});
    await expect(win.locator("[data-test-explorer]")).toHaveAttribute("data-source-computer-overview","");
    const address=win.locator(".explorer-address");
    const history=address.getByRole("navigation",{name:"Folder history"});
    const crumbs=address.getByRole("navigation",{name:"Folder path"});
    const back=history.getByRole("button",{name:"Back",exact:true});
    await expect(history).toHaveAttribute("data-history-glyph","solid");
    await expect(back).toBeDisabled();
    await expect(back).toHaveCSS("opacity","1");
    await expect(address.getByRole("button",{name:"Up",exact:true})).toHaveCount(0);
    await expect(crumbs.getByRole("button",{name:"Computer",exact:true})).toHaveAttribute("aria-current","location");
    if(theme==="win31"){
      expect(await back.evaluate(el=>getComputedStyle(el,"::after").backgroundSize)).toBe("2px 2px");
      await expect(address.locator(".explorer-address__location-wrapper")).toHaveCSS("border-left-color","rgb(128, 128, 128)");
    }else{
      await expect(back).toHaveCSS("color","rgb(123, 123, 123)");
      await expect(back.locator("svg")).toHaveCSS("filter",/drop-shadow/);
    }

    await expect(disk.locator("img")).toHaveAttribute("src","/assets/images/"+(theme==="win31"?"disk-data-win31.ceda1377.webp":"disk-os-win2k.95d46e4b.webp"));
    await expect(optical.locator("img")).toHaveAttribute("src","/assets/images/"+(theme==="win31"?"disk-cd-win31.49fe82f6.webp":"disk-cd-win2k.b57c2ace.webp"));
    await expect(optical).toBeDisabled();
    await expect(disk.getByRole("meter")).toHaveAttribute("aria-valuenow","25");
    await expect(disk.getByRole("meter").locator("span")).toHaveCSS("background-color",fill);
    await expect(disk).toContainText("3.0 KB free of 4.0 KB");
    expect(await group.evaluate(el=>getComputedStyle(el,"::after").content)).toBe("none");
    if(theme==="win31"){
      await expect(disk.getByRole("meter")).toHaveCSS("border-top-color","rgb(0, 0, 0)");
      await disk.click();
      await expect(disk.getByRole("meter")).toHaveCSS("border-top-color","rgb(255, 255, 255)");
      await expect(disk.getByRole("meter").locator("span")).toHaveCSS("background-color","rgb(255, 255, 255)");
    }else{
      await expect(disk.getByRole("meter")).toHaveCSS("height","16px");
      await expect(disk.getByRole("meter")).toHaveCSS("padding-left","3px");
      await page.locator("html").evaluate(el=>el.setAttribute("dir","rtl"));
      await expect(disk.getByRole("meter")).toHaveCSS("padding-right","3px");
      await expect(disk.getByRole("meter")).toHaveCSS("padding-left","2px");
      await page.locator("html").evaluate(el=>el.setAttribute("dir","ltr"));
    }
    await expect(win.getByRole("button",{name:"New folder",exact:true})).toHaveCount(0);
    await expect(win.getByRole("button",{name:"Upload",exact:true})).toHaveCount(0);
    await expect(win.locator('input[type="file"][aria-label="Upload files"]')).toBeDisabled();
    await group.click();
    await expect(disk).not.toBeVisible();
    await expect(optical).toBeVisible();
    await group.click();
    await expect(disk).toBeVisible();
    await win.locator(".explorer-command").getByRole("button",{name:"View",exact:true}).click();
    await win.getByRole("menu",{name:"View options"}).getByRole("menuitemradio",{name:"Details",exact:true}).click();
    await expect(win.locator(".explorer-columns")).toContainText("Free space");
    await expect(disk).toContainText("4.0 KB");
    await disk.dblclick();
    await expect(win.locator('[data-test-explorer-item="Users"]')).toBeVisible();
    await expect(win.getByRole("button",{name:"New folder",exact:true})).toBeVisible();
    await expect(crumbs.getByRole("button",{name:"System (C:)",exact:true})).toHaveAttribute("aria-current","location");
    await crumbs.getByRole("button",{name:"Computer",exact:true}).click();
    await expect(disk).toBeVisible();
    await back.click();
    await expect(crumbs.getByRole("button",{name:"System (C:)",exact:true})).toHaveAttribute("aria-current","location");
    await crumbs.getByRole("button",{name:"Computer",exact:true}).click();
    await expect(disk).toBeVisible();
    await verifySharedComputerNavigation(page);
  });
}


for(const theme of ["winLS","winLP","winW"] as const){
  test(theme+" Computer uses original inherited artwork and source group styling",async({page})=>{
    await page.setViewportSize({width:1280,height:900});
    await page.addInitScript(()=>Object.defineProperty(navigator.storage,"estimate",{configurable:true,value:async()=>({quota:4096,usage:1024})}));
    await page.goto("/?theme="+theme);
    await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
    await expect(page.locator('[data-test-main-screen]')).toHaveAttribute("data-theme",theme);
    await page.locator('[data-test-desktop-icon="computer"]').dblclick();
    const win=page.locator('[data-test-window="computer"]');
    const disk=win.locator('[data-test-computer-mounted-disk="/EXTERNAL/computer/drive0"]');
    const optical=win.locator("[data-test-computer-optical-device]");
    const group=win.locator('[data-test-vista-disk-group="Hard Disk Drives"]').getByRole("button",{name:/Hard Disk Drives/});
    await expect(win.locator("[data-test-explorer]")).toHaveAttribute("data-source-computer-overview","");
    const address=win.locator(".explorer-address");
    const history=address.getByRole("navigation",{name:"Folder history"});
    const crumbs=address.getByRole("navigation",{name:"Folder path"});
    const back=history.getByRole("button",{name:"Back",exact:true});
    await expect(history).toHaveAttribute("data-history-glyph","solid");
    await expect(history).toHaveCSS("padding-left",theme==="winW"?"5px":"4px");
    await expect(back).toBeDisabled();
    await expect(back).toHaveCSS("opacity","1");
    await expect(address.getByRole("button",{name:"Up",exact:true})).toHaveCount(0);
    await expect(crumbs.getByRole("button",{name:"Computer",exact:true})).toHaveAttribute("aria-current","location");
    await expect(address.locator(".explorer-address__location-wrapper")).toHaveCSS("background-color","rgb(255, 255, 255)");
    if(theme==="winLP"){
      await expect(back).toHaveCSS("background-image",/rgb\(150, 157, 156\)/);
    }else{
      await expect(back).toHaveCSS("background-color","rgb(204, 204, 204)");
    }
    await expect(address.getByRole("button",{name:"Reload current folder"}).locator("img")).toHaveAttribute("src",/fileexplorer-refresh\.7f376545\.webp$/);
    await expect(disk.locator("img")).toHaveAttribute("src","/assets/images/disk-os-winxp.e3c2a016.webp");
    await expect(optical.locator("img")).toHaveAttribute("src","/assets/images/disk-cd-winxp.83ac2166.webp");
    await expect(optical).toBeDisabled();
    await expect(disk.getByRole("meter")).toHaveAttribute("aria-valuenow","25");
    await expect(disk.getByRole("meter")).toHaveCSS("height","15px");
    await expect(disk.getByRole("meter").locator("span")).toHaveCSS("background-color","rgb(0, 136, 255)");
    await expect(disk).toContainText("3.0 KB free of 4.0 KB");
    if(theme==="winLS"){
      await expect(group).toHaveCSS("border-top-left-radius","6px");
      await expect(group).toHaveCSS("border-bottom-left-radius","0px");
      await expect(group).toHaveCSS("background-image",/linear-gradient/);
    }else if(theme==="winW"){
      expect(await group.evaluate(el=>getComputedStyle(el,"::after").borderTopColor)).toBe("rgb(0, 0, 0)");
    }
    await expect(win.getByRole("button",{name:"New folder",exact:true})).toHaveCount(0);
    await expect(win.getByRole("button",{name:"Upload",exact:true})).toHaveCount(0);
    await expect(win.locator('input[type="file"][aria-label="Upload files"]')).toBeDisabled();
    await group.click();
    await expect(disk).not.toBeVisible();
    await expect(optical).toBeVisible();
    if(theme==="winLS")await expect(group).toHaveCSS("border-bottom-left-radius","6px");
    await group.click();
    await expect(disk).toBeVisible();
    await win.locator(".explorer-command").getByRole("button",{name:"View",exact:true}).click();
    await win.getByRole("menu",{name:"View options"}).getByRole("menuitemradio",{name:"Details",exact:true}).click();
    await expect(win.locator(".explorer-columns")).toContainText("Free space");
    await expect(disk).toContainText("4.0 KB");
    await disk.dblclick();
    await expect(win.locator('[data-test-explorer-item="Users"]')).toBeVisible();
    await expect(win.getByRole("button",{name:"New folder",exact:true})).toBeVisible();
    await expect(crumbs.getByRole("button",{name:"System (C:)",exact:true})).toHaveAttribute("aria-current","location");
    await expect(back).toBeEnabled();
    if(theme==="winLP"){
      await expect(back).toHaveCSS("background-image",/rgb\(122, 180, 254\)/);
    }else{
      await expect(back).toHaveCSS("background-color","rgb(106, 195, 47)");
    }
    await crumbs.getByRole("button",{name:"Computer",exact:true}).click();
    await expect(disk).toBeVisible();
    await back.click();
    await expect(crumbs.getByRole("button",{name:"System (C:)",exact:true})).toHaveAttribute("aria-current","location");
    await crumbs.getByRole("button",{name:"Computer",exact:true}).click();
    await expect(disk).toBeVisible();
    await verifySharedComputerNavigation(page);
  });
}


for(const [theme,systemArt,opticalArt,desktopArt,docsArt,height,fill] of [["macos","disk-mac.c1f755d1.webp","disk-mac.c1f755d1.webp","desktop-mac.a7d45e87.webp","folder-docs-mac.19ef120e.webp","6px","rgb(245, 245, 245)"],["chromeos","disk-os-chromeos.8e3d1d59.webp","disk-cd-chromeos.f4c2176f.webp","desktop-chromeos.26c36183.svg","folder-chromeos.fa700781.svg","6px","rgb(128, 134, 139)"],["ubuntu","disk-os-ubuntu.21cd56d7.webp","disk-cd-ubuntu.8116cfe5.svg","desktop-ubuntu.ca166b4b.webp","folder-docs-ubuntu.d9b020ee.svg","15px","rgb(0, 136, 255)"],["kubuntu","disk-os-kubuntu.367266ba.webp","disk-cd-ubuntu.8116cfe5.svg","desktop-kubuntu.caba3657.webp","folder-docs-kubuntu.bc09a419.svg","15px","rgb(0, 136, 255)"],["aeroNoir","disk-os-aeroNoir.54eed116.svg","disc-aeroNoir.fac45aa1.svg","desktop-aeroNoir.3821791a.svg","folder-docs-aeroNoir.e177413f.svg","15px","rgb(0, 136, 255)"],["oxygen","disk-oxygen.9b235af5.webp","disk-cd-oxygen.c2083455.webp","desktop-oxygen.d7075bf2.webp","folder-docs-oxygen.c90421ab.webp","15px","rgb(0, 136, 255)"],["onebit","disk-onebit.f548a0b4.svg","disk-onebit.f548a0b4.svg","desktop-onebit.1ee5fa8d.svg","folder-onebit.11d8e8ae.svg","15px","rgb(230, 212, 191)"]] as const){
  test(theme+" Computer uses themed mounted disks and original meter geometry",async({page})=>{
    await page.setViewportSize({width:1280,height:900});
    await page.addInitScript(()=>Object.defineProperty(navigator.storage,"estimate",{configurable:true,value:async()=>({quota:4096,usage:1024})}));
    await page.goto("/?theme="+theme);
    await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
    await expect(page.locator('[data-test-main-screen]')).toHaveAttribute("data-theme",theme);
    await page.locator('[data-test-desktop-icon="computer"]').dblclick();
    const win=page.locator('[data-test-window="computer"]');
    const nav=win.locator(".explorer-navigation");
    const disk=win.locator('[data-test-computer-mounted-disk="/EXTERNAL/computer/drive0"]');
    const optical=win.locator("[data-test-computer-optical-device]");
    const group=win.locator('[data-test-vista-disk-group="Hard Disk Drives"]').getByRole("button",{name:/Hard Disk Drives/});
    await expect(win.locator("[data-test-explorer]")).toHaveAttribute("data-source-computer-overview","");
    const address=win.locator(".explorer-address");
    const history=address.getByRole("navigation",{name:"Folder history"});
    const crumbs=address.getByRole("navigation",{name:"Folder path"});
    const back=history.getByRole("button",{name:"Back",exact:true});
    await expect(history).toHaveAttribute("data-history-glyph",theme==="macos"?"chevron":theme==="chromeos"?"line":theme==="onebit"?"pixel":"solid");
    await expect(back).toBeDisabled();
    await expect(address.getByRole("button",{name:"Up",exact:true})).toHaveCount(0);
    await expect(crumbs.getByRole("button",{name:"Computer",exact:true})).toHaveAttribute("aria-current","location");
    await expect(address.getByRole("button",{name:"Reload current folder"}).locator("img")).toHaveAttribute("src",theme==="onebit"?/refresh-onebit\.0d7007b0\.svg$/:/fileexplorer-refresh\.7f376545\.webp$/);
    if(theme==="macos")await expect(back).toHaveCSS("width","36px");
    if(theme==="chromeos")await expect(back).toHaveCSS("width","32px");
    if(theme==="onebit")await expect(back).toHaveCSS("opacity","0.4");
    for(const [img,file] of [[disk.locator("img"),systemArt],[optical.locator("img"),opticalArt],[nav.getByRole("button",{name:"Desktop",exact:true}).locator("img"),desktopArt],[nav.getByRole("button",{name:"Documents",exact:true}).locator("img"),docsArt]] as const){
      await expect(img).toHaveAttribute("src","/assets/images/"+file);
      await expect.poll(()=>img.evaluate(el=>(el as HTMLImageElement).complete&&(el as HTMLImageElement).naturalWidth>0)).toBe(true);
    }
    await expect(optical).toBeDisabled();
    const meter=disk.getByRole("meter");
    await expect(meter).toHaveAttribute("aria-valuenow","25");
    await expect(meter).toHaveCSS("height",height);
    await expect(meter.locator("span")).toHaveCSS("background-color",fill);
    await expect(disk).toContainText("3.0 KB free of 4.0 KB");
    if(theme==="onebit"){
      await expect(meter).toHaveCSS("border-top-width","2px");
      await disk.click();
      await expect(meter.locator("span")).toHaveCSS("background-color","rgb(53, 43, 48)");
    }
    await expect(win.getByRole("button",{name:"New folder",exact:true})).toHaveCount(0);
    await expect(win.getByRole("button",{name:"Upload",exact:true})).toHaveCount(0);
    await expect(win.locator('input[type="file"][aria-label="Upload files"]')).toBeDisabled();
    await group.click();
    await expect(disk).not.toBeVisible();
    await expect(optical).toBeVisible();
    await group.click();
    await expect(disk).toBeVisible();
    await win.getByRole("button",{name:"View",exact:true}).click();
    await win.getByRole("menu",{name:"View options"}).getByRole("menuitemradio",{name:"Details",exact:true}).click();
    await expect(win.locator(".explorer-columns")).toContainText("Free space");
    await expect(disk).toContainText("4.0 KB");
    await disk.dblclick();
    await expect(win.locator('[data-test-explorer-item="Users"]')).toBeVisible();
    await expect(win.getByRole("button",{name:"New folder",exact:true})).toBeVisible();
    await expect(crumbs.getByRole("button",{name:"System (C:)",exact:true})).toHaveAttribute("aria-current","location");
    await crumbs.getByRole("button",{name:"Computer",exact:true}).click();
    await expect(disk).toBeVisible();
    await back.click();
    await expect(crumbs.getByRole("button",{name:"System (C:)",exact:true})).toHaveAttribute("aria-current","location");
    await crumbs.getByRole("button",{name:"Computer",exact:true}).click();
    await expect(disk).toBeVisible();
    await verifySharedComputerNavigation(page);
  });
}
