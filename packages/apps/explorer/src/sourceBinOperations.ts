import {getFileName,getParentDirectory,normalizeFileUri,type FileEntry} from "@windows-os/filesystem";

/** Only direct entries of the configured Bin may be restored or erased.
 * Never turn a selected path outside the hoisted Bin into removeTree. */
export function sourceBinSelectedPaths(paths:readonly string[],trashPath:string):string[]{
  const root=normalizeFileUri(trashPath);
  return [...new Set(paths.map(normalizeFileUri))].filter(path=>
    path!==root&&getParentDirectory(path)===root);
}

/** Reject mixed or nested selections instead of silently deleting a subset. */
export function sourceBinCanDelete(paths:readonly string[],trashPath:string|null|undefined):boolean{
  return Boolean(trashPath&&paths.length&&sourceBinSelectedPaths(paths,trashPath).length===new Set(paths).size);
}

export function sourceBinCanRestore(entries:readonly Pick<FileEntry,"originalPath">[]):boolean{
  return entries.length>0&&entries.every(entry=>Boolean(entry.originalPath));
}

/** Frozen shared~bsod~games~main.js eachInBin: try all items, then
 * surface the first failure. Each operation retains its VFS atomicity. */
export async function sourceEachInBin(paths:readonly string[],operation:(path:string)=>Promise<unknown>):Promise<void>{
  const failures:unknown[]=[];
  for(const path of paths){
    try{await operation(path);}
    catch(cause){failures.push(cause);}
  }
  if(failures.length)throw failures[0];
}

/** Guest VFS uses unique collision-suffixed storage names in the Bin.
 * Present the original basename without changing the item's URI or metadata.
 * Nested members have no restore metadata and retain their actual names. */
export function sourceBinDisplayEntry(entry:FileEntry):FileEntry{
  if(!entry.originalPath)return entry;
  return {...entry,name:getFileName(entry.originalPath)||entry.name};
}
