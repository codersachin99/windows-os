/** Frozen wordpad.js Tiptap HTML persistence, reconstructed as safe nodes.
 * No imported nodes are attached to the live document. Only validated
 * embedded raster pictures are allowed; remote images and active content
 * remain explicitly omitted. */
import {sourceWordpadPictureData,sourceWordpadPictureDisplayDimension,WordpadPictureBudget,type WordpadPicture} from "./picture";
const TAGS=new Set(["p","div","span","strong","b","em","i","u","s","strike","sub","sup","br","hr",
  "h1","h2","h3","h4","h5","h6","blockquote","pre","code","ol","ul","li"]);
const DROP_SUBTREE=new Set(["script","style","iframe","object","embed","template","noscript","img","video","audio","link","meta","base","form","input","button","textarea","select"]);
const LIST_TYPES=new Set(["none","disc","decimal","lower-latin","upper-latin","lower-alpha","upper-alpha","lower-roman","upper-roman","circle","square"]);
const MAX_DEPTH=128;
export interface SourceWordpadMarkup {html:string;omitted:boolean}

function safeNumber(value:string,units:RegExp,max:number):boolean{
  const match=/^(\d+(?:\.\d+)?)([a-z%]*)$/i.exec(value);
  return !!match&&Number(match[1])<=max&&units.test(match[2]);
}
/** Only text/paragraph formatting; no positioning, arbitrary CSS, URLs
 * or custom properties. Reuse the browser CSS parser only on inert nodes. */
export function sourceWordpadStyleAllowed(property:string,value:string):boolean{
  switch(property){
    case "font-family":return value.length<=160&&/^[a-z0-9 ,'"-]+$/i.test(value);
    case "font-size":return safeNumber(value,/^(pt|px)$/,200);
    case "font-weight":return /^(normal|bold|[1-9]00)$/.test(value);
    case "font-style":return /^(normal|italic|oblique)$/.test(value);
    case "color":case "background-color":
      return /^(#[0-9a-f]{3,8}|[a-z]{1,24}|rgba?\([\d.,% /]+\))$/i.test(value);
    case "text-decoration":case "text-decoration-line":
      return /^(none|(?:underline|line-through)(?: (?:underline|line-through))?)$/.test(value);
    case "text-align":return /^(left|center|right|justify)$/.test(value);
    case "line-height":return safeNumber(value,/^(|pt|px|%)$/,200);
    case "margin-bottom":case "margin-top":case "margin-left":case "margin-right":case "text-indent":
      return safeNumber(value,/^(pt|px|)$/,200);
    case "padding-left":return safeNumber(value,/^px$/,224);
    case "list-style-type":return LIST_TYPES.has(value);
    default:return false;
  }
}
/** Parse in an inert template, then reconstruct an independent allowlisted
 * tree. The omission bit must be surfaced before saving over an import. */
export function sourceWordpadMarkup(input:string):SourceWordpadMarkup{
  const source=document.createElement("template");
  source.innerHTML=input;
  const output=document.createElement("div");
  let omitted=false;
  const pictureBudget=new WordpadPictureBudget();
  // Reuse validation within this reconstruction only; repeated occurrences
  // still consume the full picture budget. Never retain document data globally.
  const pictures=new Map<string,WordpadPicture>();
  const copy=(node:Node,parent:HTMLElement,depth:number):void=>{
    if(depth>MAX_DEPTH){omitted=true;return;}
    if(node.nodeType===Node.TEXT_NODE){
      parent.append(document.createTextNode(node.textContent??""));return;
    }
    if(node.nodeType!==Node.ELEMENT_NODE){omitted=true;return;}
    const element=node as HTMLElement;
    if(element.namespaceURI==="http://www.w3.org/1999/xhtml"&&element.localName==="img"){
      const src=element.getAttribute("src")??"";
      const picture=pictures.get(src)??sourceWordpadPictureData(src);
      if(!picture||!pictureBudget.add(picture)){omitted=true;return;}
      pictures.set(src,picture);
      const image=document.createElement("img");
      for(const attr of Array.from(element.attributes)){
        if(attr.name==="src")continue;
        // Chromium insertHTML carries the current inline font size onto
        // an inserted IMG when styleWithCSS is enabled. Preserve this
        // bounded inert property without accepting general image CSS.
        if(attr.name==="style"){
          for(let i=0;i<element.style.length;i++){
            const property=element.style.item(i),value=element.style.getPropertyValue(property).trim();
            if(property==="font-size"&&sourceWordpadStyleAllowed(property,value)&&!element.style.getPropertyPriority(property))
              image.style.setProperty(property,value);
            else omitted=true;
          }
          if(attr.value.trim()&&!element.style.length)omitted=true;
          continue;
        }
        if((attr.name==="alt"||attr.name==="title")&&attr.value.length<=1024){image.setAttribute(attr.name,attr.value);continue;}
        if((attr.name==="width"||attr.name==="height")&&sourceWordpadPictureDisplayDimension(attr.value)){image.setAttribute(attr.name,attr.value);continue;}
        omitted=true;
      }
      image.setAttribute("src",picture.src);
      parent.append(image);return;
    }
    if(element.namespaceURI!=="http://www.w3.org/1999/xhtml"||DROP_SUBTREE.has(element.localName)){
      omitted=true;return;
    }
    if(!TAGS.has(element.localName)){
      omitted=true;
      for(const child of Array.from(element.childNodes))copy(child,parent,depth+1);
      return;
    }
    const clean=document.createElement(element.localName);
    for(const attr of Array.from(element.attributes)){
      if(attr.name==="style"){
        for(let i=0;i<element.style.length;i++){
          const property=element.style.item(i),value=element.style.getPropertyValue(property).trim();
          if(sourceWordpadStyleAllowed(property,value)&&!element.style.getPropertyPriority(property))
            clean.style.setProperty(property,value);
          else omitted=true;
        }
        if(attr.value.trim()&&!element.style.length)omitted=true;
      }else if(attr.name==="class"&&element.localName==="ol"&&attr.value==="wordpad__editor-list"){
        clean.className=attr.value;
      }else if(attr.name==="start"&&element.localName==="ol"&&/^[1-9]\d{0,5}$/.test(attr.value)){
        clean.setAttribute("start",attr.value);
      }else omitted=true;
    }
    parent.append(clean);
    for(const child of Array.from(element.childNodes))copy(child,clean,depth+1);
  };
  for(const child of Array.from(source.content.childNodes))copy(child,output,0);
  return {html:output.innerHTML,omitted};
}
/** Plain text is escaped, never reinterpreted as markup. */
export function sourceWordpadPlainTextMarkup(input:string):string{
  const output=document.createElement("div");
  for(const line of input.replace(/\r\n?/g,"\n").split("\n")){
    const paragraph=document.createElement("p");
    if(line)paragraph.textContent=line;else paragraph.append(document.createElement("br"));
    output.append(paragraph);
  }
  return output.innerHTML;
}
