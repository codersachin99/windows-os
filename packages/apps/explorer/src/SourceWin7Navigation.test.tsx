import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { SourceWin7Navigation, showExplorerUpControl, sourceWin7FamilyAddress, sourceModernHistoryStyle, SourceModernHistory } from "./SourceWin7Navigation";

describe("source Win7 27px Explorer history navigation", () => {
  const noop = () => {};
  it("retains accessible Back/Forward names without showing text above original sprite", () => {
    const html = renderToStaticMarkup(<SourceWin7Navigation
      canGoBack={true} canGoForward={false} onBack={noop} onForward={noop} />);
    expect(html).toContain('aria-label="Folder history"');
    expect(html).toContain('aria-label="Back"');
    expect(html).toContain('aria-label="Forward"');
    expect(html).toContain('explorer-address__source-prev');
    expect(html).toContain('explorer-address__source-next');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toMatch(/aria-label="Forward"[^>]*disabled=""/);
    expect(html).not.toMatch(/aria-label="Back"[^>]*disabled=""/);
  });
  it("omits the migration-era Up control for the source Win7 and Vista addressbars", () => {
    expect(showExplorerUpControl("win7")).toBe(false);
    expect(showExplorerUpControl("winvista")).toBe(false);
    for (const theme of ["macos", "onebit", "ubuntu"] as const) {
      expect(showExplorerUpControl(theme)).toBe(false);
    }
  });
  it("shares the frozen history sprites across every Win7 Aero and Basic variant", () => {
    for (const theme of ["win7","base","aero-1","aero-2","aero-3","aero-4",
      "basic-1","basic-2","basic-3","basic-4"] as const) {
      expect(sourceWin7FamilyAddress(theme)).toBe(true);
      expect(showExplorerUpControl(theme)).toBe(false);
    }
    for (const theme of ["winvista","win8","win81","winxp","win10","win11","onebit"]) {
      expect(sourceWin7FamilyAddress(theme)).toBe(false);
    }
  });
  it("uses both disabled states at a fresh Explorer history root", () => {
    const html = renderToStaticMarkup(<SourceWin7Navigation
      canGoBack={false} canGoForward={false} onBack={noop} onForward={noop} />);
    expect((html.match(/disabled=""/g) || [])).toHaveLength(2);
    expect((html.match(/type="button"/g) || [])).toHaveLength(2);
  });
});

describe("frozen modern Explorer history dispatch",()=>{
  it("selects the source arrow families and omits Up",()=>{
    for(const theme of ["win8","win81","win10","win11","win11dark"] as const){
      expect(sourceModernHistoryStyle(theme)).toBe(theme==="win8"||theme==="win81"?"solid":"line");
      expect(showExplorerUpControl(theme)).toBe(false);
      const html=renderToStaticMarkup(<SourceModernHistory theme={theme} canGoBack={true} canGoForward={false} onBack={()=>{}} onForward={()=>{}}/>);
      expect(html).toContain('aria-label="Folder history"');
      expect(html).toMatch(/aria-label="Forward"[^>]*disabled=""/);
      expect(html).not.toMatch(/aria-label="Back"[^>]*disabled=""/);
      expect(html.match(/<svg/g)).toHaveLength(2);
    }
    expect(sourceModernHistoryStyle("win7")).toBeNull();
    expect(sourceModernHistoryStyle("onebit")).toBe("pixel");
  });
});

it("uses the solid arrow history in all seven XP variants",()=>{
  for(const theme of ["winxp","winxpE","winxpG","winxpN","winxpR","winxpS","winxpZ"] as const){
    expect(sourceModernHistoryStyle(theme)).toBe("solid");
    expect(showExplorerUpControl(theme)).toBe(false);
  }
});

it("uses solid history arrows and no Up in all four classic Windows themes",()=>{
  for(const theme of ["win31","win95","win98","win2k"] as const){
    expect(sourceModernHistoryStyle(theme)).toBe("solid");
    expect(showExplorerUpControl(theme)).toBe(false);
  }
});

it("uses shared solid history arrows for Longhorn and Whistler",()=>{
  for(const theme of ["winLS","winLP","winW"] as const){
    expect(sourceModernHistoryStyle(theme)).toBe("solid");
    expect(showExplorerUpControl(theme)).toBe(false);
  }
});

it("dispatches custom source arrow families",()=>{
  for(const [theme,style] of [["macos","chevron"],["chromeos","line"],["ubuntu","solid"],["kubuntu","solid"],["aeroNoir","solid"],["oxygen","solid"],["onebit","pixel"]] as const){
    expect(sourceModernHistoryStyle(theme)).toBe(style);
    expect(showExplorerUpControl(theme)).toBe(false);
    const html=renderToStaticMarkup(<SourceModernHistory theme={theme} canGoBack={false} canGoForward={true} onBack={()=>{}} onForward={()=>{}}/>);
    expect(html).toContain('data-history-glyph="'+style+'"');
    expect(html).toMatch(/aria-label="Back"[^>]*disabled=""/);
  }
});
