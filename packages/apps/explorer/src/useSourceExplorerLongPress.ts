import {useEffect,type RefObject} from "react";

/** Frozen plugin-longpress.js module 74d3 and app.js module 210b.
 * Scope the original touch context gesture to the migrated Vista pane;
 * ordinary native mouse context menus and editable fields stay untouched.
 */
export const SOURCE_EXPLORER_HOLD_MS=600;
export const SOURCE_EXPLORER_HOLD_TOLERANCE=10;
export const SOURCE_EXPLORER_HOLD_CLICK_MS=500;
interface Hold{
  id:number;target:Element;x:number;y:number;
  timer:ReturnType<typeof setTimeout>;held:boolean;nativeBlocked:boolean;lost:boolean;
}
export function useSourceExplorerLongPress(
  pane:RefObject<HTMLElement|null>,enabled:boolean,path:string
){
  useEffect(()=>{
    if(!enabled)return;
    let gesture:Hold|null=null;
    let suppressUntil=-Infinity;
    let lastPointerType="";
    const inPane=(target:EventTarget|null):target is Element=>
      target instanceof Element&&Boolean(pane.current?.contains(target));
    const editable=(target:Element)=>Boolean(target.closest("input,textarea,[contenteditable='true']"));
    const clear=()=>{
      if(gesture)clearTimeout(gesture.timer);
      gesture=null;
    };
    const open=(now:number)=>{
      const held=gesture;
      if(!held)return;
      clear();
      if(!inPane(held.target))return;
      suppressUntil=now+SOURCE_EXPLORER_HOLD_CLICK_MS;
      held.target.dispatchEvent(new MouseEvent("contextmenu",{
        bubbles:true,cancelable:true,clientX:held.x,clientY:held.y,view:window
      }));
    };
    const down=(event:PointerEvent)=>{
      clear();
      suppressUntil=-Infinity;
      lastPointerType=event.pointerType;
      if(event.pointerType!=="touch"||!event.isPrimary||!inPane(event.target)||editable(event.target))return;
      const area=pane.current!;
      const box=area.getBoundingClientRect();
      if(event.clientX<box.left+area.clientLeft||event.clientX>=box.left+area.clientLeft+area.clientWidth||
        event.clientY<box.top+area.clientTop||event.clientY>=box.top+area.clientTop+area.clientHeight)return;
      const target=event.target;
      const hold:Hold={id:event.pointerId,target,x:event.clientX,y:event.clientY,
        held:false,nativeBlocked:false,lost:false,timer:setTimeout(()=>{
          if(gesture!==hold)return;
          hold.held=true;
          target.dispatchEvent(new CustomEvent("longpress",{bubbles:true,detail:{clientX:hold.x,clientY:hold.y}}));
          if(gesture===hold&&hold.lost)open(performance.now());
        },SOURCE_EXPLORER_HOLD_MS)};
      gesture=hold;
    };
    const move=(event:PointerEvent)=>{
      if(gesture?.id===event.pointerId&&(
        Math.abs(event.clientX-gesture.x)>SOURCE_EXPLORER_HOLD_TOLERANCE||
        Math.abs(event.clientY-gesture.y)>SOURCE_EXPLORER_HOLD_TOLERANCE))clear();
    };
    const up=(event:PointerEvent)=>{
      if(gesture?.id!==event.pointerId)return;
      if(gesture.held)open(event.timeStamp);else clear();
    };
    const cancel=(event:PointerEvent)=>{
      if(gesture?.id!==event.pointerId)return;
      if(!gesture.nativeBlocked){clear();return;}
      gesture.lost=true;
      if(gesture.held)open(event.timeStamp);
    };
    const nativeMenu=(event:MouseEvent)=>{
      const pointerType=(event as PointerEvent).pointerType||lastPointerType;
      if(!event.isTrusted||pointerType!=="touch"||!inPane(event.target)||editable(event.target))return;
      // Frozen 74d3 blocks trusted touch context menus even after a
      // movement cancellation. Otherwise a late native menu can bypass
      // the 10px tolerance. Scope that rule to this pane only.
      event.preventDefault();
      event.stopImmediatePropagation();
      if(gesture)gesture.nativeBlocked=true;
    };
    const click=(event:MouseEvent)=>{
      if(event.timeStamp>suppressUntil||!inPane(event.target))return;
      suppressUntil=-Infinity;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    window.addEventListener("pointerdown",down,true);
    window.addEventListener("pointermove",move,true);
    window.addEventListener("pointerup",up,true);
    window.addEventListener("pointercancel",cancel,true);
    window.addEventListener("contextmenu",nativeMenu,true);
    window.addEventListener("click",click,true);
    return ()=>{
      clear();
      window.removeEventListener("pointerdown",down,true);
      window.removeEventListener("pointermove",move,true);
      window.removeEventListener("pointerup",up,true);
      window.removeEventListener("pointercancel",cancel,true);
      window.removeEventListener("contextmenu",nativeMenu,true);
      window.removeEventListener("click",click,true);
    };
  },[pane,enabled,path]);
}
