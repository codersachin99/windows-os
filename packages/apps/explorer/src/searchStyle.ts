/**
 * Pinned legacy-win7/src/modules/runtime/vue-app.js explorerSearch map
 * (webpack module f3ad). The source theme resolver uses regex-like keys.
 * Default "win7" and "winvista" are NOT classic search surfaces: it uses the main Explorer
 * search input, rather than XP Companion, Win95 Find or Win31 dialog.
 */
export type SourceExplorerSearchStyle = "companion" | "find" | "dialog" | null;

/** Pinned Computer uses window-addressbar-search instant for non-classic
 * themes. bin.js renders the same Computer component at hoistedPath=trashPath,
 * so the search slot is inherited by Recycle Bin too. Other theme chrome
 * remains migration-era until independently source-verified.
 *
 * Original computer.js uses webpack module 1902's default 300ms delay. */
export const SOURCE_INSTANT_SEARCH_DELAY_MS = 300;

export function sourceWin7InstantSearch(theme: string, _recycleBin: boolean): boolean {
  return theme === "win7" || sourceVirtualInstantSearch(theme);
}

/** Staged migration of the original nonclassic shell:search history.
 * Win7 keeps its existing compatibility search until separately verified. */
export function sourceVirtualInstantSearch(theme:string):boolean {
  return ["winvista","win8","win81","win10","win11","win11dark",
    "base","aero-1","aero-2","aero-3","aero-4",
    "basic-1","basic-2","basic-3","basic-4",
    "macos","chromeos","ubuntu","kubuntu","aeroNoir","oxygen","onebit"].includes(theme);
}


export function sourceExplorerSearchStyle(theme: string): SourceExplorerSearchStyle {
  if (/^winxp|^winL|winW|win2k/.test(theme)) return "companion";
  if (/win95|win98/.test(theme)) return "find";
  if (theme === "win31") return "dialog";
  return null;
}

/** Keep the asynchronous result lifecycle independent of dismissible notifications.
 * Failed virtual searches must not masquerade as pending or zero-result searches. */
export function sourceVistaPaneState(input: {
  folderBusy: boolean; searchBusy: boolean; virtualSearch: boolean;
  hasResults: boolean; searchFailed: boolean; visibleCount: number;
}): "loading" | "failed" | "empty" | "items" {
  if (input.folderBusy || input.searchBusy) return "loading";
  if (input.virtualSearch && input.searchFailed) return "failed";
  if (input.virtualSearch && !input.hasResults) return "loading";
  return input.visibleCount === 0 ? "empty" : "items";
}
