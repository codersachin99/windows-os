import {FileStoreError,getFileName,normalizeFileUri,SOURCE_SYSTEM_DISK,SOURCE_GUEST_TRASH,type VirtualFileStore} from "@windows-os/filesystem";

/** Frozen wordpad.js 42b0 stores Tiptap HTML even when the extension is .rtf.
 * The raw representation is intentionally opaque at this boundary: a future
 * editor must parse/sanitize it before rendering and serialize its own output.
 * Never pass arbitrary document content to innerHTML. */
export const SOURCE_WORDPAD_FILE_TYPES=Object.freeze({
  rtf:"Rich Text Format (*.rtf)",
  txt:"Text Documents (*.txt)"
});
export const SOURCE_WORDPAD_INITIAL=Object.freeze({fileName:"Document",path:null,content:null});
export interface SourceWordpadDocument {
  fileName:string;
  path:string|null;
  content:string|null;
}
export type SourceWordpadStorage=Pick<VirtualFileStore,"readBytes">;
const MAX_DOCUMENT_BYTES=8*1024*1024;

/** Lossless UTF-8 read; real RTF requires a distinct importer and must not
 * be silently opened/saved as legacy HTML. Check the header on bytes before
 * decoding because real RTF can contain non-UTF-8 ANSI data. */
export async function readSourceWordpadDocument(store:SourceWordpadStorage,path:string):Promise<SourceWordpadDocument>{
  const bytes=await store.readBytes(path);
  if(bytes.byteLength>MAX_DOCUMENT_BYTES)
    throw new FileStoreError("EINVAL","WordPad document exceeds the 8 MiB import limit.");
  const prefix=new TextDecoder().decode(bytes.subarray(0,256)).trimStart();
  if(/^\{\\rtf(?:\d|\b)/i.test(prefix))
    throw new FileStoreError("EINVAL","Standard RTF import is not supported yet; original document left unchanged.");
  let content:string;
  try{
    content=new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(bytes);
    if(content.includes("\0"))throw new Error("NUL in document");
  }catch{
    throw new FileStoreError("EINVAL","WordPad document is not supported UTF-8 text.");
  }
  return {fileName:getFileName(path),path,content};
}

/** Source Alt+N clean() only clears the content. Preserve this observed
 * behavior in the source model; the editor must separately decide how to
 * expose destructive actions and Save/Save As confirmation. */
export function sourceWordpadClean(document:SourceWordpadDocument):SourceWordpadDocument{
  return {...document,content:""};
}


/** The shell workflow operates only on actual Guest document paths. */
export function sourceWordpadDocumentPath(path:string):boolean{
  try{
    const lower=path.toLowerCase();
    return path===normalizeFileUri(path)&&lower.startsWith(SOURCE_SYSTEM_DISK.toLowerCase()+"/")&&
      lower!==SOURCE_GUEST_TRASH.toLowerCase()&&!lower.startsWith(SOURCE_GUEST_TRASH.toLowerCase()+"/")&&
      /\.(?:[^.]*rtf|txt)$/i.test(getFileName(path));
  }catch{return false;}
}

/** Original Save stores the HTML string even for TXT. The omission guard is
 * an explicit migration safety adapter: a partial import can only be saved
 * to a different name, never over its original path. */
export async function writeSourceWordpadDocument(
  store:Pick<VirtualFileStore,"write">,path:string,html:string,
  options:{protectedPath?:string|null}={}
):Promise<SourceWordpadDocument>{
  if(!sourceWordpadDocumentPath(path))throw new FileStoreError("EINVAL","Choose a Guest RTF or TXT document outside the Recycle Bin.");
  if(options.protectedPath&&options.protectedPath.toLowerCase()===path.toLowerCase())
    throw new FileStoreError("EINVAL","Unsupported imported content: save a copy under a different name.");
  if(new TextEncoder().encode(html).byteLength>MAX_DOCUMENT_BYTES)
    throw new FileStoreError("EINVAL","WordPad document exceeds the 8 MiB save limit.");
  await store.write(html,path);
  return {fileName:getFileName(path),path,content:html};
}
