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
  expect(library("win10","Documents")).toBe("/assets/images/folder-docs-win10.945f0032.webp");
  expect(library("win10","Downloads")).toBe("/assets/images/folder-downloads-win10.edfd2047.webp");
  expect(library("win7","Programs")).toBeNull();
  expect(library("win7","constructor")).toBeNull();
});


it("uses the exact original modern disk icons and Win11 shared removable variants",()=>{
  const expected={
    "disk-os":"disk-os-win10.48489358.webp",
    "disk-data":"disk-data-win10.4692038d.webp",
    "disk-cd":"disk-cd-win10.f9648f3c.webp",
    "disk-connected":"disk-connected-win10.16663dbf.webp",
    "disk-disconnected":"disk-disconnected-win10.642042cb.webp"
  };
  for(const [key,file] of Object.entries(expected))expect(art("win10",key)).toBe("/assets/images/"+file);
  for(const theme of ["win11","win11dark"]){
    expect(art(theme,"disk-os")).toBe("/assets/images/disk-os-win11.4aee0d0a.webp");
    expect(art(theme,"disk-data")).toBe("/assets/images/disk-data-win11.a389fbb1.webp");
    expect(art(theme,"disk-cd")).toBe("/assets/images/disk-cd-win11.84d9e496.webp");
    for(const key of ["disk-connected","disk-disconnected"] as const)expect(art(theme,key)).toBe("/assets/images/"+expected[key]);
  }
});


it("preserves classic source disk and special folder aliases",()=>{
  for(const theme of ["win31","win95","win98","win2k"]){
    const is31=theme==="win31";
    const doc=is31?"folder-docs-win31.c67d23c2.webp":"folder-docs-win2k.45d68887.webp";
    for(const label of ["Documents","Music","Pictures","Videos"])
      expect(library(theme,label)).toBe("/assets/images/"+doc);
    const downloads=is31?"folder-win31.b89c5077.webp":theme==="win2k"?"folder-win2k.6bea372b.webp":"folder-win95.dde31877.webp";
    expect(library(theme,"Downloads")).toBe("/assets/images/"+downloads);
    expect(art(theme,"desktop")).toBe("/assets/images/"+(is31?"desktop-win31.6a532fb7.webp":"desktop-win2k.fc71d2d0.webp"));
    const disks={
      "disk-os":"disk-os-win2k.95d46e4b.webp",
      "disk-data":"disk-data-win2k.f9c09529.webp",
      "disk-connected":"disk-connected-win2k.5da947ee.webp",
      "disk-disconnected":"disk-disconnected-win2k.bb8c1d70.webp"
    };
    for(const [key,file] of Object.entries(disks))
      expect(art(theme,key)).toBe("/assets/images/"+(is31?"disk-data-win31.ceda1377.webp":file));
    expect(art(theme,"disk-cd")).toBe("/assets/images/"+(is31?"disk-cd-win31.49fe82f6.webp":"disk-cd-win2k.b57c2ace.webp"));
  }
});


it("uses original inherited XP navigation art for Longhorn and Whistler",()=>{
  for(const theme of ["winLS","winLP","winW"]){
    expect(art(theme,"disk-os")).toBe("/assets/images/disk-os-winxp.e3c2a016.webp");
    expect(art(theme,"disk-cd")).toBe("/assets/images/disk-cd-winxp.83ac2166.webp");
    expect(library(theme,"Downloads")).toBe("/assets/images/folder-winxp.ff1b00c5.webp");
    expect(library(theme,"Documents")).toBe("/assets/images/folder-docs-winxp.a303ce2a.webp");
  }
});


