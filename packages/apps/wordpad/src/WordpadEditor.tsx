import {useEffect,useImperativeHandle,useRef,type ClipboardEvent,type DragEvent,type Ref} from "react";
import {sourceWordpadMarkup,sourceWordpadStyleAllowed,type SourceWordpadMarkup} from "./markup";
import {sourceWordpadPointSize} from "./fontSizes";
import {sourceWordpadIndent,isWordpadLineHeight,isWordpadListType,SOURCE_WORDPAD_AFTER_SPACE_PX,type WordpadLineHeight,type WordpadListType} from "./paragraph";
import {validateWordpadClipboardText} from "./clipboard";
import {sourceWordpadPictureData,WordpadPictureBudget,type WordpadPicture} from "./picture";
import {WordpadPictureResizeOverlay} from "./WordpadPictureResizeOverlay";
import type {WordpadDisplaySize} from "./pictureResize";
import {DEFAULT_WORDPAD_SELECTION,readWordpadSelection,readWordpadCaretMarks,type WordpadSelectionState} from "./selection";
import "./WordpadEditor.css";

export type WordpadCommand="bold"|"italic"|"underline"|"strikeThrough"|"subscript"|"superscript"|
  "justifyLeft"|"justifyCenter"|"justifyRight"|"justifyFull"|"insertUnorderedList"|"insertOrderedList"|"undo"|"redo";
export interface WordpadEditorHandle{
  load(html:string):SourceWordpadMarkup;
  snapshot():SourceWordpadMarkup;
  focus():void;
  command(command:WordpadCommand):boolean;
  insertText(text:string):boolean;
  insertPicture(picture:WordpadPicture):boolean;
  fontFamily(value:string):boolean;
  fontSize(value:number):boolean;
  indent(direction:1|-1):boolean;
  lineHeight(value:WordpadLineHeight):boolean;
  toggleAfterSpace():boolean;
  listType(value:WordpadListType):boolean;
  textColor(value:string):boolean;
  highlightColor(value:string):boolean;
  clipboard(command:"cut"|"copy"):boolean;
}
interface WordpadEditorProps{
  ref?:Ref<WordpadEditorHandle>;
  onChange(value:SourceWordpadMarkup):void;
  readOnly?:boolean;
  onError?(message:string):void;
  onSelectionChange?(state:WordpadSelectionState):void;
}
const COMMANDS=new Set<WordpadCommand>(["bold","italic","underline","strikeThrough","subscript","superscript",
  "justifyLeft","justifyCenter","justifyRight","justifyFull","insertUnorderedList","insertOrderedList","undo","redo"]);

/** Browser editing adapter for the original Tiptap surface. Keep the DOM
 * uncontrolled during editing so React never resets selection/undo history.
 * External document loads and serialization always cross the markup boundary. */
