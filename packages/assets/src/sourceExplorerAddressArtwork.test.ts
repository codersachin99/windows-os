import {expect,it} from "vitest";
import {sourceExplorerAddressArtwork as art} from "./index";

it("resolves frozen address search and refresh artwork for every theme",()=>{
  const groups:Record<string,string[]>={
  "search.5b30849a.webp": [
    "base",
    "win7",
    "aero-1",
    "aero-2",
    "aero-3",
    "aero-4",
    "basic-1",
    "basic-2",
    "basic-3",
    "basic-4",
    "winvista",
    "win8",
    "win81",
    "win10",
    "win11",
    "win11dark",
    "macos",
    "chromeos",
    "ubuntu",
    "kubuntu",
    "aeroNoir",
    "oxygen"
  ],
  "search-win2k.b73ad698.webp": [
    "win31",
    "win95",
    "win98",
    "win2k"
  ],
  "search-winxp.92dbc7ef.webp": [
    "winxp",
    "winxpE",
    "winxpG",
    "winxpN",
    "winxpR",
    "winxpS",
    "winxpZ",
    "winLP",
    "winLS",
    "winW"
  ],
  "magnifier-onebit.a655333f.svg": [
    "onebit"
  ]
};
  expect(new Set(Object.values(groups).flat()).size).toBe(37);
  for(const [file,themes] of Object.entries(groups)){
    for(const theme of themes){
      expect(art(theme,"search"),theme).toBe("/assets/images/"+file);
      expect(art(theme,"fileexplorer-refresh"),theme).toBe("/assets/images/"+
        (theme==="onebit"?"refresh-onebit.0d7007b0.svg":"fileexplorer-refresh.7f376545.webp"));
    }
  }
});
