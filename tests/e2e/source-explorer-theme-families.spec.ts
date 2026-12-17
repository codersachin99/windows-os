import {expect,test,type Page} from "@playwright/test";

/** The locked source uses .win7 for Aero 1–4 and Basic 1,
 * .win7-classic for Basic 2–4 and .winxp for all seven XP variants.
 * Test the *rendered* Computer/Bin menus and nested View popup,
 * not a token-only theme assertion. Source: legacy-win7@26b9f0ce7.
 */
const families=[
  {theme:"aero-1",surface:"rgb(241, 241, 241)",border:"rgb(151, 151, 151)",hover:"gradient"},
  {theme:"aero-2",surface:"rgb(241, 241, 241)",border:"rgb(151, 151, 151)",hover:"gradient"},
  {theme:"aero-3",surface:"rgb(241, 241, 241)",border:"rgb(151, 151, 151)",hover:"gradient"},
  {theme:"aero-4",surface:"rgb(241, 241, 241)",border:"rgb(151, 151, 151)",hover:"gradient"},
  {theme:"basic-1",surface:"rgb(241, 241, 241)",border:"rgb(151, 151, 151)",hover:"gradient"},
  {theme:"basic-2",surface:"rgb(212, 208, 200)",border:"rgb(57, 60, 57)",hover:"rgb(10, 36, 106)"},
  {theme:"basic-3",surface:"rgb(0, 0, 0)",border:"rgb(255, 255, 255)",hover:"rgb(128, 0, 128)"},
  {theme:"basic-4",surface:"rgb(255, 255, 255)",border:"rgb(0, 0, 0)",hover:"rgb(0, 0, 0)"},
  {theme:"winxpG",surface:"rgb(255, 255, 255)",border:"rgb(172, 168, 153)",hover:"rgb(147, 160, 112)"},
  {theme:"winxpZ",surface:"rgb(255, 255, 255)",border:"rgb(172, 168, 153)",hover:"rgb(190, 190, 190)"}
] as const;

async function openBackgroundMenu(page:Page,windowId:"computer"|"bin"){
  await page.locator(`[data-test-desktop-icon="${windowId}"]`).dblclick();
  const win=page.locator(`[data-test-window="${windowId}"]`);
  await expect(win).toBeVisible();
  const area=win.locator(".explorer-content");
  const rect=await area.boundingBox();
  expect(rect).not.toBeNull();
  await area.click({button:"right",position:{
    x:Math.max(10,rect!.width-12),y:Math.max(10,rect!.height-12)
  }});
  const menu=win.locator('[data-test-explorer-context="background"]');
  await expect(menu).toBeVisible();
  return {win,menu};
}

for(const variant of families){
  test(`source ${variant.theme} styles Computer and Recycle Bin context children`,async({page})=>{
    await page.goto("/?theme="+variant.theme);
    await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
    for(const windowId of ["computer","bin"] as const){
      const {menu}=await openBackgroundMenu(page,windowId);
      await expect(menu).toHaveCSS("background-color",variant.surface);
      await expect(menu).toHaveCSS("border-top-color",variant.border);
      await expect(menu).toHaveCSS("border-top-left-radius","0px");
      const refresh=menu.getByRole("menuitem",{name:"Refresh"});
      await refresh.hover();
      if(variant.hover==="gradient"){
        await expect(refresh).toHaveCSS("background-image",/linear-gradient/);
      }else{
        await expect(refresh).toHaveCSS("background-color",variant.hover);
        await expect(refresh).toHaveCSS("color","rgb(255, 255, 255)");
      }
      await menu.locator("[data-test-explorer-context-view]").click();
      const child=menu.locator("[data-test-explorer-background-submenu]");
      await expect(child).toBeVisible();
      await expect(child).toHaveCSS("background-color",variant.surface);
      await expect(child).toHaveCSS("border-top-color",variant.border);
      await expect(child.getByRole("menuitemradio")).toHaveCount(8);
      await page.keyboard.press("Escape");
      await expect(menu).toHaveCount(0);
    }
  });
}


/** Frozen computer.js 535–588 renders the same eight-mode toolbar View
 * popup in every theme. The Win7 family must not fall back to a select. */
