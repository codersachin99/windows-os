import {useEffect,useRef,useState,type CSSProperties,type PointerEvent as ReactPointerEvent} from "react";
import {
  sourceScrollbarDragOffset,sourceScrollbarTrackOffset,
  SOURCE_SCROLLBAR_REPEAT_MS,SOURCE_SCROLLBAR_TRACK_FLASH_MS,
  type SourceScrollbarCommand,type SourceScrollbarMetrics
} from "./sourceScrollbarModel";
import "./SourceScrollbar.css";

export interface SourceScrollbarProps{
  orientation:"vertical"|"horizontal";
  metrics:SourceScrollbarMetrics;
  controlsId:string;
  onOffset:(offset:number)=>void;
  onCommand:(command:SourceScrollbarCommand)=>void;
}
interface Drag{
  pointerId:number;
  start:number;
  origin:number;
  trackLength:number;
  metrics:SourceScrollbarMetrics;
}
/** Controlled scrollbar for the frozen 6fba layout and Vista paint.
 * The host owns the actual DOM scroll position and overflow observation.
 * Physical horizontal coordinates intentionally stay left-to-right in RTL.
 */
export function SourceScrollbar({orientation,metrics,controlsId,onOffset,onCommand}:SourceScrollbarProps){
  const horizontal=orientation==="horizontal";
  const track=useRef<HTMLDivElement>(null);
  const drag=useRef<Drag|null>(null);
  const repeat=useRef<ReturnType<typeof setInterval>|null>(null);
  const flash=useRef<ReturnType<typeof setTimeout>|null>(null);
  const command=useRef(onCommand);
  command.current=onCommand;
  const [dragging,setDragging]=useState(false);
  const [pressed,setPressed]=useState<"backward"|"forward"|null>(null);
  const [trackFlash,setTrackFlash]=useState<"backward"|"forward"|null>(null);
  const stopRepeat=()=>{
    if(repeat.current!==null)clearInterval(repeat.current);
    repeat.current=null;
    setPressed(null);
  };
  useEffect(()=>()=>{if(repeat.current!==null)clearInterval(repeat.current);
    if(flash.current!==null)clearTimeout(flash.current);},[]);
  useEffect(()=>{
    if(metrics.range>0)return;
    stopRepeat();
    drag.current=null;
    setDragging(false);
  },[metrics.range]);
  const startRepeat=(event:ReactPointerEvent<HTMLButtonElement>,direction:"backward"|"forward")=>{
    if(event.button!==0||!event.isPrimary||!metrics.range)return;
    event.preventDefault();
    stopRepeat();
    event.currentTarget.setPointerCapture(event.pointerId);
    setPressed(direction);
    command.current(direction);
    repeat.current=setInterval(()=>command.current(direction),SOURCE_SCROLLBAR_REPEAT_MS);
  };
  const axis=(event:ReactPointerEvent<HTMLElement>)=>horizontal?event.clientX:event.clientY;
  const length=()=>horizontal?(track.current?.clientWidth??0):(track.current?.clientHeight??0);
  // Convert viewport pixels to CSS pixels when the desktop is scaled.
  const scale=()=>{
    const box=track.current?.getBoundingClientRect();
    return (box&&length()>0?(horizontal?box.width:box.height)/length():1)||1;
  };
  const trackPress=(event:ReactPointerEvent<HTMLDivElement>)=>{
    if(event.target!==event.currentTarget||event.button!==0||!event.isPrimary||!metrics.range)return;
    event.preventDefault();
    const box=event.currentTarget.getBoundingClientRect();
    const point=(axis(event)-(horizontal?box.left:box.top))/scale();
    const offset=sourceScrollbarTrackOffset(point,length(),metrics);
    setTrackFlash(offset<metrics.offset?"backward":"forward");
    onOffset(offset);
    if(flash.current!==null)clearTimeout(flash.current);
    flash.current=setTimeout(()=>{setTrackFlash(null);flash.current=null;},SOURCE_SCROLLBAR_TRACK_FLASH_MS);
  };
  const thumbPress=(event:ReactPointerEvent<HTMLDivElement>)=>{
    if(event.button!==0||!event.isPrimary||!metrics.range)return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.focus({preventScroll:true});
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current={pointerId:event.pointerId,start:axis(event),origin:metrics.offset,trackLength:length(),metrics};
    setDragging(true);
  };
  const thumbMove=(event:ReactPointerEvent<HTMLDivElement>)=>{
    const active=drag.current;
    if(!active||active.pointerId!==event.pointerId)return;
    onOffset(sourceScrollbarDragOffset(active.origin,(axis(event)-active.start)/scale(),active.trackLength,active.metrics));
  };
  const thumbEnd=(event:ReactPointerEvent<HTMLDivElement>)=>{
    if(drag.current?.pointerId!==event.pointerId)return;
    drag.current=null;
    setDragging(false);
  };
  const thumbStyle:CSSProperties=horizontal?
    {width:metrics.thumbPercent+"%",left:metrics.startPercent+"%"}:
    {height:metrics.thumbPercent+"%",top:metrics.startPercent+"%"};
  const arrow=(direction:"backward"|"forward",name:string)=>(
    <button type="button" className={"scrollbar__btn "+name+(pressed===direction?" active":"")}
      aria-label={horizontal?(direction==="backward"?"Scroll left":"Scroll right"):(direction==="backward"?"Scroll up":"Scroll down")}
      disabled={!metrics.range} onPointerDown={event=>startRepeat(event,direction)}
      onPointerUp={stopRepeat} onPointerCancel={stopRepeat} onLostPointerCapture={stopRepeat}
      onPointerLeave={stopRepeat} onClick={event=>{if(event.detail===0)command.current(direction);}}/>
  );
  return <div className={"source-vista-scrollbar scrollbar"+(horizontal?" is-horizontal":"")}
    data-test-scrollbar={orientation} onContextMenu={event=>{event.preventDefault();event.stopPropagation();}}>
    {arrow("backward",horizontal?"is-left":"is-up")}
    <div className="source-scrollbar-track" ref={track} onPointerDown={trackPress}>
      {trackFlash&&<div aria-hidden="true" className={"source-scrollbar-flash is-"+trackFlash}
        style={horizontal?{width:(trackFlash==="backward"?metrics.startPercent:100-metrics.startPercent-metrics.thumbPercent)+"%"}:
          {height:(trackFlash==="backward"?metrics.startPercent:100-metrics.startPercent-metrics.thumbPercent)+"%"}}/>}
      <div role="scrollbar" tabIndex={metrics.range?0:-1} aria-label={horizontal?"Horizontal scroll":"Vertical scroll"}
        aria-controls={controlsId} aria-orientation={orientation} aria-valuemin={0}
        aria-valuemax={metrics.range} aria-valuenow={Math.round(metrics.offset)} aria-disabled={!metrics.range}
        className={"scrollbar__btn is-thumb"+(dragging?" active":"")} style={thumbStyle}
        onPointerDown={thumbPress} onPointerMove={thumbMove} onPointerUp={thumbEnd}
        onPointerCancel={thumbEnd} onLostPointerCapture={thumbEnd}
        onKeyDown={event=>{
          const key=event.key;
          const action:SourceScrollbarCommand|undefined=
            key==="Home"?"start":key==="End"?"end":key==="PageUp"?"pageBackward":key==="PageDown"?"pageForward":
            key===(horizontal?"ArrowLeft":"ArrowUp")?"backward":key===(horizontal?"ArrowRight":"ArrowDown")?"forward":undefined;
          if(action){event.preventDefault();event.stopPropagation();command.current(action);}
        }}/>
    </div>
    {arrow("forward",horizontal?"is-right":"is-down")}
  </div>;
}
