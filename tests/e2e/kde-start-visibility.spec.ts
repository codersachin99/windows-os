import {test,expect} from "@playwright/test";

for(const theme of ["kubuntu","oxygen"]){
  test(theme+" Start launcher is visible, reachable and launches an app",async({page})=>{
    await page.goto("/?theme="+theme);
    await page.locator('[data-test-source-logon-avatar="'+theme+'"]').click({timeout:12000});
    const desktop=page.locator('[data-test-main-screen]');
    await expect(desktop).toHaveAttribute("data-theme",theme);
    const trigger=desktop.locator('[data-test-start-button]');
    const menu=desktop.locator('[data-test-start-menu]');
    await expect(trigger).toBeVisible();
    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded","true");
    await expect(menu).toBeVisible();
    await expect(menu).toBeInViewport();
    await expect(menu).toHaveAttribute("data-source-start-theme",theme);
    const footer=menu.locator("footer");
    const icons=footer.locator("button svg[data-source-icon]");
    await expect(icons).toHaveCount(6);
    expect(await icons.evaluateAll(nodes=>nodes.map(node=>node.getAttribute("data-source-icon")))).toEqual([
      "la:file","la:gamepad","la:cog","la:redo-alt","la:power-off","la:sign-out-alt"
    ]);
    for(const name of ["Documents","Games","Settings","Restart","Shutdown","Log off"]){
      const button=footer.getByRole("button",{name,exact:true});
      await expect(button).toBeVisible();
      await expect(button).toBeEnabled();
      await expect(button.locator("svg")).toHaveAttribute("aria-hidden","true");
      await expect(button.locator("svg")).toHaveCSS("width","16px");
      await expect(button.locator("svg")).toHaveCSS("height","16px");
    }
    const search=menu.getByRole("searchbox");
    await search.click();
    await search.fill("Notepad");
    const program=menu.locator('[data-test-start-results] [data-test-program="notepad"]');
    await expect(program).toBeVisible();
    await program.click();
    await expect(menu).toHaveCount(0);
    await expect(page.locator('[data-test-window="notepad"]')).toBeVisible();
    await trigger.click();
    await expect(menu).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });
}

test("KDE Start remains reachable after switching themes in Personalize",async({page})=>{
  await page.goto("/?theme=win7");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator("#desktop-icons").click({button:"right",position:{x:260,y:200}});
  await page.locator("[data-test-desktop-personalize]").click();
  const personalize=page.locator('[data-test-window="personalize"]');
  const desktop=page.locator('[data-test-main-screen]');
  for(const theme of ["kubuntu","oxygen","kubuntu"]){
    await personalize.locator('[data-test-personalize-theme="'+theme+'"]').click();
    await expect(desktop).toHaveAttribute("data-theme",theme);
    const trigger=desktop.locator('[data-test-start-button]');
    await expect(trigger).toBeVisible();
    await trigger.click();
    const menu=desktop.locator('[data-test-start-menu]');
    await expect(menu).toBeVisible();
    await expect(menu).toBeInViewport();
    await expect(menu).toHaveAttribute("data-source-start-theme",theme);
    await menu.getByRole("searchbox").click();
    await trigger.click();
    await expect(menu).toHaveCount(0);
  }
});