for(const variant of families.filter(v=>v.theme.startsWith("aero-")||v.theme.startsWith("basic-"))){
  test(`source ${variant.theme} Computer and Bin use the View toolbar popup`,async({page})=>{
    await page.goto("/?theme="+variant.theme);
    await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
    for(const app of ["computer","bin"] as const){
      await page.locator(`[data-test-desktop-icon="${app}"]`).dblclick();
      const win=page.locator(`[data-test-window="${app}"]`);
      const view=win.getByRole("button",{name:"View",exact:true});
      await expect(win.getByRole("combobox",{name:"Explorer view"})).toHaveCount(0);
      await view.click();
      const popup=win.getByRole("menu",{name:"View options"});
      await expect(popup).toBeVisible();
      await expect(popup).toHaveCSS("background-color",variant.surface);
      await expect(popup).toHaveCSS("border-top-color",variant.border);
      await expect(popup.getByRole("menuitemradio")).toHaveCount(8);
      const slider=popup.getByRole("slider",{name:"View size"});
      await expect(slider).toHaveAttribute("min","0");
      await expect(slider).toHaveAttribute("max","7");
      await popup.getByRole("menuitemradio",{name:"Details",exact:true}).click();
      await expect(win.locator(".explorer-list").first()).toHaveClass(/has-details/);
      await expect(popup).toHaveCount(0);
      await view.click();
      await expect(popup.getByRole("menuitemradio",{name:"Details",exact:true})).toHaveAttribute("aria-checked","true");
      await page.keyboard.press("Escape");
      await expect(popup).toHaveCount(0);
      await expect(view).toBeFocused();
    }
  });
}

for(const theme of ["winxp","winxpE","winxpG","winxpN","winxpR","winxpS","winxpZ"] as const){
  test(`source ${theme} Computer and Bin use XP View and Organize palettes`,async({page})=>{
    await page.goto("/?theme="+theme);
    await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
    for(const app of ["computer","bin"] as const){
      await page.locator(`[data-test-desktop-icon="${app}"]`).dblclick();
      const win=page.locator(`[data-test-window="${app}"]`);
      await expect(win.getByRole("combobox",{name:"Explorer view"})).toHaveCount(0);
      const view=win.getByRole("button",{name:"View",exact:true});
      await view.click();
      const popup=win.getByRole("menu",{name:"View options"});
      await expect(popup).toHaveCSS("background-color","rgb(255, 255, 255)");
      await expect(popup).toHaveCSS("border-top-color","rgb(172, 168, 153)");
      await expect(popup.getByRole("menuitemradio")).toHaveCount(8);
      const slider=popup.getByRole("slider",{name:"View size"});
      await expect(slider).toHaveAttribute("min","0");
      await expect(slider).toHaveAttribute("max","7");
      const details=popup.getByRole("menuitemradio",{name:"Details",exact:true});
      await details.hover();
      await expect(details).toHaveCSS("color","rgb(255, 255, 255)");
      await details.click();
      await expect(win.locator(".explorer-list").first()).toHaveClass(/has-details/);
      await view.click();
      await expect(details).toHaveAttribute("aria-checked","true");
      await page.keyboard.press("Escape");
      await expect(popup).toHaveCount(0);
      await expect(view).toBeFocused();
      const organize=win.getByRole("button",{name:"Organize",exact:true});
      await organize.click();
      const menu=win.getByRole("menu",{name:"Organize"});
      await expect(menu).toHaveCSS("background-color","rgb(255, 255, 255)");
      await expect(menu).toHaveCSS("border-top-color","rgb(172, 168, 153)");
      await page.keyboard.press("Escape");
      await expect(menu).toHaveCount(0);
      await win.locator('[data-source-window-control="close"]').click();
    }
  });
}


/** Historical themes share Computer's eight-mode toolbar, not a native
 * select. Exercise both hoisted apps and mirror the source menu shadow. */
