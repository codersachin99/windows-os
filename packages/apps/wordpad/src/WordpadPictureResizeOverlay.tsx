import {useEffect,useLayoutEffect,useRef,useState,type RefObject,type PointerEvent as ReactPointerEvent,type KeyboardEvent as ReactKeyboardEvent} from "react";
import {sourceWordpadResize,wordpadResizeHandleLayout,SOURCE_WORDPAD_RESIZE_MARK,SOURCE_WORDPAD_RESIZE_DIRECTIONS,type WordpadDisplaySize,type WordpadResizeDirection} from "./pictureResize";

interface PictureRect extends WordpadDisplaySize {left:number;top:number;scaleX:number;scaleY:number}
interface Gesture {target:HTMLButtonElement;id:number;direction:WordpadResizeDirection;x:number;y:number;start:PictureRect;next:WordpadDisplaySize|null}
interface Props{
  host:RefObject<HTMLDivElement|null>;
  paper:RefObject<HTMLDivElement|null>;
  readOnly:boolean;
  onCommit(image:HTMLImageElement,size:WordpadDisplaySize):HTMLImageElement|null;
  onHistory(command:"undo"|"redo"):boolean;
}
/** React-owned overlay is a sibling of the uncontrolled editable DOM.
 * Neither controls nor transient preview styles enter document snapshots. */
