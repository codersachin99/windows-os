import { describe, expect, it } from "vitest";
import { SOURCE_INSTANT_SEARCH_DELAY_MS, sourceExplorerSearchStyle, sourceWin7InstantSearch, sourceVirtualInstantSearch, sourceVistaPaneState } from "./searchStyle";

describe("pinned vue-app.js f3ad theme search dispatch", () => {
  it("does NOT show classic Find or Companion in default Win7", () => {
    for (const theme of ["win7","win10","win11","winvista","random"]) {
      expect(sourceExplorerSearchStyle(theme)).toBeNull();
    }
  });
  it("inherits the same Win7 and Vista instant search in Computer and Bin", () => {
    expect(sourceWin7InstantSearch("win7", false)).toBe(true);
    expect(sourceWin7InstantSearch("win7", true)).toBe(true);
    expect(sourceWin7InstantSearch("winvista", false)).toBe(true);
    expect(sourceWin7InstantSearch("winvista", true)).toBe(true);
    for (const theme of ["winxp","win95","win98","win31"]) {
      expect(sourceWin7InstantSearch(theme, false)).toBe(false);
      expect(sourceWin7InstantSearch(theme, true)).toBe(false);
    }
  });
  it("enables virtual instant search in modern, inherited Win7 and custom families, including Bin",()=>{
    for(const theme of ["winvista","win8","win81","win10","win11","win11dark",
      "base","aero-1","aero-2","aero-3","aero-4","basic-1","basic-2","basic-3","basic-4",
      "macos","chromeos","ubuntu","kubuntu","aeroNoir","oxygen","onebit"]){
      expect(sourceVirtualInstantSearch(theme)).toBe(true);
      expect(sourceWin7InstantSearch(theme,false)).toBe(true);
      expect(sourceWin7InstantSearch(theme,true)).toBe(true);
      expect(sourceExplorerSearchStyle(theme)).toBeNull();
    }
    for(const theme of ["win7","winxp","winxpE","winxpG","winxpN","winxpR","winxpS","winxpZ","win31","win95","win98","win2k","winLS","winLP","winW"])
      expect(sourceVirtualInstantSearch(theme)).toBe(false);
  });
  it("uses original webpack 1902 debounce default rather than a guessed delay", () => {
    expect(SOURCE_INSTANT_SEARCH_DELAY_MS).toBe(300);
  });
  it("maps legacy XP, 95/98 and 3.1 into their original distinct search surfaces", () => {
    expect(sourceExplorerSearchStyle("winxp")).toBe("companion");
    expect(sourceExplorerSearchStyle("win2k")).toBe("companion");
    expect(sourceExplorerSearchStyle("winL")).toBe("companion");
    expect(sourceExplorerSearchStyle("winW")).toBe("companion");
    expect(sourceExplorerSearchStyle("win95")).toBe("find");
    expect(sourceExplorerSearchStyle("win98")).toBe("find");
    expect(sourceExplorerSearchStyle("win31")).toBe("dialog");
  });
});

describe("Vista Computer pane lifecycle", () => {
  const folder = {folderBusy:false,searchBusy:false,virtualSearch:false,
    hasResults:false,searchFailed:false,visibleCount:0};
  it("distinguishes empty, populated and loading folders", () => {
    expect(sourceVistaPaneState(folder)).toBe("empty");
    expect(sourceVistaPaneState({...folder,visibleCount:1})).toBe("items");
    expect(sourceVistaPaneState({...folder,folderBusy:true,visibleCount:1})).toBe("loading");
  });
  it("keeps a debounced or running search separate from successful zero results", () => {
    const pending={...folder,virtualSearch:true};
    expect(sourceVistaPaneState(pending)).toBe("loading");
    expect(sourceVistaPaneState({...pending,searchBusy:true})).toBe("loading");
    expect(sourceVistaPaneState({...pending,hasResults:true})).toBe("empty");
    expect(sourceVistaPaneState({...pending,hasResults:true,visibleCount:2})).toBe("items");
  });
  it("keeps failure settled independently of alert dismissal until retry or navigation", () => {
    const failed={...folder,virtualSearch:true,searchFailed:true};
    expect(sourceVistaPaneState(failed)).toBe("failed");
    expect(sourceVistaPaneState({...failed,visibleCount:3})).toBe("failed");
    expect(sourceVistaPaneState({...failed,searchBusy:true,searchFailed:false})).toBe("loading");
    expect(sourceVistaPaneState({...failed,virtualSearch:false,visibleCount:3})).toBe("items");
  });
});
