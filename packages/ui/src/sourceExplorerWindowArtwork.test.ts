import {expect,it} from "vitest";
import type {DesktopWindow} from "@windows-os/contracts";
import {sourceExplorerWindowArtwork} from "./sourceExplorerWindowArtwork";
const computer:DesktopWindow={id:"test",appId:"computer",title:"Computer",icon:"base-computer",
  x:0,y:0,width:600,height:400,z:1,minimized:false,maximized:false};
it("resolves Games artwork from the current theme, not the underlying Computer app",()=>{
  const games:DesktopWindow={...computer,title:"Games",explorerLocation:"games"};
  expect(sourceExplorerWindowArtwork("win7",games)).toBe("/assets/images/games.e71bd970.webp");
  expect(sourceExplorerWindowArtwork("onebit",games)).toBe("/assets/images/games-onebit.22a418cd.svg");
  expect(sourceExplorerWindowArtwork("win11dark",games)).toBe("/assets/images/games-win11.d339e9be.webp");
  expect(sourceExplorerWindowArtwork("win7",computer)).toBe("base-computer");
  expect(sourceExplorerWindowArtwork("winxp",{...computer,appId:"games"})).toBe("/assets/images/games-winxp.7f048588.webp");
  expect(sourceExplorerWindowArtwork("win7",{...computer,appId:"bin"},"bin-full")).toBe("bin-full");
});
