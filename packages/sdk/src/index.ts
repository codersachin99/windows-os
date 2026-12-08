import type { AppDefinition } from "@windows-os/contracts";
import { legacyArt, legacySourceIconArtwork } from "@windows-os/assets";
import sourceShortcuts from "./legacy-shortcuts.json";
import {sourceRegisteredAliases} from "./sourceFinalAppAliases";

// Public, reusable app-registration contract. App implementations live separately
// from the shell. Never mark an app migrated just because its icon is registered.
const builtinApps: AppDefinition[] = [
  {
    id: "bin", label: "Recycle Bin", icon: legacyArt.recycleBin,
    kind: "system", desktop: true, showInStart: false,
    window: { width: 640, height: 450 }
  },
  {
    id: "computer", label: "Computer", icon: legacyArt.computer,
    kind: "system", desktop: true, showInStart: true,
    window: { width: 760, height: 490 }
  },
  {
    id: "games", label: "Games", icon: legacySourceIconArtwork("games").src,
    kind: "system", desktop: false, showInStart: false,
    // Original games.js wraps Computer at virtual "shell:games" and
    // inherits its resizable shell window. Exact source dimensions pending.
    window: { width: 760, height: 490 }
  },
  {
    id: "tetris", label: "Classic Tetris",
    icon: legacySourceIconArtwork("tetris").src,
    kind: "game", desktop: false, showInStart: false,
    // Original 13bc WindowMain fullscreen=true, resizable=false.
    window: {width:920,height:620,resizable:false,fullscreen:true}
  },
  {
    id: "minesweeper", label: "Minesweeper",
    icon: legacySourceIconArtwork("minesweeper").src,
    kind: "game", desktop: false, showInStart: false,
    // Original 245c Win7 uses a fixed, non-resizable game window.
    // The source beginner board itself is 9*21 by 8*21 pixels;
    // initial outer frame geometry is provisional before screenshot parity.
    window: { width: 380, height: 375, resizable: false }
  },
  {
    id: "solitaire", label: "Solitaire",
    icon: legacySourceIconArtwork("solitaire").src,
    kind: "game", desktop: false, showInStart: false,
    // Original e202 Klondike WindowMain is 660x500 and resizable.
    window: { width: 660, height: 500 }
  },
  {
    id: "shortcut", label: "Shortcut", icon: legacyArt.shortcut,
    kind: "system", desktop: false, showInStart: false,
    window: { width: 550, height: 400, resizable: false, centered: true }
  },
  {
    id: "cpanel", label: "Control Panel", icon: legacyArt.cpanel,
    kind: "system", desktop: false, showInStart: false,
    // Original source WindowMain is a standard resizable shell window.
    // Exact initial dimensions await side-by-side screenshot acceptance.
    window: { width: 760, height: 490 }
  },
  {
    id:"system",label:"System Properties",
    icon:legacySourceIconArtwork("system").src,
    kind:"system",desktop:false,showInStart:false,
    // Pinned system.js WindowMain fixed 500×500 and advanced tab default.
    window:{width:500,height:500,resizable:false,centered:true}
  },
  {
    id:"personalize",label:"Personalize",icon:legacyArt.personalize,
    kind:"system",desktop:false,showInStart:false,
    // personalize.js inherits the standard resizable WindowMain geometry.
    // Interim size until paired source screenshots can be captured.
    window:{width:760,height:540}
  },
  {
    id:"taskbar",label:"Taskbar and Start Menu Properties",icon:legacyArt.trayClock,
    kind:"system",desktop:false,showInStart:false,
    // Original taskbar.js WindowMain w=450 h=490, resizable=false,
    // location="bottom left".
    window:{width:450,height:490,resizable:false,location:"bottom-left"}
  },
  {
    id: "cmd", label: "Command Prompt", icon: legacySourceIconArtwork("cmd").src,
    kind: "utility", desktop: false, showInStart: true,
    // Source cmd.js Ft=300 minimum height; interim width pending screenshot parity.
    window: { width: 660, height: 420 }
  },
  {
    id: "calc", label: "Calculator", icon: legacyArt.calculator,
    kind: "utility", desktop: false, showInStart: true,
    window: { width: 280, height: 430 }
  },
  {
    id: "sticky", label: "Sticky Notes", icon: legacyArt.sticky,
    kind: "utility", desktop: false, showInStart: true,
    allowMultipleWindows:false,
    window: { width: 200, height: 200, resizable: false, centered: true }
  },
  {
    id: "about", label: "About", icon: legacyArt.win7Brand,
    kind: "system", desktop: false, showInStart: false,
    window: { width: 520, height: 400, resizable: false, centered: true,
      titlebarIcon: false }
  },
  {
    id: "find", label: "Find: All Files", icon: legacyArt.search,
    kind: "system", desktop: false, showInStart: false,
    // Original w=480, h=auto, resizable=false, Maximize hidden.
    // 350px is interim until the source auto sizing is reproduced.
    window: { width: 480, height: 350, resizable: false, minimizable: true }
  },
  {
    id: "taskmgr", label: "Task Manager", icon: legacyArt.taskmgr,
    kind: "system", desktop: false, showInStart: false,
    // Source taskmgr.js only specifies h=450; its inherited default width
    // is represented by this shared-shell 560px default pending screenshot parity.
    window: { width: 560, height: 450, resizable: false, minimizable: true }
  },
  {
    id: "magnifier", label: "Magnifier", icon: legacyArt.magnifier,
    kind: "utility", desktop: false, showInStart: true,
    // Source Win7 WindowMain: w=260, h="auto", resizable=false.
    // 86px fits the source 32px commands, 6px body pad and chrome.
    window: { width: 260, height: 86, resizable: false, minimizable: true }
  },
  {
    id: "run", label: "Run", icon: legacyArt.run,
    kind: "utility", desktop: false, showInStart: true,
    window: { width: 450, height: 220, resizable: false, location: "bottom-left" }
  },
  {
    id: "wordpad", label: "WordPad", icon: legacySourceIconArtwork("wordpad").src,
    kind: "utility", desktop: false, showInStart: true,
    // Source WordPad uses a resizable WindowMain; initial geometry provisional.
    window: { width: 760, height: 540 }
  },
  {
    id: "notepad", label: "Notepad", icon: legacyArt.notepad,
    kind: "utility", desktop: false, showInStart: true,
    window: { width: 620, height: 440 }
  },
  {
    id: "camera", label: "Camera", icon: legacyArt.camera,
    kind: "utility", desktop: false, showInStart: true,
    // Source camera.js inherits the default resizable WindowMain geometry;
    // interim size until paired original screenshot review.
    window: { width: 760, height: 540 }
  },
  {
    id: "recorder", label: "Sound Recorder", icon: legacyArt.recorder,
    kind: "utility", desktop: false, showInStart: true,
    // Source WindowMain: width 480, height 90, centered and not resizable.
    // Shared WindowFrame chrome requires a small interim height adjustment.
    window: { width: 480, height: 115, centered: true,
      resizable: false, minimizable: false }
  },
  {
    id: "photo", label: "Windows Photo Viewer", icon: legacyArt.photo,
    kind: "media", desktop: false, showInStart: false,
    // Source photo.js inherits a resizable standard WindowMain; exact opening
    // geometry and Win7 icon variant await side-by-side original screenshots.
    window: { width: 690, height: 520 }
  },
  {
    id: "player", label: "Windows Media Player", icon: legacyArt.player,
    kind: "media", desktop: false, showInStart: true,
    // Source player.js default WindowMain dimensions (interim).
    window: { width: 740, height: 510 }
  },
  {
    id: "snipping", label: "Snipping Tool", icon: legacyArt.snipping,
    kind: "utility", desktop: false, showInStart: true,
    // Original source h:auto before capture and h:300 after; shared interim.
    window: { width: 370, height: 185, resizable: false, minimizable: true }
  },
  {
    id: "chrome", label: "Chrome", icon: legacyArt.chrome,
    kind: "web", desktop: false, showInStart: true,
    // Original WindowMain inherits default size. Interim until source screenshot parity.
    window: { width: 850, height: 560 }
  },
  {
    id: "ie", label: "Internet Explorer", icon: legacyArt.ie,
    kind: "web", desktop: false, showInStart: true,
    // Source IE inherits window geometry; interim size pending screenshots.
    window: { width: 760, height: 520 }
  },
  ...sourceShortcuts.map(shortcut => ({
    id: shortcut.key, label: shortcut.lbl, icon: shortcut.icon,
    kind: "web" as const, desktop: true, showInStart: true,
    window: { width: shortcut.width, height: shortcut.height }
  }))
];

