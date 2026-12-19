import {normalizeFileUri,SOURCE_SYSTEM_DISK,SOURCE_GUEST_TRASH,type VirtualFileStore} from "@windows-os/filesystem";

export const WORDPAD_IMAGE_MAX_BYTES=2*1024*1024;
const MAX_PIXELS=16*1024*1024;
const MAX_SIDE=4096;
export const WORDPAD_DOCUMENT_MAX_PICTURES=32;
export const WORDPAD_DOCUMENT_MAX_IMAGE_PIXELS=32*1024*1024;
export interface WordpadPicture{src:string;width:number;height:number}

/** Width/height attributes use positive whole CSS pixels, not arbitrary CSS. */
export function sourceWordpadPictureDisplayDimension(value:string):boolean{
  return /^[1-9]\d{0,3}$/.test(value)&&Number(value)<=MAX_SIDE;
}
/** Count every image occurrence, including repeated copies of the same
 * encoded image, and use intrinsic rather than displayed dimensions. */
export class WordpadPictureBudget{
  private count=0;
  private pixels=0;
  add(picture:Pick<WordpadPicture,"width"|"height">):boolean{
    const {width,height}=picture;
    if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>MAX_SIDE||height>MAX_SIDE)return false;
    const pixels=width*height;
    if(this.count>=WORDPAD_DOCUMENT_MAX_PICTURES||this.pixels+pixels>WORDPAD_DOCUMENT_MAX_IMAGE_PIXELS)return false;
    this.count++;this.pixels+=pixels;return true;
  }
}
function dimensions(bytes:Uint8Array,mime:string):{width:number;height:number}|null{
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(mime==="image/png"){
    if(bytes.length<33||![137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n)||
      view.getUint32(8)!==13||view.getUint32(12)!==0x49484452)return null;
    // Reject animated PNG and truncated chunk structures. A full browser
    // decode remains required for a newly selected image.
    let offset=8,hasData=false,ended=false;
    while(offset+12<=bytes.length){
      const length=view.getUint32(offset),type=view.getUint32(offset+4);
      if(length>bytes.length-offset-12)return null;
      if(type===0x6163544c||type===0x6663544c||type===0x66644154)return null; // acTL/fcTL/fdAT
      if(type===0x49444154)hasData=true; // IDAT
      offset+=length+12;
      if(type===0x49454e44){ended=length===0&&offset===bytes.length;break;} // IEND
    }
    if(!hasData||!ended)return null;
    return {width:view.getUint32(16),height:view.getUint32(20)};
  }
  if(mime==="image/jpeg"){
    if(bytes.length<4||bytes[0]!==255||bytes[1]!==216)return null;
    let offset=2;
    while(offset+3<bytes.length){
      if(bytes[offset++]!==255)return null;
      while(bytes[offset]===255)offset++;
      const marker=bytes[offset++];
      if(marker===0xda||marker===0xd9)return null;
      if(offset+2>bytes.length)return null;
      const length=view.getUint16(offset);
      if(length<2||offset+length>bytes.length)return null;
      if([0xc0,0xc1,0xc2].includes(marker)){
        if(length<8)return null;
        return {height:view.getUint16(offset+3),width:view.getUint16(offset+5)};
      }
      offset+=length;
    }
  }
  return null;
}
function checkedDimensions(bytes:Uint8Array,mime:string){
  if(!bytes.length||bytes.length>WORDPAD_IMAGE_MAX_BYTES)return null;
  const size=dimensions(bytes,mime);
  return size&&size.width>0&&size.height>0&&size.width<=MAX_SIDE&&size.height<=MAX_SIDE&&size.width*size.height<=MAX_PIXELS?size:null;
}
export function sourceWordpadPictureData(src:string):WordpadPicture|null{
  // Check length before decoding to bound memory; no URLs other than
  // canonical base64 PNG/JPEG are accepted, regardless of filename.
  if(src.length>Math.ceil(WORDPAD_IMAGE_MAX_BYTES/3)*4+40)return null;
  const match=/^data:(image\/(?:png|jpeg));base64,([A-Za-z0-9+/]+={0,2})$/.exec(src);
  if(!match||match[2].length%4!==0)return null;
  try{
    const binary=atob(match[2]);
    if(btoa(binary)!==match[2])return null;
    const bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));
    const size=checkedDimensions(bytes,match[1]);
    return size?{src,...size}:null;
  }catch{return null;}
}
export async function readWordpadPicture(store:Pick<VirtualFileStore,"readBytes">,path:string):Promise<WordpadPicture>{
  const lower=path.toLowerCase();
  if(path!==normalizeFileUri(path)||!lower.startsWith(SOURCE_SYSTEM_DISK.toLowerCase()+"/")||
    lower===SOURCE_GUEST_TRASH.toLowerCase()||lower.startsWith(SOURCE_GUEST_TRASH.toLowerCase()+"/"))
    throw new Error("Choose a picture on the Guest system disk outside the Recycle Bin.");
  const mime=/\.png$/i.test(path)?"image/png":/\.jpe?g$/i.test(path)?"image/jpeg":null;
  if(!mime)throw new Error("WordPad currently supports PNG and JPEG pictures.");
  const bytes=await store.readBytes(path);
  const size=checkedDimensions(bytes,mime);
  if(!size)throw new Error("Invalid or oversized picture. Choose a PNG or JPEG up to 2 MiB and 4096 pixels per side.");
  let binary="";
  for(let offset=0;offset<bytes.length;offset+=8192)binary+=String.fromCharCode(...bytes.subarray(offset,offset+8192));
  return {src:"data:"+mime+";base64,"+btoa(binary),...size};
}
