import {getParentDirectory,normalizeFileUri,type FileEntry} from "@windows-os/filesystem";

/** Compatibility for files saved before the mounted Computer implementation.
 * These are real existing VFS entries, never another synthetic drive. */
export function sourceAdapterMountAncestors(root:string|null|undefined):string[]{
  if(!root)return [];
  let parent=normalizeFileUri(root);
  if(parent==="/")return [];
  const paths:string[]=[];
  while(parent!=="/"){
    parent=getParentDirectory(parent);
    paths.push(parent);
  }
  return paths;
}
export function sourceHasEarlierRootEntries(
  entries:readonly Pick<FileEntry,"uri">[],root:string|null|undefined
):boolean{
  if(!root||normalizeFileUri(root)==="/")return false;
  const mountTop="/"+normalizeFileUri(root).split("/").filter(Boolean)[0];
  return entries.some(entry=>entry.uri!==mountTop&&getParentDirectory(entry.uri)==="/");
}
