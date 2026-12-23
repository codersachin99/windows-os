/** Frozen 03f3 band mixin and 22c9 rectangle intersection. */
export const SOURCE_BAND_THRESHOLD=4;
export const SOURCE_BAND_EDGE=24;
export const SOURCE_BAND_SCROLL=12;
export interface BandPoint{x:number;y:number}
export interface BandRect{left:number;top:number;right:number;bottom:number}
export function sourceBandPoint(client:BandPoint,origin:BandPoint,scroll:BandPoint,limit:BandPoint):BandPoint{
  return {x:Math.max(0,Math.min(limit.x,client.x-origin.x+scroll.x)),
    y:Math.max(0,Math.min(limit.y,client.y-origin.y+scroll.y))};
}
export function sourceBandRect(a:BandPoint,b:BandPoint):BandRect{
  return {left:Math.min(a.x,b.x),top:Math.min(a.y,b.y),right:Math.max(a.x,b.x),bottom:Math.max(a.y,b.y)};
}
export function sourceBandHits(base:readonly string[],rect:BandRect,items:readonly {uri:string;rect:BandRect}[]):string[]{
  return [...base,...items.filter(({uri,rect:r})=>!base.includes(uri)&&
    rect.left<r.right&&rect.right>r.left&&rect.top<r.bottom&&rect.bottom>r.top).map(item=>item.uri)];
}
export function sourceBandEdgeScroll(point:BandPoint,rect:BandRect):BandPoint{
  return {x:point.x<rect.left+SOURCE_BAND_EDGE?-SOURCE_BAND_SCROLL:point.x>rect.right-SOURCE_BAND_EDGE?SOURCE_BAND_SCROLL:0,
    y:point.y<rect.top+SOURCE_BAND_EDGE?-SOURCE_BAND_SCROLL:point.y>rect.bottom-SOURCE_BAND_EDGE?SOURCE_BAND_SCROLL:0};
}

/** Chromium/Firefox RTL overflow has a negative scrollLeft and an
 * absolute left origin at the unscrolled viewport's physical left.
 * Normalize hit-testing to the physical content extent, then translate
 * the drawn rectangle back into that positioning origin. */
export function sourceBandHorizontalMetrics(scrollLeft:number,clientWidth:number,scrollWidth:number,rtl:boolean){
  const overflow=rtl?Math.max(0,scrollWidth-clientWidth):0;
  return {scrollX:scrollLeft+overflow,overlayOffsetX:overflow===0?0:-overflow};
}
