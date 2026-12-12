import {isWordpadListType,isWordpadLineHeight,type WordpadListType,type WordpadLineHeight} from "./paragraph";
import {SOURCE_WORDPAD_DEFAULT_FONT,sourceWordpadFontLabel} from "./fonts";
export const WORDPAD_MARKS=["bold","italic","underline","strikeThrough","subscript","superscript"] as const;
export type WordpadMark=typeof WORDPAD_MARKS[number];
export type WordpadToggle=boolean|"mixed";
export type WordpadAlignment="left"|"center"|"right"|"justify";
export interface WordpadSelectionState{
  fontFamily:string|null;
  fontSize:number|null;
  marks:Record<WordpadMark,WordpadToggle>;
  alignment:WordpadAlignment|null;
  listType:WordpadListType|null;
  lineHeight:WordpadLineHeight|null;
  afterSpace:WordpadToggle;
}
export const DEFAULT_WORDPAD_SELECTION:WordpadSelectionState={
  fontFamily:SOURCE_WORDPAD_DEFAULT_FONT,fontSize:11,
  marks:{bold:false,italic:false,underline:false,strikeThrough:false,subscript:false,superscript:false},
  alignment:"left",listType:"none",lineHeight:"1.15",afterSpace:true
};
function common<T>(values:T[]):T|null{
  return values.length&&values.every(value=>value===values[0])?values[0]:null;
}
function toggle(values:boolean[]):WordpadToggle{return common(values)??"mixed";}
function family(value:string):string|null{
  const first=value.split(",")[0]?.trim().replace(/^["']|["']$/g,"");
  return first?sourceWordpadFontLabel(first):null;
}
function points(value:string):number|null{
  const px=parseFloat(value);
  if(!Number.isFinite(px)||px<=0)return null;
  return Math.round(px*0.75*100)/100;
}
const MAX_RUNS=512;
/** Read only the selected runs within this editor. Do not query global
 * browser command state for an inactive editor or move its selection. */
export function readWordpadSelection(host:HTMLElement,range:Range):WordpadSelectionState|null{
  if(!host.contains(range.startContainer)||!host.contains(range.endContainer))return null;
  const elements=new Set<HTMLElement>();
  const add=(node:Node)=>{const element=node.nodeType===Node.ELEMENT_NODE?node as HTMLElement:node.parentElement;if(element&&host.contains(element))elements.add(element);};
  if(range.collapsed){
    add(range.startContainer);
  }else{
    const walker=document.createTreeWalker(host,NodeFilter.SHOW_TEXT);
    let runs=0;
    for(let node=walker.nextNode();node;node=walker.nextNode()){
      if(!node.textContent||!range.intersectsNode(node)||
        (node===range.startContainer&&range.startOffset===node.textContent.length)||
        (node===range.endContainer&&range.endOffset===0))continue;
      if(++runs>MAX_RUNS)return {...DEFAULT_WORDPAD_SELECTION,fontFamily:null,fontSize:null,alignment:null,listType:null,lineHeight:null,afterSpace:"mixed",
        marks:{bold:"mixed",italic:"mixed",underline:"mixed",strikeThrough:"mixed",subscript:"mixed",superscript:"mixed"}};
      add(node);
    }
    if(!elements.size)add(range.startContainer);
  }
  if(!elements.size)return null;
  const entries=Array.from(elements,element=>{
    const style=getComputedStyle(element);
    const block=element.closest("p,h1,h2,h3,h4,h5,h6,li,div");
    const blockStyle=getComputedStyle(block&&host.contains(block)?block:host);
    const list=element.closest("ol,ul");
    const listValue=list&&host.contains(list)?getComputedStyle(list).listStyleType:"none";
    const ratio=parseFloat(blockStyle.lineHeight)/parseFloat(blockStyle.fontSize);
    const lineHeight=["1.0","1.15","1.5","2"].find(value=>Math.abs(Number(value)-ratio)<0.02);
    let underline=false,strikeThrough=false,subscript=false,superscript=false;
    for(let ancestor:HTMLElement|null=element;ancestor&&host.contains(ancestor);ancestor=ancestor.parentElement){
      const css=getComputedStyle(ancestor);
      underline||=css.textDecorationLine.includes("underline");
      strikeThrough||=css.textDecorationLine.includes("line-through");
      subscript||=ancestor.localName==="sub"||css.verticalAlign==="sub";
      superscript||=ancestor.localName==="sup"||css.verticalAlign==="super";
    }
    const align=blockStyle.textAlign==="start"?"left":blockStyle.textAlign==="end"?"right":blockStyle.textAlign;
    return {fontFamily:family(style.fontFamily),fontSize:points(style.fontSize),
      marks:{bold:style.fontWeight==="bold"||Number(style.fontWeight)>=600,italic:style.fontStyle!=="normal",underline,strikeThrough,subscript,superscript},
      alignment:["left","center","right","justify"].includes(align)?align as WordpadAlignment:null,
      listType:isWordpadListType(listValue)?listValue:null,
      lineHeight:lineHeight&&isWordpadLineHeight(lineHeight)?lineHeight:null,
      afterSpace:parseFloat(blockStyle.marginBottom)>0};
  });
  return {fontFamily:common(entries.map(entry=>entry.fontFamily)),fontSize:common(entries.map(entry=>entry.fontSize)),
    marks:Object.fromEntries(WORDPAD_MARKS.map(mark=>[mark,toggle(entries.map(entry=>entry.marks[mark]))])) as WordpadSelectionState["marks"],
    alignment:common(entries.map(entry=>entry.alignment)),listType:common(entries.map(entry=>entry.listType)),
    lineHeight:common(entries.map(entry=>entry.lineHeight)),afterSpace:toggle(entries.map(entry=>entry.afterSpace))};
}

/** Native pending typing marks are not necessarily represented by a DOM
 * element yet. Consult command state only for this editor's live caret,
 * never for a remembered range or a selection in another window. */
export function readWordpadCaretMarks(host:HTMLElement,range:Range,state:WordpadSelectionState):WordpadSelectionState{
  const doc=host.ownerDocument,selection=doc.getSelection();
  if(!range.collapsed||doc.activeElement!==host||!selection?.rangeCount)return state;
  const current=selection.getRangeAt(0);
  if(!current.collapsed||!host.contains(current.startContainer)||
    current.startContainer!==range.startContainer||current.startOffset!==range.startOffset)return state;
  const marks={...state.marks};
  for(const mark of WORDPAD_MARKS){
    if(doc.queryCommandSupported(mark))marks[mark]=doc.queryCommandState(mark);
  }
  return {...state,marks};
}
