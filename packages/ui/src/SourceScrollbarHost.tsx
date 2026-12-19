import {useLayoutEffect,useRef,useState,type ReactNode,type RefObject} from "react";
import {SourceScrollbar} from "./SourceScrollbar";
import {sourceScrollbarMetrics,sourceScrollbarPhysicalOffset,sourceScrollbarNativeOffset,sourceScrollbarCommandOffset,type SourceScrollbarMetrics,type SourceScrollbarCommand} from "./sourceScrollbarModel";
import "./SourceScrollbarHost.css";

type Axis="horizontal"|"vertical";
interface Snapshot{horizontal:SourceScrollbarMetrics;vertical:SourceScrollbarMetrics;showHorizontal:boolean;showVertical:boolean;}
const empty=sourceScrollbarMetrics(0,0,0);
const initial:Snapshot={horizontal:empty,vertical:empty,showHorizontal:false,showVertical:false};
function read(el:HTMLElement,axis:Axis){
  const horizontal=axis==="horizontal";
  const client=horizontal?el.clientWidth:el.clientHeight;
  const extent=horizontal?el.scrollWidth:el.scrollHeight;
  const rtl=horizontal&&getComputedStyle(el).direction==="rtl";
  const range=Math.max(0,extent-client);
  const native=horizontal?el.scrollLeft:el.scrollTop;
  return {client,rtl,metrics:sourceScrollbarMetrics(client,extent,sourceScrollbarPhysicalOffset(native,range,rtl))};
}
const equal=(a:SourceScrollbarMetrics,b:SourceScrollbarMetrics)=>
  a.range===b.range&&a.offset===b.offset&&a.thumbPercent===b.thumbPercent&&a.startPercent===b.startPercent;

/** Source 6fba observer/scroll wrapper. Keep the real scroll pane intact:
 * bars occupy adjacent grid cells rather than overlaying file hit targets.
 * Native scroll fallback is retained when observers are unavailable.
 */