export class AppRegistry {
  private readonly apps = new Map<string, AppDefinition>();
  private readonly aliases = new Map<string,string>();
  constructor(initial: readonly AppDefinition[] = []) {
    for (const app of initial) this.register(app);
  }
  register(app: AppDefinition): void {
    if (!/^[a-z][a-z0-9_-]*$/.test(app.id))
      throw new Error(`Invalid app id: ${app.id}`);
    if (this.apps.has(app.id)||this.aliases.has(app.id))
      throw new Error(`Duplicate app id: ${app.id}`);
    const aliases=app.aliases??[];
    for(const alias of aliases){
      // Source aliases include *.cpl, but never host paths, arguments,
      // URL schemes, reserved special names or another registered app.
      if(!/^[a-z][a-z0-9._-]*$/.test(alias)||alias.includes("..")||
        alias===app.id||this.apps.has(alias)||this.aliases.has(alias))
        throw new Error(`Invalid or duplicate app alias: ${alias}`);
    }
    if(new Set(aliases).size!==aliases.length)
      throw new Error(`Duplicate app alias in ${app.id}`);
    this.apps.set(app.id,Object.freeze({
      ...app,aliases:Object.freeze([...aliases]),window:{...app.window}
    }));
    for(const alias of aliases)this.aliases.set(alias,app.id);
  }
  get(id: string): AppDefinition | undefined {
    const name=id.trim().toLowerCase();
    return this.apps.get(name)??this.apps.get(this.aliases.get(name)??"");
  }
  list(): AppDefinition[] { return [...this.apps.values()]; }
  desktop(): AppDefinition[] { return this.list().filter(app => app.desktop); }
  startMenu(): AppDefinition[] { return this.list().filter(app => app.showInStart); }
}

