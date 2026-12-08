import {useEffect,useImperativeHandle,useRef,type ClipboardEvent,type DragEvent,type Ref} from "react";
import {sourceWordpadMarkup,sourceWordpadStyleAllowed,type SourceWordpadMarkup} from "./markup";
import "./WordpadEditor.css";

export type WordpadCommand="bold"|"italic"|"underline"|"strikeThrough"|"subscript"|"superscript"|
  "justifyLeft"|"justifyCenter"|"justifyRight"|"justifyFull"|"insertUnorderedList"|"insertOrderedList"|"undo"|"redo";
export interface WordpadEditorHandle{
  load(html:string):SourceWordpadMarkup;
  snapshot():SourceWordpadMarkup;
  focus():void;
  command(command:WordpadCommand):boolean;
  insertText(text:string):boolean;
  fontFamily(value:string):boolean;
  textColor(value:string):boolean;
  highlightColor(value:string):boolean;
  clipboard(command:"cut"|"copy"):boolean;
}
interface WordpadEditorProps{
  ref?:Ref<WordpadEditorHandle>;
  onChange(value:SourceWordpadMarkup):void;
  readOnly?:boolean;
}
const COMMANDS=new Set<WordpadCommand>(["bold","italic","underline","strikeThrough","subscript","superscript",
  "justifyLeft","justifyCenter","justifyRight","justifyFull","insertUnorderedList","insertOrderedList","undo","redo"]);

/** Browser editing adapter for the original Tiptap surface. Keep the DOM
 * uncontrolled during editing so React never resets selection/undo history.
 * External document loads and serialization always cross the markup boundary. */
export function WordpadEditor({ref,onChange,readOnly=false}:WordpadEditorProps){
  const host=useRef<HTMLDivElement>(null);
  const savedRange=useRef<Range|null>(null);
  const change=useRef(onChange);
  change.current=onChange;
  const belongs=(range:Range)=>Boolean(host.current?.contains(range.startContainer)&&host.current?.contains(range.endContainer));
  const remember=()=>{
    const selection=window.getSelection();
    if(selection?.rangeCount){
      const range=selection.getRangeAt(0);
      if(belongs(range))savedRange.current=range.cloneRange();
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
  useImperativeHandle(ref,()=>({
    load(html){
      const result=sourceWordpadMarkup(html);
      if(host.current)host.current.innerHTML=result.html||"<p><br></p>";
      savedRange.current=null;
      return result;
    },
    snapshot,focus,
    command:command=>COMMANDS.has(command)&&run(command),
    insertText:text=>run("insertText",text),
    fontFamily:value=>sourceWordpadStyleAllowed("font-family",value)&&run("fontName",value),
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
    if(!readOnly)run("insertText",event.clipboardData.getData("text/plain"));
  };
  const drop=(event:DragEvent<HTMLDivElement>)=>{event.preventDefault();};
  return <div className="wordpad__editor-scroll">
    <div ref={host} className="wordpad__editor" data-test-wordpad-editor=""
      role="textbox" aria-label="WordPad document" aria-multiline="true" aria-readonly={readOnly}
      contentEditable={!readOnly} suppressContentEditableWarning
      onInput={report} onPaste={paste} onDrop={drop} onDragOver={event=>event.preventDefault()}
      onKeyUp={remember} onPointerUp={remember}
      onBeforeInput={event=>{
        const input=event.nativeEvent as InputEvent;
        if(input.inputType==="insertFromDrop"||input.inputType==="insertFromPaste")event.preventDefault();
      }}/>
  </div>;
}
