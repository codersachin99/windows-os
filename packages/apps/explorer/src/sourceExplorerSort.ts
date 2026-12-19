import type { FileEntry } from "@windows-os/filesystem";

export type SourceExplorerSortKey="name"|"size"|"type"|"date";
export interface SourceExplorerSort {
  key:SourceExplorerSortKey;
  ascending:boolean;
}
export const SOURCE_EXPLORER_SORT_OPTIONS=[
  {key:"name",label:"Name"},
  {key:"size",label:"Size"},
  {key:"type",label:"Item type"},
  {key:"date",label:"Date modified"}
] as const;

/** Frozen main.js ExplorerMenu.sortExplorer: choosing the current key
 * flips direction; choosing another key resets to ascending. */
export function sourceExplorerSortBy(sort:SourceExplorerSort,key:SourceExplorerSortKey):SourceExplorerSort{
  return {key,ascending:sort.key===key?!sort.ascending:true};
}

/** Frozen applyExplorerSort compares lowercased names/raw types or numeric
 * sizes/mtime. Equal values preserve input order; no folders-first rule.
 * Never mutate the VFS listing or its entries. */
export function sourceSortExplorerEntries<T extends Pick<FileEntry,"name"|"type"|"size"|"mtime">>(
  entries:readonly T[],sort:SourceExplorerSort
):T[]{
  const value=(entry:T):string|number=>{
    switch(sort.key){
      case "name":return entry.name.toLowerCase();
      case "type":return entry.type.toLowerCase();
      case "size":return entry.size||0;
      case "date":return entry.mtime||0;
    }
  };
  return [...entries].sort((a,b)=>{
    const x=value(a),y=value(b);
    return x<y?(sort.ascending?-1:1):x>y?(sort.ascending?1:-1):0;
  });
}