// Keep the source app registry authoritative over names while excluding
// not-yet-migrated apps and special-folder navigation aliases. Other
// registered apps (e.g. user shortcuts) do not silently gain source aliases.
export const appRegistry = new AppRegistry(builtinApps.map(app=>({
  ...app,aliases:sourceRegisteredAliases(app.id)
})));

export { browserStorage, fileStore, fileClipboard, fileDragSession } from "./files";
export {sourceRecentPrograms,SourceRecentPrograms,SOURCE_RECENT_PROGRAMS_KEY} from "./recentPrograms";
export {
  sourceStartPreferences,SourceStartPreferenceStore,
  SOURCE_START_PREFERENCES_KEY,SOURCE_DEFAULT_START_PREFERENCES,
  type SourceStartPreferences,type SourceStartPowerAction
} from "./sourceStartPreferences";

export {
  sourceTaskbarPreferences,SourceTaskbarPreferenceStore,sourceTaskbarCanCenter,
  SOURCE_TASKBAR_PREFERENCES_KEY,SOURCE_DEFAULT_TASKBAR_PREFERENCES,
  isSourceTaskbarButtonMode,
  type SourceTaskbarPreferences,type SourceTaskbarButtonMode
} from "./sourceTaskbarPreferences";

export { sourceFilesystemRuntime, SourceFilesystemRuntime } from "./runtime";

export { SOURCE_EMBED_VERSION,SOURCE_EMBED_PREFIX,sourceEmbedOrigins,sourceEmbedUrl,sourceEmbedAppId,sourceEmbedCommand,sourceWebAppWindow } from "./embed";

export {SOURCE_FINAL_DESKTOP_MENU_FLAGS} from "./sourceFinalMenuFlags";

export {SOURCE_FINAL_APP_ALIASES,sourceRegisteredAliases} from "./sourceFinalAppAliases";

export {sourceNotifications,SourceNotificationStore,sourceNotificationCurrent,sourceNotificationSeverity,SOURCE_NOTIFICATION_TIMEOUT,type SourceNotification,type SourceNotificationInput,type SourceNotificationSnapshot,type SourceNotificationType} from "./sourceNotifications";

export * from "./sourceNotificationFeed";

export * from "./sourceNotificationService";

export * from "./sourceNotificationLinks";
