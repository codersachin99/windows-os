import {useEffect,useRef,useState,type PointerEvent as ReactPointerEvent} from "react";
import {SOURCE_BAND_THRESHOLD,sourceBandPoint,sourceBandRect,sourceBandHits,sourceBandEdgeScroll,sourceBandHorizontalMetrics,type BandPoint,type BandRect} from "./sourceExplorerBand";

interface Gesture{
  pointerId:number;start:BandPoint;client:BandPoint;limit:BandPoint;
  base:string[];moved:boolean;
}
/** Source 03f3 window-level pointer listeners, edge scrolling and
 * content-coordinate rectangle. Keep native item drag independent. */
export function useSourceExplorerBand(enabled:boolean,path:string,selected:readonly string[],select:(paths:string[])=>void){
  const [rect,setRect]=useState<BandRect|null>(null);
  const cleanup=useRef<(()=>void)|null>(null);
  const dragged=useRef(false);
  useEffect(()=>()=>{cleanup.current?.();dragged.current=false;},[enabled,path]);
  const startBand=(event:ReactPointerEvent<HTMLElement>)=>{
    dragged.current=false;
    if(!enabled||event.button!==0||!event.isPrimary||cleanup.current)return;
    const area=event.currentTarget,target=event.target;
    if(!(target instanceof Element)||target.closest(".explorer-item,button,input,select,textarea,[role=menu]"))return;
    const bounds=area.getBoundingClientRect();
    if(event.clientX<bounds.left+area.clientLeft||
      event.clientX>=bounds.left+area.clientLeft+area.clientWidth||
      event.clientY<bounds.top+area.clientTop||
      event.clientY>=bounds.top+area.clientTop+area.clientHeight)return;
    const limit={x:area.scrollWidth,y:area.scrollHeight};
    const rtl=getComputedStyle(area).direction==="rtl";
    const horizontal=()=>sourceBandHorizontalMetrics(area.scrollLeft,area.clientWidth,limit.x,rtl);
    const toPoint=(x:number,y:number)=>{
      const b=area.getBoundingClientRect();
      return sourceBandPoint({x,y},{x:b.left+area.clientLeft,y:b.top+area.clientTop},
        {x:horizontal().scrollX,y:area.scrollTop},limit);
    };
    const g:Gesture={pointerId:event.pointerId,start:toPoint(event.clientX,event.clientY),
      client:{x:event.clientX,y:event.clientY},limit,
      base:event.ctrlKey||event.metaKey?[...selected]:[],moved:false};
    let frame=0;
    const update=()=>{
      const end=toPoint(g.client.x,g.client.y);
      if(!g.moved&&Math.hypot(end.x-g.start.x,end.y-g.start.y)<SOURCE_BAND_THRESHOLD)return;
      g.moved=true;
      const band=sourceBandRect(g.start,end);
      const items=Array.from(area.querySelectorAll<HTMLElement>(".explorer-item[data-key]:not([disabled])"))
        .filter(el=>el.getClientRects().length>0).map(el=>{
          const r=el.getBoundingClientRect();
          return {uri:el.dataset.key!,rect:sourceBandRect(toPoint(r.left,r.top),toPoint(r.right,r.bottom))};
        });
      const {overlayOffsetX}=horizontal();
      setRect({...band,left:band.left+overlayOffsetX,right:band.right+overlayOffsetX});
      select(sourceBandHits(g.base,band,items));
    };
    const move=(e:PointerEvent)=>{
      if(e.pointerId!==g.pointerId)return;
      g.client={x:e.clientX,y:e.clientY};
      update();
    };
    const scroll=()=>{
      if(g.moved){
        const delta=sourceBandEdgeScroll(g.client,area.getBoundingClientRect());
        if(delta.x||delta.y)area.scrollBy(delta.x,delta.y);
      }
      frame=requestAnimationFrame(scroll);
    };
    const stop=()=>{
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove",move);
      window.removeEventListener("pointerup",finish);
      window.removeEventListener("pointercancel",finish);
      area.removeEventListener("scroll",update);
      dragged.current=g.moved;
      cleanup.current=null;
      setRect(null);
    };
    const finish=(e:PointerEvent)=>{if(e.pointerId===g.pointerId)stop();};
    cleanup.current=stop;
    window.addEventListener("pointermove",move);
    window.addEventListener("pointerup",finish);
    window.addEventListener("pointercancel",finish);
    area.addEventListener("scroll",update);
    frame=requestAnimationFrame(scroll);
  };
  const consumeDrag=()=>{const result=dragged.current;dragged.current=false;return result;};
  return {rect,startBand,consumeDrag};
}
