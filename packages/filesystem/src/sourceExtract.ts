import {unzipSync} from "fflate";
import {
  FileStoreError, getParentDirectory, normalizeFileUri, getFileName, type FileEntry, type VirtualFileStore
} from "./index";
import {
  SOURCE_GUEST_ZIP_MAX_BYTES, SOURCE_GUEST_ZIP_MAX_DEPTH,
  SOURCE_GUEST_ZIP_MAX_ITEMS
} from "./sourceArchive";
import {SOURCE_COMPUTER_ROOT} from "./sourceGuest";

/**
 * Pinned legacy-win7 main.js ExplorerItemMenu "Extract here" invokes the
 * source extractHere(path) handler. Only genuine ZIP files inside the mounted
 * Guest VFS are supported in this slice. RAR/7z/tar/gz remain disabled.
 * No host path, silent overwrite, partial extraction or traversal is allowed.
 */
type ExtractStore=Pick<VirtualFileStore,
  "stat"|"readBytes"|"createTreeAtomic">;
type TreeMember=
  | {path:string;type:"directory"}
  | {path:string;type:"file";content:Uint8Array|string};

export function sourceCanExtractGuestZip(folder:string,archivePath:string):boolean{
  try{
    return folder.startsWith(SOURCE_COMPUTER_ROOT+"/") &&
      folder===normalizeFileUri(folder) &&
      archivePath===normalizeFileUri(archivePath) &&
      getParentDirectory(archivePath)===folder &&
      /\.zip$/i.test(archivePath);
  }catch{return false;}
}

function safeZipName(name:string):{parts:string[];directory:boolean}{
  const directory=name.endsWith("/");
  if(!name || name.startsWith("/") || name.includes("\\") ||
     /[\x00-\x1f\x7f:]/.test(name)){
    throw new FileStoreError("EINVAL","Unsafe ZIP member path");
  }
  const parts=name.split("/");
  if(directory)parts.pop();
  if(!parts.length || parts.length>SOURCE_GUEST_ZIP_MAX_DEPTH ||
     parts.some(part=>!part || part==="." || part===".." || /[. ]$/.test(part) ||
       ["__proto__","constructor","prototype"].includes(part.toLowerCase()))){
    throw new FileStoreError("EINVAL","Unsafe ZIP member nesting");
  }
  return {parts,directory};
}

/** Keep UTF-8 text-backed Guest documents readable by Notepad while retaining
 * the original ZIP bytes. Unrecognized or non-UTF8 files stay binary-backed. */
function sourceExtractedContent(name:string,bytes:Uint8Array):Uint8Array|string{
  if(!/\.(txt|md|csv|json|xml|ini|log|bat|cmd|js|ts|html|css|yaml|yml|svg|lnk)$/i.test(name))
    return bytes;
  try{
    const text=new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(bytes);
    const encoded=new TextEncoder().encode(text);
    if(encoded.byteLength!==bytes.byteLength ||
       encoded.some((value,index)=>value!==bytes[index]))return bytes;
    return text;
  }catch{return bytes;}
}

/** Shared bounded decoder for extraction and read-only archive navigation.
 * Destination prefix is a logical namespace; decoding never writes to VFS. */
async function readGuestZipTree(
  store:Pick<VirtualFileStore,"readBytes">,archive:FileEntry,archivePath:string,folder:string
):Promise<Map<string,TreeMember>>{
  if(archive.size>SOURCE_GUEST_ZIP_MAX_BYTES){
    throw new FileStoreError("EINVAL","Guest ZIP is over the 32 MiB safety limit");
  }
  const bytes=await store.readBytes(archivePath);
  if(bytes.byteLength>SOURCE_GUEST_ZIP_MAX_BYTES){
    throw new FileStoreError("EINVAL","Guest ZIP is over the 32 MiB safety limit");
  }

  let count=0,totalBytes=0;
  const seenZipEntries=new Set<string>();
  // fflate's filter visits ZIP metadata before inflating the member. Reject
  // archive bombs by limiting claimed uncompressed bytes before allocation.
  const extracted=unzipSync(bytes,{filter:info=>{
    if(++count>SOURCE_GUEST_ZIP_MAX_ITEMS){
      throw new FileStoreError("EINVAL","ZIP item count safety limit exceeded");
    }
    const {parts,directory}=safeZipName(info.name);
    const key=parts.join("/").toLowerCase();
    if(seenZipEntries.has(key)){
      throw new FileStoreError("EEXIST","Duplicate ZIP member name");
    }
    seenZipEntries.add(key);
    if(directory&&info.originalSize!==0){
      throw new FileStoreError("EINVAL","ZIP directory contains unexpected data");
    }
    if(!directory){
      if(!Number.isSafeInteger(info.originalSize) || info.originalSize<0 ||
         totalBytes+info.originalSize>SOURCE_GUEST_ZIP_MAX_BYTES){
        throw new FileStoreError("EINVAL","ZIP expansion safety limit exceeded");
      }
      totalBytes+=info.originalSize;
    }
    return true;
  }});
  const tree=new Map<string,TreeMember>();
  const lowerNames=new Map<string,string>();
  let actualBytes=0;

  function stageDirectory(parts:readonly string[]):void{
    const relative=parts.join("/");
    const key=relative.toLowerCase();
    const existing=lowerNames.get(key);
    if(existing && existing!==relative){
      throw new FileStoreError("EEXIST","ZIP includes ambiguous folder names");
    }
    const prior=tree.get(relative);
    if(prior?.type==="file"){
      throw new FileStoreError("EEXIST","ZIP file/directory path conflict");
    }
    if(!prior)tree.set(relative,{path:folder+"/"+relative,type:"directory"});
    lowerNames.set(key,relative);
  }

  for(const [name,content] of Object.entries(extracted)){
    const {parts,directory}=safeZipName(name);
    for(let i=1;i<parts.length;i++)stageDirectory(parts.slice(0,i));
    if(directory){
      stageDirectory(parts);
      continue;
    }
    const relative=parts.join("/");
    const key=relative.toLowerCase();
    if(lowerNames.has(key)){
      throw new FileStoreError("EEXIST","ZIP file/directory name collision");
    }
    actualBytes+=content.byteLength;
    if(actualBytes>SOURCE_GUEST_ZIP_MAX_BYTES){
      throw new FileStoreError("EINVAL","ZIP expansion safety limit exceeded");
    }
    tree.set(relative,{path:folder+"/"+relative,type:"file",
      content:sourceExtractedContent(relative,content)});
    lowerNames.set(key,relative);
  }
  if(tree.size>SOURCE_GUEST_ZIP_MAX_ITEMS){
    throw new FileStoreError("EINVAL","ZIP extracted tree safety limit exceeded");
  }
  return tree;
}

