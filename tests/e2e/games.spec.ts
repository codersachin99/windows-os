import {expect,test} from "@playwright/test";

test("original Games Start entry opens source shell:games pane with installed titles",async({page})=>{
  await page.goto("/?theme=win7");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.getByRole("button",{name:"Open Start menu"}).click();
  await page.locator("[data-test-open-games]").click();
  const win=page.locator('[data-test-window="games"]');
  await expect(win).toBeVisible();
  const games=win.locator("[data-test-games-root]");
  await expect(games).toHaveAttribute("data-source-path","shell:games");
  await expectDisabledGamesToolbar(games);
  const offline=games.locator('[data-test-source-listview="offline-games"]');
  await expect(offline).toBeVisible();
  await expect(offline.locator("[data-test-offline-game]")).toHaveCount(7);
  await expect(games.locator('[data-test-offline-game="chess"]'))
    .toContainText("Chess Titans");
  await expect(games.locator('[data-test-offline-game="chess"] img'))
    .toHaveAttribute("src","/assets/images/chess.92e3ebb6.webp");
  await expect(games.locator('[data-test-offline-game="minesweeper"] img'))
    .toHaveAttribute("src","/assets/images/minesweeper.d2b56ae5.webp");
  await expect(games.locator(".windows-games__address-location img"))
    .toHaveAttribute("src","/assets/images/games.e71bd970.webp");
  await expect(games.locator('[data-test-offline-game="tetris"]'))
    .toContainText("Classic Tetris");
  await expect(games.locator('[data-test-offline-game="tetris"]'))
    .toContainText("Albert Lobo");
  // Source-backed Tetris, Minesweeper and Klondike have React engines.
  // Other .exe stubs remain disabled, not fabricated.
  for(const id of ["chess","mahjong","purbleplace","spidersolitaire"]){
    await expect(games.locator('[data-test-offline-game="'+id+'"]'))
      .toBeDisabled();
  }
  await expect(games.locator('[data-test-offline-game="minesweeper"]'))
    .toBeEnabled();
  await expect(games.locator('[data-test-offline-game="tetris"]'))
    .toBeEnabled();
  await expect(games.locator('[data-test-offline-game="solitaire"]'))
    .toBeEnabled();
  await expect(games.locator('[data-test-source-listview="online-games"]'))
    .toBeVisible();
  await expect(games.locator("[data-test-offline-game]")).toHaveCount(7);
  await games.locator("[data-test-games-offline-toggle]").click();
  await expect(offline).toHaveCount(0);
  await expect(games.locator("[data-test-games-offline-toggle]"))
    .toHaveAttribute("aria-expanded","false");
  await games.locator("[data-test-games-offline-toggle]").click();
  await expect(offline.locator("[data-test-offline-game]")).toHaveCount(7);
  await expect(games.getByRole("navigation",{name:"Games history"})).toBeVisible();
  await games.locator('[data-test-offline-game="minesweeper"]').click();
  await expect(page.locator('[data-test-window="minesweeper"] [data-test-minesweeper]'))
    .toBeVisible();
});

test("XP Games shell remains navigable without borrowing Win7 history artwork",async({page})=>{
  await page.goto("/?theme=winxp");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.getByRole("button",{name:"Open Start menu"}).click();
  await page.locator("[data-test-open-games]").click();
  const games=page.locator('[data-test-window="games"] [data-test-games-root]');
  await expect(games).toBeVisible();
  await expect(games.getByRole("navigation",{name:"Games history"})).toHaveCount(0);
  await expectDisabledGamesToolbar(games,"Search Companion");
  await expect(games.locator("[data-test-offline-game]")).toHaveCount(7);
});


async function expectDisabledGamesToolbar(games:import("@playwright/test").Locator,classic?:string){
  const toolbar=games.locator("[data-test-games-source-toolbar]");
  await expect(toolbar).toBeVisible();
  await expect(toolbar.getByRole("button",{name:"Organize",exact:true})).toBeDisabled();
  await expect(toolbar.getByRole("button",{name:"New folder",exact:true})).toBeDisabled();
  const view=toolbar.getByRole("button",{name:"View",exact:true});
  await expect(view).toBeDisabled();
  await expect(view.locator("img")).toHaveAttribute("src",/view-.*\.webp$/);
  await expect(view).toHaveAttribute("aria-expanded","false");
  if(classic)await expect(toolbar.getByRole("button",{name:classic,exact:true})).toBeDisabled();
  await expect(toolbar.getByRole("button")).toHaveCount(classic?4:3);
  await expect(toolbar.getByRole("menu")).toHaveCount(0);
  await expect(toolbar.getByRole("slider")).toHaveCount(0);
}

test("Computer Games uses disabled original toolbar and restores commands on Back",async({page})=>{
  await page.goto("/?theme=win7");
  await page.locator('[data-test-avatar="win7"]').click({timeout:12000});
  await page.locator('[data-test-desktop-icon="computer"]').dblclick();
  const computer=page.locator('[data-test-window="computer"]');
  await computer.locator("[data-test-explorer-games]").click();
  const games=computer.locator("[data-test-games-root]");
  await expectDisabledGamesToolbar(games);
  await expect(games.locator('[data-test-offline-game="minesweeper"]')).toBeEnabled();
  await games.getByRole("button",{name:"Back",exact:true}).click();
  await expect(games).toHaveCount(0);
  await expect(computer.locator(".explorer-command").getByRole("button",{name:"View",exact:true})).toBeEnabled();
  await computer.getByRole("button",{name:"Forward",exact:true}).click();
  await expectDisabledGamesToolbar(games);
});