export function SourceScrollbarHost({enabled,pane,controlsId,children}:{
  enabled:boolean;pane:RefObject<HTMLElement|null>;controlsId:string;children:ReactNode;
}){
  const root=useRef<HTMLDivElement>(null);
  const custom=enabled&&typeof ResizeObserver!=="undefined"&&typeof MutationObserver!=="undefined";
  const [snapshot,setSnapshot]=useState<Snapshot>(initial);
  useLayoutEffect(()=>{
    const el=pane.current,wrapper=root.current;
    if(!custom||!el||!wrapper){setSnapshot(initial);return;}
    let frame=0;
    let disposed=false;
    const readBoth=()=>({horizontal:read(el,"horizontal").metrics,vertical:read(el,"vertical").metrics});
    const publish=(next:Snapshot)=>setSnapshot(previous=>
      previous.showHorizontal===next.showHorizontal&&previous.showVertical===next.showVertical&&
      equal(previous.horizontal,next.horizontal)&&equal(previous.vertical,next.vertical)?previous:next);
    const measure=()=>{
      if(disposed)return;
      // Resolve overflow against a stable reservation, not the previous
      // render's pane. Reflow can change either axis when a bar is mounted.
      // Probe all four possible track layouts synchronously, starting with
      // no reservation. Choose the smallest self-consistent layout.
      const left=el.scrollLeft,top=el.scrollTop;
      const thickness=matchMedia("(pointer:coarse)").matches&&
        !document.documentElement.classList.contains("has-touchpad")?"22px":"18px";
      const probe=(showHorizontal:boolean,showVertical:boolean):Snapshot=>{
        wrapper.style.setProperty("--source-probe-column",showVertical?thickness:"0px");
        wrapper.style.setProperty("--source-probe-row",showHorizontal?thickness:"0px");
        el.scrollLeft=left;el.scrollTop=top;
        return {...readBoth(),showHorizontal,showVertical};
      };
      let next:Snapshot;
      wrapper.classList.add("is-overflow-probe");
      try{
        const natural=probe(false,false);
        const fits=(value:Snapshot)=>
          (value.horizontal.range>0)===value.showHorizontal&&
          (value.vertical.range>0)===value.showVertical;
        if(fits(natural))next=natural;
        else{
          const horizontal=probe(true,false);
          if(fits(horizontal))next=horizontal;
          else{
            const vertical=probe(false,true);
            // Both reserved is also the conservative fallback when an
            // unusual wrapping layout has no exact fixed point.
            next=fits(vertical)?vertical:probe(true,true);
          }
        }
      }finally{
        wrapper.classList.remove("is-overflow-probe");
        wrapper.style.removeProperty("--source-probe-column");
        wrapper.style.removeProperty("--source-probe-row");
        el.scrollLeft=left;el.scrollTop=top;
      }
      publish(next);
    };
    const schedule=()=>{
      if(frame||disposed)return;
      frame=requestAnimationFrame(()=>{frame=0;measure();});
    };
    // Native scroll events (including those queued by a probe) may update
    // offsets, never track visibility. Layout observers own reservation.
    const updateOffsets=()=>{
      if(disposed)return;
      const next=readBoth();
      setSnapshot(previous=>{
        if(previous.horizontal.range!==next.horizontal.range||
           previous.vertical.range!==next.vertical.range)return previous;
        return equal(previous.horizontal,next.horizontal)&&equal(previous.vertical,next.vertical)
          ?previous:{...previous,...next};
      });
    };
    const resize=new ResizeObserver(schedule);
    resize.observe(el);resize.observe(wrapper);
    const observed=new Set<Element>();
    const observeChildren=()=>{
      for(const child of observed)if(child.parentElement!==el){resize.unobserve(child);observed.delete(child);}
      for(const child of Array.from(el.children)){
        if(child.classList.contains("computer__pane-band")||observed.has(child))continue;
        resize.observe(child);observed.add(child);
      }
    };
    observeChildren();
    const mutation=new MutationObserver(()=>{observeChildren();schedule();});
    mutation.observe(el,{childList:true,subtree:true,attributes:true,attributeFilter:["class","dir","style"]});
    const direction=new MutationObserver(schedule);
    direction.observe(document.documentElement,{attributes:true,attributeFilter:["dir","class"]});
    // Offset-only updates must not perform a layout probe: restoring a
    // clamped offset during a probe can itself enqueue a scroll event.
    const scroll=updateOffsets;
    el.addEventListener("scroll",scroll,{passive:true});
    const wheel=(event:WheelEvent)=>{
      if(!(event.target instanceof Element)||!event.target.closest(".source-vista-scrollbar"))return;
      event.preventDefault();
      el.scrollTop+=event.deltaY;
      el.scrollLeft+=event.deltaX;
      updateOffsets();
    };
    wrapper.addEventListener("wheel",wheel,{passive:false});
    measure();
    return ()=>{
      disposed=true;cancelAnimationFrame(frame);resize.disconnect();mutation.disconnect();direction.disconnect();
      el.removeEventListener("scroll",scroll);wrapper.removeEventListener("wheel",wheel);
    };
  },[custom,pane]);
  const write=(axis:Axis,offset:number)=>{
    const el=pane.current;if(!el)return;
    const {rtl,metrics}=read(el,axis);
    const native=sourceScrollbarNativeOffset(offset,metrics.range,rtl);
    if(axis==="horizontal")el.scrollLeft=native;else el.scrollTop=native;
  };
  const command=(axis:Axis,value:SourceScrollbarCommand)=>{
    const el=pane.current;if(!el)return;
    const {client,metrics}=read(el,axis);
    write(axis,sourceScrollbarCommandOffset(value,metrics,client));
  };
  const horizontal=custom&&snapshot.showHorizontal;
  const vertical=custom&&snapshot.showVertical;
  const bar=(axis:Axis)=><SourceScrollbar orientation={axis} metrics={snapshot[axis]} controlsId={controlsId}
    onOffset={offset=>write(axis,offset)} onCommand={value=>command(axis,value)}/>;
  return <div ref={root} className={"source-scrollbar-host"+(custom?" is-custom":"")}
    data-source-scrollbar-host={custom?"":undefined}>
    {children}
    {vertical&&bar("vertical")}
    {horizontal&&bar("horizontal")}
    {horizontal&&vertical&&<div aria-hidden="true" className="source-scrollbar-corner"/>}
  </div>;
}
