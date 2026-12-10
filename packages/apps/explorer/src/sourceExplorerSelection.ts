/** Frozen shared~bsod~games~main.js module 22c9, export d.
 * Inclusive range selection preserves the anchor. Toggle+range
 * retains entries outside the range, without duplicating entries.
 */
export interface SourceExplorerSelection {
  selection:readonly string[];
  anchor:string|null;
}
export function sourceExplorerPick({selection,anchor,order,path,toggle=false,range=false}:
  SourceExplorerSelection&{order:readonly string[];path:string;toggle?:boolean;range?:boolean}
):{selection:string[];anchor:string}{
  const start=anchor===null?-1:order.indexOf(anchor);
  const end=order.indexOf(path);
  if(range&&anchor!==null&&start>=0&&end>=0){
    const span=order.slice(Math.min(start,end),Math.max(start,end)+1);
    return {selection:[...(toggle?selection.filter(uri=>!span.includes(uri)):[]),...span],anchor};
  }
  if(toggle)return {
    selection:selection.includes(path)?selection.filter(uri=>uri!==path):[...selection,path],
    anchor:path
  };
  return {selection:[path],anchor:path};
}

/** Frozen computer.js showCheckboxes: opt-in, touch, multi-select,
 * and at least one selected item. Final source config opts out. */
export function sourceExplorerShowCheckboxes(
  enabled:boolean,isTouch:boolean,canMultiSelect:boolean,selectionCount:number
):boolean{
  return enabled&&isTouch&&canMultiSelect&&selectionCount>0;
}
