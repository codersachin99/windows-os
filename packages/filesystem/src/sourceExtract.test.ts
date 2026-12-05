import {describe,it,expect} from "vitest";
import {zipSync} from "fflate";
import {
  VirtualFileStore,sourceCanExtractGuestZip,
  extractSourceGuestZip,createSourceGuestArchive,openSourceGuestZipDirectory
} from "./index";
import {SOURCE_GUEST_PROFILE} from "./sourceGuest";

const FOLDER=SOURCE_GUEST_PROFILE+"/Documents";
async function guest(storage?:{getItem(key:string):string|null;setItem(key:string,value:string):void}){
  const fs=new VirtualFileStore(storage);
  let uri="";
  for(const part of FOLDER.split("/").filter(Boolean)){
    uri+="/"+part;
    await fs.mkdir(uri);
  }
  return fs;
}
function zipped(members:Record<string,Uint8Array|string>){
  const zip=Object.create(null) as Record<string,Uint8Array>;
  for(const [name,value] of Object.entries(members)){
    zip[name]=typeof value==="string"?new TextEncoder().encode(value):value;
  }
  return zipSync(zip);
}

describe("frozen main.js Extract here / mounted Guest ZIP",()=>{
  it("unpacks nested binary files, UTF-8 text and empty directories atomically",async()=>{
    const fs=await guest();
    const binary=Uint8Array.from([0,255,1,2,0,250]);
    await fs.writeBytes(zipped({
      "Bundle/":new Uint8Array(0),
      "Bundle/Bytes.bin":binary,
      "Bundle/Nested/Hello.txt":"Hi 👋",
      "Bundle/Empty/":new Uint8Array(0)
    }),FOLDER+"/Bundle.zip");
    expect(sourceCanExtractGuestZip(FOLDER,FOLDER+"/Bundle.zip")).toBe(true);
    expect(await extractSourceGuestZip(fs,FOLDER,FOLDER+"/Bundle.zip"))
      .toEqual([FOLDER+"/Bundle"]);
    expect(await fs.readBytes(FOLDER+"/Bundle/Bytes.bin")).toEqual(binary);
    expect(await fs.read(FOLDER+"/Bundle/Nested/Hello.txt")).toBe("Hi 👋");
    expect(await fs.stat(FOLDER+"/Bundle/Empty")).toMatchObject({type:"directory"});
    expect(await fs.stat(FOLDER+"/Bundle.zip")).toMatchObject({type:"file"});
  });
  it("reads ZIP bytes produced by the matching Guest compression service",async()=>{
    const fs=await guest();
    await fs.write("roundtrip",FOLDER+"/Before.txt");
    const zippedPath=await createSourceGuestArchive(fs,FOLDER,[FOLDER+"/Before.txt"]);
    await fs.remove(FOLDER+"/Before.txt");
    expect(await extractSourceGuestZip(fs,FOLDER,zippedPath))
      .toEqual([FOLDER+"/Before.txt"]);
    expect(await fs.read(FOLDER+"/Before.txt")).toBe("roundtrip");
  });
  it("rejects existing files and folder conflicts without leaving partial output",async()=>{
    const fs=await guest();
    await fs.write("preserve",FOLDER+"/existing.txt");
    await fs.writeBytes(zipped({
      "Fresh/New.txt":"new","existing.txt":"clobber"
    }),FOLDER+"/Conflict.zip");
    await expect(extractSourceGuestZip(fs,FOLDER,FOLDER+"/Conflict.zip"))
      .rejects.toMatchObject({code:"EEXIST"});
    expect(await fs.stat(FOLDER+"/Fresh")).toBeNull();
    expect(await fs.read(FOLDER+"/existing.txt")).toBe("preserve");
  });
  it("rejects traversal, absolute Windows separators, duplicate case-folded names",async()=>{
    const fs=await guest();
    const invalid:Record<string,string>[]=[
      {"../escape.txt":"unsafe"},
      {"/absolute.txt":"unsafe"},
      {"folder\\bad.txt":"unsafe"},
      {"Dup.txt":"a","dup.txt":"b"}
    ];
    for(let i=0;i<invalid.length;i++){
      const archive=FOLDER+"/Bad"+i+".zip";
      await fs.writeBytes(zipped(invalid[i]),archive);
      await expect(extractSourceGuestZip(fs,FOLDER,archive))
        .rejects.toBeInstanceOf(Error);
      expect(await fs.stat(FOLDER+"/escape.txt")).toBeNull();
      expect(await fs.stat(FOLDER+"/Dup.txt")).toBeNull();
    }
  });
  it("denies missing, foreign or unsupported archive paths and bad ZIP data",async()=>{
    const fs=await guest();
    expect(sourceCanExtractGuestZip("/",FOLDER+"/Broken.zip")).toBe(false);
    expect(sourceCanExtractGuestZip(FOLDER,FOLDER+"/../Broken.zip")).toBe(false);
    expect(sourceCanExtractGuestZip(FOLDER,FOLDER+"/Broken.rar")).toBe(false);
    await expect(extractSourceGuestZip(fs,FOLDER,FOLDER+"/Missing.zip"))
      .rejects.toMatchObject({code:"ENOENT"});
    await fs.writeBytes(Uint8Array.from([1,2,3]),FOLDER+"/Broken.zip");
    await expect(extractSourceGuestZip(fs,FOLDER,FOLDER+"/Broken.zip"))
      .rejects.toBeInstanceOf(Error);
    expect((await fs.list(FOLDER)).map(file=>file.name)).toEqual(["Broken.zip"]);
  });
  it("rolls back a full extracted tree if Guest persistence runs out of space",async()=>{
    let fail=false;
    const fs=await guest({
      getItem:()=>null,
      setItem:()=>{if(fail)throw new Error("storage full");}
    });
    await fs.writeBytes(zipped({"Dir/Child.txt":"content"}),FOLDER+"/Quota.zip");
    fail=true;
    await expect(extractSourceGuestZip(fs,FOLDER,FOLDER+"/Quota.zip"))
      .rejects.toThrow("storage full");
    expect(await fs.stat(FOLDER+"/Dir")).toBeNull();
    expect(await fs.stat(FOLDER+"/Dir/Child.txt")).toBeNull();
  });
  it("does not enable extraction for a virtual root or other extensions",()=>{
    expect(sourceCanExtractGuestZip(FOLDER,FOLDER+"/Ready.zip")).toBe(true);
    expect(sourceCanExtractGuestZip(FOLDER,FOLDER+"/Ready.7z")).toBe(false);
    expect(sourceCanExtractGuestZip(FOLDER,FOLDER+"/Ready.rar")).toBe(false);
    expect(sourceCanExtractGuestZip(FOLDER,FOLDER+"/Nested/Ready.zip")).toBe(false);
    expect(sourceCanExtractGuestZip("/tmp","/tmp/Ready.zip")).toBe(false);
  });
});


