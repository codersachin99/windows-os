import {useState,type ReactNode} from "react";
import {legacySourceIconArtwork,sourceThemeProgramArt} from "@windows-os/assets";
import type {ThemeId} from "@windows-os/contracts";
import type {WordpadEditorHandle,WordpadCommand} from "./WordpadEditor";
import {WORDPAD_FONT_SIZES,sourceWordpadStepSize} from "./fontSizes";
import {SOURCE_WORDPAD_LIST_TYPES,SOURCE_WORDPAD_LINE_HEIGHTS,isWordpadListType,isWordpadLineHeight} from "./paragraph";
import {DEFAULT_WORDPAD_SELECTION,type WordpadSelectionState,type WordpadToggle} from "./selection";
import {SOURCE_WORDPAD_FONTS,sourceWordpadFontCss} from "./fonts";
import {sourceWordpadRibbonArtwork} from "./ribbonArtwork";
import "./WordpadRibbon.css";

export type WordpadFileAction="new"|"open"|"save"|"save-as"|"exit";
export interface WordpadRibbonProps{
  theme:ThemeId;
  editor:WordpadEditorHandle|null;
  disabled?:boolean;
  selection?:WordpadSelectionState;
  onFileAction?(action:WordpadFileAction):void;
  onDateTime?():void;
  onPicture?():void;
  onPaste?():void;
  onError?(message:string):void;
}
// Exact bb45 font order; imported non-inventory fonts are display-only.
const FONTS:readonly string[]=SOURCE_WORDPAD_FONTS.map(font=>font.label);
const FILE_ACTIONS:[WordpadFileAction,string,string][]=[
  ["new","New","Alt+N"],["open","Open","Alt+O"],["save","Save","Alt+S"],
  ["save-as","Save as","Alt+Shift+S"],["exit","Exit","Alt+4"]
];
function RibbonGroup({label,children,horizontal=false}:{label:string;children:ReactNode;horizontal?:boolean}){
  return <section className="wordpad-ribbon__group" aria-label={label}>
    <div className={"wordpad-ribbon__commands"+(horizontal?" wordpad-ribbon__commands--horizontal":"")}>{children}</div>
    <span className="wordpad-ribbon__label">{label}</span>
  </section>;
}
export function WordpadRibbon({theme,editor,disabled=false,selection=DEFAULT_WORDPAD_SELECTION,onFileAction,onDateTime,onPaste,onPicture,onError}:WordpadRibbonProps){
  const [fileOpen,setFileOpen]=useState(false);
  const {fontFamily:font,fontSize:size}=selection;
  const fonts=font&&!FONTS.includes(font)?[...FONTS,font]:FONTS;
  const sizes=size!==null&&!WORDPAD_FONT_SIZES.some(value=>value===size)?[...WORDPAD_FONT_SIZES,size].sort((a,b)=>a-b):WORDPAD_FONT_SIZES;
  const changeSize=(next:number)=>{
    if(!editor?.fontSize(next))onError?.("Select text within a single text run to change its font size.");
  };
  const [color,setColor]=useState("#000000");
  const [highlight,setHighlight]=useState("#ffff00");
  const action=(command:()=>boolean)=>{
    if(!command())onError?.("This editing command could not be applied.");
  };
  const command=(name:WordpadCommand)=>action(()=>editor?.command(name)??false);
  const icon=(key:string,fallback:string)=>{
    const original=legacySourceIconArtwork(key);
    const path=sourceWordpadRibbonArtwork(theme,key)??sourceThemeProgramArt(theme,key)??(original.exactSourceArtwork?original.src:null);
    return path?<img alt="" src={path}/>:<span aria-hidden="true">{fallback}</span>;
  };
  const button=(label:string,key:string,fallback:string,click?:()=>void,pressed?:WordpadToggle)=>(
    <button type="button" title={label} aria-label={label} aria-pressed={pressed} disabled={disabled||!click}
      onMouseDown={event=>event.preventDefault()} onClick={click}>{icon(key,fallback)}</button>
  );
  const largeButton=(label:string,key:string,fallback:string,click?:()=>void)=>(
    <button type="button" className="wordpad-ribbon__large-button" title={label} aria-label={label}
      disabled={disabled||!click} onMouseDown={event=>event.preventDefault()} onClick={click}>
      <span className="wordpad-ribbon__large-art" aria-hidden="true">{icon(key,fallback)}</span>
      <span>{label}</span>
    </button>
  );
  return <div className="wordpad-ribbon" data-test-wordpad-ribbon="">
    <nav className="wordpad-ribbon__tabs" aria-label="WordPad ribbon tabs">
      <button type="button" aria-expanded={fileOpen} disabled={disabled}
        onClick={()=>setFileOpen(open=>!open)}>File</button>
      <button type="button" aria-current="page" onClick={()=>setFileOpen(false)}>Home</button>
    </nav>
    {fileOpen?<div className="wordpad-ribbon__file" onKeyDown={event=>{if(event.key==="Escape")setFileOpen(false);}}>
      <div aria-label="File commands">{FILE_ACTIONS.map(([id,label,shortcut])=><button type="button" key={id}
        disabled={disabled||!onFileAction} onClick={()=>{setFileOpen(false);onFileAction?.(id);}}>
        {label}<kbd>{shortcut}</kbd></button>)}</div>
      <section aria-label="Recent documents">Recent documents</section>
    </div>:<div className="wordpad-ribbon__home">
      <RibbonGroup label="Clipboard">
        {button("Paste","ribbon-paste","Paste",onPaste)}
        {button("Cut","ribbon-cut","Cut",editor?()=>action(()=>editor.clipboard("cut")):undefined)}
        {button("Copy","ribbon-copy","Copy",editor?()=>action(()=>editor.clipboard("copy")):undefined)}
      </RibbonGroup>
      <RibbonGroup label="Font">
        <div className="wordpad-ribbon__row">
          <select className="wordpad-ribbon__font-family" aria-label="Font family" value={font??""} disabled={disabled||!editor}
            onChange={event=>{const value=event.target.value;action(()=>editor?.fontFamily(sourceWordpadFontCss(value))??false);}}>
            <option value="" disabled>Mixed / unavailable</option>
            {fonts.map(value=><option key={value} disabled={!FONTS.includes(value)}>{value}</option>)}
          </select>
          <select className="wordpad-ribbon__font-size" aria-label="Font size" value={size===null?"":String(size)} disabled={disabled||!editor}
            onChange={event=>changeSize(Number(event.target.value))}>
            <option value="" disabled>Mixed / unavailable</option>
            {sizes.map(value=><option key={value}>{value}</option>)}
          </select>
          {button("Grow font","ribbon-fontgrow","A+",editor&&size!==null&&sourceWordpadStepSize(size,1)!==size?()=>changeSize(sourceWordpadStepSize(size,1)):undefined)}
          {button("Shrink font","ribbon-fontshrink","A−",editor&&size!==null&&sourceWordpadStepSize(size,-1)!==size?()=>changeSize(sourceWordpadStepSize(size,-1)):undefined)}
        </div>
        <div className="wordpad-ribbon__row">
          {(["bold","italic","underline","strikeThrough","subscript","superscript"] as const).map((name,index)=>
            <span key={name}>{button(["Bold","Italic","Underline","Strikethrough","Subscript","Superscript"][index],
              "ribbon-font"+["bold","italic","underline","strike","sub","super"][index],
              ["B","I","U","abc","x₂","x²"][index],editor?()=>command(name):undefined,selection.marks[name])}</span>)}
          <label title="Highlight color">{icon("ribbon-fonthighlight","Highlight")}
            <input type="color" aria-label="Highlight color" value={highlight} disabled={disabled||!editor}
              onChange={event=>{const value=event.target.value;setHighlight(value);action(()=>editor?.highlightColor(value)??false);}}/>
          </label>
          <label title="Text color">{icon("ribbon-fontcolor","Color")}
            <input type="color" aria-label="Text color" value={color} disabled={disabled||!editor}
              onChange={event=>{const value=event.target.value;setColor(value);action(()=>editor?.textColor(value)??false);}}/>
          </label>
        </div>
      </RibbonGroup>
      <RibbonGroup label="Paragraph">
        <div className="wordpad-ribbon__row">
          {button("Decrease indent","ribbon-textdedent","←",editor?()=>action(()=>editor.indent(-1)):undefined)}
          {button("Increase indent","ribbon-textindent","→",editor?()=>action(()=>editor.indent(1)):undefined)}
          <label className="wordpad-ribbon__paragraph-picker" title="List style">{icon("ribbon-textlist","List")}
          <select aria-label="List style" value={selection.listType??""} disabled={disabled||!editor}
            onChange={event=>{const value=event.target.value;if(isWordpadListType(value))action(()=>editor?.listType(value)??false);}}>
            <option value="" disabled>List style</option>
            {SOURCE_WORDPAD_LIST_TYPES.map(type=><option key={type.value} value={type.value}>{type.label}</option>)}
          </select></label>
          <label className="wordpad-ribbon__paragraph-picker" title="Line spacing">{icon("ribbon-textlineheight","Spacing")}
          <select aria-label="Line spacing" value={selection.lineHeight??""} disabled={disabled||!editor}
            onChange={event=>{const value=event.target.value;if(isWordpadLineHeight(value))action(()=>editor?.lineHeight(value)??false);}}>
            <option value="" disabled>Spacing</option>
            {SOURCE_WORDPAD_LINE_HEIGHTS.map(value=><option key={value}>{value}</option>)}
          </select></label>
          <button type="button" title="Add 10pt space after paragraphs" aria-label="Toggle 10pt space after paragraphs" aria-pressed={selection.afterSpace}
            disabled={disabled||!editor} onMouseDown={event=>event.preventDefault()}
            onClick={()=>action(()=>editor?.toggleAfterSpace()??false)}>¶</button>
        </div>
        <div className="wordpad-ribbon__row">
          {(["Left","Center","Right","Full"] as const).map((name,index)=><span key={name}>
            {button(["Align left","Align center","Align right","Justify"][index],
              "ribbon-text"+["left","center","right","justify"][index],["≡","≡","≡","≡"][index],
              editor?()=>command(("justify"+name) as WordpadCommand):undefined,selection.alignment===null?"mixed":selection.alignment===(name==="Full"?"justify":name.toLowerCase()))}</span>)}
          {button("Paragraph dialog","ribbon-textdialog","…")}
        </div>
      </RibbonGroup>
      <RibbonGroup label="Insert" horizontal>
        {largeButton("Picture","photo","▧",onPicture)}
        {largeButton("Date and time","ribbon-datetime","◷",onDateTime)}
      </RibbonGroup>
    </div>}
  </div>;
}
