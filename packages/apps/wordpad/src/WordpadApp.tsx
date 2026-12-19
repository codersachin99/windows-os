import {useEffect,useRef,useState,type KeyboardEvent} from "react";
import {fileStore} from "@windows-os/sdk";
import {getParentDirectory,SOURCE_GUEST_PROFILE} from "@windows-os/filesystem";
import {VirtualFileDialog} from "@windows-os/apps/shared";
import type {ThemeId} from "@windows-os/contracts";
import {WordpadEditor,type WordpadEditorHandle} from "./WordpadEditor";
import {DEFAULT_WORDPAD_SELECTION} from "./selection";
import {WordpadRibbon,type WordpadFileAction} from "./WordpadRibbon";
import {sourceWordpadPlainTextMarkup,type SourceWordpadMarkup} from "./markup";
import {SOURCE_WORDPAD_INITIAL,SOURCE_WORDPAD_FILE_TYPES,readSourceWordpadDocument,
  writeSourceWordpadDocument,sourceWordpadDocumentPath,type SourceWordpadDocument} from "./document";
import {sourceWordpadDateTimeOptions} from "./dateTime";
import {readWordpadClipboard} from "./clipboard";
import {readWordpadPicture,type WordpadPicture} from "./picture";
import "./WordpadApp.css";

interface WordpadAppProps{
  theme:ThemeId;
  initialFilePath?:string;
  onClose():void;
  onTitleChange(title:string):void;
  onRegisterClose(handler:()=>void):()=>void;
}
const SAVE_TYPES=Object.entries(SOURCE_WORDPAD_FILE_TYPES).map(([extension,label])=>({extension,label}));
type Dialog="open"|"save"|"confirm"|"datetime"|"picture"|null;
const BLANK="<p><br></p>";

/** Per-window document workflow. Partial imports retain a sticky protection
 * flag until a safe copy is saved; edits alone never clear that protection. */