for(const variant of [
  {theme:"win31",surface:"rgb(255, 255, 255)",border:"rgb(0, 0, 0)",accent:"rgb(8, 10, 189)"},
  {theme:"win95",surface:"rgb(189, 190, 189)",border:"rgb(57, 60, 57)",accent:"rgb(0, 0, 123)"},
  {theme:"win98",surface:"rgb(192, 199, 200)",border:"rgb(57, 60, 57)",accent:"rgb(6, 8, 166)"},
  {theme:"win2k",surface:"rgb(212, 208, 200)",border:"rgb(57, 60, 57)",accent:"rgb(8, 39, 103)"}
] as const){
  test(`source ${variant.theme} Computer and Bin use classic View popup`,async({page})=>{
    await page.goto("/?theme="+variant.theme);
    await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
    for(const app of ["computer","bin"] as const){
      await page.locator(`[data-test-desktop-icon="${app}"]`).dblclick();
      const win=page.locator(`[data-test-window="${app}"]`);
      const view=win.getByRole("button",{name:"View",exact:true});
      await expect(win.getByRole("combobox",{name:"Explorer view"})).toHaveCount(0);
      await view.click();
      const popup=win.getByRole("menu",{name:"View options"});
      await expect(popup).toBeVisible();
      await expect(popup).toHaveCSS("background-color",variant.surface);
      await expect(popup).toHaveCSS("border-top-color",variant.border);
      await expect(popup.getByRole("menuitemradio")).toHaveCount(8);
      const slider=popup.getByRole("slider",{name:"View size"});
      await expect(slider).toHaveAttribute("min","0");
      await expect(slider).toHaveAttribute("max","7");
      const details=popup.getByRole("menuitemradio",{name:"Details",exact:true});
      await details.hover();
      await expect(details).toHaveCSS("background-color",variant.accent);
      await details.click();
      await expect(win.locator(".explorer-list").first()).toHaveClass(/has-details/);
      await view.click();
      await expect(details).toHaveAttribute("aria-checked","true");
      await page.keyboard.press("Escape");
      await expect(popup).toHaveCount(0);
      await expect(view).toBeFocused();
      await page.locator("html").evaluate(el=>el.setAttribute("dir","rtl"));
      await view.click();
      await expect(popup).toHaveCSS("box-shadow",variant.theme==="win31"?/-1px 1px 0px/:/1px -1px 0px/);
      await page.keyboard.press("Escape");
      await page.locator("html").evaluate(el=>el.setAttribute("dir","ltr"));
      await win.getByRole("button",{name:/^Close /}).click();
    }
  });
}


/** Frozen Longhorn Slate/Plex and Whistler winui-menu paint; the
 * mounted overview and hoisted Bin use the same eight-mode toolbar. */
for(const variant of [
  {theme:"winLS",border:"rgb(124, 124, 124)",selected:"rgb(201, 200, 203)",color:"rgb(0, 0, 0)"},
  {theme:"winLP",border:"rgb(65, 101, 159)",selected:"rgb(44, 104, 161)",color:"rgb(255, 255, 255)"},
  {theme:"winW",border:"rgb(144, 144, 144)",selected:"rgb(56, 101, 154)",color:"rgb(0, 0, 0)"}
] as const){
  test(`source ${variant.theme} Computer and Bin use historical View palette`,async({page})=>{
    await page.goto("/?theme="+variant.theme);
    await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
    for(const app of ["computer","bin"] as const){
      await page.locator(`[data-test-desktop-icon="${app}"]`).dblclick();
      const win=page.locator(`[data-test-window="${app}"]`);
      const view=win.getByRole("button",{name:"View",exact:true});
      await expect(win.getByRole("combobox",{name:"Explorer view"})).toHaveCount(0);
      await view.click();
      const popup=win.getByRole("menu",{name:"View options"});
      await expect(popup).toBeVisible();
      await expect(popup).toHaveCSS("border-top-color",variant.border);
      if(variant.theme==="winLP"){
        await expect(popup).toHaveCSS("background-image",/linear-gradient\(rgb\(99, 163, 224\), rgb\(56, 91, 126\)\)/);
      }else await expect(popup).toHaveCSS("background-color","rgb(255, 255, 255)");
      await expect(popup.getByRole("menuitemradio")).toHaveCount(8);
      const slider=popup.getByRole("slider",{name:"View size"});
      await expect(slider).toHaveAttribute("min","0");
      await expect(slider).toHaveAttribute("max","7");
      const details=popup.getByRole("menuitemradio",{name:"Details",exact:true});
      await details.hover();
      await expect(details).toHaveCSS("border-top-color",variant.selected);
      await expect(details).toHaveCSS("color",variant.color);
      await details.click();
      await expect(win.locator(".explorer-list").first()).toHaveClass(/has-details/);
      await view.click();
      await slider.hover();
      await expect(details).toHaveAttribute("aria-checked","true");
      await expect(details).toHaveCSS("border-top-color",variant.selected);
      await page.keyboard.press("Escape");
      await expect(popup).toHaveCount(0);
      await expect(view).toBeFocused();
      await win.locator('[data-source-window-control="close"]').click();
    }
  });
}


