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
export function showExplorerUpControl(theme: ThemeId): boolean {
  return !sourceWin7FamilyAddress(theme) && theme !== "winvista";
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
