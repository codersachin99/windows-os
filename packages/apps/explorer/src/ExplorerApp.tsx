import { Fragment, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type DragEvent, type FormEvent, type ReactNode } from "react";
import {sourceOrganizeArtwork,legacyArt,sourceShellAsset,sourceExplorerNavigationArtwork,sourceExplorerAddressArtwork,sourceExplorerLibraryArtwork,sourceVistaExplorerMenuArtwork,sourceRecycleBinArtwork} from "@windows-os/assets";
import {
  searchFiles, SourceSearchIndex, decodeSourceFindPath, decodeSourceSearchPath, encodeSourceFindPath, sourceFindSearchRequest,
  sourceMountedSearchRoots,
  parseSourceShortcut, parseSourcePathShortcut,
  createSourcePathDesktopShortcuts, createSourceGuestArchive, sourceCanCompressSelection,
  extractSourceGuestZip, sourceCanExtractGuestZip,
  sourcePrograms, sourceIsShortcutEntry,
  sourceShortcutIconValue,
  readSourceShortcutText,
  importDroppedFiles, SHELL_DRAG_TYPE,
  sourceInstalledProgramByPath, SOURCE_START_MENU_PROGRAMS,
  SOURCE_COMPUTER_ROOT, SOURCE_GUEST_PROFILE, SOURCE_WIN2K_START_SEARCH_PATH,
  matchesSourceKind, sourceSizeFromBytes, sourceDriveIconKey, getFileName, type FileEntry, type SourceSearchHighlight
} from "@windows-os/filesystem";
import { fileClipboard, fileDragSession, fileStore, sourceFilesystemRuntime,
  SOURCE_FINAL_DESKTOP_MENU_FLAGS } from "@windows-os/sdk";
import { ExplorerSession, type ExplorerViewMode } from "./model";
import {GamesApp} from "@windows-os/apps/games";
import {useSourceExplorerBand} from "./useSourceExplorerBand";
import {useSourceExplorerLongPress} from "./useSourceExplorerLongPress";
import {SourceScrollbarHost} from "@windows-os/ui/scrollbar-host";
import {sourceExplorerShowCheckboxes} from "./sourceExplorerSelection";
import { SearchDialog } from "@windows-os/apps/search-dialog";
import { SearchCompanion } from "@windows-os/apps/search-companion";
import { SOURCE_INSTANT_SEARCH_DELAY_MS, sourceExplorerSearchStyle, sourceWin7InstantSearch, sourceVistaPaneState } from "./searchStyle";
import { SourceAddressProgress } from "./SourceAddressProgress";
import { SourceWin7Navigation, showExplorerUpControl, sourceWin7FamilyAddress, SourceModernHistory, sourceModernHistoryStyle } from "./SourceWin7Navigation";
import { SourceWin7Breadcrumbs } from "./SourceWin7Breadcrumbs";
import { sourceExplorerAddressBreadcrumbs, sourceExplorerSearchPlaceholder } from "./sourceExplorerAddress";
import { sourceOrganizeItems, type SourceOrganizeCommand } from "./sourceOrganizeMenu";
import { SourceOrganizeMenu } from "./SourceOrganizeMenu";
import { SourceViewMenu } from "./SourceViewMenu";
import {SOURCE_VIEW_MODES} from "./sourceViewModes";
import {sourceDesktopMenuPosition} from "@windows-os/ui/menu-position";
import {sourceMenuArrowFocus} from "@windows-os/ui/menu-keyboard";
import {createSourceDesktopItem,type DesktopNewItem} from "@windows-os/ui/desktop-create";
import {
  sourceComputerDetailsLabelWidth,sourceComputerItemExtras,
  SOURCE_COMPUTER_DETAILS_COLUMN_WIDTH
} from "./sourceComputerExtras";
import {sourceComputerIconArtwork,sourceShortcutCustomIconURL} from "./sourceComputerIcons";
import {sourceMountedComputerDisk,sourceComputerOverviewTheme} from "./sourceComputerDisks";
import {sourceAdapterMountAncestors,sourceHasEarlierRootEntries} from "./sourceEarlierFiles";
import {sourceReadStorageQuota,sourceGuestQuotaConfig,type SourceStorageQuota} from "./sourceStorageQuota";
import {sourceBinItemMenu,type SourceBinItemAction} from "./sourceBinItemMenu";
import {sourceBinSelectedPaths,sourceBinCanRestore,sourceEachInBin,sourceBinCanDelete,sourceBinDisplayEntry} from "./sourceBinOperations";
import {sourceExplorerItemMenu,sourceExplorerDownloadableItems,
  sourceExplorerSendToMenu,type SourceExplorerItemAction} from "./sourceExplorerItemMenu";
import {sourceExplorerSubmenuPlacement} from "./sourceExplorerSubmenuPlacement";
import { SOURCE_EXPLORER_SORT_OPTIONS,sourceExplorerSortBy,sourceSortExplorerEntries,type SourceExplorerSort } from "./sourceExplorerSort";
import { SourceListView, SourceListViewExtra, SourceListViewHeader } from "@windows-os/ui/listview";
import { SourceListViewItem, sourceListItemHighlightParts } from "@windows-os/ui/listitem";
import { SourceListItemRename } from "@windows-os/ui/rename";
import { SourceMessageDialog } from "@windows-os/ui/message";
import type { ThemeId } from "@windows-os/contracts";
import type { SourceFindQuery } from "@windows-os/filesystem";
import "./source.css";
import "./ExplorerApp.css";
import "./sourceExplorerContextTheme.css";
import "./sourceWin10ComputerToolbar.css";
import "./sourceWin8ComputerToolbar.css";
import "./sourceWin31Explorer.css";
import "./sourceWin9xExplorer.css";
import "./sourceLonghornWhistlerExplorer.css";
import "./sourceMacOSExplorer.css";
import "./sourceChromeOSExplorer.css";
import "./sourceUbuntuExplorer.css";
import "./sourceKubuntuExplorer.css";
import "./sourceOxygenExplorer.css";
import "./sourceOnebitExplorer.css";
import "./sourceCustomAddress.css";

interface ExplorerAppProps {
  onOpenTextFile(path: string): void;
  onOpenPhotoFile?(path: string): void;
  onOpenMediaFile?(path: string): void;
  onOpenHtmlFile?(path: string): void;
  onOpenRichTextFile?(path: string): void;
  onLaunchSourceProgram?(programId: string): boolean;
  isSourceGamePlayable?(programId:string):boolean;
  onWindowLocationChange?(location:"computer"|"games"):void;
  initialPath?: string;
  initialArchive?: boolean;
  onOpenArchive?(path:string):void;
  recycleBinPath?: string;
  onOpenFind?(scope: string): void;
  onClose?(): void;
  theme?: ThemeId;
}
/** Source 2e2c.w merge offsets; never interpolate filename text as HTML. */
function sourceMarkedName(name: string, ranges: readonly SourceSearchHighlight[] | undefined): ReactNode {
  if (!ranges?.length) return name;
  // Original webpack 0616 labelParts emits alternating plain/marked spans.
  // Preserve the existing search highlight and safe text rendering.
  const parts = sourceListItemHighlightParts(name,
    ranges.map(({start,end})=>[start,end] as const));
  return parts.map((part,index)=>part.marked
    ? <mark key={index} className="listview__item-highlight explorer-search-mark">{part.text}</mark>
    : part.text);
}

const viewOptions: { value: ExplorerViewMode; label: string }[] = [
  { value: "details", label: "Details" },
  { value: "list", label: "List" },
  { value: "small-icons", label: "Small icons" },
  { value: "medium-icons", label: "Medium icons" },
  { value: "large-icons", label: "Large icons" },
  { value: "tiles", label: "Tiles" },
  { value: "content", label: "Content" }
];

/**
 * Native Explorer's first connected folder/navigation slice, mapped to the
 * original Computer session/view model. Source disks, shell actions, drag/drop
 * and trash semantics are still pending and intentionally not fabricated.
 */
/** Frozen Computer TreeviewCollapse: independently open by default;
 * disclosure changes only visibility, not the active filesystem path. */
function SourceNavigationGroup({theme,name,header,children}:{
  theme:string;name:string;header:ReactNode;children:ReactNode;
}){
  const [open,setOpen]=useState(true);
  const id=useId();
  // Frozen BaseDisclosure 6115 selects angle-right for these families.
  const chevron=/win10|^win11|chromeos/.test(theme);
  return <div className="treeview__collapse-wrapper explorer-vista-group" data-test-explorer-navigation-group={name} data-test-vista-navigation-group={name}>
    <div className="treeview__collapse-header explorer-vista-group-header">
      <button type="button" className="treeview__collapse-caret explorer-vista-group-caret"
        aria-label={"Toggle "+name+" treeview"} aria-expanded={open} aria-controls={id}
        onClick={()=>setOpen(value=>!value)}>
        {chevron?<svg aria-hidden="true" viewBox="0 0 12 20" className="explorer-vista-disclosure-glyph is-angle" data-test-explorer-disclosure="angle">
          <path d="M3 4l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter"/>
        </svg>:<svg aria-hidden="true" viewBox="0 0 576 1280" className="explorer-vista-disclosure-glyph" data-test-explorer-disclosure="caret">
          <path fill="currentColor" transform="translate(576 0) scale(-1 1)"
            d="M576 192v896q0 26-19 45t-45 19t-45-19L19 685Q0 666 0 640t19-45l448-448q19-19 45-19t45 19t19 45"/>
        </svg>}
      </button>
      {header}
    </div>
    <div id={id} className="treeview__collapse-body explorer-vista-group-body" hidden={!open}>{children}</div>
  </div>;
}

/** Source collapse-list renders an initially open winui-collapse with a count. */
function VistaDiskGroup({name,count,children}:{name:string;count:number;children:ReactNode}){
  const [open,setOpen]=useState(true);
  const id=useId();
  return <section className="explorer-vista-disk-group" data-test-vista-disk-group={name}>
    <button type="button" className="explorer-vista-disk-group-heading"
      aria-expanded={open} aria-controls={id} onClick={()=>setOpen(value=>!value)}>
      <svg aria-hidden="true" viewBox="0 0 576 1280" className="explorer-vista-disclosure-glyph">
        <path fill="currentColor" transform="translate(576 0) scale(-1 1)"
          d="M576 192v896q0 26-19 45t-45 19t-45-19L19 685Q0 666 0 640t19-45l448-448q19-19 45-19t45 19t19 45"/>
      </svg>
      {name} ({count})
    </button>
    <div id={id} className="explorer-vista-disk-group-body" hidden={!open}>{children}</div>
  </section>;
}