/** Frozen Win11 bright surface and dark override use the same menu
 * structure. Exercise both mounted Computer and hoisted Recycle Bin. */
for(const variant of [
  {theme:"win11",surface:"rgb(249, 249, 249)",border:"rgba(0, 0, 0, 0.067)",text:"rgb(26, 26, 26)",hover:"rgb(240, 240, 240)"},
  {theme:"win11dark",surface:"rgb(36, 36, 36)",border:"rgba(255, 255, 255, 0.067)",text:"rgb(255, 255, 255)",hover:"rgba(255, 255, 255, 0.067)"}
] as const){
  test(`source ${variant.theme} Computer and Bin use Win11 View popup`,async({page})=>{
    await page.goto("/?theme="+variant.theme);
    await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
    await expect(page.locator('[data-test-main-screen]')).toHaveAttribute("data-theme",variant.theme);
    for(const app of ["computer","bin"] as const){
      await page.locator(`[data-test-desktop-icon="${app}"]`).dblclick();
      const win=page.locator(`[data-test-window="${app}"]`);
      const view=win.getByRole("button",{name:"View",exact:true});
      await expect(win.getByRole("combobox",{name:"Explorer view"})).toHaveCount(0);
      await view.click();
      const popup=win.getByRole("menu",{name:"View options"});
      await expect(popup).toBeVisible();
      await expect(popup).toHaveCSS("background-color",variant.surface);
      await expect(popup).toHaveCSS("border-top-color",variant.border);
      await expect(popup).toHaveCSS("border-top-left-radius","6px");
      await expect(popup).toHaveCSS("padding-top","6px");
      await expect(popup.getByRole("menuitemradio")).toHaveCount(8);
      const slider=popup.getByRole("slider",{name:"View size"});
      await expect(slider).toHaveAttribute("min","0");
      await expect(slider).toHaveAttribute("max","7");
      const details=popup.getByRole("menuitemradio",{name:"Details",exact:true});
      await details.hover();
      await expect(details).toHaveCSS("background-color",variant.hover);
      await expect(details).toHaveCSS("color",variant.text);
      await details.click();
      await expect(win.locator(".explorer-list").first()).toHaveClass(/has-details/);
      await view.click();
      await expect(details).toHaveAttribute("aria-checked","true");
      await slider.hover();
      await expect(details).toHaveCSS("background-color",variant.hover);
      await page.keyboard.press("Escape");
      await expect(popup).toHaveCount(0);
      await expect(view).toBeFocused();
      await win.getByRole("button",{name:/^Close /}).click();
    }
  });
}


/** Custom shells retain their own WinUI menu skin and measured popup
 * footprint; neither may revert to the browser-native select. */
