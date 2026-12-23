/** Glass-backed window frames establish a fixed containing block.
 * Translate screen placement into actual popup CSS coordinates and keep
 * toolbar menus inside the visible frame, with optional scrolling.
 */
type Rect = Pick<DOMRect,"left"|"top"|"right"|"bottom"|"width"|"height">;
type Position = {left:number;top:number};
type Alignment = "start"|"end";
type Input = {
  anchor:Rect; popup:Rect; frame:Rect; viewport:{width:number;height:number};
  offset:Position; scale:{x:number;y:number}; rtl:boolean; align:Alignment;
};
export function sourceVistaToolbarPosition({anchor,popup,frame,viewport,offset,scale,rtl,align}:Input):Position{
  const minX=Math.max(0,frame.left)+4;
  const minY=Math.max(0,frame.top)+4;
  const maxX=Math.min(viewport.width,frame.right)-4-popup.width;
  const maxY=Math.min(viewport.height,frame.bottom)-4-popup.height;
  const alignRight=(align==="end")!==rtl;
  const x=Math.max(minX,Math.min(alignRight?anchor.right-popup.width:anchor.left,maxX));
  const y=Math.max(minY,Math.min(anchor.bottom+2,maxY));
  return {left:offset.left+(x-popup.left)/scale.x,top:offset.top+(y-popup.top)/scale.y};
}

/** Detect the actual glass containing block, including Base and Aero.
 * Preserve the existing Vista/Aero Noir frame policy when glass is off. */
export function sourceToolbarClippingFrame(anchor:HTMLElement):Element|null{
  const frame=anchor.closest(".windows-window");
  if(!frame)return null;
  const glass=getComputedStyle(frame).backdropFilter;
  return (glass&&glass!=="none")||anchor.closest('.is-source-vista,[data-theme="aeroNoir"]')?frame:null;
}

export function measureVistaToolbarPosition(
  popup:HTMLElement,anchor:HTMLElement,frame:Element|null,
  align:Alignment,scrollable=false
):Position{
  const viewport={width:window.innerWidth,height:window.innerHeight};
  const bounds=frame?.getBoundingClientRect()??{
    left:0,top:0,right:viewport.width,bottom:viewport.height,
    width:viewport.width,height:viewport.height
  };
  if(scrollable){
    const initial=popup.getBoundingClientRect();
    const sy=initial.height/(popup.offsetHeight||1)||1;
    const height=Math.min(viewport.height,bounds.bottom)-Math.max(0,bounds.top)-8;
    popup.style.maxHeight=Math.max(1,Math.floor(height/sy))+"px";
  }
  const box=popup.getBoundingClientRect();
  return sourceVistaToolbarPosition({
    anchor:anchor.getBoundingClientRect(),popup:box,frame:bounds,viewport,
    offset:{left:parseFloat(popup.style.left)||0,top:parseFloat(popup.style.top)||0},
    scale:{x:box.width/(popup.offsetWidth||1)||1,y:box.height/(popup.offsetHeight||1)||1},
    rtl:getComputedStyle(anchor).direction==="rtl",align
  });
}