describe("read-only mounted Guest ZIP directory",()=>{
  it("lists explicit and implicit directories and preserves exact member bytes without VFS writes",async()=>{
    const fs=await guest();
    const root=FOLDER+"/Browse.zip";
    const binary=Uint8Array.from([0,255,1,0,250]);
    const original=zipped({"Folder/Child.bin":binary,"Folder/Empty/":"","Note.txt":"hello"});
    await fs.writeBytes(original,root);
    const before=await fs.list(FOLDER);
    const zip=await openSourceGuestZipDirectory(fs,root);
    expect(zip.root).toBe(root);
    expect(zip.stat(root)?.type).toBe("directory");
    expect(zip.list(root).map(e=>[e.name,e.type])).toEqual([["Folder","directory"],["Note.txt","file"]]);
    expect(zip.list(root+"/Folder").map(e=>e.name)).toEqual(["Child.bin","Empty"]);
    expect(zip.list(root+"/Folder/Empty")).toEqual([]);
    expect(zip.stat(root+"/Folder/Child.bin")?.size).toBe(binary.length);
    const copy=zip.readBytes(root+"/Folder/Child.bin");
    copy[0]=99;
    expect(zip.readBytes(root+"/Folder/Child.bin")).toEqual(binary);
    const entry=zip.stat(root+"/Note.txt")!;
    entry.name="changed";
    expect(zip.stat(root+"/Note.txt")?.name).toBe("Note.txt");
    expect(await fs.list(FOLDER)).toEqual(before);
    expect(await fs.readBytes(root)).toEqual(original);
    expect(await fs.stat(root+"/Folder")).toBeNull();
    expect(zip.stat(FOLDER+"/Note.txt")).toBeNull();
    expect(zip.stat(root+"/Folder/../Note.txt")).toBeNull();
    expect(()=>zip.list(root+"/Note.txt")).toThrow("Not a ZIP folder");
    expect(()=>zip.readBytes(root+"/Folder")).toThrow("Cannot read a ZIP directory");
  });
  it("permits an empty ZIP view but keeps empty extraction rejected",async()=>{
    const fs=await guest();
    const root=FOLDER+"/Empty.zip";
    await fs.writeBytes(zipped({}),root);
    expect((await openSourceGuestZipDirectory(fs,root)).list(root)).toEqual([]);
    await expect(extractSourceGuestZip(fs,FOLDER,root)).rejects.toMatchObject({code:"EINVAL"});
  });
  it("shares path, collision and directory-data validation with extraction",async()=>{
    const fs=await guest();
    const bad=[{"../Escape.txt":"bad"},{"Folder/A.txt":"a","folder/B.txt":"b"},{"Folder/":"unexpected directory data"}];
    for(let i=0;i<bad.length;i++){
      const root=FOLDER+"/BadBrowse"+i+".zip";
      await fs.writeBytes(zipped(bad[i] as Record<string,string>),root);
      await expect(openSourceGuestZipDirectory(fs,root)).rejects.toBeInstanceOf(Error);
      await expect(extractSourceGuestZip(fs,FOLDER,root)).rejects.toBeInstanceOf(Error);
    }
    expect((await fs.list(FOLDER)).length).toBe(3);
  });
});