it("preserves each remaining theme's original system disk, optical, desktop and Documents aliases",()=>{
  for(const [theme,disk,cd,desktop,docs] of [["macos","disk-mac.c1f755d1.webp","disk-mac.c1f755d1.webp","desktop-mac.a7d45e87.webp","folder-docs-mac.19ef120e.webp"],["chromeos","disk-os-chromeos.8e3d1d59.webp","disk-cd-chromeos.f4c2176f.webp","desktop-chromeos.26c36183.svg","folder-chromeos.fa700781.svg"],["ubuntu","disk-os-ubuntu.21cd56d7.webp","disk-cd-ubuntu.8116cfe5.svg","desktop-ubuntu.ca166b4b.webp","folder-docs-ubuntu.d9b020ee.svg"],["kubuntu","disk-os-kubuntu.367266ba.webp","disk-cd-ubuntu.8116cfe5.svg","desktop-kubuntu.caba3657.webp","folder-docs-kubuntu.bc09a419.svg"],["aeroNoir","disk-os-aeroNoir.54eed116.svg","disc-aeroNoir.fac45aa1.svg","desktop-aeroNoir.3821791a.svg","folder-docs-aeroNoir.e177413f.svg"],["oxygen","disk-oxygen.9b235af5.webp","disk-cd-oxygen.c2083455.webp","desktop-oxygen.d7075bf2.webp","folder-docs-oxygen.c90421ab.webp"],["onebit","disk-onebit.f548a0b4.svg","disk-onebit.f548a0b4.svg","desktop-onebit.1ee5fa8d.svg","folder-onebit.11d8e8ae.svg"]]){
    expect(art(theme,"disk-os")).toBe("/assets/images/"+disk);
    expect(art(theme,"disk-cd")).toBe("/assets/images/"+cd);
    expect(art(theme,"desktop")).toBe("/assets/images/"+desktop);
    expect(library(theme,"Documents")).toBe("/assets/images/"+docs);
  }
});

it("resolves the frozen Favorites registry for all 37 theme IDs",()=>{
  const inherited=["base","win7","aero-1","aero-2","aero-3","aero-4","basic-1","basic-2","basic-3","basic-4","winvista","win8","win81","win31","win95","win98","win2k","winxp","winxpE","winxpG","winxpN","winxpR","winxpS","winxpZ","winLP","winLS","winW","aeroNoir","oxygen"];
  const expected:Record<string,string>=Object.fromEntries(inherited.map(theme=>[theme,"favorites.dd995bcb.webp"]));
  for(const theme of ["win10","win11","win11dark","macos"])expected[theme]="favorites-win10.56c1ea37.webp";
  expected.chromeos="favorites-chromeos.e5a09faa.svg";
  expected.ubuntu=expected.kubuntu="favorite-ubuntu.e5c0b210.svg";
  expected.onebit="favorites-onebit.29fdee64.svg";
  expect(Object.keys(expected)).toHaveLength(37);
  for(const [theme,file] of Object.entries(expected))expect(art(theme,"favorite"),theme).toBe("/assets/images/"+file);
});

it("resolves the frozen Games folder artwork for all 37 theme IDs",()=>{
  const groups:Record<string,string[]>={
    "games.e71bd970.webp":["base","win7","aero-1","aero-2","aero-3","aero-4","basic-1","basic-2","basic-3","basic-4","winvista","win8","win81"],
    "games-win31.40b6ae82.webp":["win31"],
    "games-win2k.4f15470b.webp":["win95","win98","win2k"],
    "games-winxp.7f048588.webp":["winxp","winxpE","winxpG","winxpN","winxpR","winxpS","winxpZ","winLP","winLS","winW"],
    "games-win10.63f82076.webp":["win10"],
    "games-win11.d339e9be.webp":["win11","win11dark"],
    "games-mac.ab9386a2.webp":["macos"],
    "games-chromeos.f10159f6.webp":["chromeos"],
    "games-ubuntu.e225c0ad.svg":["ubuntu"],
    "games-kubuntu.ecf7fe29.webp":["kubuntu"],
    "games-aeroNoir.f44a45a2.webp":["aeroNoir"],
    "games-oxygen.a7191448.webp":["oxygen"],
    "games-onebit.22a418cd.svg":["onebit"]
  };
  expect(new Set(Object.values(groups).flat()).size).toBe(37);
  for(const [file,themes] of Object.entries(groups))
    for(const theme of themes)expect(art(theme,"games"),theme).toBe("/assets/images/"+file);
});
