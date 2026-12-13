import {sourceExplorerNavigationArtwork,sourceNavigationArtwork,legacyArt} from "@windows-os/assets";
import {sourceSizeFromBytes,sourceDriveIconKey,type LegacyPathConfig,type FileEntry} from "@windows-os/filesystem";

/** Pinned Computer.listDisks/toDiskItem and 4cca disk icon dispatch.
 * Resolve only actual mounted root entries; never relabel a nested folder.
 * Use source drive type and mount status, with the old letter fallback only
 * for untyped adapter configurations. Unknown capacity is not a zero-sized disk. */
/** Scope the overview rollout independently of the theme's address bar. */
export function sourceComputerOverviewTheme(theme:string):boolean{
  return ["win7","winvista","win10","win11","win11dark","base","win8","win81",
    "aero-1","aero-2","aero-3","aero-4","basic-1","basic-2","basic-3","basic-4",
    "winxp","winxpE","winxpG","winxpN","winxpR","winxpS","winxpZ","win31","win95","win98","win2k",
    "winLS","winLP","winW",
    "macos","chromeos","ubuntu","kubuntu","aeroNoir","oxygen","onebit"].includes(theme);
}
export function sourceMountedComputerDisk(
  theme:string,
  entry:Pick<FileEntry,"uri"|"type">,config:LegacyPathConfig|null|undefined
){
  if(!config||entry.type!=="directory")return null;
  const drive=config.drives.find(d=>entry.uri===config.root.replace(/\/$/,"")+"/"+d.path);
  if(!drive)return null;
  const iconType=sourceDriveIconKey(drive);
  const system=iconType==="disk-os";
  const label=(drive.label||"")+" ("+drive.letter.toUpperCase()+":)";
  const size=drive.size,used=drive.used;
  const capacity=typeof size==="number"&&Number.isFinite(size)&&size>0&&
    typeof used==="number"&&Number.isFinite(used)&&used>=0&&used<=size
    ?{size,used,free:size-used,percent:used/size*100,full:used/size>=.9,
      text:sourceSizeFromBytes(size-used)+" free of "+sourceSizeFromBytes(size)}
    :null;
  const artwork=sourceExplorerNavigationArtwork(theme,iconType);
  return {label:label.trim(),iconType,src:artwork??sourceNavigationArtwork("winvista",iconType)??legacyArt.computer,
    exactSourceArtwork:artwork!==null,
    typeLabel:system?"System":"Removable Disk",capacity};
}

/** Compatibility for previously verified Vista callers. */
export function sourceVistaMountedDisk(entry:Pick<FileEntry,"uri"|"type">,config:LegacyPathConfig|null|undefined){
  return sourceMountedComputerDisk("winvista",entry,config);
}