export function WordpadApp({theme,initialFilePath,onClose,onTitleChange,onRegisterClose}:WordpadAppProps){
  const editor=useRef<WordpadEditorHandle>(null);
  const [selection,setSelection]=useState(DEFAULT_WORDPAD_SELECTION);
  const stage=useRef<HTMLDivElement>(null);
  const clipboardEpoch=useRef(0);
  const [pendingPaste,setPendingPaste]=useState<string|null>(null);
  const [pendingPicture,setPendingPicture]=useState<WordpadPicture|null>(null);
  const [ready,setReady]=useState(false);
  const [doc,setDoc]=useState<SourceWordpadDocument>({...SOURCE_WORDPAD_INITIAL});
  const [baseline,setBaseline]=useState(BLANK);
  const [html,setHtml]=useState(BLANK);
  const [protectedPath,setProtectedPath]=useState<string|null>(null);
  const [omitted,setOmitted]=useState(false);
  const [dialog,setDialog]=useState<Dialog>(null);
  const [working,setWorking]=useState(false);
  const [dateOptions,setDateOptions]=useState(()=>sourceWordpadDateTimeOptions(new Date()));
  const [dateIndex,setDateIndex]=useState(0);
  const insertDate=useRef<string|null>(null);
  const busy=useRef(false);
  const [error,setError]=useState("");
  const pending=useRef<(()=>void)|null>(null);
  const dirty=html!==baseline||omitted;
  const apply=(document:SourceWordpadDocument)=>{
    if(!editor.current)throw new Error("WordPad editor is unavailable.");
    const raw=document.content??"";
    const markup=/^\s*<(?:[a-z!/?])/i.test(raw)?raw:sourceWordpadPlainTextMarkup(raw);
    const result=editor.current.load(markup);
    const next=editor.current.snapshot();
    setDoc(document);setHtml(next.html);setBaseline(next.html);
    setProtectedPath(result.omitted?document.path:null);setOmitted(false);
    setError("");
  };
  const latest=useRef({onClose,onTitleChange});
  latest.current={onClose,onTitleChange};
  useEffect(()=>{
    let alive=true;
    setReady(true);
    editor.current?.load(BLANK);
    if(initialFilePath){
      busy.current=true;setWorking(true);
      void (async()=>{
        try{
          if(!sourceWordpadDocumentPath(initialFilePath))throw new Error("Choose a Guest RTF or TXT document.");
          const document=await readSourceWordpadDocument(fileStore,initialFilePath);
          if(alive)apply(document);
        }catch(cause){if(alive)setError(cause instanceof Error?cause.message:"Open failed");}
        finally{if(alive){busy.current=false;setWorking(false);}}
      })();
    }
    return()=>{alive=false;busy.current=false;clipboardEpoch.current++;};
  },[initialFilePath]);
  useEffect(()=>{latest.current.onTitleChange(doc.fileName+" - WordPad");},[doc.fileName]);
  const edit=(value:SourceWordpadMarkup)=>{
    setHtml(value.html);
    if(value.omitted)setOmitted(true);
  };
  const cancel=()=>{if(busy.current)return;pending.current=null;setDialog(null);editor.current?.focus();};
  const afterSave=()=>{
    const after=pending.current;pending.current=null;
    setDialog(null);after?.();
  };
  const persist=async(path:string)=>{
    if(!editor.current)throw new Error("WordPad editor is unavailable.");
    const current=editor.current.snapshot();
    const blocked=protectedPath??(omitted||current.omitted?doc.path:null);
    const saved=await writeSourceWordpadDocument(fileStore,path,current.html,{protectedPath:blocked});
    editor.current.load(current.html);
    const next=editor.current.snapshot().html;
    setDoc(saved);setHtml(next);setBaseline(next);setProtectedPath(null);setOmitted(false);setError("");
  };
  const save=async()=>{
    if(busy.current)return;
    if(!doc.path||protectedPath||omitted){setDialog("save");return;}
    if(!dirty){afterSave();return;}
    busy.current=true;setWorking(true);setError("");
    try{await persist(doc.path);afterSave();}
    catch(cause){pending.current=null;setError(cause instanceof Error?cause.message:"Save failed");}
    finally{busy.current=false;setWorking(false);}
  };
  const guard=(after:()=>void)=>{
    if(busy.current||dialog)return;
    if(dirty){pending.current=after;setDialog("confirm");}
    else after();
  };
  const requestClose=()=>guard(()=>latest.current.onClose());
  const closeRef=useRef(requestClose);closeRef.current=requestClose;
  useEffect(()=>onRegisterClose(()=>closeRef.current()),[onRegisterClose]);
  const fileAction=(action:WordpadFileAction)=>{
    if(busy.current||dialog)return;
    if(action==="new")guard(()=>{
      // Deliberately clear path as well as text: source clean() retains
      // the old path, which risks overwriting the previous document.
      apply({...SOURCE_WORDPAD_INITIAL});editor.current?.focus();
    });
    if(action==="open")guard(()=>setDialog("open"));
    if(action==="save")void save();
    if(action==="save-as"){setError("");setDialog("save");}
    if(action==="exit")requestClose();
  };
  const selected=async(path:string)=>{
    if(busy.current)return;
    busy.current=true;setWorking(true);
    try{
      if(dialog==="picture"){
        const picture=await readWordpadPicture(fileStore,path);
        const probe=new Image();probe.src=picture.src;
        try{await probe.decode();}catch{throw new Error("The selected picture could not be decoded.");}
        if(!stage.current)return;
        if(!isActiveWindow())throw new Error("Picture insertion canceled because the window is no longer active.");
        const current=editor.current?.snapshot().html??"";
        if(new TextEncoder().encode(current).byteLength+picture.src.length+256>8*1024*1024)
          throw new Error("This picture would exceed the WordPad document size limit.");
        setPendingPicture(picture);setDialog(null);
      }else if(dialog==="open"){
        if(!sourceWordpadDocumentPath(path))throw new Error("Choose a Guest RTF or TXT document.");
        apply(await readSourceWordpadDocument(fileStore,path));
        setDialog(null);
      }else{
        await persist(path);afterSave();
      }
    }finally{busy.current=false;setWorking(false);}
  };
  useEffect(()=>{
    if(dialog||working||insertDate.current===null)return;
    const value=insertDate.current;insertDate.current=null;
    if(!editor.current?.insertText(value))setError("Date and time could not be inserted.");
  },[dialog,working]);
  const isActiveWindow=()=>{
    const frame=stage.current?.closest("[data-test-window-id]");
    return !!stage.current&&(!frame||(frame.getAttribute("data-source-window-active")==="true"&&frame.hasAttribute("data-test-window")));
  };
  const paste=async()=>{
    if(busy.current||dialog||!isActiveWindow())return;
    const epoch=++clipboardEpoch.current;
    busy.current=true;setWorking(true);setError("");
    try{
      // Call directly from the toolbar click while browser user activation
      // is present; the app never reads the clipboard proactively.
      const text=await readWordpadClipboard(navigator.clipboard);
      if(epoch!==clipboardEpoch.current||!stage.current)return;
      if(!isActiveWindow()){setError("Paste canceled because the window is no longer active.");return;}
      if(text)setPendingPaste(text);
    }catch(cause){
      if(epoch===clipboardEpoch.current&&stage.current)
        setError(cause instanceof Error?cause.message:"Paste failed.");
    }finally{
      if(epoch===clipboardEpoch.current&&stage.current){busy.current=false;setWorking(false);}
    }
  };
  useEffect(()=>{
    if(dialog||working||pendingPaste===null)return;
    const value=pendingPaste;setPendingPaste(null);
    if(!isActiveWindow()){setError("Paste canceled because the window is no longer active.");return;}
    if(!editor.current?.insertText(value))setError("Clipboard text could not be inserted.");
  },[dialog,working,pendingPaste]);
  useEffect(()=>{
    if(dialog||working||pendingPicture===null)return;
    const picture=pendingPicture;setPendingPicture(null);
    if(!isActiveWindow()){setError("Picture insertion canceled because the window is no longer active.");return;}
    if(!editor.current?.insertPicture(picture))setError("Picture could not be inserted. Check the document picture limits and remove an existing picture if necessary.");
  },[dialog,working,pendingPicture]);
  const key=(event:KeyboardEvent<HTMLDivElement>)=>{
    if(!event.altKey||event.ctrlKey||event.metaKey||dialog)return;
    const actions:Record<string,WordpadFileAction>={n:"new",o:"open",s:event.shiftKey?"save-as":"save","4":"exit"};
    const action=actions[event.key.toLowerCase()];
    if(action){event.preventDefault();event.stopPropagation();fileAction(action);}
  };
  return <div ref={stage} className="wordpad-stage" data-test-wordpad="" onKeyDown={key}>
    <WordpadRibbon selection={selection} theme={theme} editor={ready?editor.current:null} disabled={working||!!dialog}
      onFileAction={fileAction} onError={setError} onPaste={()=>void paste()} onPicture={()=>{if(!busy.current&&!dialog){setError("");setDialog("picture");}}} onDateTime={()=>{
        if(busy.current||dialog)return;
        setDateOptions(sourceWordpadDateTimeOptions(new Date()));setDateIndex(0);setDialog("datetime");
      }}/>
    <WordpadEditor onSelectionChange={setSelection} ref={editor} readOnly={working||!!dialog} onChange={edit} onError={setError}/>
    {(protectedPath||omitted)&&<div role="status" className="wordpad-warning">
      Some document content could not be preserved. Save a copy under a different name to keep the original intact.
    </div>}
    {error&&<div role="alert" className="wordpad-warning">{error}</div>}
    {dialog==="picture"&&<VirtualFileDialog fileStore={fileStore} mode="open"
      initialDirectory={SOURCE_GUEST_PROFILE+"/Pictures"} onCancel={cancel} onSelected={selected}/>}
    {(dialog==="open"||dialog==="save")&&<VirtualFileDialog fileStore={fileStore} mode={dialog}
      initialDirectory={doc.path?getParentDirectory(doc.path):SOURCE_GUEST_PROFILE+"/Documents"}
      suggestedName={dialog==="save"?(protectedPath||omitted?doc.fileName.replace(/\.[^.]+$/,"")+" - Copy":doc.fileName):""}
      fileTypes={SAVE_TYPES} onCancel={cancel} onSelected={selected}/>}
    {dialog==="datetime"&&<div className="wordpad-modal">
      <section role="dialog" aria-modal="true" aria-label="Date and time" className="wordpad-datetime">
        <h2>Date and time</h2>
        <select size={11} aria-label="Date and time format" value={String(dateIndex)}
          onChange={event=>setDateIndex(Number(event.target.value))}>
          {dateOptions.map((option,index)=><option key={option.value} value={String(index)}>{option.label}</option>)}
        </select>
        <div><button onClick={()=>{insertDate.current=dateOptions[dateIndex].label;setDialog(null);}}>OK</button>
          <button onClick={cancel}>Cancel</button></div>
      </section>
    </div>}
    {dialog==="confirm"&&<div className="wordpad-modal">
      <section role="alertdialog" aria-modal="true" aria-label="Save WordPad changes">
        <h2>WordPad</h2><p>Do you want to save changes to {doc.fileName}?</p>
        <div>
          <button disabled={working} onClick={()=>{setDialog(null);void save();}}>Yes</button>
          <button disabled={working} onClick={()=>{const after=pending.current;pending.current=null;setDialog(null);after?.();}}>No</button>
          <button disabled={working} onClick={cancel}>Cancel</button>
        </div>
      </section>
    </div>}
  </div>;
}
