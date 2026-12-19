/** Source scrollbar-container / scrollbar, frozen webpack 6fba in
 * shared~bin~bsod~camera~chess~cmd~computer~cpanel~games~mahjong~mouse~notepad~paint~personalize~playe~2fca6577.js.
 * Use physical start-to-end coordinates internally, including RTL overflow.
 */
export const SOURCE_SCROLLBAR_THICKNESS=18;
export const SOURCE_SCROLLBAR_TOUCH_THICKNESS=22;
export const SOURCE_SCROLLBAR_ARROW_LENGTH=20;
export const SOURCE_SCROLLBAR_MIN_THUMB_PERCENT=10;
export const SOURCE_SCROLLBAR_STEP=20;
export const SOURCE_SCROLLBAR_REPEAT_MS=100;
export const SOURCE_SCROLLBAR_TRACK_FLASH_MS=200;

const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));
export interface SourceScrollbarMetrics{
  range:number;
  offset:number;
  thumbPercent:number;
  startPercent:number;
}
export function sourceScrollbarMetrics(client:number,extent:number,physicalOffset:number):SourceScrollbarMetrics{
  const range=Math.max(0,extent-client);
  const offset=clamp(physicalOffset,0,range);
  const thumbPercent=extent>0?clamp(100*client/extent,SOURCE_SCROLLBAR_MIN_THUMB_PERCENT,100):100;
  return {range,offset,thumbPercent,startPercent:range?offset/range*(100-thumbPercent):0};
}
/** Browser RTL scrollLeft is zero at the right edge and negative at the
 * left edge. Convert to/from physical left-to-right positions for the UI. */
export function sourceScrollbarPhysicalOffset(nativeOffset:number,range:number,rtl=false):number{
  return clamp(nativeOffset+(rtl?range:0),0,range);
}
export function sourceScrollbarNativeOffset(physicalOffset:number,range:number,rtl=false):number{
  return clamp(physicalOffset,0,range)-(rtl?range:0);
}
/** Source handleTrackClick centers the thumb at the pointer, not page-step. */
export function sourceScrollbarTrackOffset(pointer:number,trackLength:number,metrics:SourceScrollbarMetrics):number{
  const thumb=trackLength*metrics.thumbPercent/100;
  const travel=trackLength-thumb;
  return travel>0?clamp((pointer-thumb/2)/travel,0,1)*metrics.range:0;
}
export function sourceScrollbarDragOffset(start:number,delta:number,trackLength:number,metrics:SourceScrollbarMetrics):number{
  const travel=trackLength*(1-metrics.thumbPercent/100);
  return travel>0?clamp(start+delta/travel*metrics.range,0,metrics.range):0;
}
export type SourceScrollbarCommand="backward"|"forward"|"start"|"end"|"pageBackward"|"pageForward";
export function sourceScrollbarCommandOffset(command:SourceScrollbarCommand,metrics:SourceScrollbarMetrics,client:number):number{
  switch(command){
    case "start":return 0;
    case "end":return metrics.range;
    case "backward":return clamp(metrics.offset-SOURCE_SCROLLBAR_STEP,0,metrics.range);
    case "forward":return clamp(metrics.offset+SOURCE_SCROLLBAR_STEP,0,metrics.range);
    case "pageBackward":return clamp(metrics.offset-client,0,metrics.range);
    case "pageForward":return clamp(metrics.offset+client,0,metrics.range);
  }
}
