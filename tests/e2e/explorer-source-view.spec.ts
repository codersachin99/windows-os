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
  await expect(bin.getByRole("button",{name:"Empty Recycle Bin"})).toBeDisabled();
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
