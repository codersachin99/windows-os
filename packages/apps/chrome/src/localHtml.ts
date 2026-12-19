import {normalizeFileUri,SOURCE_SYSTEM_DISK,SOURCE_GUEST_TRASH,matchesSourceKind} from "@windows-os/filesystem";

/** Local HTML is an explicit Guest VFS route, never a host file:// URL. */
export function sourceChromeLocalHtml(path:string):boolean{
  try{
    return path.startsWith(SOURCE_SYSTEM_DISK+"/") && normalizeFileUri(path)===path &&
      path!==SOURCE_GUEST_TRASH && !path.startsWith(SOURCE_GUEST_TRASH+"/") &&
      matchesSourceKind({name:path.split("/").pop()??"",type:"file"},"webpage");
  }catch{return false;}
}
const MAX_HTML_BYTES=2*1024*1024;
const HTML_TAGS=new Set([
  "article","aside","b","blockquote","br","caption","center","cite","code","dd","del",
  "details","div","dl","dt","em","figcaption","figure","footer","h1","h2","h3","h4","h5","h6",
  "header","hr","i","kbd","li","main","mark","nav","ol","p","pre","q","s","samp","section",
  "small","span","strong","sub","summary","sup","table","tbody","td","tfoot","th","thead","tr","u","ul","var"
]);
/** Static document preview: parse inertly, remove every active element and
 * attribute, then serialize into an independently sandboxed frame. No host
 * credentials, network resources, scripts, or cross-document navigation. */
export function sourceChromeHtmlPreview(bytes:Uint8Array):string{
  if(bytes.byteLength>MAX_HTML_BYTES)throw new Error("HTML preview is limited to 2 MiB.");
  const html=new TextDecoder("utf-8",{fatal:true}).decode(bytes);
  const template=document.createElement("template");
  template.innerHTML=html;
  for(const element of Array.from(template.content.querySelectorAll("*"))){
    if(element.namespaceURI!=="http://www.w3.org/1999/xhtml"||!HTML_TAGS.has(element.localName)){
      element.remove();
      continue;
    }
    for(const attribute of Array.from(element.attributes))element.removeAttributeNode(attribute);
  }
  return '<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; base-uri \'none\'; form-action \'none\'"></head><body>'+template.innerHTML+'</body></html>';
}
