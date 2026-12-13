import { expect, test } from "@playwright/test";

async function openNotepad(page: import("@playwright/test").Page) {
  await page.locator('[data-test-avatar="win7"]').click({ timeout: 12000 });
  await page.getByRole("button", { name: "Open Start menu" }).click();
  await page.locator('[data-test-program="notepad"]').click();
  const win = page.locator('[data-test-window="notepad"]');
  await expect(win).toBeVisible();
  await expect(win.locator(".cm-content")).toBeVisible();
  return win;
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("Notepad keeps its CodeMirror document and unsaved state across minimize/restore", async ({ page }) => {
  const win = await openNotepad(page);
  await win.locator(".cm-content").fill("Unsaved text");
  await expect(win.locator(".windows-window__title")).toHaveText("*Untitled - Notepad");
  await win.getByRole("button", { name: /^Minimize / }).click();
  await expect(page.locator('[data-test-window="notepad"]')).toHaveCount(0);
  await page.getByRole("button", { name: "Switch to *Untitled - Notepad" }).click();
  await expect(win.locator(".cm-content")).toContainText("Unsaved text");
  await win.getByRole("button", { name: /^Close / }).click();
  const confirm = win.getByRole("alertdialog", { name: "Save changes" });
  await expect(confirm).toBeVisible();
  await confirm.getByRole("button", { name: "Cancel" }).click();
  await expect(win).toBeVisible();
  await win.getByRole("button", { name: /^Close / }).click();
  await confirm.getByRole("button", { name: "No" }).click();
  await expect(win).toHaveCount(0);
});

test("Notepad saves and reopens a shared virtual file without host-disk access", async ({ page }) => {
  const win = await openNotepad(page);
  await win.locator(".cm-content").fill("A saved document");
  await win.getByRole("button", { name: "File", exact: true }).click();
  await win.getByRole("button", { name: /^Save Alt/ }).click();
  const dialog = win.locator('[data-test-file-dialog="save"]');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("textbox",{name:"Current folder"})).toHaveValue("/EXTERNAL/computer/drive0/Users/Guest/Documents");
  await dialog.getByRole("textbox", { name: "File name:" }).fill("notes");
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(win.locator(".windows-window__title")).toHaveText("notes.txt - Notepad");
  await win.getByRole("button", { name: /^Close / }).click();
  await expect(win).toHaveCount(0);

  await page.getByRole("button", { name: "Open Start menu" }).click();
  await page.locator('[data-test-program="notepad"]').click();
  const reopened = page.locator('[data-test-window="notepad"]');
  await reopened.getByRole("button", { name: "File", exact: true }).click();
  await reopened.getByRole("button", { name: /^Open/ }).click();
  const open = reopened.locator('[data-test-file-dialog="open"]');
  await expect(open.getByRole("button", { name: "File notes.txt" })).toBeVisible();
  await open.getByRole("button", { name: "File notes.txt" }).click();
  await open.getByRole("button", { name: "Open", exact: true }).click();
  await expect(open).toHaveCount(0);
  await expect(reopened.locator(".cm-content")).toContainText("A saved document");
  await expect(reopened.locator(".windows-window__title")).toHaveText("notes.txt - Notepad");
});

test("Notepad preserves unsaved work when the window close is cancelled and supports Save on close", async ({ page }) => {
  const win = await openNotepad(page);
  await win.locator(".cm-content").fill("Save on close");
  await page.keyboard.press("Alt+F4");
  const confirm = win.getByRole("alertdialog", { name: "Save changes" });
  await expect(confirm).toBeVisible();
  await confirm.getByRole("button", { name: "Yes" }).click();
  const saveAs = win.locator('[data-test-file-dialog="save"]');
  await expect(saveAs).toBeVisible();
  await saveAs.getByRole("textbox", { name: "File name:" }).fill("final");
  await saveAs.getByRole("button", { name: "Save", exact: true }).click();
  await expect(win).toHaveCount(0);
  const saved = await page.evaluate(() => localStorage.getItem("windows-os:vfs:guest:v1"));
  expect(saved).toContain('"uri":"/EXTERNAL/computer/drive0/Users/Guest/Documents/final.txt"');
  expect(saved).toContain("Save on close");
});


test("Notepad can open an earlier root file and Save As retains its actual parent",async({page})=>{
  await page.addInitScript(()=>{
    const key="windows-os:vfs:guest:v1";
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({
      version:1,entries:[{uri:"/Earlier.txt",type:"file",mtime:1,content:"Earlier document"}]
    }));
  });
  await page.reload();
  const win=await openNotepad(page);
  await win.getByRole("button",{name:"File",exact:true}).click();
  await win.getByRole("button",{name:/^Open/}).click();
  const open=win.locator('[data-test-file-dialog="open"]');
  await expect(open.getByRole("textbox",{name:"Current folder"})).toHaveValue("/EXTERNAL/computer/drive0/Users/Guest/Documents");
  await open.getByRole("button",{name:"Earlier saved files",exact:true}).click();
  await expect(open.getByRole("textbox",{name:"Current folder"})).toHaveValue("/");
  await open.getByRole("button",{name:"File Earlier.txt",exact:true}).click();
  await open.getByRole("button",{name:"Open",exact:true}).click();
  await expect(win.locator(".cm-content")).toContainText("Earlier document");
  await win.getByRole("button",{name:"File",exact:true}).click();
  await win.getByRole("button",{name:/^Save As/}).click();
  const save=win.locator('[data-test-file-dialog="save"]');
  await expect(save.getByRole("textbox",{name:"Current folder"})).toHaveValue("/");
  await save.getByRole("button",{name:"Documents",exact:true}).click();
  await save.getByRole("textbox",{name:"File name:"}).fill("Earlier copy");
  await save.getByRole("button",{name:"Save",exact:true}).click();
  await expect(save).toHaveCount(0);
  const entries=await page.evaluate(()=>JSON.parse(localStorage.getItem("windows-os:vfs:guest:v1")!).entries as {uri:string;content?:string}[]);
  expect(entries.find(entry=>entry.uri==="/Earlier.txt")?.content).toBe("Earlier document");
  expect(entries.find(entry=>entry.uri==="/EXTERNAL/computer/drive0/Users/Guest/Documents/Earlier copy.txt")?.content).toBe("Earlier document");
});