export function ExplorerApp({
  onOpenTextFile, onOpenPhotoFile, onOpenMediaFile, onOpenHtmlFile, onOpenRichTextFile, onLaunchSourceProgram, isSourceGamePlayable, onWindowLocationChange, initialPath, initialArchive=false, onOpenArchive, recycleBinPath, onOpenFind,
  onClose, theme = "win7"
}: ExplorerAppProps) {
  const classicSearchStyle = sourceExplorerSearchStyle(theme);
  const isBin = Boolean(recycleBinPath);
  const overviewTheme=sourceComputerOverviewTheme(theme);
  const instantSearch = sourceWin7InstantSearch(theme, isBin);
  const initialFind = useMemo(() => decodeSourceFindPath(initialPath), [initialPath]);
  const initialSourceSearch = useMemo(() => decodeSourceSearchPath(initialPath), [initialPath]);
  // Win2k Start opens an *empty Search Companion*, not an already-run
  // shell:search query or a standard Computer folder window.
  const startWithCompanion=initialPath===SOURCE_WIN2K_START_SEARCH_PATH;
  // Original shell:search is a virtual URI; route to its guest search scope
  // before constructing ExplorerSession, never normalize it as a file path.
  const startPath = startWithCompanion ? SOURCE_COMPUTER_ROOT : initialSourceSearch
    ? initialSourceSearch.scope || SOURCE_COMPUTER_ROOT
    : initialFind?.scope ?? initialPath;
  // Source Computer's empty location represents its disk overview, not the
  // adapter's virtual filesystem "/" directory. Resolve only the default
  // Vista launch; preserve explicit folder/search and Bin destinations.
  const initialComputerPath=overviewTheme&&!isBin&&!initialArchive&&!startWithCompanion&&!initialFind&&!initialSourceSearch&&
    (!startPath||startPath==="/")
      ? sourceFilesystemRuntime.snapshot()?.pathConfig.root??startPath
      : startPath;
  const virtualSearchHistory=!initialFind;
  const session = useMemo(() => new ExplorerSession(
    fileStore, recycleBinPath ?? initialComputerPath ?? "/", recycleBinPath,
    virtualSearchHistory&&initialSourceSearch?initialSourceSearch:undefined,
    initialArchive
  ), [initialComputerPath, recycleBinPath,virtualSearchHistory,initialSourceSearch,isBin,initialArchive]);
  // Original Computer owns a per-window listing cache; close it on unmount,
  // not on every search, so repeated Find searches reuse the same index.
  const searchIndex = useMemo(() => new SourceSearchIndex(fileStore), []);
  const [volume, setVolume] = useState(() => sourceFilesystemRuntime.snapshot());
  const trashPath = recycleBinPath ?? volume?.trashPath ?? null;
  const [state, setState] = useState(() => session.snapshot());
  const inGames=state.virtualLocation==="shell:games";
  useLayoutEffect(()=>{onWindowLocationChange?.(inGames?"games":"computer");},[inGames,onWindowLocationChange]);
  const [prompt, setPrompt] = useState<"folder" | "rename" | null>(null);
  const [renamingUri, setRenamingUri] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [confirm, setConfirm] = useState<{operation:"recycle"|"permanent"|"empty";paths:string[];names:string[];trashPath:string} | null>(null);
  const [context, setContext] = useState<{
    kind:"item"|"background"; x:number;y:number;
    anchorX:number;anchorY:number;viewOpen:boolean;newOpen:boolean;sortOpen:boolean;
    sendToOpen:boolean;uri?:string
  }|null>(null);
  const contextRef=useRef<HTMLDivElement>(null);
  const contentRef=useRef<HTMLElement>(null);
  const contentId=useId();
  const navigationRef=useRef<HTMLElement>(null);
  const navigationId=useId();
  // Match the existing responsive navigation breakpoint. The compact strip
  // retains native horizontal scrolling instead of consuming its 48px height.
  const [wideNavigation,setWideNavigation]=useState(()=>typeof window!=="undefined"&&window.matchMedia("(min-width:581px)").matches);
  useEffect(()=>{
    const query=window.matchMedia("(min-width:581px)");
    const update=()=>setWideNavigation(query.matches);
    update();query.addEventListener("change",update);
    return ()=>query.removeEventListener("change",update);
  },[]);
  // Both Computer and Bin use real listview item buttons and the
  // focusable folder background as their context-menu anchors.
  const contextReturnFocus=useRef<HTMLElement|null>(null);
  const sendToRef=useRef<HTMLDivElement>(null);
  const backgroundSubmenuRef=useRef<HTMLDivElement>(null);
  // The source BaseMenu re-measures popups against the current viewport.
  // Explorer/Bin previously measured only on open: rotating a phone or
  // resizing desktop Chromium stranded an already-open cascade offscreen.
  // Keep geometry changes separate from context identity and keyboard focus.
  const [contextViewport,setContextViewport]=useState(()=>{
    return {
      width:typeof window==="undefined"?960:window.innerWidth,
      height:typeof window==="undefined"?720:window.innerHeight
    };
  });
  useEffect(()=>{
    if(!context)return;
    const onResize=()=>{
      const width=window.innerWidth,height=window.innerHeight;
      setContextViewport(prev=>prev.width===width&&prev.height===height
        ?prev:{width,height});
    };
    onResize();
    window.addEventListener("resize",onResize);
    return ()=>window.removeEventListener("resize",onResize);
  },[Boolean(context)]);
  const [clipboardState, setClipboardState] = useState(() => fileClipboard.snapshot());
  const [subfolders, setSubfolders] = useState(
    (!virtualSearchHistory?initialSourceSearch?.subfolders:undefined) ?? initialFind?.subfolders ?? instantSearch);
  const [namePattern, setNamePattern] = useState(
    (!virtualSearchHistory?initialSourceSearch?.namePattern:undefined) ?? initialFind?.namePattern ?? "");
  const [found, setFound] = useState<FileEntry[] | null>(null);
  const [foundHighlights, setFoundHighlights] = useState<
    Readonly<Record<string, readonly SourceSearchHighlight[]>>
  >({});
  const [searchBusy, setSearchBusy] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  const [searchTruncated, setSearchTruncated] = useState(false);
  // The frozen Vista address bar is followed immediately by the menubar.
  // Preserve additional port-only filters behind an explicit disclosure.
  const [vistaSearchOptionsOpen,setVistaSearchOptionsOpen]=useState(false);
  const vistaSearchOptionsId=useId();
  const vistaSearchOptionsTrigger=useRef<HTMLButtonElement>(null);
  const vistaSearchOptionsPanel=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(theme!=="winvista"||!vistaSearchOptionsOpen)return;
    const dismiss=(event:PointerEvent)=>{
      if(event.target instanceof Node&&
        !vistaSearchOptionsTrigger.current?.contains(event.target)&&
        !vistaSearchOptionsPanel.current?.contains(event.target))
        setVistaSearchOptionsOpen(false);
    };
    const escape=(event:globalThis.KeyboardEvent)=>{
      if(event.key==="Escape"){
        setVistaSearchOptionsOpen(false);
        vistaSearchOptionsTrigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown",dismiss);
    document.addEventListener("keydown",escape);
    return ()=>{
      document.removeEventListener("pointerdown",dismiss);
      document.removeEventListener("keydown",escape);
    };
  },[theme,vistaSearchOptionsOpen]);
  // Original Computer owns the child SearchDialog and inline SearchCompanion.
  const [showSearchDialog, setShowSearchDialog] = useState(false);
  const [showCompanion, setShowCompanion] = useState(startWithCompanion);
  const [foldersScanned, setFoldersScanned] = useState(0);
  const [searchFraction, setSearchFraction] = useState(0);
  const searchActive = useRef(false);
  const submittedClassicQuery=useRef<SourceFindQuery|undefined>(undefined);
  const rerunActiveSearch = useRef<() => void>(() => {});
  const currentSearch = useRef<AbortController | null>(null);
  const fileInput = useRef<HTMLInputElement | null>(null);
  const dragToken = useRef<string | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const [shortcutIcons,setShortcutIcons] = useState<Record<string,string>>({});
  useEffect(() => {
    const unsubscribe = session.subscribe(setState);
    const disconnect = session.connect();
    void session.refresh();
    return () => { unsubscribe(); disconnect(); };
  }, [session]);
  useEffect(() => fileClipboard.subscribe(setClipboardState), []);
  useEffect(() => sourceFilesystemRuntime.subscribe(setVolume), []);
  useEffect(() => {
    const previous=currentSearch.current;
    // Invalidate before aborting: a promise already resolved or queued
    // for settlement must not restore results after clearing/navigating.
    currentSearch.current=null;
    previous?.abort();
    setFound(null);
    setFoundHighlights({});
    setSearchBusy(false);
    setSearchFailed(false);
    setFoldersScanned(0);
    setSearchFraction(0);
    searchActive.current = false;
    submittedClassicQuery.current=undefined;
  }, [state.path, inGames, state.search,state.virtualSearchScope,state.virtualSearchOptions?.namePattern,state.virtualSearchOptions?.subfolders, subfolders, namePattern]);
  useEffect(() => {
    // StrictMode runs a setup/cleanup/setup cycle in development; reconnect
    // after the simulated cleanup rather than leaving Search unsubscribed.
    const disconnect = searchIndex.connect();
    return () => {
      const previous=currentSearch.current;
      currentSearch.current=null;
      previous?.abort();
      searchActive.current=false;
      disconnect();
    };
  }, [searchIndex]);
  // A source Computer search refreshes when the indexed directory changes.
  // Invalidation happens before this callback; no stale result is reused.
  useEffect(() => searchIndex.subscribeInvalidation(() => {
    if (searchActive.current) rerunActiveSearch.current();
  }), [searchIndex]);
  // Original computer.js 'location' computed: a virtual search path has a
  // single non-clickable result label instead of the real VFS folder trail.
  const showSourceSearchLocation = searchBusy || found !== null || state.virtualSearchScope!==undefined;
  const classicSourceSearch = Boolean(classicSearchStyle) || (virtualSearchHistory
    ?state.virtualSearchOptions?.namePattern!=null
    :Boolean(initialFind || (initialSourceSearch && initialSourceSearch.namePattern !== null)));
  const [vistaSort,setVistaSort]=useState<SourceExplorerSort|null>(null);
  const displayedSort=vistaSort??{key:"name",ascending:true} as const;
  // Virtual results must not fall back to the backing folder while pending or failed.
  const folderEntries=isBin?state.items.map(sourceBinDisplayEntry).filter(item=>
    item.name.toLocaleLowerCase().includes(state.search.trim().toLocaleLowerCase())):session.visible();
  const unsorted=found??(state.virtualSearchScope!==undefined?[]:folderEntries);
  const visible=theme==="winvista"&&vistaSort&&found===null
    ?sourceSortExplorerEntries(unsorted,vistaSort):unsorted;
  // Stable data signature: icon-map renders do not cause filesystem read loops.
  const inArchive=Boolean(state.archiveRoot);
  useEffect(()=>{
    if(!inArchive&&!inGames)return;
    setPrompt(null);setConfirm(null);setRenamingUri(null);
    setContext(null);setDropTarget(null);setShowSearchDialog(false);
    setShowCompanion(false);setVistaSearchOptionsOpen(false);
    if(dragToken.current)fileDragSession.end(dragToken.current);
    dragToken.current=null;
  },[inArchive,inGames]);
  const sourceShortcutEntries=inArchive?[]:visible.filter(sourceIsShortcutEntry);
  const sourceShortcutSignature=sourceShortcutEntries.map(item=>
    JSON.stringify([item.uri,item.mtime,item.size])).join("|");
  useEffect(()=>{
    let active=true;
    // Every source theme uses the same .lnk JSON icon field; never suppress
    // source icon discovery solely because the shell skin is XP/Win11.
    if(!sourceShortcutEntries.length){
      setShortcutIcons(current=>Object.keys(current).length?{}:current);
      return;
    }
    void Promise.all(sourceShortcutEntries.map(async item=>{
      try{
        const icon=sourceShortcutIconValue(await readSourceShortcutText(fileStore,item.uri));
        return [item.uri,icon] as const;
      }catch{
        return [item.uri,"file"] as const;
      }
    })).then(entries=>{
      if(!active)return;
      const next:Record<string,string>={};
      for(const [path,icon] of entries)if(icon!==null)next[path]=icon;
      setShortcutIcons(current=>{
        const oldKeys=Object.keys(current),newKeys=Object.keys(next);
        return oldKeys.length===newKeys.length&&
          newKeys.every(key=>current[key]===next[key])?current:next;
      });
    });
    return ()=>{active=false;};
  },[theme,sourceShortcutSignature,inArchive]);
  // Final pinned Computer source additionally gates touch checkboxes on
  // app.config.json features.showItemCheckboxes, which is false by default.
  const sourceIsTouch = typeof window !== "undefined" && (
    window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0
  );
  const sourceCheckboxMultiSelect=theme==="win7"||
    (theme==="winvista"&&(isBin||state.path!==(volume?.pathConfig.root??"/")));
  const showSourceCheckboxes=sourceExplorerShowCheckboxes(
    SOURCE_FINAL_DESKTOP_MENU_FLAGS.showItemCheckboxes,sourceIsTouch,
    sourceCheckboxMultiSelect,state.selected.length
  );
  const selected = state.items.find(item => item.uri === state.selected[0])
    ?? found?.find(item => item.uri === state.selected[0]);
  const sourceGuest = !isBin && volume?.pathConfig.root === SOURCE_COMPUTER_ROOT;
  // Adapter-root files from earlier builds stay at their original URIs.
  // Only expose the compatibility route when there are actual saved entries.
  const earlierRoot=overviewTheme&&!isBin&&volume?.pathConfig.root!=="/"
    ?volume?.pathConfig.root:undefined;
  const [hasEarlierFiles,setHasEarlierFiles]=useState(false);
  useEffect(()=>{
    if(!earlierRoot){setHasEarlierFiles(false);return;}
    let active=true,revision=0;
    const refresh=async()=>{
      const current=++revision;
      try{
        const entries=await fileStore.list("/");
        if(active&&current===revision)setHasEarlierFiles(sourceHasEarlierRootEntries(entries,earlierRoot));
      }catch{
        if(active&&current===revision)setHasEarlierFiles(false);
      }
    };
    const unsubscribe=fileStore.subscribe(()=>{void refresh();});
    void refresh();
    return ()=>{active=false;unsubscribe();};
  },[earlierRoot]);
  const earlierFilesView=Boolean(earlierRoot&&state.path==="/"&&!inArchive);
  const earlierMountAncestors=sourceAdapterMountAncestors(earlierRoot);
  const shortcuts = sourceGuest ? [
    { label: "Programs", path: SOURCE_START_MENU_PROGRAMS },
    { label: "Documents", path: SOURCE_GUEST_PROFILE + "/Documents" },
    { label: "Downloads", path: SOURCE_GUEST_PROFILE + "/Downloads" },
    { label: "Pictures", path: SOURCE_GUEST_PROFILE + "/Pictures" },
    { label: "Music", path: SOURCE_GUEST_PROFILE + "/Music" },
    { label: "Videos", path: SOURCE_GUEST_PROFILE + "/Videos" }
  ] : [];

  // Pinned filesystem specialFolders order; Programs is a separate
  // Start Menu path, not a Quick access library in the original Computer.
  const navigationShortcuts=!isBin
    ? ["Downloads","Documents","Music","Pictures","Videos"].flatMap(label =>
      shortcuts.filter(shortcut=>shortcut.label===label))
    : shortcuts;

  const execute = async (operation: () => Promise<unknown>) => {
    setMessage("");
    try { await operation(); }
    catch (cause) { setMessage(cause instanceof Error ? cause.message : "File operation failed"); }
  };
  const openEntry = (path: string, type: "directory" | "file") => {
    // Frozen computer.js open(item): a URI inside this.trashPath is never
    // opened, BEFORE its type dispatch. bin.js hoists the same Explorer to
    // trashPath. Do not let deleted directories bypass this guard and expose
    // recursive browsing of items that have not been restored.
    const installed=type==="file"&&!inArchive&&!isBin?sourceInstalledProgramByPath(path):undefined;
    if (isBin) {
      setMessage("Restore this item from the Recycle Bin before opening it.");
    } else if (type === "directory") {
      void execute(() => session.open(path));
    } else if (inArchive) {
      setMessage("Download this ZIP member or extract the archive before opening it.");
    } else if (installed) {
      if (!onLaunchSourceProgram?.(installed.id)) {
        setMessage("The original " + installed.name + " application has not been migrated yet.");
      }
    } else if (/\.zip$/i.test(path)) {
      if(onOpenArchive)onOpenArchive(path);
      else void execute(()=>session.openArchive(path));
    } else if (/\.[^.]*rtf$/i.test(getFileName(path))) {
      if(onOpenRichTextFile)onOpenRichTextFile(path);
      else setMessage("WordPad is unavailable.");
    } else if (matchesSourceKind({name:getFileName(path),type:"file"},"text")) {
      onOpenTextFile(path);
    } else if (matchesSourceKind({
      uri:path,name:path.split("/").pop() ?? path,type:"file",size:0,mtime:0
    },"picture")) {
      if(onOpenPhotoFile) onOpenPhotoFile(path);
      else setMessage("Windows Photo Viewer is unavailable.");
    } else if (matchesSourceKind({name:getFileName(path),type:"file"},"music") ||
      matchesSourceKind({name:getFileName(path),type:"file"},"video")) {
      if(onOpenMediaFile) onOpenMediaFile(path);
      else setMessage("Windows Media Player is unavailable.");
    } else if (matchesSourceKind({name:getFileName(path),type:"file"},"webpage")) {
      if(onOpenHtmlFile) onOpenHtmlFile(path);
      else setMessage("Chrome is unavailable.");
    } else if (/\.lnk$/i.test(path)) {
      void execute(async () => {
        const text=await readSourceShortcutText(fileStore,path);
        const target=parseSourcePathShortcut(text);
        if(target){
          const entry=await fileStore.stat(target.path);
          if(!entry||entry.originalPath)
            throw new Error("Shortcut target no longer exists in the Guest filesystem.");
          openEntry(entry.uri,entry.type);
          return;
        }
        const data = parseSourceShortcut(text);
        if (!data) throw new Error("The original Windows shortcut data is invalid.");
        if (!onLaunchSourceProgram?.(data.exe)) {
          throw new Error("The original " + (sourcePrograms.find(p => p.id === data.exe)?.name ?? data.exe)
            + " application has not been migrated yet.");
        }
      });
    } else {
      setMessage("No original application association has been migrated for this file type.");
    }
  };

  const protectedRoots = [
    "/", ...earlierMountAncestors, ...(volume ? [volume.pathConfig.root, ...volume.pathConfig.drives.map(
      drive => volume.pathConfig.root.replace(/\/$/, "") + "/" + drive.path
    )] : [])
  ];
  const hasProtectedRoot=(paths:readonly string[])=>paths.some(path=>protectedRoots.includes(path));
  const protectedSelection=hasProtectedRoot(state.selected);
  const binSelection=recycleBinPath?sourceBinSelectedPaths(state.selected,recycleBinPath):[];
  const binDeleteAvailable=sourceBinCanDelete(state.selected,recycleBinPath);
  const binRestoreAvailable=binDeleteAvailable&&sourceBinCanRestore(binSelection.map(path=>visible.find(item=>item.uri===path)??{}));
  // Vista uses the mounted Computer container as its virtual overview;
  // neither that container nor shell:search is a source write destination.
  const vistaOverview=overviewTheme&&!isBin&&!inArchive&&state.virtualSearchScope===undefined&&
    state.path===(volume?.pathConfig.root??"/");
  const virtualSearchWriteGuard=!isBin&&
    (showSourceSearchLocation||Boolean(state.search.trim()));
  const canWriteCurrentFolder=!inGames&&!inArchive&&!isBin&&!vistaOverview&&!virtualSearchWriteGuard&&!earlierMountAncestors.includes(state.path);
  const bandEnabled=theme==="winvista"&&!vistaOverview;
  const band=useSourceExplorerBand(bandEnabled,state.path,state.selected,paths=>session.selectPaths(paths));
  useSourceExplorerLongPress(contentRef,theme==="winvista",state.path);
  const canWriteDropDirectory=(directory:string)=>!inGames&&!inArchive&&!isBin&&
    !virtualSearchWriteGuard&&!earlierMountAncestors.includes(directory)&&!(overviewTheme&&directory===(volume?.pathConfig.root??"/"));

  const submitPrompt = (event: FormEvent) => {
    event.preventDefault();
    const text = name.trim();
    void execute(async () => {
      if (prompt === "folder" && canWriteCurrentFolder) await session.createFolder(text);
      else if (prompt === "rename" && !inArchive && selected && !hasProtectedRoot([selected.uri])) await session.rename(selected.uri, text);
      setPrompt(null);
      setName("");
    });
  };
  const requestDelete = () => {
    if (inArchive || !state.selected.length || protectedSelection || !trashPath) return;
    if(isBin&&!binDeleteAvailable)return;
    const paths=isBin?binSelection:[...state.selected];
    if(paths.length)setConfirm({operation:isBin?"permanent":"recycle",paths,trashPath,
      names:paths.map(path=>{
        const item=visible.find(entry=>entry.uri===path);
        return item?.originalPath?.split("/").pop()??item?.name??path.split("/").pop()??path;
      })});
  };
  const requestEmptyBin=()=>{
    if(recycleBinPath&&state.items.length)
      setConfirm({operation:"empty",paths:[],names:[],trashPath:recycleBinPath});
  };
  const executeDelete = () => {
    const pending=confirm;
    setConfirm(null);
    if(inArchive||!pending||pending.trashPath!==trashPath)return;
    void execute(async () => {
      if(pending.operation==="empty"&&recycleBinPath){
        await fileStore.emptyTrash(recycleBinPath);
      }else if(pending.operation==="permanent"&&recycleBinPath){
        await sourceEachInBin(sourceBinSelectedPaths(pending.paths,recycleBinPath),path=>fileStore.removeTree(path));
      }else if(pending.operation==="recycle"&&!isBin&&!hasProtectedRoot(pending.paths)){
        for(const path of pending.paths)await fileStore.trash(path,pending.trashPath);
      }
    });
  };
  const restoreSelection = () => {
    if (!recycleBinPath||!binRestoreAvailable) return;
    void execute(()=>sourceEachInBin(binSelection,path=>fileStore.restore(path,recycleBinPath)));
  };
  const copySelection = (mode: "cut" | "copy") => {
    if (inArchive || !state.selected.length || protectedSelection) return;
    fileClipboard.prepare(state.selected, mode);
  };
  const pasteSelection = () => void execute(async () => {
    if(!canWriteCurrentFolder)return;
    await fileClipboard.paste(fileStore, state.path);
  });
  /** Original ExplorerItemMenu Download operates only on eligible file bytes.
   * A directory is not an archive and cannot be downloaded through readBytes.
   * A temporary browser Blob URL never exposes a host filesystem path. */
  const downloadSelectedFiles=(entries:readonly FileEntry[])=>{
    const files=sourceExplorerDownloadableItems(entries);
    void execute(async()=>{
      for(const item of files){
        const bytes=inArchive?session.readArchiveMemberBytes(item.uri):await fileStore.readBytes(item.uri);
        const url=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{
          type:"application/octet-stream"
        }));
        try{
          const link=document.createElement("a");
          link.href=url;link.download=item.name;
          document.body.append(link);link.click();link.remove();
        }finally{
          window.setTimeout(()=>URL.revokeObjectURL(url),1000);
        }
      }
    });
  };
  /** Native drag state is independent from Cut/Copy clipboard contents. */
  const startDrag = (event: DragEvent<HTMLElement>, uri: string) => {
    if (inArchive || isBin) { event.preventDefault(); return; }
    const paths = state.selected.includes(uri) ? state.selected : [uri];
    if(hasProtectedRoot(paths)){event.preventDefault();return;}
    const token = fileDragSession.begin(paths);
    dragToken.current = token;
    event.dataTransfer.setData(SHELL_DRAG_TYPE, token);
    event.dataTransfer.effectAllowed = "copyMove";
    setMessage("");
  };
  const endDrag = () => {
    if (dragToken.current) fileDragSession.end(dragToken.current);
    dragToken.current = null;
    setDropTarget(null);
  };
  const canDrop = (event: DragEvent<HTMLElement>) =>
    !inArchive && !isBin && (Array.from(event.dataTransfer.types).includes(SHELL_DRAG_TYPE)
      || Array.from(event.dataTransfer.types).includes("Files"));
  const overDrop = (event: DragEvent<HTMLElement>, directory: string) => {
    if (!canDrop(event)||!canWriteDropDirectory(directory)) return;
    event.preventDefault();
    event.stopPropagation();
    const internal = Array.from(event.dataTransfer.types).includes(SHELL_DRAG_TYPE);
    event.dataTransfer.dropEffect = !internal || event.ctrlKey || event.metaKey
      ? "copy" : "move";
    if (dropTarget !== directory) setDropTarget(directory);
  };
  const dropFiles = (event: DragEvent<HTMLElement>, directory: string) => {
    if (!canDrop(event)||!canWriteDropDirectory(directory)) return;
    event.preventDefault();
    event.stopPropagation();
    setDropTarget(null);
    const token = event.dataTransfer.getData(SHELL_DRAG_TYPE);
    const copy = event.ctrlKey || event.metaKey;
    const incoming = Array.from(event.dataTransfer.files);
    void execute(async () => {
      if (token) {
        await fileDragSession.drop(fileStore, token, directory, copy ? "copy" : "move");
      } else if (incoming.length) {
        await importDroppedFiles(fileStore, incoming, directory);
      }
    });
  };
  const upload = (files: FileList | null) => {
    if (!files || !canWriteCurrentFolder) return;
    void execute(() => importDroppedFiles(fileStore, Array.from(files), state.path));
  };
  const handleKeys = (event: import("react").KeyboardEvent<HTMLDivElement>) => {
    const focused = event.target as HTMLElement;
    if (focused.closest("input,textarea,select,[contenteditable=true],[role=menu],.explorer-vista-search-options,.source-vista-scrollbar")) return;
    if (event.key === "F2" && !isBin && state.selected.length === 1) {
      event.preventDefault();
      requestRename();
      return;
    }
    if (event.key === "Delete" && !event.ctrlKey && !event.altKey && !event.metaKey) {
      event.preventDefault();
      requestDelete();
      return;
    }
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
    if (isBin && event.key.toLowerCase() !== "a") return;
    if (event.key.toLowerCase() === "c" && state.selected.length) {
      event.preventDefault(); copySelection("copy");
    } else if (event.key.toLowerCase() === "x" && state.selected.length) {
      event.preventDefault(); copySelection("cut");
    } else if (event.key.toLowerCase() === "v" && clipboardState.paths.length) {
      event.preventDefault(); pasteSelection();
    } else if (event.key.toLowerCase() === "a") {
      event.preventDefault();
      if(!vistaOverview){
        if(theme==="winvista"||state.virtualSearchScope!==undefined||found!==null)session.selectPaths(visible.map(item=>item.uri));
        else session.selectAll();
      }
    }
  };
  const runSearch = (query?: SourceFindQuery) => {
    if(inArchive||inGames)return;
    // A classic query in the hoisted Bin must never traverse mounted disks
    // or navigate the parent Computer. Check at the scan boundary too.
    if(isBin&&query&&query.scope!==recycleBinPath){
      setMessage("Search scope is outside the Recycle Bin.");return;
    }
    submittedClassicQuery.current=query;
    searchActive.current = true;
    currentSearch.current?.abort();
    const controller = new AbortController();
    currentSearch.current = controller;
    setSearchBusy(true);
    setSearchFailed(false);
    setFound(null);
    setFoundHighlights({});
    setMessage("");
    setFoldersScanned(0);
    setSearchFraction(0);
    // Blank original in= means actual mounted disk roots; do not search the
    // /EXTERNAL/computer container (which may hold non-disk virtual entries).
    const broaderScope=!query?state.virtualSearchScope:undefined;
    const allMountedDisks = broaderScope===null || (broaderScope===undefined&&
      (query?.scope === "" || (!query && !virtualSearchHistory&&initialSourceSearch?.scope === null) ||
        // Frozen Computer.listSearch: an empty Computer location searches disks, not its shell container.
        (!query&&!initialFind&&!initialSourceSearch&&!isBin&&overviewTheme&&Boolean(volume)&&state.path===volume?.pathConfig.root)));
    // Search the same original names shown in the Bin, never the internal
    // collision suffix. Keep the underlying cached listing and URI identity.
    const searchFilesystem=isBin?{
      stat:(path:string)=>searchIndex.stat(path),
      list:async(path:string)=>(await searchIndex.list(path)).map(sourceBinDisplayEntry)
    }:searchIndex;
    void searchFiles(searchFilesystem, {
      ...(query ? sourceFindSearchRequest({
          ...query, scope: query.scope || state.path
        })
        : initialSourceSearch&&!virtualSearchHistory ? {
            scope: state.path, sourceNamePattern: namePattern,
            subfolders, sourceRanked: true
          }
        : initialFind ? sourceFindSearchRequest({ ...initialFind, scope: state.path, namePattern, subfolders })
        : { scope: state.path, namePattern: namePattern.trim() || null, subfolders }),
      text: query ? state.search : initialSourceSearch&&!virtualSearchHistory
        ? state.search || initialSourceSearch.text : state.search,
      ...(broaderScope!==undefined?{scope:broaderScope??state.path,
        subfolders:state.virtualSearchOptions?.subfolders??subfolders,
        sourceNamePattern:state.virtualSearchOptions?.namePattern??(namePattern.trim()||undefined),
        sourceRanked:true}:{}),
      rootScopes: allMountedDisks ? sourceMountedSearchRoots(volume) : undefined,
      maxResults: 500,
      skipPaths: isBin || !trashPath ? [] : [trashPath]
    }, {
      signal: controller.signal,
      onProgress: progress => {
        if (currentSearch.current === controller) {
          setFoldersScanned(progress.foldersScanned);
          setSearchFraction(progress.fraction ?? 0);
        }
      }
    }).then(result => {
      if (currentSearch.current !== controller) return;
      setFound(result.files);
      setFoundHighlights(result.highlights ?? {});
      setSearchTruncated(result.truncated);
    }).catch(cause => {
      if (currentSearch.current !== controller) return;
      if (cause instanceof Error && cause.name === "AbortError") return;
      setSearchFailed(true);
      setMessage(cause instanceof Error ? cause.message : "Search could not be completed.");
    }).finally(() => {
      if (currentSearch.current === controller) {
        currentSearch.current = null;
        setSearchBusy(false);
      }
    });
  };
  rerunActiveSearch.current = () => runSearch(submittedClassicQuery.current);
  const searchAgain=(scope:string|null)=>{
    if(!inArchive&&virtualSearchHistory)session.searchVirtual(state.search,scope,true);
  };
  const searchDisplayPath=state.virtualSearchScope===null?volume?.pathConfig.root??"/":
    state.virtualSearchScope??state.path;
  const changeSearchText=(text:string)=>{
    if(inArchive)return;
    if(!virtualSearchHistory){session.search(text);return;}
    if(!text.trim()){
      if(state.virtualSearchScope!==undefined)
        void execute(()=>session.clearVirtualSearch(volume?.pathConfig.root??state.path));
      else session.search(text);
      return;
    }
    const scope=state.virtualSearchScope!==undefined?state.virtualSearchScope:
      !isBin&&state.path===(volume?.pathConfig.root??"/")?null:state.path;
    session.searchVirtual(text,scope);
  };
  // Source Computer.search(e) calls delayedSearch.type(e) from
  // window-addressbar-search(instant). Only run a nonempty query; clearing
  // the field returns to real folder breadcrumbs and the original listing.
  // Both Computer and Bin use source webpack 1902's 300ms default delay.
  useEffect(() => {
    if (inArchive || inGames || (state.virtualSearchScope===undefined&&(!instantSearch||!state.search.trim()))) return;
    if(!instantSearch){rerunActiveSearch.current();return;}
    const handle = window.setTimeout(() => rerunActiveSearch.current(), SOURCE_INSTANT_SEARCH_DELAY_MS);
    return () => window.clearTimeout(handle);
  }, [inArchive,inGames,instantSearch, state.search,state.path,state.virtualSearchScope,state.virtualSearchOptions?.namePattern,state.virtualSearchOptions?.subfolders, subfolders, namePattern]);
  const searchInComputer = (query: SourceFindQuery) => {
    setShowSearchDialog(false);
    if(inArchive)return;
    if(isBin&&query.scope!==recycleBinPath){setMessage("Search scope is outside the Recycle Bin.");return;}
    const root=volume?.pathConfig.root??SOURCE_COMPUTER_ROOT;
    // Reuse the original Find serializer so submitted metadata filters
    // survive history navigation and index invalidation together.
    const route=decodeSourceSearchPath(encodeSourceFindPath({
      ...query,scope:!isBin&&query.scope===root?"":query.scope
    }));
    if(!route){setMessage("Invalid search scope.");return;}
    void execute(()=>session.openVirtualSearch(route,root));
  };
  // Original Find Now opens a new Computer window directly in search results.
  useEffect(() => {
    if (!virtualSearchHistory&&(initialFind || initialSourceSearch)) runSearch();
  }, [initialFind, initialSourceSearch]);
  useEffect(() => {
    if (!context) return;
    const dismiss = (event: PointerEvent) => {
      // The original 252b plugin handles item-context clickout per row.
      // Background context menus retain the existing shared dismissal.
      if (context.kind === "background" && !(event.target instanceof Element
        && event.target.closest("[data-test-explorer-context]"))) setContext(null);
    };
    const escape = (event: KeyboardEvent) => {
      if(event.key!=="Escape")return;
      event.preventDefault();
      const origin=contextReturnFocus.current;
      const closingMenu=contextRef.current;
      const previousFocus=document.activeElement;
      setContext(null);
      window.requestAnimationFrame(()=>{
        // Escape returns focus to the invoking row only while focus is
        // still unclaimed. A subsequent search click/keyboard action (or
        // newly opened menu) must not lose focus to this deferred callback.
        if(contextRef.current)return;
        const active=document.activeElement;
        if(active&&active!==document.body&&active!==document.documentElement&&
          !(active===previousFocus&&closingMenu?.contains(active)))return;
        if(origin?.isConnected)origin.focus({preventScroll:true});
        else contentRef.current?.focus({preventScroll:true});
      });
    };
    window.addEventListener("pointerdown", dismiss);
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("pointerdown", dismiss);
      window.removeEventListener("keydown", escape);
    };
  }, [context]);

  // Source ExplorerMenu already supports keyboard roving through its
  // shared menu helper. Enter the root popup on right-click so the
  // existing ArrowUp/Down and child-menu navigation actually work.
  // Never reset focus when a submenu expands or the popup flips sides.
  useLayoutEffect(()=>{
    if(!context||!contextRef.current)return;
    contextRef.current.querySelector<HTMLButtonElement>(
      ':scope > button[role="menuitem"]:not(:disabled)'
    )?.focus({preventScroll:true});
  },[context?.kind,context?.uri,context?.anchorX,context?.anchorY]);

  useLayoutEffect(()=>{
    const element=contextRef.current;
    if(!context||!element)return;
    // Aero's backdrop-filter (and Magnifier's transform) establishes
    // a containing block for position:fixed. Measure the actual screen
    // rectangle, then translate the desired viewport point back into
    // the menu's existing local CSS coordinate system.
    const rect=element.getBoundingClientRect();
    const scaleX=rect.width/element.offsetWidth||1;
    const scaleY=rect.height/element.offsetHeight||1;
    const position=sourceDesktopMenuPosition(
      {x:context.anchorX,y:context.anchorY},
      {width:rect.width,height:rect.height},
      contextViewport);
    const x=context.x+(position.x-rect.left)/scaleX;
    const y=context.y+(position.y-rect.top)/scaleY;
    if(Math.abs(context.x-x)<.5&&Math.abs(context.y-y)<.5)return;
    setContext(current=>current?{...current,x,y}:current);
  },[context,contextViewport]);
  // Source ExplorerMenu's nested BaseMenu is positioned to the side of
  // the row and flips across the desktop edge. Keep it out of the parent
  // flex layout so opening Send to never changes parent item height.
  useLayoutEffect(()=>{
    if(context?.kind!=="item"||!context.sendToOpen)return;
    const parent=contextRef.current,child=sendToRef.current;
    const trigger=parent?.querySelector<HTMLElement>(
      "[data-test-explorer-item-send-to]");
    if(!parent||!child||!trigger)return;
    const a=parent.getBoundingClientRect();
    const b=trigger.getBoundingClientRect();
    const placement=sourceExplorerSubmenuPlacement(
      {left:a.left,top:a.top,width:a.width,height:a.height},
      {top:b.top},{width:child.offsetWidth,height:child.offsetHeight},
      contextViewport);
    child.style.left=placement.left+"px";
    child.style.top=placement.top+"px";
    child.dataset.side=placement.side;
    // On phones neither 205px menu can sit beside the other. When the
    // submenu is stacked above/below the root, the pointer must travel
    // over another root row before it reaches the child. Those rows
    // must not collapse the submenu mid-trajectory.
    child.dataset.cascade=placement.top>=a.height||
      placement.top+child.offsetHeight<=0?"stacked":"adjacent";
  },[context?.kind,context?.sendToOpen,context?.x,context?.y,contextViewport]);
  // The original Computer/Bin background View and Computer New commands use
  // the same separate side-flipping BaseMenu as item Send to. Position it
  // against its trigger after layout, without changing root menu height.
  useLayoutEffect(()=>{
    if(context?.kind!=="background"||(!context.viewOpen&&!context.newOpen&&!context.sortOpen))return;
    const parent=contextRef.current,child=backgroundSubmenuRef.current;
    const selector=context.viewOpen?"[data-test-explorer-context-view]":
      context.sortOpen?"[data-test-explorer-context-sort]":"[data-test-explorer-context-new]";
    const trigger=parent?.querySelector<HTMLElement>(selector);
    if(!parent||!child||!trigger)return;
    const bounds=parent.getBoundingClientRect();
    const row=trigger.getBoundingClientRect();
    const placement=sourceExplorerSubmenuPlacement(
      {left:bounds.left,top:bounds.top,width:bounds.width,height:bounds.height},
      {top:row.top},{width:child.offsetWidth,height:child.offsetHeight},
      contextViewport);
    child.style.left=placement.left+"px";
    child.style.top=placement.top+"px";
    child.dataset.side=placement.side;
    // Like Send to, a View/New cascade may stack above or below the
    // parent on narrow screens. Traversing other root rows must not
    // dismiss it before the pointer reaches the child.
    child.dataset.cascade=placement.top>=bounds.height||
      placement.top+child.offsetHeight<=0?"stacked":"adjacent";
  },[context?.kind,context?.viewOpen,context?.newOpen,context?.sortOpen,context?.x,context?.y,contextViewport]);
  const copyExplorerPath=()=>{
    const path=state.path;
    if(vistaOverview)return;
    if(!path){setMessage("No mounted folder path is available.");return;}
    if(!navigator.clipboard?.writeText){
      setMessage("Clipboard permission is unavailable.");return;
    }
    void navigator.clipboard.writeText(path).then(()=>setMessage(""))
      .catch(cause=>setMessage(cause instanceof Error?
        cause.message:"Cannot copy folder path"));
  };

  /** Source main.js ExplorerMenu New submenu creates the same safe Guest
   * folder/TXT/RTF objects as Desktop New, not host filesystem files. */
  const createSourceExplorerItem=(kind:DesktopNewItem)=>{
    if(!canWriteCurrentFolder)return;
    void execute(async()=>{
      const uri=await createSourceDesktopItem(fileStore,state.path,kind);
      session.select(uri);
      if(theme==="win7"||theme==="winvista")setRenamingUri(uri);
    });
  };

  const showContext = (
    event: import("react").MouseEvent<HTMLElement>,
    kind: "item" | "background", uri?: string
  ) => {
    event.preventDefault();
    event.stopPropagation();
    if(kind==="background"&&virtualSearchWriteGuard)return;
    contextReturnFocus.current=event.currentTarget;
    if (kind === "item" && uri && !state.selected.includes(uri)) session.select(uri);
    if (kind === "background") session.clearSelection();
    setContext({
      kind,uri,viewOpen:false,newOpen:false,sortOpen:false,sendToOpen:false,
      anchorX:event.clientX,anchorY:event.clientY,
      x:event.clientX,y:event.clientY
    });
  };
  const contextAction = (action: () => void) => {
    setContext(null);
    action();
  };
  const requestRename = () => {
    if (inArchive || !selected || isBin || protectedSelection || hasProtectedRoot([selected.uri])) return;
    if (theme === "win7" || theme === "winvista") {
      setRenamingUri(selected.uri);
    } else {
      setName(selected.name);
      setPrompt("rename");
    }
  };
  const commitInlineRename = (uri: string, value: string) => {
    setRenamingUri(null);
    if(inArchive||hasProtectedRoot([uri]))return;
    const nextName = value.trim();
    if (!nextName) {
      setMessage("File name cannot be empty.");
      return;
    }
    const item = visible.find(entry => entry.uri === uri);
    if (item?.name === nextName) return;
    void execute(() => session.rename(uri, nextName));
  };

  const organizeItems = sourceOrganizeItems({
    selectedPaths:inArchive?[]:state.selected, protectedRoots,
    clipboardHasPaths:canWriteCurrentFolder&&clipboardState.paths.length > 0,
    canMoveToTrash:Boolean(trashPath), isRecycleBin:isBin,
    recycleBinPath, canCloseWindow:Boolean(onClose)
  });
  const organizeCommand = (command: SourceOrganizeCommand) => {
    switch(command) {
      case "cut": copySelection("cut"); break;
      case "copy": copySelection("copy"); break;
      case "paste": pasteSelection(); break;
      case "delete": requestDelete(); break;
      case "rename": requestRename(); break;
      case "close": onClose?.(); break;
      // Explicitly disabled source menu items cannot reach the callback.
    }
  };

  const contextSelection=context?.kind==="item"&&context.uri
    ?(state.selected.includes(context.uri)?state.selected:[context.uri])
      .map(uri=>visible.find(entry=>entry.uri===uri))
      .filter((entry):entry is FileEntry=>Boolean(entry))
    :[];
  const canExtractGuestZip=Boolean(canWriteCurrentFolder&&contextSelection.length===1&&
    contextSelection[0].type==="file"&&!contextSelection[0].originalPath&&
    sourceCanExtractGuestZip(state.path,contextSelection[0].uri));
  const contextItemMenu=sourceExplorerItemMenu({
    selected:contextSelection,canRecycle:Boolean(trashPath),canExtractGuestZip,
    protectedRoots,inArchive
  });
  const sourceDesktopPath=volume?.desktopPath??null;
  const canSendToDesktop=Boolean(!inArchive&&!isBin&&sourceDesktopPath&&contextSelection.length&&
    contextSelection.every(item=>item.uri.startsWith(SOURCE_COMPUTER_ROOT+"/")&&
      !item.originalPath&&!sourceIsShortcutEntry(item)));
  const canCompressGuest=Boolean(canWriteCurrentFolder&&contextSelection.length&&
    contextSelection.every(item=>!item.originalPath)&&
    sourceCanCompressSelection(state.path,contextSelection.map(item=>item.uri)));
  const sendToItems=sourceExplorerSendToMenu(canSendToDesktop,canCompressGuest);
  const sendSelectionToDesktop=()=>{
    if(!canSendToDesktop||!sourceDesktopPath)return;
    const paths=contextSelection.map(entry=>entry.uri);
    void execute(async()=>{
      await createSourcePathDesktopShortcuts(fileStore,sourceDesktopPath,paths);
    });
  };
  const sendSelectionToCompressedFolder=()=>{
    if(!canCompressGuest)return;
    const paths=contextSelection.map(entry=>entry.uri);
    const destinationFolder=state.path;
    void execute(async()=>{
      const uri=await createSourceGuestArchive(fileStore,destinationFolder,paths);
      session.select(uri);
    });
  };
  const runSourceItemAction=(action:SourceExplorerItemAction)=>{
    switch(action){
      case "open":{
        const item=contextSelection[0];
        if(item)openEntry(item.uri,item.type);
        break;
      }
      case "download":downloadSelectedFiles(contextSelection);break;
      case "cut":copySelection("cut");break;
      case "copy":copySelection("copy");break;
      case "delete":requestDelete();break;
      case "rename":requestRename();break;
      case "extract-here":{
        if(!canExtractGuestZip)return;
        const archivePath=contextSelection[0].uri;
        const folder=state.path;
        void execute(async()=>{
          const created=await extractSourceGuestZip(fileStore,folder,archivePath);
          if(created.length)session.select(created[0]);
        });
        break;
      }
      // Send to is the source parent submenu, not a terminal action.
      // Original Properties still needs a source-backed settings pane.
      case "send-to":case "properties":break;
    }
  };
  const sourceDetails=theme==="win7"||theme==="winvista"||vistaOverview;
  const vistaPlainInfo=theme==="winvista"&&(state.viewMode==="list"||state.viewMode.includes("icons"));
  const detailsSourceWidth=sourceDetails?SOURCE_COMPUTER_DETAILS_COLUMN_WIDTH:undefined;
  const computerHomePath=overviewTheme?volume?.pathConfig.root??"/":"/";
  const navigationHome = <button className="explorer-navigation__home"
          aria-current={state.path===(recycleBinPath??computerHomePath)?"location":undefined}
          onClick={() => void execute(() => session.open(recycleBinPath ?? computerHomePath))}>
          <img src={isBin
            ? sourceRecycleBinArtwork(theme,state.items.length>0)
            : sourceShellAsset(theme,"computer") ?? legacyArt.computer} alt="" />
          <span className="treeview__button-label">{isBin ? "Recycle Bin" : "Computer"}</span>
        </button>;
  // Shared source navigation resolves exact theme overrides before inherited art.
  const navigationArtwork=(key:string)=>sourceExplorerNavigationArtwork(theme,key);
  const navigationDrives = <>{!isBin && volume?.pathConfig.drives.map(drive =>
          <button key={drive.letter} className="explorer-navigation__home"
            aria-current={state.path===volume.pathConfig.root+"/"+drive.path?"location":undefined}
            onClick={() => void execute(() => session.open(
              volume.pathConfig.root + "/" + drive.path
            ))} title={drive.label + " (" + drive.letter + ":)"}>
            <img src={navigationArtwork(sourceDriveIconKey(drive))
              ?? sourceShellAsset(theme,"computer") ?? legacyArt.computer} alt="" />
            <span className="treeview__button-label">{drive.label} ({drive.letter}:)</span>
          </button>
        )}</>;
  const navigationQuick = <>{!isBin && volume && <button className="explorer-navigation__home"
          aria-current={state.path===volume.desktopPath?"location":undefined}
          onClick={() => void execute(() => session.open(volume.desktopPath))}>
          <img src={navigationArtwork("desktop") ?? sourceShellAsset(theme,"folder") ?? legacyArt.folder} alt="" /> <span className="treeview__button-label">Desktop</span>
        </button>}
        {navigationShortcuts.map(shortcut =>
          <button key={shortcut.label} className="explorer-navigation__home"
            aria-current={state.path===shortcut.path?"location":undefined}
            onClick={() => void execute(() => session.open(shortcut.path))}>
            <img src={sourceExplorerLibraryArtwork(theme,shortcut.label)
              ?? sourceShellAsset(theme,"folder") ?? legacyArt.folder} alt="" /> <span className="treeview__button-label">{shortcut.label}</span>
          </button>
        )}
        {/* Frozen Computer includes Games except in the clean build.
            Its library is a virtual history location, never a VFS folder. */}
        {!isBin&&!inArchive&&sourceGuest&&onLaunchSourceProgram&&<button type="button"
          className="explorer-navigation__home" data-test-explorer-games=""
          onClick={()=>void execute(()=>session.openGames())}>
          <img src={navigationArtwork("games")??legacyArt.games} alt=""/>
          <span className="treeview__button-label">Games</span>
        </button>}</>;
  // Keep the preexisting non-Vista Programs shortcut outside the source Quick access group.
  const navigationPrograms=!isBin&&theme!=="winvista"&&shortcuts.find(shortcut=>shortcut.label==="Programs");
  const navigationEarlierFiles=earlierRoot&&(hasEarlierFiles||earlierFilesView)
    ?<button className="explorer-navigation__home"
      data-test-explorer-earlier-files=""
      title="Files saved before mounted Computer was introduced"
      aria-current={earlierFilesView?"location":undefined}
      onClick={()=>void execute(()=>session.open("/"))}>
      <img src={sourceShellAsset(theme,"folder")??legacyArt.folder} alt=""/> Earlier saved files
    </button>:null;
  const navigationDvd = <>{sourceGuest && <button className="explorer-navigation__home" disabled
          title="The source Z: DVD device is not writable or mounted">
          <img src={navigationArtwork("disk-cd")
            ?? sourceShellAsset(theme,"computer") ?? legacyArt.computer}
            alt="" /> <span className="treeview__button-label">DVD RW Drive (Z:)</span>
        </button>}</>;
  const sourceAddressBar=theme==="win7"||theme==="winvista";
  // Win8 shares the source location template, but not Aero history sprites.
  const sourceHistoryBar=sourceWin7FamilyAddress(theme)||theme==="winvista";
  const modernHistory=sourceModernHistoryStyle(theme);
  const sourceBreadcrumbBar=sourceHistoryBar||modernHistory!==null;
  const vistaDiskRoot=vistaOverview&&state.path===volume?.pathConfig.root&&!showSourceSearchLocation;
  const vistaFolderPane=theme==="winvista"&&!vistaDiskRoot;
  const vistaPane=sourceVistaPaneState({folderBusy:state.busy,searchBusy,
    virtualSearch:state.virtualSearchScope!==undefined,hasResults:found!==null,
    searchFailed,visibleCount:visible.length});
  const vistaPaneLoading=vistaPane==="loading";
  const vistaPaneMessage=vistaFolderPane&&vistaPane!=="items";
  const [vistaQuota,setVistaQuota]=useState<{volume:typeof volume;quota:SourceStorageQuota|null}|null>(null);
  const [quotaRevision,setQuotaRevision]=useState(0);
  useEffect(()=>{
    if(!vistaDiskRoot||!sourceGuest)return;
    return fileStore.subscribe(()=>setQuotaRevision(value=>value+1));
  },[vistaDiskRoot,sourceGuest]);
  const refreshFolder=()=>{
    void execute(()=>session.refresh()).then(()=>{
      if(vistaDiskRoot&&sourceGuest)setQuotaRevision(value=>value+1);
    });
  };

  useEffect(()=>{
    if(!vistaDiskRoot||!sourceGuest||!volume){
      setVistaQuota(null);
      return;
    }
    if(state.busy)return;
    let current=true;
    void sourceReadStorageQuota().then(quota=>{
      if(current)setVistaQuota({volume,quota});
    });
    return ()=>{current=false};
  },[vistaDiskRoot,sourceGuest,volume,state.busy,quotaRevision]);
  const vistaDiskConfig=sourceGuestQuotaConfig(volume?.pathConfig,
    vistaQuota&&vistaQuota.volume===volume?vistaQuota.quota:null);

  const vistaSystemEntries=vistaDiskRoot?visible.filter(item=>
    sourceMountedComputerDisk(theme,item,vistaDiskConfig)?.iconType==="disk-os"):[];
  const vistaOtherDisks=vistaDiskRoot?visible.filter(item=>{
    const disk=sourceMountedComputerDisk(theme,item,vistaDiskConfig);
    return disk!==null&&disk.iconType!=="disk-os";
  }):[];
  // Keep adapter-created root files visible rather than silently removing them.
  const vistaOtherEntries=vistaDiskRoot?visible.filter(item=>
    !sourceMountedComputerDisk(theme,item,vistaDiskConfig)):[];
  const renderFileList=(entries:readonly FileEntry[],includeDvd=false,showEmpty=true)=>(
    <SourceListView
          variant={state.viewMode === "details" ? "details" :
            state.viewMode === "tiles" ? "tiles" :
            state.viewMode === "list" ? "list" :
            state.viewMode === "content" ? "content" : "plain"}
          className={"explorer-list " +
          (state.viewMode.includes("icons") ? "has-icons is-" + state.viewMode.split("-")[0] : "")}>
          {entries.map(item => {
            const disk=vistaDiskRoot?sourceMountedComputerDisk(theme,item,vistaDiskConfig):null;
            const icon=disk?{sourceType:disk.iconType,src:disk.src,exactSourceArtwork:disk.exactSourceArtwork}:
              sourceComputerIconArtwork(item,shortcutIcons[item.uri],theme);
            const displayName=disk?.label??item.name;
            const diskInfo=disk?<>
              <span className="listview__item-label" title={item.uri}
                style={state.viewMode==="details"?{width:sourceComputerDetailsLabelWidth(false)}:undefined}>{displayName}</span>
              {(state.viewMode==="tiles"||state.viewMode==="content")&&disk.capacity&&
                <>
                  {state.viewMode==="content"&&<SourceListViewExtra>{""}</SourceListViewExtra>}
                  <span role="meter" aria-label="Disk space used" aria-valuemin={0} aria-valuemax={100}
                    aria-valuenow={disk.capacity.percent}
                    className={"explorer-vista-disk-meter"+(disk.capacity.full?" is-full":"")} title={sourceGuest&&vistaQuota?.quota&&item.uri===SOURCE_COMPUTER_ROOT+"/drive0"?"Estimated browser storage quota for this origin; not physical disk capacity":undefined}>
                    <span style={{width:disk.capacity.percent+"%"}}/>
                  </span>
                  <SourceListViewExtra>{disk.capacity.text}</SourceListViewExtra>
                </>}
            </>:null;
            return <SourceListViewItem key={state.viewMode+":"+item.uri}
            itemKey={item.uri}
            itemType={sourceIsShortcutEntry(item)?"shortcut":item.type}
            itemLabel={displayName}
            active={state.selected.includes(item.uri)}
            toggle={showSourceCheckboxes ? () => session.select(item.uri,true) : undefined}
            draggable={!inArchive&&!isBin&&!hasProtectedRoot([item.uri])}
            onDragStart={event => startDrag(event, item.uri)}
            onDragEnd={endDrag}
            onDragOver={item.type === "directory" && !isBin
              ? event => overDrop(event, item.uri) : undefined}
            onDragLeave={item.type === "directory" ? () => setDropTarget(null) : undefined}
            onDrop={item.type === "directory" && !isBin
              ? event => dropFiles(event, item.uri) : undefined}
            className={"explorer-item " +
              (state.selected.includes(item.uri) ? "is-selected " : "") +
              (dropTarget === item.uri ? "is-drop-target" : "")}
            data-test-explorer-item={isBin?getFileName(item.uri):item.name}
            data-test-vista-mounted-disk={theme==="winvista"&&disk?item.uri:undefined}
            data-test-computer-mounted-disk={disk?item.uri:undefined}
            data-source-icon-type={icon?.sourceType}
            data-source-icon-override={sourceIsShortcutEntry(item)
              ?shortcutIcons[item.uri]:undefined}
            data-source-icon-artwork={icon.exactSourceArtwork?"original":
              sourceShortcutCustomIconURL(shortcutIcons[item.uri]??"")?"custom":"fallback"}
            data-windows-os-drop-directory={item.type === "directory"&&canWriteDropDirectory(item.uri) ? item.uri : undefined}
            aria-label={displayName}
            title={isBin?displayName:undefined}
            onClick={event => {
              if(theme==="winvista")session.pick(item.uri,{
                toggle:!vistaOverview&&(event.ctrlKey||event.metaKey),
                range:!vistaOverview&&event.shiftKey,order:visible.map(entry=>entry.uri)
              });
              else session.select(item.uri,!vistaOverview&&(event.ctrlKey||event.metaKey));
            }}
            onContextMenu={event => showContext(event, "item", item.uri)}
            onClickOutside={context?.kind === "item" && context.uri === item.uri
              ? () => setContext(null) : undefined}
            popupSelector="[data-test-explorer-context]"
            onDoubleClick={() => openEntry(item.uri, item.type)}
            onKeyDown={event => { if (event.key === "Enter") openEntry(item.uri, item.type); }}>
            <span className="listview__item-iconbox">
              <img src={icon.src}
                alt="" draggable={false} />
            </span>
            {disk ? <>
              {state.viewMode==="details"
                ? <span className="listview__item-info" data-test-source-details-info="">
                    {diskInfo}
                    {[disk.typeLabel,
                      disk.capacity?sourceSizeFromBytes(disk.capacity.size):"",
                      disk.capacity?sourceSizeFromBytes(disk.capacity.free):""].map((value,index)=>
                        <SourceListViewExtra key={index} width={SOURCE_COMPUTER_DETAILS_COLUMN_WIDTH}
                          count={3} details>{value}</SourceListViewExtra>)}
                  </span>
                : (state.viewMode==="content"||state.viewMode==="tiles"||vistaPlainInfo)
                  ? <span className="listview__item-info">{diskInfo}</span>
                  : diskInfo}
            </> : state.viewMode === "content"
              ? <span className="listview__item-info" data-test-source-content-extras="">
                  {renamingUri === item.uri
                    ? <SourceListItemRename originalName={item.name}
                        onCommit={value => commitInlineRename(item.uri, value)}
                        onCancel={() => setRenamingUri(null)}/>
                    : <span className="listview__item-label" title={item.uri}>
                        {found!==null?sourceMarkedName(item.name,foundHighlights[item.uri]):item.name}
                      </span>}
                  {sourceComputerItemExtras(item, "content", found !== null, volume).map((value,index) =>
                    <SourceListViewExtra key={index}>{value}</SourceListViewExtra>)}
                </span>
              : state.viewMode === "details" && sourceDetails
              ? <span className="listview__item-info" data-test-source-details-info="">
                  {renamingUri === item.uri
                    ? <SourceListItemRename originalName={item.name}
                        onCommit={value => commitInlineRename(item.uri, value)}
                        onCancel={() => setRenamingUri(null)}/>
                    : <span className="listview__item-label" title={item.uri}
                        style={{width:sourceComputerDetailsLabelWidth(showSourceCheckboxes)}}>
                        {found!==null?sourceMarkedName(item.name,foundHighlights[item.uri]):item.name}
                      </span>}
                  {sourceComputerItemExtras(item,"details").map((value,index,extras) =>
                    <SourceListViewExtra key={index}
                      width={SOURCE_COMPUTER_DETAILS_COLUMN_WIDTH}
                      count={extras.length} details>{value}</SourceListViewExtra>)}
                </span>
              : state.viewMode === "tiles" && sourceDetails
              ? <span className="listview__item-info" data-test-source-tiles-info="">
                  {renamingUri === item.uri
                    ? <SourceListItemRename originalName={item.name}
                        onCommit={value => commitInlineRename(item.uri, value)}
                        onCancel={() => setRenamingUri(null)}/>
                    : <span className="listview__item-label" title={item.uri}>
                        {found!==null?sourceMarkedName(item.name,foundHighlights[item.uri]):item.name}
                      </span>}
                  {sourceComputerItemExtras(item, "tiles").map((value,index) =>
                    <SourceListViewExtra key={index}>{value}</SourceListViewExtra>)}
                </span>
              : vistaPlainInfo
              ? <span className="listview__item-info" data-test-source-plain-info="">
                  {renamingUri===item.uri
                    ? <SourceListItemRename originalName={item.name}
                        onCommit={value=>commitInlineRename(item.uri,value)}
                        onCancel={()=>setRenamingUri(null)}/>
                    : <span className="listview__item-label" title={item.uri}>
                        {found!==null?sourceMarkedName(item.name,foundHighlights[item.uri]):item.name}
                      </span>}
                </span>
              : renamingUri === item.uri
              ? <SourceListItemRename originalName={item.name}
                  onCommit={value => commitInlineRename(item.uri, value)}
                  onCancel={() => setRenamingUri(null)}/>
              : <span className="listview__item-label" title={item.uri}>
                  {found!==null?sourceMarkedName(item.name,foundHighlights[item.uri]):item.name}
                </span>}
            {!disk && ((state.viewMode === "details" && !sourceDetails) ||
                (state.viewMode === "tiles" && !sourceDetails)) &&
              sourceComputerItemExtras(item, state.viewMode).map((value,index) =>
                <SourceListViewExtra key={index}>{value}</SourceListViewExtra>)}
          </SourceListViewItem>;
          })}
          {includeDvd&&<button type="button" disabled className="explorer-item explorer-vista-dvd"
            data-test-vista-optical-device={theme==="winvista"?"":undefined} data-test-computer-optical-device="" aria-label="DVD RW Drive (Z:)"
            title="The source Z: DVD device is not writable or mounted">
            <span className="listview__item-iconbox"><img src={sourceExplorerNavigationArtwork(theme,"disk-cd")??legacyArt.computer} alt=""/></span>
            {state.viewMode==="details"
              ? <span className="listview__item-info" data-test-source-details-info="">
                  <span className="listview__item-label" style={{width:sourceComputerDetailsLabelWidth(false)}}>DVD RW Drive (Z:)</span>
                  {["Removable Disk","",""].map((value,index)=>
                    <SourceListViewExtra key={index} width={SOURCE_COMPUTER_DETAILS_COLUMN_WIDTH}
                      count={3} details>{value}</SourceListViewExtra>)}
                </span>
              : (state.viewMode==="tiles"||state.viewMode==="content"||vistaPlainInfo)
                ? <span className="listview__item-info"><span className="listview__item-label">DVD RW Drive (Z:)</span></span>
                : <span className="listview__item-label">DVD RW Drive (Z:)</span>}
          </button>}
          {showEmpty && !state.busy && !searchBusy && !entries.length && <p className="explorer-empty">
            {state.search ? "No items match your search." : "This folder is empty."}
          </p>}
        </SourceListView>
  );
  if(inGames)return <div className="windows-explorer explorer-stage is-virtual-games" data-test-explorer="" data-source-virtual-location="shell:games">
    <GamesApp theme={theme} isPlayable={isSourceGamePlayable}
      onLaunchGame={id=>{if(!onLaunchSourceProgram?.(id))setMessage("Games application is unavailable.");}}
      history={{canGoBack:state.canGoBack,canGoForward:state.canGoForward,
        onBack:()=>void execute(()=>session.back()),onForward:()=>void execute(()=>session.forward())}}/>
    {message&&<div role="alert">{message}</div>}
  </div>;
  return <div className={"windows-explorer explorer-stage"+(theme==="win7"?" is-source-win7":theme==="winvista"?" is-source-vista":theme==="win10"?" is-source-win10":(theme==="win8"||theme==="win81")?" is-source-win8":"")+(vistaDiskRoot&&theme!=="winvista"?" is-source-modern-overview":"")} data-test-explorer="" data-source-computer-overview={vistaDiskRoot?"":undefined} data-source-archive-root={state.archiveRoot} onKeyDown={handleKeys}>
    <div className="explorer-address">
      {sourceHistoryBar
        ? <SourceWin7Navigation
            canGoBack={state.canGoBack} canGoForward={state.canGoForward}
            onBack={() => void execute(() => session.back())}
            onForward={() => void execute(() => session.forward())} />
        : modernHistory ? <SourceModernHistory theme={theme}
            canGoBack={state.canGoBack} canGoForward={state.canGoForward}
            onBack={() => void execute(() => session.back())}
            onForward={() => void execute(() => session.forward())} />
        : <>
            <button aria-label="Back" disabled={!state.canGoBack} onClick={() => void execute(() => session.back())}>◀</button>
            <button aria-label="Forward" disabled={!state.canGoForward} onClick={() => void execute(() => session.forward())}>▶</button>
          </>}
      {/* Original Win7-family and Vista history has only Back/Forward.
          Keep the compatibility Up button in the unaudited history skins. */}
      {showExplorerUpControl(theme) &&
        <button aria-label="Up" disabled={state.path === "/"}
          onClick={() => void execute(() => session.up())}>↑</button>}
      <div className={"explorer-address__location" + (sourceBreadcrumbBar ? " is-source-win7" : "")}>
        <span className="explorer-address__label">Address:</span>
        <span className="explorer-address__location-wrapper">
          <input aria-label="Folder address" readOnly
            tabIndex={sourceBreadcrumbBar ? -1 : undefined}
            className={sourceBreadcrumbBar ? "explorer-address__source-path-input" : undefined}
            value={isBin && state.path === recycleBinPath ? "Recycle Bin" : earlierFilesView ? "Earlier saved files" : state.path === "/" ? "Computer" : state.path} />
          <SourceAddressProgress fraction={searchBusy ? searchFraction : null} />
          {sourceBreadcrumbBar && <>
            <SourceWin7Breadcrumbs
              items={earlierFilesView&&!showSourceSearchLocation?[{label:"Earlier saved files",path:"/"}]:sourceExplorerAddressBreadcrumbs(showSourceSearchLocation?searchDisplayPath:state.path, volume?.pathConfig,
                trashPath, showSourceSearchLocation, classicSourceSearch)}
              icon={showSourceSearchLocation ? sourceExplorerAddressArtwork(theme,"search") :
                isBin ? sourceRecycleBinArtwork(theme,state.items.length>0) : sourceShellAsset(theme,"computer")??legacyArt.computer}
              onNavigate={path => void execute(() => session.open(path))} />
            <button type="button" className="explorer-address__source-refresh"
              aria-label="Reload current folder" title="Refresh"
              onClick={refreshFolder}>
              <img className="explorer-address__source-refresh-icon"
                src={sourceExplorerAddressArtwork(theme,"fileexplorer-refresh")} alt="" />
            </button>
          </>}
        </span>
      </div>
      {/* Frozen Computer 494–510 omits the classic address search slot. */}
      {instantSearch&&<input className="explorer-address__search" type="search"
        placeholder={earlierFilesView&&!showSourceSearchLocation?"Search Earlier saved files":sourceExplorerSearchPlaceholder(showSourceSearchLocation?searchDisplayPath:state.path, volume?.pathConfig, trashPath)}
        aria-label="Search files" value={state.search} disabled={inArchive}
        onChange={event => changeSearchText(event.target.value)} />}
      {theme==="winvista"&&<button type="button" disabled={inArchive} ref={vistaSearchOptionsTrigger}
        className="explorer-vista-search-options-trigger" aria-label="Search options"
        title="Search options" aria-expanded={vistaSearchOptionsOpen}
        aria-controls={vistaSearchOptionsId}
        onClick={()=>setVistaSearchOptionsOpen(value=>!value)}>⋯</button>}
    </div>
    {(!classicSearchStyle||showSourceSearchLocation)&&<div className={"explorer-search-controls"+(theme==="winvista"?" explorer-vista-search-options":"")}
      id={theme==="winvista"?vistaSearchOptionsId:undefined}
      ref={vistaSearchOptionsPanel}
      hidden={inArchive||(theme==="winvista"&&!vistaSearchOptionsOpen)}>
      {!classicSearchStyle&&<>
      <label><input type="checkbox" checked={state.virtualSearchOptions?.subfolders??subfolders}
        onChange={event => {
          if(state.virtualSearchScope!==undefined&&state.virtualSearchOptions)
            session.searchVirtual(state.search,state.virtualSearchScope,false,{...state.virtualSearchOptions,subfolders:event.target.checked});
          else setSubfolders(event.target.checked);
        }} /> Search subfolders</label>
      <label>File pattern:
        <input aria-label="File name pattern" value={state.virtualSearchOptions?.namePattern??namePattern}
          placeholder="*.txt" onChange={event => {
            if(state.virtualSearchScope!==undefined&&state.virtualSearchOptions)
              session.searchVirtual(state.search,state.virtualSearchScope,false,{...state.virtualSearchOptions,namePattern:event.target.value});
            else setNamePattern(event.target.value);
          }} />
      </label>
      {!isBin && onOpenFind && <button type="button" aria-label="Advanced Find"
        onClick={()=>{setVistaSearchOptionsOpen(false);onOpenFind(state.path);}}>
        Advanced Find...</button>}
      </>}
      {state.virtualSearchScope!==undefined&&classicSourceSearch&&<button type="button"
        onClick={()=>{
          if(theme==="winvista"){
            setVistaSearchOptionsOpen(false);
            vistaSearchOptionsTrigger.current?.focus();
          }
          void execute(()=>session.clearVirtualSearch(volume?.pathConfig.root??state.path));
        }}>{classicSearchStyle?"Clear results":"Clear search"}</button>}
      {found !== null && !instantSearch && state.virtualSearchScope===undefined && <button type="button" onClick={() => {
        searchActive.current = false;
        submittedClassicQuery.current=undefined;
        const previous=currentSearch.current;
        currentSearch.current=null;
        previous?.abort();
        setFound(null); setFoundHighlights({});
      }}>Clear results</button>}
      {found !== null && <span role="status">{found.length} found{searchTruncated ? " (first 500)" : ""}</span>}
      {searchBusy && <span role="status">Searching {foldersScanned} folders...</span>}
      {/* Original Computer renders progress in window-addressbar, not here. */}
    </div>}
    {theme==="winvista"&&!vistaSearchOptionsOpen&&<div className="explorer-vista-search-status">
      {found !== null && <span role="status">{found.length} found{searchTruncated ? " (first 500)" : ""}</span>}
      {searchBusy && <span role="status">Searching {foldersScanned} folders...</span>}
    </div>}
    <div className="explorer-command">
      {/* Original bin.js renders Computer at the trash path; both windows
          inherit the same Organize component. Unsafe trash transfer commands
          remain disabled until their source metadata semantics are ported. */}
      <SourceOrganizeMenu items={organizeItems} onCommand={organizeCommand}
        artwork={theme==="winvista"?sourceOrganizeArtwork:undefined} />
      {/* Frozen Computer.toolbar() 2370 / classicSearchItem 2390. */}
      {classicSearchStyle==="companion"&&<button type="button" aria-label="Search Companion"
        data-test-explorer-classic-search="companion" disabled={inArchive}
        aria-pressed={showCompanion} onClick={()=>setShowCompanion(value=>!value)}>Search</button>}
      {classicSearchStyle==="find"&&onOpenFind&&<button type="button" aria-label="Advanced Find"
        data-test-explorer-classic-search="find" disabled={inArchive}
        onClick={()=>onOpenFind(recycleBinPath??state.path)}>Find</button>}
      {classicSearchStyle==="dialog"&&<button type="button" aria-label="Search dialog"
        data-test-explorer-classic-search="dialog" disabled={inArchive}
        onClick={()=>setShowSearchDialog(true)}>Search...</button>}
      {/* Pinned Computer.toolbar(): a non-classic shell:search location adds
          a disabled Save search entry; bin.js inherits Computer.toolbar().
          React represents that virtual location while results are active. */}
      {(sourceAddressBar||virtualSearchHistory) && (virtualSearchHistory?showSourceSearchLocation&&!classicSourceSearch:searchBusy || found !== null) &&
        <button type="button" disabled title="Original Save search is not implemented">
          Save search
        </button>}
      {isBin ? theme!=="winvista"&&<>
        <button disabled={!binRestoreAvailable} onClick={restoreSelection}>Restore</button>
        <button disabled={!binDeleteAvailable} onClick={requestDelete}>Delete permanently</button>
        <button disabled={!state.items.length} onClick={requestEmptyBin}>Empty Recycle Bin</button>
      </> : <>
        {/* Vista's Computer overview and virtual search are not writable
            destinations. Preserve existing behavior for unaudited themes. */}
        {canWriteCurrentFolder&&<button onClick={() => { setName(""); setPrompt("folder"); }}>New folder</button>}
        {/* Vista uses the source-configured background Upload Files action.
            Keep the shared input and write gate, including a fallback if
            the feature flag is disabled. */}
        {(theme!=="winvista"||!SOURCE_FINAL_DESKTOP_MENU_FLAGS.showUploadFiles)&&
          <button type="button" disabled={!canWriteCurrentFolder} onClick={() => fileInput.current?.click()}>Upload</button>}
        <input ref={fileInput} aria-label="Upload files" type="file" multiple hidden disabled={!canWriteCurrentFolder}
          onChange={event => {
            upload(event.currentTarget.files);
            event.currentTarget.value = "";
          }} />
        {/* Vista exposes selection commands inside Organize. Keep the
            duplicate direct buttons for other themes pending their audits. */}
        {theme!=="winvista"&&<>
          <button onClick={requestRename} disabled={inArchive||state.selected.length !== 1 || protectedSelection}>Rename</button>
          <button disabled={inArchive||!state.selected.length || protectedSelection} onClick={() => copySelection("cut")}>Cut</button>
          <button disabled={inArchive||!state.selected.length || protectedSelection} onClick={() => copySelection("copy")}>Copy</button>
        </>}
        {/* The background context action and Ctrl+V support empty
            destinations without changing the source Organize selection gate. */}
        {theme!=="winvista"&&<button disabled={!canWriteCurrentFolder||!clipboardState.paths.length} onClick={pasteSelection}>Paste</button>}
        {theme!=="winvista"&&<button disabled={inArchive||!state.selected.length || !trashPath || protectedSelection} onClick={requestDelete}
          title={trashPath ? "Move selected items to the Recycle Bin" : "Source trashPath not mounted"}>Delete</button>}
      </>}
      {/* Frozen Vista Computer.toolbar() has no Refresh command. Its
          address-bar refresh and background context action use the same
          refreshFolder handler; keep both, without a duplicate menubar button. */}
      {theme!=="winvista"&&<button onClick={refreshFolder}>Refresh</button>}
      {(sourceAddressBar || sourceWin7FamilyAddress(theme) || /^win(?:31|95|98|2k|LS|LP|W|11(?:dark)?|xp(?:E|G|N|R|S|Z)?)$/.test(theme) || theme === "win10" || theme === "win8" || theme === "win81" || theme === "macos" || theme === "chromeos")
        ? <SourceViewMenu value={state.viewMode} onChange={view => session.setViewMode(view)} />
        : <label>View:
            <select aria-label="Explorer view" value={state.viewMode}
              onChange={event => session.setViewMode(event.target.value as ExplorerViewMode)}>
              {viewOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>}
    </div>
    <div className="explorer-workspace">
      {!inArchive && showCompanion ? <SearchCompanion key={state.path}
        initialScope={searchDisplayPath} initialNamePattern={state.virtualSearchOptions?.namePattern??namePattern} lockedScope={recycleBinPath}
        onSearch={searchInComputer} onClose={() => setShowCompanion(false)} /> :
      <SourceScrollbarHost enabled={theme==="winvista"&&wideNavigation} pane={navigationRef} controlsId={navigationId}>
      <aside id={navigationId} ref={navigationRef} className="explorer-navigation">
        {!isBin ? <>
          <SourceNavigationGroup theme={theme} name="Quick access" header={<span className="explorer-vista-group-label"><img src={navigationArtwork("favorite")??legacyArt.favorite} alt=""/><span className="treeview__button-label">Quick access</span></span>}>
            {navigationQuick}
          </SourceNavigationGroup>
          <SourceNavigationGroup theme={theme} name="Computer" header={navigationHome}>
            {navigationDrives}
            {navigationDvd}
          </SourceNavigationGroup>
        </> : <>
          {navigationHome}
          {navigationDrives}
          {navigationQuick}
          {navigationDvd}
        </>}
        {navigationPrograms&&<button className="explorer-navigation__home"
          aria-current={state.path===navigationPrograms.path?"location":undefined}
          onClick={()=>void execute(()=>session.open(navigationPrograms.path))}>
          <img src={sourceExplorerLibraryArtwork(theme,navigationPrograms.label)
            ?? sourceShellAsset(theme,"folder") ?? legacyArt.folder} alt=""/> {navigationPrograms.label}
        </button>}
        {navigationEarlierFiles}
      </aside>
      </SourceScrollbarHost>}
      <SourceScrollbarHost enabled={theme==="winvista"} pane={contentRef} controlsId={contentId}>
      <section id={contentId} className={"explorer-content" +
          (dropTarget === state.path ? " is-drop-target" : "")}
        data-windows-os-drop-directory={canWriteCurrentFolder ? state.path : undefined}
        aria-label="Folder contents"
        ref={contentRef} tabIndex={-1}
        data-source-band-enabled={bandEnabled?"":undefined}
        onPointerDown={band.startBand}
        onDragOver={event => overDrop(event, state.path)}
        onDragLeave={event => {
          if (!event.currentTarget.contains(event.relatedTarget as Node)) setDropTarget(null);
        }}
        onDrop={event => dropFiles(event, state.path)}
        onClick={event=>{
          if(theme!=="winvista"||band.consumeDrag()||event.ctrlKey||event.metaKey)return;
          const target=event.target;
          if(target instanceof Element&&
            !target.closest(".explorer-item,button,input,select,textarea,[role=menu]"))
            session.clearSelection();
        }}
        onContextMenu={event => {
          if (!(event.target as HTMLElement).closest(".explorer-item")) {
            showContext(event, "background");
          }
        }}>
        {state.viewMode === "details" &&
          !vistaPaneMessage&& <SourceListViewHeader
          className="explorer-columns" useSourceWidths={sourceDetails}
          columns={vistaDiskRoot?[
            {key:"name",label:"Name",width:detailsSourceWidth},
            {key:"type",label:"Type",width:detailsSourceWidth},
            {key:"total-size",label:"Total size",width:detailsSourceWidth},
            {key:"free-space",label:"Free space",width:detailsSourceWidth}
          ]:[
            {key:"name",label:"Name",width:detailsSourceWidth},
            {key:"date",label:"Date modified",width:detailsSourceWidth},
            {key:"type",label:"Type",width:detailsSourceWidth},
            {key:"size",label:"Size",width:detailsSourceWidth}
          ]} />}
        {vistaDiskRoot ? <>
          <VistaDiskGroup name="Hard Disk Drives" count={vistaSystemEntries.length}>
            {renderFileList(vistaSystemEntries,false,false)}
          </VistaDiskGroup>
          <VistaDiskGroup name="Devices with Removable Storage"
            count={vistaOtherDisks.length+(sourceGuest?1:0)}>
            {renderFileList(vistaOtherDisks,sourceGuest,false)}
          </VistaDiskGroup>
          {vistaOtherEntries.length>0&&renderFileList(vistaOtherEntries,false,false)}
        </> : vistaPaneMessage
          ? <div className="explorer-vista-pane-message"
              role="status"
              data-test-computer-loading={vistaPaneLoading?"":undefined}
              data-test-computer-empty={vistaPane==="empty"?"":undefined}
              data-test-computer-search-failed={vistaPane==="failed"?"":undefined}>
              {vistaPaneLoading?(showSourceSearchLocation?"Searching...":"Please wait"):
                vistaPane==="failed"?"Search could not be completed.":
                showSourceSearchLocation?"No items match your search.":"This folder is empty"}
            </div>
          : renderFileList(visible)}

        {virtualSearchHistory&&!isBin&&!classicSourceSearch&&found!==null&&!searchBusy&&volume&&
          <div className="computer__search-again" data-test-search-again="">
            <div className="explorer-search-again-heading">Search again in:</div>
            <div className="explorer-search-again-links">
              {sourceGuest&&<button type="button" data-test-search-again="user"
                onClick={()=>searchAgain(SOURCE_GUEST_PROFILE)}>
                <img src={sourceExplorerLibraryArtwork(theme,"Documents")??legacyArt.folder} alt=""/>
                {volume.pathConfig.user?.name??"Guest"}
              </button>}
              <button type="button" data-test-search-again="computer" onClick={()=>searchAgain(null)}>
                <img src={sourceShellAsset(theme,"computer")??legacyArt.computer} alt=""/>Computer
              </button>
            </div>
          </div>}
        {band.rect&&<div aria-hidden="true" className="computer__pane-band" data-test-explorer-band=""
          style={{left:band.rect.left,top:band.rect.top,width:band.rect.right-band.rect.left,height:band.rect.bottom-band.rect.top}}/>}
        {state.busy && !vistaFolderPane && <p className="explorer-empty">Loading...</p>}
      </section>
      </SourceScrollbarHost>
    </div>
    {/* Frozen Computer renders WindowFooter only when a caller supplies the
        footer slot. Ordinary Computer and hoisted Bin do not supply one. */}
    {theme!=="winvista"&&<footer className="explorer-status">{visible.length+(vistaDiskRoot&&sourceGuest?1:0)} {visible.length+(vistaDiskRoot&&sourceGuest?1:0) === 1 ? "item" : "items"}
      {state.selected.length > 0 && " — " + state.selected.length + " selected"}
      {clipboardState.paths.length > 0 && " — " + clipboardState.operation + " " + clipboardState.paths.length}
    </footer>}
    {(state.error || message) && <div role="alert" className="explorer-error">
      {state.error || message}
      <button aria-label="Dismiss Explorer message" onClick={() => setMessage("")}>×</button>
    </div>}
    {context && <div ref={contextRef} role="menu" className="explorer-context-menu"
      data-test-explorer-context={context.kind}
      aria-label={context.kind === "item" ? "File actions" : "Folder actions"}
      style={{ left: context.x, top: context.y }}
      onPointerMove={event=>{
        if(context.kind!=="background")return;
        const button=event.target instanceof Element?
          event.target.closest("button"):null;
        if(!button||button.parentElement!==contextRef.current)return;
        if(button.hasAttribute("data-test-explorer-context-view")||
          button.hasAttribute("data-test-explorer-context-new")||button.hasAttribute("data-test-explorer-context-sort"))return;
        if((context.viewOpen||context.newOpen||context.sortOpen)&&
          backgroundSubmenuRef.current?.dataset.cascade==="stacked")return;
        if(context.viewOpen||context.newOpen||context.sortOpen)setContext(current=>current?{
          ...current,viewOpen:false,newOpen:false,sortOpen:false
        }:current);
      }}
      onKeyDown={event=>{
        const inSendTo=event.target instanceof Element &&
          Boolean(event.target.closest("[data-test-explorer-sendto-submenu]"));
        const inBackgroundSubmenu=event.target instanceof Element &&
          Boolean(event.target.closest("[data-test-explorer-background-submenu]"));
        const focusHost=inSendTo?sendToRef.current:
          inBackgroundSubmenu?backgroundSubmenuRef.current:contextRef.current;
        if(sourceMenuArrowFocus(focusHost,event.target,event.key)){
          event.preventDefault();return;
        }
        if(event.key==="ArrowLeft"&&(context.viewOpen||context.newOpen||context.sortOpen||context.sendToOpen)){
          event.preventDefault();
          const parent=context.viewOpen?"[data-test-explorer-context-view]":
            context.newOpen?"[data-test-explorer-context-new]":
            context.sortOpen?"[data-test-explorer-context-sort]":
              "[data-test-explorer-item-send-to]";
          setContext(current=>current?{
            ...current,viewOpen:false,newOpen:false,sortOpen:false,sendToOpen:false
          }:current);
          window.requestAnimationFrame(()=>contextRef.current
            ?.querySelector<HTMLButtonElement>(parent)?.focus({preventScroll:true}));
        }
      }}>
      {context.kind === "item" && context.uri && (isBin ? <>
        {sourceBinItemMenu(binRestoreAvailable,binDeleteAvailable).map(action=><Fragment key={action.id}>
          <button role="menuitem"
            data-test-bin-context-action={action.id}
            disabled={action.disabled}
            title={action.id==="properties"?"Original Properties is disabled":undefined}
            onClick={()=>contextAction(()=>{
              const handlers:Readonly<Record<Exclude<SourceBinItemAction,"properties">,()=>void>>={
                restore:restoreSelection,delete:requestDelete
              };
              if(action.id!=="properties")handlers[action.id]();
            })}>{action.label}</button>
          {theme==="winvista"&&action.id!=="properties"&&<div role="separator" className="explorer-context-separator"/>}
        </Fragment>)}
      </> : <>
        {contextItemMenu.map(action=><Fragment key={action.id}><button
          role="menuitem" type="button"
          aria-haspopup={action.id==="send-to"?"menu":undefined}
          aria-expanded={action.id==="send-to"?context.sendToOpen:undefined}
          data-test-explorer-item-action={action.id}
          data-test-explorer-item-send-to={action.id==="send-to"?"":undefined}
          disabled={action.disabled}
          title={action.disabled?"Original action needs an unavailable source service":undefined}
          onPointerEnter={()=>{
            setContext(current=>{
              if(!current)return current;
              const open=action.id==="send-to";
              // A stacked Send-to submenu is reached by crossing the
              // remaining root rows. Do not close it from those
              // incidental pointer-enter events; an actual click still
              // performs the chosen root command and closes the menu.
              if(!open&&current.sendToOpen&&
                sendToRef.current?.dataset.cascade==="stacked")return current;
              return current.sendToOpen===open?current:{
                ...current,sendToOpen:open,
                viewOpen:false,newOpen:false,sortOpen:false
              };
            });
          }}
          onKeyDown={event=>{
            if(action.id==="send-to"&&event.key==="ArrowRight"){
              event.preventDefault();
              setContext(current=>current?{
                ...current,sendToOpen:true,viewOpen:false,newOpen:false,sortOpen:false
              }:current);
              window.requestAnimationFrame(()=>sendToRef.current
                ?.querySelector<HTMLButtonElement>('button:not(:disabled)')
                ?.focus({preventScroll:true}));
            }
          }}
          onClick={()=>{
            if(action.id==="send-to"){
              setContext(current=>current?{
                ...current,sendToOpen:true,
                viewOpen:false,newOpen:false,sortOpen:false
              }:current);
            }else contextAction(()=>runSourceItemAction(action.id));
          }}>{theme==="winvista"&&action.id==="send-to"?"Send to":action.label}</button>
          {theme==="winvista"&&(["open","extract-here","send-to","copy","rename"] as const).some(id=>id===action.id)&&<div role="separator" className="explorer-context-separator"/>}
        </Fragment>)}
        {context.sendToOpen&&<div ref={sendToRef} role="menu"
          aria-label="Send to" className="explorer-context-menu__submenu"
          data-test-explorer-sendto-submenu=""
          onPointerEnter={event=>event.stopPropagation()}>
          {sendToItems.map(action=><button key={action.id} type="button"
            role="menuitem"
            data-test-explorer-item-send-to-kind={action.id}
            disabled={action.disabled}
            title={action.disabled?"Original action requires unavailable source service":undefined}
            onClick={()=>{
              if(action.disabled)return;
              if(action.id==="desktop")contextAction(sendSelectionToDesktop);
              else if(action.id==="compress")
                contextAction(sendSelectionToCompressedFolder);
            }}>
            {action.label}
          </button>)}
        </div>}
      </>)}
      {context.kind === "background" && <>
        <button role="menuitem" aria-expanded={context.viewOpen}
          aria-haspopup="menu" data-test-explorer-context-view=""
          onPointerMove={()=>setContext(current=>current&&!current.viewOpen&&
            !((current.newOpen||current.sortOpen)&&backgroundSubmenuRef.current?.dataset.cascade==="stacked")
            ? {...current,viewOpen:true,newOpen:false,sortOpen:false}:current)}
          onKeyDown={event=>{
            if(event.key==="ArrowRight"){
              event.preventDefault();
              setContext(current=>current?{
                ...current,viewOpen:true,newOpen:false,sortOpen:false
              }:current);
              window.requestAnimationFrame(()=>backgroundSubmenuRef.current
                ?.querySelector<HTMLButtonElement>('[role="menuitemradio"]')
                ?.focus({preventScroll:true}));
            }
          }}
          onClick={()=>setContext(current=>current?{
            ...current,viewOpen:true,newOpen:false,sortOpen:false
          }:current)}>{theme==="winvista"?"View":"View ▸"}</button>
        {theme==="winvista"&&<button role="menuitem" aria-expanded={context.sortOpen}
          aria-haspopup="menu" data-test-explorer-context-sort=""
          onPointerMove={()=>setContext(current=>current&&!current.sortOpen&&
            !((current.viewOpen||current.newOpen)&&backgroundSubmenuRef.current?.dataset.cascade==="stacked")
            ?{...current,sortOpen:true,viewOpen:false,newOpen:false}:current)}
          onKeyDown={event=>{
            if(event.key==="ArrowRight"){
              event.preventDefault();
              setContext(current=>current?{...current,sortOpen:true,viewOpen:false,newOpen:false}:current);
              window.requestAnimationFrame(()=>backgroundSubmenuRef.current
                ?.querySelector<HTMLButtonElement>('[role="menuitemradio"]')?.focus({preventScroll:true}));
            }
          }}
          onClick={()=>setContext(current=>current?{...current,sortOpen:true,viewOpen:false,newOpen:false}:current)}>Sort by</button>}
        <button role="menuitem" onClick={()=>contextAction(
          refreshFolder
         )}>Refresh</button>
        {theme==="winvista"&&<div role="separator" className="explorer-context-separator"/>}
        {isBin&&<button role="menuitem" disabled={!state.items.length}
          onClick={()=>contextAction(requestEmptyBin)}>
          {theme==="winvista"&&<img className="explorer-context-command-icon" src={sourceVistaExplorerMenuArtwork.bin} alt=""/>}
          Empty Recycle Bin</button>}
        {!isBin&&<button role="menuitem"
          onClick={()=>contextAction(pasteSelection)}
          disabled={!canWriteCurrentFolder||!clipboardState.paths.length}>Paste</button>}
        {SOURCE_FINAL_DESKTOP_MENU_FLAGS.showMenuCopyPath&&
          <button role="menuitem" data-test-explorer-context-copy-path="" disabled={vistaOverview}
            onClick={()=>contextAction(copyExplorerPath)}>Copy Path</button>}
        {SOURCE_FINAL_DESKTOP_MENU_FLAGS.showUploadFiles&&
          <button role="menuitem" data-test-explorer-context-upload=""
            disabled={!canWriteCurrentFolder}
            onClick={()=>contextAction(()=>fileInput.current?.click())}>
            Upload Files</button>}
        {SOURCE_FINAL_DESKTOP_MENU_FLAGS.showMapDirectory&&
          <button role="menuitem" data-test-explorer-context-map-directory=""
            disabled title="Mapped directory host-permission adapter is not yet migrated">
            Map Directory</button>}
        {theme==="winvista"&&SOURCE_FINAL_DESKTOP_MENU_FLAGS.showMapDirectory&&<div role="separator" className="explorer-context-separator"/>}
        {canWriteCurrentFolder&&<>
          <button role="menuitem" aria-expanded={context.newOpen}
            aria-haspopup="menu" data-test-explorer-context-new=""
            onPointerMove={()=>setContext(current=>current&&!current.newOpen&&
              !((current.viewOpen||current.sortOpen)&&backgroundSubmenuRef.current?.dataset.cascade==="stacked")
              ? {...current,newOpen:true,viewOpen:false,sortOpen:false}:current)}
            onKeyDown={event=>{
              if(event.key==="ArrowRight"){
                event.preventDefault();
                setContext(current=>current?{
                  ...current,newOpen:true,viewOpen:false,sortOpen:false
                }:current);
                window.requestAnimationFrame(()=>backgroundSubmenuRef.current
                  ?.querySelector<HTMLButtonElement>('[data-test-explorer-context-new-kind="folder"]')
                  ?.focus({preventScroll:true}));
              }
            }}
            onClick={()=>setContext(current=>current?{
              ...current,newOpen:true,viewOpen:false,sortOpen:false
            }:current)}>{theme==="winvista"?"New":"New ▸"}</button>
          {theme==="winvista"&&<div role="separator" className="explorer-context-separator"/>}
        </>}
        <button role="menuitem" disabled title="Source Explorer Properties not migrated">
          Properties</button>
        {(context.viewOpen||context.newOpen||context.sortOpen)&&
          <div ref={backgroundSubmenuRef} role="menu"
            className="explorer-context-menu__submenu"
            data-test-explorer-background-submenu=""
            aria-label={context.viewOpen?"View":context.sortOpen?"Sort by":"New"}>
            {context.viewOpen?SOURCE_VIEW_MODES.map(mode=>
              <button key={mode.value} role="menuitemradio"
                aria-checked={state.viewMode===mode.value}
                data-test-explorer-context-mode={mode.value}
                onClick={()=>contextAction(()=>session.setViewMode(mode.value))}>
                {theme==="onebit"?<span className="source-onebit-menu-indicator" aria-hidden="true"/>:theme==="winvista"?null:state.viewMode===mode.value?"✓ ":"　"}{mode.label}
              </button>):context.sortOpen?<>
              {SOURCE_EXPLORER_SORT_OPTIONS.map(option=><button key={option.key} role="menuitemradio"
                aria-checked={displayedSort.key===option.key} data-test-explorer-sort-key={option.key}
                onClick={()=>contextAction(()=>setVistaSort(current=>sourceExplorerSortBy(current??{key:"name",ascending:true},option.key)))}>
                {option.label}
              </button>)}
              <div role="separator" className="explorer-sort-separator"/>
              {[true,false].map(ascending=><button key={String(ascending)} role="menuitemradio"
                aria-checked={displayedSort.ascending===ascending} data-test-explorer-sort-direction={ascending?"asc":"desc"}
                onClick={()=>contextAction(()=>setVistaSort(current=>({key:current?.key??"name",ascending})))}>
                {ascending?"Ascending":"Descending"}
              </button>)}
            </>:([
                ["folder","Folder"],["richtext","Rich Text Document"],
                ["text","Text Document"]
              ] as const).map(([kind,label])=>
                <Fragment key={kind}><button role="menuitem"
                  data-test-explorer-context-new-kind={kind}
                  onClick={()=>contextAction(()=>createSourceExplorerItem(kind))}>
                  {theme==="winvista"&&<img className="explorer-context-command-icon" alt=""
                    src={sourceVistaExplorerMenuArtwork[kind==="folder"?"folder-s":kind==="richtext"?"wordpad":"text-s"]}/>}
                  {label}
                </button>
                {theme==="winvista"&&kind==="folder"&&<div role="separator" className="explorer-context-separator"/>}
                </Fragment>)}
          </div>}
      </>}
    </div>}
    {!inArchive && showSearchDialog && <SearchDialog initialScope={state.path} lockedScope={recycleBinPath}
      onSearch={searchInComputer} onClose={() => setShowSearchDialog(false)} />}
    {!inArchive && confirm && <SourceMessageDialog
      label={theme==="winvista"&&confirm.operation==="permanent"?"Confirm Delete":"Confirm file operation"}
      data={{type:"confirm",header:theme==="winvista"&&confirm.operation==="permanent"?"Confirm Delete":"Confirm file operation",
        message:confirm.operation === "empty" ? "Permanently delete every item in the Recycle Bin?" :
          confirm.operation === "permanent" ? (theme==="winvista"
            ? "Are you sure you want to permanently delete "+confirm.names.join(", ")+" from the computer?"
            : "Permanently delete the selected items?") :
          "Move the selected items to the Recycle Bin?"}}
      onAnswer={accepted => {
        if(accepted) void executeDelete();
        else setConfirm(null);
      }} />}
    {!inArchive && prompt && <div className="explorer-prompt__backdrop">
      <form className="explorer-prompt" role="dialog" aria-label={prompt === "folder" ? "New folder" : "Rename"}
        onSubmit={submitPrompt}>
        <label htmlFor="explorer-name">{prompt === "folder" ? "New folder name" : "Rename item"}</label>
        <input id="explorer-name" autoFocus value={name} onChange={event => setName(event.target.value)} />
        <div>
          <button type="submit">OK</button>
          <button type="button" onClick={() => setPrompt(null)}>Cancel</button>
        </div>
      </form>
    </div>}
  </div>;
}