for(const variant of [
  {theme:"macos",surface:"rgb(45, 45, 45)",radius:"8px",hover:"rgb(4, 81, 208)"},
  {theme:"chromeos",surface:"rgb(255, 255, 255)",radius:"2px",hover:"rgba(0, 0, 0, 0.067)"}
] as const){
  test(`source ${variant.theme} Computer and Bin use custom View popup`,async({page})=>{
    await page.goto("/?theme="+variant.theme);
    await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
    await expect(page.locator('[data-test-main-screen]')).toHaveAttribute("data-theme",variant.theme);
    for(const app of ["computer","bin"] as const){
      if(app==="bin"&&variant.theme==="macos"){
        await page.locator('[data-test-macos-dock-item="bin"]').click();
      }else{
        await page.locator(`[data-test-desktop-icon="${app}"]`).dblclick();
      }
      const win=page.locator(`[data-test-window="${app}"]`);
      const view=win.getByRole("button",{name:"View",exact:true});
      await expect(win.getByRole("combobox",{name:"Explorer view"})).toHaveCount(0);
      await view.click();
      const popup=win.getByRole("menu",{name:"View options"});
      await expect(popup).toBeVisible();
      await expect(popup).toHaveCSS("background-color",variant.surface);
      await expect(popup).toHaveCSS("border-top-left-radius",variant.radius);
      await expect(popup.getByRole("menuitemradio")).toHaveCount(8);
      await expect.poll(async()=>popup.evaluate(el=>{
        const r=el.getBoundingClientRect();
        return r.left>=-1&&r.top>=-1&&r.right<=window.innerWidth+1&&r.bottom<=window.innerHeight+1;
      })).toBe(true);
      const slider=popup.getByRole("slider",{name:"View size"});
      await expect(slider).toHaveAttribute("min","0");
      await expect(slider).toHaveAttribute("max","7");
      const details=popup.getByRole("menuitemradio",{name:"Details",exact:true});
      await details.hover();
      await expect(details).toHaveCSS("background-color",variant.hover);
      await details.click();
      await expect(win.locator(".explorer-list").first()).toHaveClass(/has-details/);
      await view.click();
      await slider.hover();
      await expect(details).toHaveAttribute("aria-checked","true");
      await expect(details).toHaveCSS("background-color",variant.hover);
      await page.keyboard.press("Escape");
      await expect(popup).toHaveCount(0);
      await expect(view).toBeFocused();
      await win.locator('[data-source-window-control="close"]').click();
    }
  });
}


/** Remaining custom themes use the frozen WinUI popup paint. Keep the
 * selected mode and slider in the same real Computer/Bin session. */
for(const variant of [
  {theme:"ubuntu",surface:"rgb(29, 29, 29)",radius:"10px",gradient:false},
  {theme:"kubuntu",surface:"rgba(42, 46, 50, 0.867)",radius:"3px",gradient:false},
  {theme:"oxygen",surface:"rgb(42, 46, 50)",radius:"4px",gradient:true},
  {theme:"aeroNoir",surface:"rgba(0, 0, 0, 0)",radius:"4px",gradient:true},
  {theme:"onebit",surface:"rgb(230, 212, 191)",radius:"0px",gradient:false}
] as const){
  test(`source ${variant.theme} Computer and Bin use custom View toolbar`,async({page})=>{
    await page.goto("/?theme="+variant.theme);
    await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
    await expect(page.locator('[data-test-main-screen]')).toHaveAttribute("data-theme",variant.theme);
    for(const app of ["computer","bin"] as const){
      await page.locator(`[data-test-desktop-icon="${app}"]`).dblclick();
      const win=page.locator(`[data-test-window="${app}"]`);
      const view=win.getByRole("button",{name:"View",exact:true});
      await expect(win.getByRole("combobox",{name:"Explorer view"})).toHaveCount(0);
      await view.click();
      const popup=win.getByRole("menu",{name:"View options"});
      await expect(popup).toBeVisible();
      await expect(popup).toHaveCSS("background-color",variant.surface);
      await expect(popup).toHaveCSS("border-top-left-radius",variant.radius);
      if(variant.gradient)await expect(popup).toHaveCSS("background-image",/linear-gradient/);
      await expect(popup.getByRole("menuitemradio")).toHaveCount(8);
      await expect.poll(()=>popup.evaluate(el=>{
        const b=el.getBoundingClientRect();
        return b.left>=-1&&b.top>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1;
      })).toBe(true);
      const slider=popup.getByRole("slider",{name:"View size"});
      await expect(slider).toHaveAttribute("min","0");
      await expect(slider).toHaveAttribute("max","7");
      const details=popup.getByRole("menuitemradio",{name:"Details",exact:true});
      await details.click();
      await expect(win.locator(".explorer-list").first()).toHaveClass(/has-details/);
      await view.click();
      await expect(details).toHaveAttribute("aria-checked","true");
      if(variant.theme==="onebit"){
        await expect(details).toHaveCSS("background-color","rgb(53, 43, 48)");
        await expect(details).toHaveCSS("color","rgb(230, 212, 191)");
      }else if(variant.theme==="ubuntu"){
        await expect(details).toHaveCSS("background-color","rgb(62, 62, 62)");
      }
      await page.keyboard.press("Escape");
      await expect(popup).toHaveCount(0);
      await expect(view).toBeFocused();
      await win.locator('[data-source-window-control="close"]').click();
    }
  });
}
