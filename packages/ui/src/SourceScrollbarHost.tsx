import {useLayoutEffect,useRef,useState,type ReactNode,type RefObject} from "react";
import {SourceScrollbar} from "./SourceScrollbar";
import {sourceScrollbarMetrics,sourceScrollbarPhysicalOffset,sourceScrollbarNativeOffset,sourceScrollbarCommandOffset,type SourceScrollbarMetrics,type SourceScrollbarCommand} from "./sourceScrollbarModel";
import "./SourceScrollbarHost.css";

type Axis="horizontal"|"vertical";
interface Snapshot{horizontal:SourceScrollbarMetrics;vertical:SourceScrollbarMetrics;}
const empty=sourceScrollbarMetrics(0,0,0);
const initial:Snapshot={horizontal:empty,vertical:empty};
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
    const measure=(probeOverflow=true)=>{
      if(disposed)return;
      let next={horizontal:read(el,"horizontal").metrics,vertical:read(el,"vertical").metrics};
      // Both auto tracks can sustain one another after content shrinks.
      // Only probe when the current extents could fit in the unreserved pane.
      // Restore the original layout and native offsets before React commits
      // visibility, so a failed probe cannot move the user's scroll position.
      const verticalBar=wrapper.querySelector<HTMLElement>(':scope > [data-test-scrollbar="vertical"]');
      const horizontalBar=wrapper.querySelector<HTMLElement>(':scope > [data-test-scrollbar="horizontal"]');
      if(probeOverflow&&next.horizontal.range>0&&next.vertical.range>0&&verticalBar&&horizontalBar&&
        next.horizontal.range<=verticalBar.offsetWidth&&next.vertical.range<=horizontalBar.offsetHeight){
        const left=el.scrollLeft,top=el.scrollTop;
        wrapper.classList.add("is-overflow-probe");
        try{
          const probe={horizontal:read(el,"horizontal").metrics,vertical:read(el,"vertical").metrics};
          if(!probe.horizontal.range&&!probe.vertical.range)next=probe;
        }finally{
          wrapper.classList.remove("is-overflow-probe");
          el.scrollLeft=left;el.scrollTop=top;
        }
      }
      setSnapshot(previous=>equal(previous.horizontal,next.horizontal)&&equal(previous.vertical,next.vertical)?previous:next);
    };
    const schedule=()=>{
      if(frame||disposed)return;
      frame=requestAnimationFrame(()=>{frame=0;measure();});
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
    const scroll=()=>measure(false);
    el.addEventListener("scroll",scroll,{passive:true});
    const wheel=(event:WheelEvent)=>{
      if(!(event.target instanceof Element)||!event.target.closest(".source-vista-scrollbar"))return;
      event.preventDefault();
      el.scrollTop+=event.deltaY;
      el.scrollLeft+=event.deltaX;
      measure(false);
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
  const horizontal=custom&&snapshot.horizontal.range>0;
  const vertical=custom&&snapshot.vertical.range>0;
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
