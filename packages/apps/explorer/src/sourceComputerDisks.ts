import {sourceNavigationArtwork} from "@windows-os/assets";
import {sourceSizeFromBytes,sourceDriveIconKey,type LegacyPathConfig,type FileEntry} from "@windows-os/filesystem";

/** Pinned Computer.listDisks/toDiskItem and 4cca disk icon dispatch.
 * Resolve only actual mounted root entries; never relabel a nested folder.
 * Use source drive type and mount status, with the old letter fallback only
 * for untyped adapter configurations. Unknown capacity is not a zero-sized disk. */
export function sourceVistaMountedDisk(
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
  return {label:label.trim(),iconType,src:sourceNavigationArtwork("winvista",iconType)!,
    typeLabel:system?"System":"Removable Disk",capacity};
}
