import {describe,expect,it} from "vitest";
import {sourceWordpadRibbonArtwork as art} from "./ribbonArtwork";

describe("frozen WordPad ribbon artwork",()=>{
  it("inherits original paragraph and date icons in Vista and Win7",()=>{
    for(const theme of ["winvista","win7"]){
      expect(art(theme,"ribbon-textlist")).toBe("/assets/images/ribbon-text-list.09baadd4.webp");
      expect(art(theme,"ribbon-textlineheight")).toBe("/assets/images/ribbon-text-lineheight.98e1e288.webp");
      expect(art(theme,"ribbon-datetime")).toBe("/assets/images/ribbon-datetime.70cd13e3.webp");
    }
  });
  it("preserves exact Onebit and ChromeOS overrides and inherited spacing",()=>{
    expect(art("onebit","ribbon-textlist")).toBe("/assets/images/ribbon-text-list-base.35fdf5e1.svg");
    expect(art("onebit","ribbon-datetime")).toBe("/assets/images/datetime-base.d1858c22.svg");
    expect(art("onebit","ribbon-textlineheight")).toBe(art("winvista","ribbon-textlineheight"));
    expect(art("chromeos","ribbon-datetime")).toBe("/assets/images/ribbon-datetime-chromeos.1001fbb6.svg");
    expect(art("chromeos","ribbon-textlist")).toBe(art("winvista","ribbon-textlist"));
  });
  it("does not invent artwork or resolve inherited object keys",()=>{
    expect(art("winvista","ribbon-fontbold")).toBeNull();
    expect(art("onebit","constructor")).toBeNull();
    expect(art("__proto__","toString")).toBeNull();
  });
});
