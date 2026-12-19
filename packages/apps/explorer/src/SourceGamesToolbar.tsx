import type {ThemeId} from "@windows-os/contracts";
import type {ExplorerViewMode} from "./model";
import {sourceExplorerSearchStyle} from "./searchStyle";
import {SourceOrganizeMenu} from "./SourceOrganizeMenu";
import {SourceViewMenu} from "./SourceViewMenu";

/** Frozen computer.js toolbar() and View menubar (535–588, 2305–2379).
 * shell:games retains the source commands but disables every action.
 * Keep this in Explorer so Games does not acquire a reverse dependency. */
export function SourceGamesToolbar({theme,viewMode="tiles"}:{theme:ThemeId;viewMode?:ExplorerViewMode}){
  const search=sourceExplorerSearchStyle(theme);
  const chrome=theme==="win7"?" is-source-win7":theme==="winvista"?" is-source-vista":theme==="win10"?" is-source-win10":theme==="win8"||theme==="win81"?" is-source-win8":"";
  return <div className={"explorer-stage is-games-toolbar"+chrome}>
    <div className="explorer-command" data-test-games-source-toolbar="">
      <SourceOrganizeMenu items={[]} onCommand={()=>{}} disabled/>
      {search==="companion"&&<button type="button" aria-label="Search Companion" disabled>Search</button>}
      {search==="find"&&<button type="button" aria-label="Advanced Find" disabled>Find</button>}
      {search==="dialog"&&<button type="button" aria-label="Search dialog" disabled>Search...</button>}
      <button type="button" disabled>New folder</button>
      <SourceViewMenu theme={theme} value={viewMode} onChange={()=>{}} disabled/>
    </div>
  </div>;
}
