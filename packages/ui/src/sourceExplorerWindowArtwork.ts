import {sourceExplorerNavigationArtwork,sourceThemeProgramArt} from "@windows-os/assets";
import type {DesktopWindow,ThemeId} from "@windows-os/contracts";

/** A virtual Explorer location affects presentation, not app registration,
 * pin identity or the actual filesystem/window session. Resolve from the
 * current theme so switching themes never leaves a stale Games icon. */
export function sourceExplorerWindowArtwork(theme:ThemeId,win:DesktopWindow,binArtwork?:string):string{
  if(win.appId==="bin"&&binArtwork)return binArtwork;
  if(win.appId==="computer"&&win.explorerLocation==="games"){
    return sourceExplorerNavigationArtwork(theme,"games")??win.icon;
  }
  if(win.appId==="games")return sourceExplorerNavigationArtwork(theme,"games")??win.icon;
  return sourceThemeProgramArt(theme,win.appId)??win.icon;
}
