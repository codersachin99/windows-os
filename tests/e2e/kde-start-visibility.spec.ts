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