export function WordpadPictureResizeOverlay({host,paper,readOnly,onCommit,onHistory}:Props){
  const [image,setImage]=useState<HTMLImageElement|null>(null);
  // DOM observers can run before React commits the new image state.
  // Keep the authoritative selection synchronous across node replacement.
  const selectedImage=useRef<HTMLImageElement|null>(null);
  const selectImage=(target:HTMLImageElement|null)=>{selectedImage.current=target;setImage(target);};
  const [rect,setRect]=useState<PictureRect|null>(null);
  const [preview,setPreview]=useState<WordpadDisplaySize|null>(null);
  const gesture=useRef<Gesture|null>(null);
  const cancelGesture=()=>{
    const current=gesture.current;gesture.current=null;setPreview(null);
    if(current?.target.hasPointerCapture(current.id))current.target.releasePointerCapture(current.id);
  };
  const clear=()=>{cancelGesture();selectImage(null);setRect(null);};
  const measure=(target:HTMLImageElement):PictureRect|null=>{
    const root=paper.current;
    if(!root||!host.current?.contains(target)||(target.complete&&!target.naturalWidth))return null;
    // A validated replacement may still be decoding. Explicit dimensions
    // already provide layout geometry, so do not unmount its focused handles.
    if(!target.complete&&(!target.hasAttribute("width")||!target.hasAttribute("height")))return null;
    const outer=root.getBoundingClientRect(),inner=target.getBoundingClientRect();
    const scaleX=outer.width/root.offsetWidth,scaleY=outer.height/root.offsetHeight;
    if(!Number.isFinite(scaleX)||!Number.isFinite(scaleY)||scaleX<=0||scaleY<=0||inner.width<=0||inner.height<=0)return null;
    return {left:(inner.left-outer.left)/scaleX,top:(inner.top-outer.top)/scaleY,
      width:inner.width/scaleX,height:inner.height/scaleY,scaleX,scaleY};
  };
  useEffect(()=>{
    if(readOnly){clear();return;}
    const select=(event:PointerEvent)=>{
      if(!event.isPrimary)return;
      const target=event.target;
      if(target instanceof Element&&target.closest("[data-test-wordpad-picture-resize]")&&paper.current?.contains(target))return;
      if(target instanceof HTMLImageElement&&host.current?.contains(target)){
        cancelGesture();selectImage(target);setRect(measure(target));
      }else clear();
    };
    const escape=(event:KeyboardEvent)=>{
      if(event.key==="Escape"&&image){
        if(gesture.current)cancelGesture();
        else clear();
        event.preventDefault();event.stopPropagation();
      }
    };
    document.addEventListener("pointerdown",select,true);
    const blur=()=>clear();
    document.addEventListener("keydown",escape,true);
    window.addEventListener("blur",blur);
    return()=>{document.removeEventListener("pointerdown",select,true);document.removeEventListener("keydown",escape,true);window.removeEventListener("blur",blur);};
  },[host,paper,readOnly,image]);
  useLayoutEffect(()=>{
    if(!image)return;
    const refresh=()=>{
      if(selectedImage.current!==image)return;
      if(!host.current?.contains(image)||(image.complete&&!image.naturalWidth)){clear();return;}
      setRect(measure(image));
    };
    refresh();
    const observer=new ResizeObserver(refresh);
    observer.observe(image);if(paper.current)observer.observe(paper.current);
    const mutation=new MutationObserver(refresh);
    if(host.current)mutation.observe(host.current,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["width","height","src","style"]});
    image.addEventListener("load",refresh);
    image.addEventListener("error",refresh);
    window.addEventListener("resize",refresh);
    return()=>{observer.disconnect();mutation.disconnect();image.removeEventListener("load",refresh);image.removeEventListener("error",refresh);window.removeEventListener("resize",refresh);};
  },[image,host,paper]);
  const begin=(event:ReactPointerEvent<HTMLButtonElement>,direction:WordpadResizeDirection)=>{
    if(readOnly||!image||!event.isPrimary||event.button!==0||gesture.current)return;
    const start=measure(image);
    if(!start)return;
    event.preventDefault();event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current={target:event.currentTarget,id:event.pointerId,direction,x:event.clientX,y:event.clientY,start,next:null};
  };
  const move=(event:ReactPointerEvent<HTMLButtonElement>)=>{
    const current=gesture.current;
    if(!current||current.id!==event.pointerId)return;
    event.preventDefault();event.stopPropagation();
    const dx=(event.clientX-current.x)/current.start.scaleX,dy=(event.clientY-current.y)/current.start.scaleY;
    current.next=dx===0&&dy===0?null:sourceWordpadResize(current.start,current.direction,dx,dy);
    setPreview(current.next);
  };
  const end=(event:ReactPointerEvent<HTMLButtonElement>,commit:boolean)=>{
    const current=gesture.current;
    if(!current||current.id!==event.pointerId)return;
    gesture.current=null;setPreview(null);
    event.preventDefault();event.stopPropagation();
    if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
    if(commit&&!readOnly&&image&&current.next&&host.current?.contains(image))commitResize(image,current.next);
  };
  const commitResize=(target:HTMLImageElement,size:WordpadDisplaySize)=>{
    const replacement=onCommit(target,size);
    if(replacement&&host.current?.contains(replacement)){
      selectImage(replacement);setRect(measure(replacement));
    }else clear();
  };
  const keyboard=(event:ReactKeyboardEvent<HTMLButtonElement>,direction:WordpadResizeDirection)=>{
    if(readOnly||!image||!rect||gesture.current)return;
    if((event.ctrlKey||event.metaKey)&&!event.altKey){
      const key=event.key.toLowerCase();
      const command=key==="z"?(event.shiftKey?"redo":"undo"):key==="y"?"redo":null;
      if(command){
        event.preventDefault();event.stopPropagation();
        if(onHistory(command))clear();
      }
      return;
    }
    const dx=event.key==="ArrowRight"?8:event.key==="ArrowLeft"?-8:0;
    const dy=event.key==="ArrowDown"?8:event.key==="ArrowUp"?-8:0;
    if(!dx&&!dy)return;
    if((direction==="top"||direction==="bottom")?!dy:!dx)return;
    event.preventDefault();event.stopPropagation();
    const next=sourceWordpadResize(rect,direction,dx,dy);
    if(next){commitResize(image,next);event.currentTarget.focus({preventScroll:true});}
  };
  if(readOnly||!image||!rect)return null;
  const handles=wordpadResizeHandleLayout(rect);
  return <div className="wordpad-picture-resize" data-test-wordpad-picture-resize=""
    style={{left:rect.left,top:rect.top,width:rect.width,height:rect.height}}>
    {preview&&<div className="wordpad-picture-resize__preview" style={{width:preview.width,height:preview.height}}/>}
    <div className="wordpad-picture-resize__controls" style={{left:handles.left,top:handles.top,width:handles.width,height:handles.height}}>
    {SOURCE_WORDPAD_RESIZE_DIRECTIONS.map(direction=><button key={direction} type="button"
      className={"wordpad-picture-resize__handle wordpad-picture-resize__handle--"+direction}
      style={{width:handles.hitWidth,height:handles.hitHeight}}
      aria-label={"Resize picture "+direction} data-test-wordpad-resize-handle={direction}
      onPointerDown={event=>begin(event,direction)} onPointerMove={move}
      onPointerUp={event=>end(event,true)} onPointerCancel={event=>end(event,false)}
      onLostPointerCapture={event=>end(event,false)} onKeyDown={event=>keyboard(event,direction)}><span aria-hidden="true" className="wordpad-picture-resize__mark" style={{width:SOURCE_WORDPAD_RESIZE_MARK,height:SOURCE_WORDPAD_RESIZE_MARK}}/></button>)}
    </div>
  </div>;
}
