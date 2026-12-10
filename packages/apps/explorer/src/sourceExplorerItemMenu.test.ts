import {describe,it,expect} from "vitest";
import type {FileEntry} from "@windows-os/filesystem";
import {
  sourceExplorerItemMenu,sourceExplorerDownloadableItems,
  SOURCE_EXPLORER_SEND_TO,sourceExplorerSendToMenu
} from "./sourceExplorerItemMenu";

const file=(name:string,type:"file"|"directory"="file"):FileEntry=>({
  uri:"/EXTERNAL/computer/drive0/Users/Guest/Documents/"+name,
  name,type,size:21,mtime:0
});
describe("pinned main.js ExplorerItemMenu, ordinary Computer files",()=>{
  it("follows original context order for ordinary TXT",()=>{
    const menu=sourceExplorerItemMenu({selected:[file("memo.txt")],canRecycle:true});
    expect(menu.map(item=>item.id)).toEqual([
      "open","send-to","download","cut","copy","delete","rename","properties"
    ]);
    expect(menu.filter(item=>item.disabled).map(item=>item.id))
      .toEqual(["properties"]);
  });
  it("keeps Send to source order and enables Desktop only for valid Guest mount",()=>{
    expect(SOURCE_EXPLORER_SEND_TO.map(item=>item.id))
      .toEqual(["compress","desktop"]);
    expect(sourceExplorerSendToMenu(false).every(item=>item.disabled)).toBe(true);
    expect(sourceExplorerSendToMenu(true).map(item=>[item.id,item.disabled]))
      .toEqual([["compress",true],["desktop",false]]);
    expect(sourceExplorerSendToMenu(true,true).map(item=>[item.id,item.disabled]))
      .toEqual([["compress",false],["desktop",false]]);
    expect(sourceExplorerSendToMenu(false,true).map(item=>[item.id,item.disabled]))
      .toEqual([["compress",false],["desktop",true]]);
  });
  it("does not download a directory or shortcut binary",()=>{
    expect(sourceExplorerItemMenu({
      selected:[file("Pictures","directory")],canRecycle:true
    }).map(item=>item.id)).toEqual([
      "open","send-to","cut","copy","delete","rename","properties"
    ]);
    expect(sourceExplorerDownloadableItems([
      file("Pictures","directory"),file("desktop.lnk"),file("memo.txt"),
      file("logo.webp")
    ]).map(item=>item.name)).toEqual(["memo.txt","logo.webp"]);
  });
  it("hides Open and Rename for multi-select and retains usable clipboard",()=>{
    expect(sourceExplorerItemMenu({
      selected:[file("a.txt"),file("b.rtf")],canRecycle:true
    }).map(item=>item.id)).toEqual([
      "send-to","download","cut","copy","delete","properties"
    ]);
  });
  it("shows but disables source extraction until an actual archive service exists",()=>{
    const menu=sourceExplorerItemMenu({
      selected:[file("compressed.zip")],canRecycle:true
    });
    expect(menu[0].id).toBe("open");
    expect(menu[1]).toEqual({
      id:"extract-here",label:"Extract here",disabled:true
    });
  });
  it("enables real ZIP extraction only with a mounted Guest archive service",()=>{
    const zip=sourceExplorerItemMenu({
      selected:[file("Compressed.zip")],canRecycle:true,canExtractGuestZip:true
    });
    expect(zip.find(item=>item.id==="extract-here"))
      .toEqual({id:"extract-here",label:"Extract here",disabled:false});
    for(const other of ["Compressed.rar","Compressed.7z","Compressed.tar","Compressed.gz","Compressed.zip.txt"]){
      for(const canExtractGuestZip of [false,true]){
        expect(sourceExplorerItemMenu({
          selected:[file(other)],canRecycle:true,canExtractGuestZip
        }).some(item=>item.id==="extract-here")).toBe(false);
      }
    }
    expect(sourceExplorerItemMenu({
      selected:[file("Folder.zip","directory")],canRecycle:true,canExtractGuestZip:true
    }).some(item=>item.id==="extract-here")).toBe(false);
    expect(sourceExplorerItemMenu({
      selected:[file("Compressed.zip"),file("Note.txt")],
      canRecycle:true,canExtractGuestZip:true
    }).some(item=>item.id==="extract-here")).toBe(false);
  });
  it("mirrors archive/Android restrictions without fake actions",()=>{
    expect(sourceExplorerItemMenu({
      selected:[file("memo.txt")],canRecycle:true,inArchive:true
    }).map(item=>[item.id,item.disabled])).toEqual([
      ["open",false],["download",false],["cut",true],["copy",true],
      ["delete",true],["properties",true]
    ]);
    expect(sourceExplorerItemMenu({
      selected:[file("memo.txt")],canRecycle:true,isAndroidFile:true
    }).some(item=>item.id==="download")).toBe(false);
  });
  it("protects actual mount roots but keeps ordinary descendants actionable",()=>{
    const root="/EXTERNAL/computer/drive0";
    const disk={...file("drive0","directory"),uri:root};
    const protectedRoots=["/EXTERNAL/computer",root];
    const menu=sourceExplorerItemMenu({selected:[disk],canRecycle:true,protectedRoots});
    expect(menu.find(item=>item.id==="open")?.disabled).toBe(false);
    for(const id of ["cut","copy","delete","rename"])
      expect(menu.find(item=>item.id===id)?.disabled).toBe(true);
    const mixed=sourceExplorerItemMenu({selected:[disk,file("memo.txt")],canRecycle:true,protectedRoots});
    for(const id of ["cut","copy","delete"])
      expect(mixed.find(item=>item.id===id)?.disabled).toBe(true);
    const ordinary=sourceExplorerItemMenu({selected:[file("memo.txt")],canRecycle:true,protectedRoots});
    for(const id of ["cut","copy","delete","rename"])
      expect(ordinary.find(item=>item.id===id)?.disabled).toBe(false);
  });
  it("disables deletion when no actual Guest Recycle Bin is mounted",()=>{
    expect(sourceExplorerItemMenu({
      selected:[file("a.txt")],canRecycle:false
    }).find(item=>item.id==="delete")?.disabled).toBe(true);
    expect(sourceExplorerItemMenu({selected:[],canRecycle:true})).toEqual([]);
  });
});
