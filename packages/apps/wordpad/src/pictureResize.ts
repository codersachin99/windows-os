/** Frozen wordpad.js sh.calculateNewDimensions/applyAspectRatio/
 * applyConstraints (17130–17212). WordPad always preserves aspect ratio.
 * The adapter additionally caps persisted display dimensions at 4096px. */
export const SOURCE_WORDPAD_RESIZE_DIRECTIONS=[
  "top","bottom","left","right","top-left","top-right","bottom-left","bottom-right"
] as const;
export type WordpadResizeDirection=typeof SOURCE_WORDPAD_RESIZE_DIRECTIONS[number];
export interface WordpadDisplaySize{width:number;height:number}
export const SOURCE_WORDPAD_RESIZE_MIN=40;
export const WORDPAD_RESIZE_MAX=4096;

/** Deltas are in editor-local CSS pixels, not viewport pixels.
 * Return null for invalid inputs. Keep the starting rendered aspect ratio,
 * drive corners from horizontal movement (as in source), and prioritize the
 * storage ceiling if a very thin image cannot satisfy both minimum sides. */
export function sourceWordpadResize(
  start:WordpadDisplaySize,direction:WordpadResizeDirection,dx:number,dy:number
):WordpadDisplaySize|null{
  const {width,height}=start;
  if(![width,height,dx,dy].every(Number.isFinite)||width<=0||height<=0||
    width>WORDPAD_RESIZE_MAX||height>WORDPAD_RESIZE_MAX||
    !SOURCE_WORDPAD_RESIZE_DIRECTIONS.includes(direction))return null;
  const ratio=width/height;
  let w=width,h=height;
  if(direction==="top"||direction==="bottom"){
    h+=direction==="bottom"?dy:-dy;
    w=h*ratio;
  }else{
    w+=direction.includes("right")?dx:-dx;
    h=w/ratio;
  }
  if(w<SOURCE_WORDPAD_RESIZE_MIN){w=SOURCE_WORDPAD_RESIZE_MIN;h=w/ratio;}
  if(h<SOURCE_WORDPAD_RESIZE_MIN){h=SOURCE_WORDPAD_RESIZE_MIN;w=h*ratio;}
  if(w>WORDPAD_RESIZE_MAX){w=WORDPAD_RESIZE_MAX;h=w/ratio;}
  if(h>WORDPAD_RESIZE_MAX){h=WORDPAD_RESIZE_MAX;w=h*ratio;}
  return {width:Math.max(1,Math.min(WORDPAD_RESIZE_MAX,Math.round(w))),
    height:Math.max(1,Math.min(WORDPAD_RESIZE_MAX,Math.round(h)))};
}