export function WordpadEditor({ref,onChange,onError,onSelectionChange,readOnly=false}:WordpadEditorProps){
  const host=useRef<HTMLDivElement>(null);
  const paper=useRef<HTMLDivElement>(null);
  const savedRange=useRef<Range|null>(null);
  const change=useRef(onChange);
  change.current=onChange;
  const selectionCallback=useRef(onSelectionChange);selectionCallback.current=onSelectionChange;
  const lastSelection=useRef("");
  const publishSelection=(state:WordpadSelectionState)=>{
    const key=JSON.stringify(state);
    if(key!==lastSelection.current){lastSelection.current=key;selectionCallback.current?.(state);}
  };
  const belongs=(range:Range)=>Boolean(host.current?.contains(range.startContainer)&&host.current?.contains(range.endContainer));
  const remember=()=>{
    const selection=window.getSelection();
    if(selection?.rangeCount){
      const range=selection.getRangeAt(0);
      if(belongs(range)){
        savedRange.current=range.cloneRange();
        const state=host.current&&readWordpadSelection(host.current,range);
        if(state&&host.current)publishSelection(readWordpadCaretMarks(host.current,range,state));
      }
    }
  };
  useEffect(()=>{
    document.addEventListener("selectionchange",remember);
    return()=>document.removeEventListener("selectionchange",remember);
  },[]);
  const snapshot=()=>sourceWordpadMarkup(host.current?.innerHTML??"");
  const report=()=>{remember();change.current(snapshot());};
  const focus=()=>{
    const editor=host.current;
    if(!editor)return;
    const live=window.getSelection();
    // Reapplying a live caret can discard Chromium pending typing marks.
    // Keep the current range when the editor already owns focus.
    if(document.activeElement===editor&&live?.rangeCount&&belongs(live.getRangeAt(0)))return;
    editor.focus({preventScroll:true});
    const selection=window.getSelection();
    if(!selection)return;
    const range=savedRange.current;
    if(range&&belongs(range)){
      selection.removeAllRanges();selection.addRange(range);
    }else{
      const next=document.createRange();
      next.selectNodeContents(editor);next.collapse(false);
      selection.removeAllRanges();selection.addRange(next);
    }
  };
  const run=(command:string,value?:string)=>{
    if(readOnly||!host.current)return false;
    focus();
    const selection=window.getSelection();
    if(!selection?.rangeCount||!belongs(selection.getRangeAt(0)))return false;
    // Chromium emits inline CSS rather than legacy FONT elements.
    document.execCommand("styleWithCSS",false,"true");
    const changed=document.execCommand(command,false,value);
    if(changed)report();
    return changed;
  };
  const fontSize=(value:number)=>{
    const size=sourceWordpadPointSize(value),editor=host.current;
    if(!size||!editor||readOnly)return false;
    focus();
    const selection=window.getSelection();
    if(!selection?.rangeCount)return false;
    const range=selection.getRangeAt(0);
    // Exact point sizes are not expressible by execCommand's 1–7 size
    // scale. Restrict this first adapter to a single selected text run;
    // do not flatten paragraphs, nested markup or mixed selections.
    if(!belongs(range)||range.collapsed||range.startContainer!==range.endContainer||
      range.startContainer.nodeType!==Node.TEXT_NODE)return false;
    const prefix=document.createRange();
    prefix.selectNodeContents(editor);
    prefix.setEnd(range.startContainer,range.startOffset);
    const start=prefix.toString().length,text=range.toString();
    const before=editor.textContent;
    const span=document.createElement("span");
    span.style.fontSize=size;span.textContent=text;
    if(!document.execCommand("insertHTML",false,span.outerHTML))return false;
    // Re-select the inserted text so consecutive Grow/Shrink commands
    // target the same run, even when Chromium splits/merges text nodes.
    if(editor.textContent===before){
      const walker=document.createTreeWalker(editor,NodeFilter.SHOW_TEXT);
      let offset=0,first:Node|null=null,last:Node|null=null,firstOffset=0,lastOffset=0;
      for(let node=walker.nextNode();node;node=walker.nextNode()){
        const length=node.textContent?.length??0;
        if(!first&&start<offset+length){first=node;firstOffset=start-offset;}
        if(first&&start+text.length<=offset+length){last=node;lastOffset=start+text.length-offset;break;}
        offset+=length;
      }
      if(first&&last){
        const next=document.createRange();
        next.setStart(first,firstOffset);next.setEnd(last,lastOffset);
        selection.removeAllRanges();selection.addRange(next);
      }
    }
    report();return true;
  };
  // Only act on explicitly selected paragraphs/headings inside this editor.
  // The browser adapter changes block attributes directly; native undo
  // for these attribute changes is not yet equivalent to Tiptap.
  const selectedBlocks=(selector:string):HTMLElement[]=>{
    const editor=host.current;
    if(!editor||readOnly)return [];
    focus();
    const selection=window.getSelection();
    if(!selection?.rangeCount)return [];
    const range=selection.getRangeAt(0);
    if(!belongs(range))return [];
    const blocks=Array.from(editor.querySelectorAll<HTMLElement>(selector));
    if(range.collapsed)return blocks.filter(block=>block.contains(range.startContainer));
    return blocks.filter(block=>range.intersectsNode(block));
  };
  const indent=(direction:1|-1)=>{
    if(direction!==1&&direction!==-1)return false;
    const blocks=selectedBlocks("p,h1,h2,h3,h4,h5,h6");
    if(!blocks.length)return false;
    for(const block of blocks){
      const current=parseFloat(block.style.paddingLeft)||0;
      block.style.paddingLeft=sourceWordpadIndent(current,direction)+"px";
    }
    report();return true;
  };
  const lineHeight=(value:WordpadLineHeight)=>{
    if(!isWordpadLineHeight(value))return false;
    const blocks=selectedBlocks("p");
    if(!blocks.length)return false;
    for(const block of blocks)block.style.lineHeight=value;
    report();return true;
  };
  const toggleAfterSpace=()=>{
    const blocks=selectedBlocks("p");
    if(!blocks.length)return false;
    const enable=blocks.every(block=>parseFloat(getComputedStyle(block).marginBottom)===0);
    for(const block of blocks)block.style.marginBottom=enable?SOURCE_WORDPAD_AFTER_SPACE_PX+"px":"0px";
    report();return true;
  };
  const listType=(value:WordpadListType)=>{
    const editor=host.current;
    if(!editor||readOnly||!isWordpadListType(value))return false;
    focus();
    const selection=window.getSelection();
    if(!selection?.rangeCount)return false;
    const range=selection.getRangeAt(0);
    if(!belongs(range))return false;
    const closest=(node:Node,selector:string)=>(node.nodeType===Node.ELEMENT_NODE?node as Element:node.parentElement)?.closest(selector);
    const start=closest(range.startContainer,"ol,ul"),end=closest(range.endContainer,"ol,ul");
    // Reject cross-list selections and nested lists rather than restyling
    // unrelated items. Original custom list uses an OL even for bullets.
    if(start!==end||start?.querySelector("ol,ul")||start?.parentElement?.closest("ol,ul"))return false;
    if(value==="none"){
      if(!start)return true;
      return run(start.localName==="ol"?"insertOrderedList":"insertUnorderedList");
    }
    if(!start||start.localName!=="ol"){
      if(!run("insertOrderedList"))return false;
    }
    const active=window.getSelection();
    if(!active?.rangeCount)return false;
    const current=active.getRangeAt(0);
    const list=closest(current.startContainer,"ol");
    if(!list||!editor.contains(list)||closest(current.endContainer,"ol")!==list)return false;
    (list as HTMLElement).style.listStyleType=value;
    list.className="wordpad__editor-list";
    report();return true;
  };
  /** Replace exactly the selected image through the native editing
   * transaction, so resize is ordered with text edits in browser history.
   * The replacement retains the sanitized source and all safe attributes. */
  const resizePicture=(image:HTMLImageElement,size:WordpadDisplaySize):HTMLImageElement|null=>{
    const editor=host.current;
    if(readOnly||!editor?.contains(image))return null;
    if(image.getAttribute("width")===String(size.width)&&image.getAttribute("height")===String(size.height))return image;
    const clone=image.cloneNode(false) as HTMLImageElement;
    clone.setAttribute("width",String(size.width));clone.setAttribute("height",String(size.height));
    const clean=sourceWordpadMarkup(clone.outerHTML);
    if(clean.omitted||!clean.html)return null;
    const before=Array.from(editor.querySelectorAll("img")),index=before.indexOf(image);
    editor.focus({preventScroll:true});
    const selection=window.getSelection();
    if(!selection||!editor.contains(image)||index<0)return null;
    const range=document.createRange();range.selectNode(image);
    selection.removeAllRanges();selection.addRange(range);savedRange.current=range.cloneRange();
    if(!document.execCommand("insertHTML",false,clean.html))return null;
    const after=Array.from(editor.querySelectorAll("img"));
    const replacement=after[index];
    if(after.length!==before.length||!replacement||replacement.getAttribute("src")!==clone.getAttribute("src")||
      replacement.getAttribute("width")!==String(size.width)||replacement.getAttribute("height")!==String(size.height)){
      report();onError?.("Picture resize could not be confirmed. Use Undo to restore the previous edit.");return null;
    }
    const selected=document.createRange();selected.selectNode(replacement);
    selection.removeAllRanges();selection.addRange(selected);
    report();return replacement;
  };
  useImperativeHandle(ref,()=>({
    load(html){
      const result=sourceWordpadMarkup(html);
      if(host.current)host.current.innerHTML=result.html||"<p><br></p>";
      savedRange.current=null;
      publishSelection(DEFAULT_WORDPAD_SELECTION);
      return result;
    },
    snapshot,focus,
    command:command=>COMMANDS.has(command)&&run(command),
    insertText:text=>run("insertText",text),
    insertPicture:picture=>{
      const checked=sourceWordpadPictureData(picture.src);
      if(!checked||!host.current||readOnly)return false;
      const budget=new WordpadPictureBudget();
      // Conservative preflight: count existing images even when the current
      // selection might replace one. Do not mutate if insertion exceeds limits.
      for(const existing of host.current.querySelectorAll("img")){
        const picture=sourceWordpadPictureData(existing.getAttribute("src")??"");
        if(!picture||!budget.add(picture))return false;
      }
      if(!budget.add(checked)){onError?.("WordPad picture budget exceeded. Remove a picture before inserting another.");return false;}
      const image=document.createElement("img");
      image.setAttribute("src",checked.src);
      image.setAttribute("width",String(checked.width));
      image.setAttribute("height",String(checked.height));
      image.setAttribute("alt","");
      return run("insertHTML",image.outerHTML);
    },
    fontFamily:value=>sourceWordpadStyleAllowed("font-family",value)&&run("fontName",value),
    fontSize,indent,lineHeight,toggleAfterSpace,listType,
    textColor:value=>/^#[0-9a-f]{6}$/i.test(value)&&run("foreColor",value),
    highlightColor:value=>/^#[0-9a-f]{6}$/i.test(value)&&run("hiliteColor",value),
    clipboard:command=>{
      if(!host.current||(command==="cut"&&readOnly)||!(command==="cut"||command==="copy"))return false;
      focus();
      const selection=window.getSelection();
      if(!selection?.rangeCount||!belongs(selection.getRangeAt(0)))return false;
      const changed=document.execCommand(command);
      if(changed&&command==="cut")report();
      return changed;
    }
  }));
  const paste=(event:ClipboardEvent<HTMLDivElement>)=>{
    event.preventDefault();
    if(readOnly)return;
    try{
      const text=validateWordpadClipboardText(event.clipboardData.getData("text/plain"));
      if(text)run("insertText",text);
    }catch(cause){onError?.(cause instanceof Error?cause.message:"Paste failed.");}
  };
  const drop=(event:DragEvent<HTMLDivElement>)=>{event.preventDefault();};
  return <div className="wordpad__editor-scroll">
    <div className="wordpad__paper-host" ref={paper}>
    <div ref={host} className="wordpad__editor" data-test-wordpad-editor=""
      role="textbox" aria-label="WordPad document" aria-multiline="true" aria-readonly={readOnly}
      contentEditable={!readOnly} suppressContentEditableWarning
      onInput={report} onPaste={paste} onDrop={drop} onDragOver={event=>event.preventDefault()}
      onKeyUp={remember} onPointerUp={remember}
      onBeforeInput={event=>{
        const input=event.nativeEvent as InputEvent;
        if(input.inputType==="insertFromDrop"||input.inputType==="insertFromPaste")event.preventDefault();
      }}/>
      <WordpadPictureResizeOverlay host={host} paper={paper} readOnly={readOnly} onCommit={resizePicture} onHistory={command=>run(command)}/>
    </div>
  </div>;
}
