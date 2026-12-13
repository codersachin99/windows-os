import {expect,it} from "vitest";
import {sourceExplorerNavigationArtwork as art,sourceExplorerLibraryArtwork as library} from "./index";

it("inherits frozen default Explorer artwork in Win7, Aero, Basic and Win8 families",()=>{
  const families=["win7","base","aero-1","aero-2","aero-3","aero-4","basic-1","basic-2","basic-3","basic-4","win8","win81"];
  const libraries={Documents:"folder-docs.8b560e2f.webp",Downloads:"folder-downloads.330f8485.webp",Music:"folder-music.13dae089.webp",Pictures:"folder-pics.eb5e2e2d.webp",Videos:"folder-videos.000240aa.webp"};
  for(const theme of families){
    for(const [label,file] of Object.entries(libraries))expect(library(theme,label),theme+" "+label).toBe("/assets/images/"+file);
    expect(art(theme,"desktop")).toBe("/assets/images/desktop.96562ad8.webp");
    expect(art(theme,"disk-os")).toBe("/assets/images/disk-os.1f1c9bad.webp");
    expect(art(theme,"disk-connected")).toBe("/assets/images/disk-connected.429ce7d2.webp");
    expect(art(theme,"disk-disconnected")).toBe("/assets/images/disk-disconnected.e00e808d.webp");
    expect(art(theme,"disk-cd")).toBe("/assets/images/disk-cd.4027c51c.webp");
  }
});
it("retains imported theme overrides and intentional modern generic folder aliases",()=>{
  expect(library("winvista","Documents")).toBe("/assets/images/folder-docs-winvista.d37b911b.webp");
  expect(library("winxp","Documents")).toBe("/assets/images/folder-docs-winxp.a303ce2a.webp");
  expect(library("onebit","Pictures")).toBe("/assets/images/folder-onebit.11d8e8ae.svg");
  expect(library("ubuntu","Music")).toBe("/assets/images/folder-music-ubuntu.c191048c.svg");
  expect(library("oxygen","Videos")).toBe("/assets/images/folder-videos.000240aa.webp");
  for(const theme of ["win10","win11","win11dark"]){
    const folder=theme==="win10"?"folder-win10.294665f0.webp":"folder-win11.49360b7d.webp";
    for(const label of ["Music","Pictures","Videos"])expect(library(theme,label)).toBe("/assets/images/"+folder);
    expect(art(theme,"desktop")).toBe("/assets/images/desktop.96562ad8.webp");
  }
  expect(library("win10","Documents")).toBeNull();
  expect(library("win7","Programs")).toBeNull();
  expect(library("win7","constructor")).toBeNull();
});
