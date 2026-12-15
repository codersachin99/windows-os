import type { MouseEventHandler } from "react";
import type { ThemeId } from "@windows-os/contracts";
import {SourceWin7HistoryNav} from "@windows-os/ui/navigation";

/**
 * Original Win7 theme navigation controls: paired 27px background sprites,
 * normal/hover/active/disabled rows, and horizontally mirrored Forward.
 * History remains owned by ExplorerSession; this component is presentational.
 * The source <window-addressbar> rendered its own buttons inside the nav.
 */
/** Frozen Win7 and Win7-classic share byte-identical history sprites.
 * Keep this capability separate from toolbar and search migration gates. */
export function sourceWin7FamilyAddress(theme: string): boolean {
  return ["win7","base","aero-1","aero-2","aero-3","aero-4",
    "basic-1","basic-2","basic-3","basic-4"].includes(theme);
}
/** Frozen e4f8: XP and Win8 use fa:arrow, Win10/11 use la:arrow. */
export function sourceModernHistoryStyle(theme:string):"solid"|"line"|"chevron"|"pixel"|null {
  if(/^winxp(?:E|G|N|R|S|Z)?$/.test(theme)||["win8","win81","win31","win95","win98","win2k","winLS","winLP","winW"].includes(theme))return "solid";
  if(theme==="win10"||theme==="win11"||theme==="win11dark"||theme==="chromeos")return "line";
  if(theme==="macos")return "chevron";
  if(theme==="onebit")return "pixel";
  if(["ubuntu","kubuntu","aeroNoir","oxygen"].includes(theme))return "solid";
  return null;
}
export function showExplorerUpControl(theme: ThemeId): boolean {
  return !sourceWin7FamilyAddress(theme) && theme !== "winvista" && !sourceModernHistoryStyle(theme);
}

export interface SourceWin7NavigationProps {
  canGoBack: boolean;
  canGoForward: boolean;
  onBack: MouseEventHandler<HTMLButtonElement>;
  onForward: MouseEventHandler<HTMLButtonElement>;
}

export function SourceWin7Navigation({
  canGoBack, canGoForward, onBack, onForward
}: SourceWin7NavigationProps) {
  return <SourceWin7HistoryNav ariaLabel="Folder history"
    canGoBack={canGoBack} canGoForward={canGoForward}
    onBack={onBack} onForward={onForward}/>;
}

/** Inline glyph adapters preserve the frozen e4f8 icon families without
 * adding an external Iconify runtime dependency. */
export function SourceModernHistory({theme,canGoBack,canGoForward,onBack,onForward}:
  SourceWin7NavigationProps & {theme:ThemeId}) {
  const style=sourceModernHistoryStyle(theme);
  if(!style)return null;
  return <nav className="explorer-address__modern-history" aria-label="Folder history" data-history-glyph={style}>
    {([{direction:"back",label:"Back",enabled:canGoBack,action:onBack},
      {direction:"forward",label:"Forward",enabled:canGoForward,action:onForward}] as const).map(item=>
      <button key={item.direction} type="button" aria-label={item.label} title={item.label}
        className={"explorer-address__modern-"+item.direction}
        disabled={!item.enabled} onClick={item.action}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          {style==="solid"
            ? <path fill="currentColor" d="M12 3 3 12l9 9 2.8-2.8L10.6 14H22v-4H10.6l4.2-4.2Z"/>
            : style==="chevron"
              ? <path d="m15 5-7 7 7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
              : style==="pixel"
                ? <path fill="currentColor" d="M10 3h3v3h-3v3H7v2h14v3H7v2h3v3h3v3h-3v-3H7v-3H4v-2H1v-3h3V8h3V6h3Z"/>
                : <path d="M20 12H4m7-7-7 7 7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none"/>}
        </svg>
      </button>)}
  </nav>;
}