export async function extractSourceGuestZip(
  store:ExtractStore,folder:string,archivePath:string
):Promise<string[]>{
  if(!sourceCanExtractGuestZip(folder,archivePath)){
    throw new FileStoreError("EINVAL","Choose a ZIP in the mounted Guest folder");
  }
  const destination=await store.stat(folder);
  const archive=await store.stat(archivePath);
  if(destination?.type!=="directory" || !archive || archive.type!=="file" ||
     archive.originalPath){
    throw new FileStoreError("ENOENT","Guest ZIP or destination is unavailable");
  }
  const tree=await readGuestZipTree(store,archive,archivePath,folder);
  // A single create-only VFS transaction covers implicit folders, explicit
  // empty folders and exact binary contents; no user file can be overwritten.
  if(!tree.size)throw new FileStoreError("EINVAL","The ZIP contains no files");
  await store.createTreeAtomic([...tree.values()]);
  const roots=[...new Set([...tree.keys()].map(name=>name.split("/")[0]))];
  return roots.map(name=>folder+"/"+name);
}

/** Immutable, bounded ZIP namespace. Member paths are virtual and never
 * published to the backing VFS. The Explorer session adapter is a separate
 * integration; this object deliberately exposes no mutation methods. */
export interface SourceGuestZipDirectory{
  readonly root:string;
  stat(path:string):FileEntry|null;
  list(path:string):FileEntry[];
  readBytes(path:string):Uint8Array;
}
export async function openSourceGuestZipDirectory(
  store:Pick<VirtualFileStore,"stat"|"readBytes">,archivePath:string
):Promise<SourceGuestZipDirectory>{
  if(!sourceCanExtractGuestZip(getParentDirectory(archivePath),archivePath))
    throw new FileStoreError("EINVAL","Choose a ZIP in the mounted Guest folder");
  const archive=await store.stat(archivePath);
  if(!archive||archive.type!=="file"||archive.originalPath)
    throw new FileStoreError("ENOENT","Guest ZIP is unavailable");
  const tree=await readGuestZipTree(store,archive,archivePath,archivePath);
  const entries=new Map<string,FileEntry>();
  const bytes=new Map<string,Uint8Array>();
  entries.set(archivePath,{uri:archivePath,name:getFileName(archivePath),type:"directory",size:0,mtime:archive.mtime});
  for(const member of tree.values()){
    const content=member.type==="file"
      ?typeof member.content==="string"?new TextEncoder().encode(member.content):member.content
      :undefined;
    entries.set(member.path,{uri:member.path,name:getFileName(member.path),type:member.type,
      size:content?.byteLength??0,mtime:archive.mtime});
    if(content)bytes.set(member.path,content);
  }
  const lookup=(path:string)=>path===normalizeFileUri(path)?entries.get(path):undefined;
  return {
    root:archivePath,
    stat(path){const entry=lookup(path);return entry?{...entry}:null;},
    list(path){
      const entry=lookup(path);
      if(!entry)throw new FileStoreError("ENOENT","ZIP folder not found");
      if(entry.type!=="directory")throw new FileStoreError("ENOTDIR","Not a ZIP folder");
      return [...entries.values()].filter(item=>item.uri!==archivePath&&getParentDirectory(item.uri)===path)
        .map(item=>({...item}));
    },
    readBytes(path){
      const entry=lookup(path);
      if(!entry)throw new FileStoreError("ENOENT","ZIP member not found");
      if(entry.type!=="file")throw new FileStoreError("EISDIR","Cannot read a ZIP directory");
      return bytes.get(path)!.slice();
    }
  };
}
