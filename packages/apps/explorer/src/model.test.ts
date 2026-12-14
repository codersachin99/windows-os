import { describe, it, expect } from "vitest";
import { VirtualFileStore, SOURCE_GUEST_PROFILE, createSourceGuestArchive } from "@windows-os/filesystem";
import { ExplorerSession } from "./model";

describe("source-following Explorer navigation contract", () => {
  it("navigates folders with history, back, forward and up", async () => {
    const fs = new VirtualFileStore();
    await fs.mkdir("/users");
    await fs.mkdir("/users/Guest");
    const explorer = new ExplorerSession(fs);
    await explorer.refresh();
    expect(explorer.visible().map(x => x.name)).toEqual(["users"]);
    await explorer.open("/users");
    await explorer.open("/users/Guest");
    expect(explorer.snapshot()).toMatchObject({ path: "/users/Guest", canGoBack: true, canGoForward: false });
    await explorer.back();
    expect(explorer.snapshot().path).toBe("/users");
    await explorer.back();
    expect(explorer.snapshot()).toMatchObject({ path: "/", canGoBack: false, canGoForward: true });
    await explorer.forward();
    expect(explorer.snapshot().path).toBe("/users");
    await explorer.up();
    expect(explorer.snapshot().path).toBe("/");
    explorer.close();
  });
  it("keeps virtual search history separate from storage paths and replaces edited queries",async()=>{
    const fs=new VirtualFileStore();
    await fs.mkdir("/Guest");
    await fs.mkdir("/Guest/Documents");
    const explorer=new ExplorerSession(fs,"/Guest/Documents");
    await explorer.refresh();
    explorer.searchVirtual("a","/Guest/Documents");
    explorer.searchVirtual("alpha","/Guest/Documents");
    explorer.searchVirtual("alpha","/Guest",true);
    explorer.searchVirtual("alpha",null,true);
    expect(explorer.snapshot()).toMatchObject({path:"/Guest/Documents",search:"alpha",virtualSearchScope:null,canGoBack:true});
    await explorer.back();
    expect(explorer.snapshot()).toMatchObject({search:"alpha",virtualSearchScope:"/Guest",canGoForward:true});
    await explorer.back();
    expect(explorer.snapshot()).toMatchObject({search:"alpha",virtualSearchScope:"/Guest/Documents"});
    await explorer.back();
    expect(explorer.snapshot()).toMatchObject({path:"/Guest/Documents",search:"",canGoBack:false});
    expect(explorer.snapshot().virtualSearchScope).toBeUndefined();
    await explorer.forward();
    await explorer.forward();
    await explorer.forward();
    await explorer.clearVirtualSearch("/");
    expect(explorer.snapshot()).toMatchObject({path:"/",search:"",canGoBack:true,canGoForward:false});
    expect(explorer.snapshot().virtualSearchScope).toBeUndefined();
    await explorer.back();
    expect(explorer.snapshot().virtualSearchScope).toBe("/Guest");
    await explorer.open("/Guest/Documents");
    expect(explorer.snapshot().canGoForward).toBe(false);
    explorer.close();
  });
  it("clearing a local query goes back and retains the query in forward history",async()=>{
    const fs=new VirtualFileStore();
    await fs.mkdir("/Documents");
    const explorer=new ExplorerSession(fs,"/Documents");
    explorer.searchVirtual("alpha","/Documents");
    await explorer.clearVirtualSearch("/");
    expect(explorer.snapshot()).toMatchObject({search:"",canGoBack:false,canGoForward:true});
    await explorer.forward();
    expect(explorer.snapshot()).toMatchObject({search:"alpha",virtualSearchScope:"/Documents"});
    explorer.close();
  });
  it("starts a direct classic search without a phantom preceding folder and restores its options",async()=>{
    const fs=new VirtualFileStore();
    await fs.mkdir("/Docs");
    const explorer=new ExplorerSession(fs,"/Docs",undefined,{
      text:"",scope:"/Docs",namePattern:"*.txt",subfolders:false
    });
    expect(explorer.snapshot()).toMatchObject({search:"",virtualSearchScope:"/Docs",
      virtualSearchOptions:{namePattern:"*.txt",subfolders:false},canGoBack:false});
    await explorer.open("/");
    expect(explorer.snapshot().virtualSearchOptions).toBeUndefined();
    await explorer.back();
    expect(explorer.snapshot()).toMatchObject({virtualSearchScope:"/Docs",
      virtualSearchOptions:{namePattern:"*.txt",subfolders:false}});
    await explorer.clearVirtualSearch("/");
    expect(explorer.snapshot().path).toBe("/Docs");
    expect(explorer.snapshot().virtualSearchScope).toBeUndefined();
    expect(explorer.snapshot().virtualSearchOptions).toBeUndefined();
    explorer.close();
  });
  it("rejects virtual scopes outside the hoisted Bin",async()=>{
    const fs=new VirtualFileStore();
    await fs.mkdir("/Bin");
    const explorer=new ExplorerSession(fs,"/Bin","/Bin");
    expect(()=>explorer.searchVirtual("alpha",null)).toThrow(/outside/);
    expect(()=>explorer.searchVirtual("alpha","/")).toThrow(/outside/);
    explorer.searchVirtual("alpha","/Bin");
    expect(explorer.snapshot().virtualSearchScope).toBe("/Bin");
    explorer.close();
  });
  it("filters actual files and supports source view modes and selection", async () => {
    const fs = new VirtualFileStore();
    await fs.write("a", "/alpha.txt");
    await fs.write("b", "/beta.txt");
    const explorer = new ExplorerSession(fs);
    await explorer.refresh();
    // Original webpack cb81 initializes every Computer session in Tiles.
    expect(explorer.snapshot().viewMode).toBe("tiles");
    explorer.search("ALP");
    expect(explorer.visible().map(x => x.name)).toEqual(["alpha.txt"]);
    explorer.selectAll();
    expect(explorer.snapshot().selected).toEqual(["/alpha.txt"]);
    explorer.setViewMode("tiles");
    expect(explorer.snapshot().viewMode).toBe("tiles");
    explorer.setViewMode("extra-large-icons");
    expect(explorer.snapshot().viewMode).toBe("extra-large-icons");
    explorer.select("/alpha.txt");
    explorer.select("/beta.txt", true);
    expect(explorer.snapshot().selected).toEqual(["/alpha.txt", "/beta.txt"]);
    explorer.select("/alpha.txt", true);
    expect(explorer.snapshot().selected).toEqual(["/beta.txt"]);
    explorer.close();
  });
  it("uses displayed range order and resets the selection anchor on navigation",async()=>{
    const fs=new VirtualFileStore();
    await fs.mkdir("/folder");
    for(const name of ["a","b","c"])await fs.write(name,"/"+name+".txt");
    const explorer=new ExplorerSession(fs);
    await explorer.refresh();
    const order=["/c.txt","/b.txt","/a.txt"];
    explorer.pick("/c.txt",{order});
    explorer.pick("/a.txt",{order,range:true});
    expect(explorer.snapshot().selected).toEqual(order);
    explorer.clearSelection();
    explorer.pick("/a.txt",{order,range:true});
    expect(explorer.snapshot().selected).toEqual(["/a.txt"]);
    await explorer.open("/folder");
    await explorer.back();
    explorer.pick("/c.txt",{order,range:true});
    expect(explorer.snapshot().selected).toEqual(["/c.txt"]);
    explorer.close();
  });
  it("refreshes automatically when a shared Notepad document is written", async () => {
    const fs = new VirtualFileStore();
    const explorer = new ExplorerSession(fs);
    const disconnect = explorer.connect();
    await explorer.refresh();
    const states: number[] = [];
    explorer.subscribe(s => { if (!s.busy) states.push(s.items.length); });
    await fs.write("Notepad content", "/written.txt");
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(explorer.visible().map(x => x.name)).toEqual(["written.txt"]);
    expect(states).toContain(1);
    disconnect();
    explorer.close();
  });
  it("creates and renames folders without writing to host filesystem", async () => {
    const fs = new VirtualFileStore();
    const explorer = new ExplorerSession(fs);
    await explorer.createFolder("Documents");
    await explorer.rename("/Documents", "Notes");
    expect(await fs.stat("/Notes")).toMatchObject({ name: "Notes", type: "directory" });
    expect(await fs.stat("/Documents")).toBeNull();
    await expect(explorer.createFolder("../bad")).rejects.toMatchObject({ code: "EINVAL" });
    explorer.close();
  });
  it("keeps source Recycle Bin Explorer within its hoisted trashPath", async () => {
    const fs = new VirtualFileStore();
    await fs.mkdir("/system");
    await fs.mkdir("/system/trash");
    await fs.mkdir("/system/trash/Sub");
    const explorer = new ExplorerSession(fs, "/system/trash", "/system/trash");
    await explorer.refresh();
    await explorer.up();
    expect(explorer.snapshot().path).toBe("/system/trash");
    await expect(explorer.open("/system")).rejects.toMatchObject({ code: "EINVAL" });
    await explorer.open("/system/trash/Sub");
    await explorer.up();
    expect(explorer.snapshot().path).toBe("/system/trash");
    explorer.close();
  });
  it("rejects opening files as folders without changing active path", async () => {
    const fs = new VirtualFileStore();
    await fs.write("text", "/note.txt");
    const explorer = new ExplorerSession(fs);
    await explorer.refresh();
    await expect(explorer.open("/note.txt")).rejects.toMatchObject({ code: "ENOTDIR" });
    expect(explorer.snapshot().path).toBe("/");
    explorer.close();
  });
});


describe("read-only Guest ZIP navigation history",()=>{
  async function fixture(){
    const fs=new VirtualFileStore();
    const folder=SOURCE_GUEST_PROFILE+"/Documents";
    let current="";
    for(const part of folder.split("/").filter(Boolean)){
      current+="/"+part;
      await fs.mkdir(current);
    }
    await fs.mkdir(folder+"/Nested");
    await fs.mkdir(folder+"/Nested/Empty");
    const bytes=Uint8Array.from([0,255,1,9,0]);
    await fs.writeBytes(bytes,folder+"/Nested/Bytes.bin");
    const archive=await createSourceGuestArchive(fs,folder,[folder+"/Nested"]);
    return {fs,folder,archive,bytes};
  }
  it("starts an independent ZIP session with no preceding folder history",async()=>{
    const {fs,folder,archive,bytes}=await fixture();
    const parent=new ExplorerSession(fs,folder);
    await parent.refresh();
    const child=new ExplorerSession(fs,archive,undefined,undefined,true);
    expect(child.snapshot()).toMatchObject({path:archive,archiveRoot:archive,busy:true,canGoBack:false,canGoForward:false});
    await child.refresh();
    expect(child.visible().map(e=>e.name)).toEqual(["Nested"]);
    await child.back();
    expect(child.snapshot().path).toBe(archive);
    await child.open(archive+"/Nested");
    expect(child.readArchiveMemberBytes(archive+"/Nested/Bytes.bin")).toEqual(bytes);
    await child.back();
    expect(child.snapshot()).toMatchObject({path:archive,canGoBack:false,canGoForward:true});
    await child.up();
    expect(child.snapshot().path).toBe(folder);
    expect(child.snapshot().archiveRoot).toBeUndefined();
    await child.back();
    expect(child.snapshot().archiveRoot).toBe(archive);
    child.close();
    expect(parent.snapshot()).toMatchObject({path:folder,canGoBack:false});
    expect(parent.visible().some(e=>e.uri===archive)).toBe(true);
    parent.close();
    expect(()=>new ExplorerSession(fs,archive,folder,undefined,true)).toThrow("Invalid initial ZIP location");
  });
  it("opens ZIP explicitly, visits nested folders, restores history and exits with Up",async()=>{
    const {fs,folder,archive,bytes}=await fixture();
    const explorer=new ExplorerSession(fs,folder);
    await explorer.refresh();
    await expect(explorer.open(archive)).rejects.toMatchObject({code:"ENOTDIR"});
    await explorer.openArchive(archive);
    expect(explorer.snapshot()).toMatchObject({path:archive,archiveRoot:archive,canGoBack:true});
    expect(explorer.visible().map(e=>e.name)).toEqual(["Nested"]);
    await explorer.open(archive+"/Nested");
    expect(explorer.visible().map(e=>e.name).sort()).toEqual(["Bytes.bin","Empty"]);
    expect(explorer.readArchiveMemberBytes(archive+"/Nested/Bytes.bin")).toEqual(bytes);
    explorer.select(archive+"/Nested/Bytes.bin");
    await explorer.open(archive+"/Nested/Empty");
    expect(explorer.visible()).toEqual([]);
    expect(explorer.snapshot().selected).toEqual([]);
    await explorer.back();
    expect(explorer.snapshot().path).toBe(archive+"/Nested");
    await explorer.forward();
    expect(explorer.snapshot().path).toBe(archive+"/Nested/Empty");
    await explorer.up();
    await explorer.up();
    await explorer.up();
    expect(explorer.snapshot().path).toBe(folder);
    expect(explorer.snapshot().archiveRoot).toBeUndefined();
    expect(()=>explorer.readArchiveMemberBytes(archive+"/Nested/Bytes.bin")).toThrow("No active ZIP directory");
    await explorer.back();
    expect(explorer.snapshot().archiveRoot).toBe(archive);
    explorer.close();
  });
  it("blocks archive mutations and invalid navigation without touching Guest files",async()=>{
    const {fs,folder,archive}=await fixture();
    const explorer=new ExplorerSession(fs,folder);
    const before=await fs.list(folder);
    const archiveBytes=await fs.readBytes(archive);
    await explorer.openArchive(archive);
    await expect(explorer.createFolder("No writes")).rejects.toThrow("read-only");
    await expect(explorer.rename(archive+"/Nested","Changed")).rejects.toThrow("read-only");
    await expect(explorer.rename(folder+"/Nested","Changed")).rejects.toThrow("read-only");
    await expect(explorer.openArchive(archive)).rejects.toThrow("Nested or hoisted");
    expect(()=>explorer.searchVirtual("Bytes",archive)).toThrow("read-only member search");
    await expect(explorer.open(archive+"/missing")).rejects.toMatchObject({code:"ENOENT"});
    await expect(explorer.open(archive+"/Nested/Bytes.bin")).rejects.toMatchObject({code:"ENOTDIR"});
    expect(explorer.snapshot().path).toBe(archive);
    expect(await fs.list(folder)).toEqual(before);
    expect(await fs.readBytes(archive)).toEqual(archiveBytes);
    const hoisted=new ExplorerSession(fs,folder,folder);
    await expect(hoisted.openArchive(archive)).rejects.toThrow("Nested or hoisted");
    hoisted.close();
    explorer.close();
  });
  it("invalidates member access after the backing archive disappears and permits Back",async()=>{
    const {fs,folder,archive}=await fixture();
    const explorer=new ExplorerSession(fs,folder);
    await explorer.openArchive(archive);
    await fs.remove(archive);
    await explorer.refresh();
    expect(explorer.snapshot()).toMatchObject({path:archive,archiveRoot:archive,items:[],busy:false});
    expect(explorer.snapshot().error).toContain("unavailable");
    expect(()=>explorer.readArchiveMemberBytes(archive+"/Nested/Bytes.bin")).toThrow("No active ZIP directory");
    await explorer.back();
    expect(explorer.snapshot().path).toBe(folder);
    await expect(explorer.forward()).rejects.toMatchObject({code:"ENOENT"});
    expect(explorer.snapshot().path).toBe(folder);
    explorer.close();
  });
});

describe("Computer virtual Games location",()=>{
  it("keeps virtual Games in history without exposing or writing backing files",async()=>{
    const fs=new VirtualFileStore();
    await fs.mkdir("/Documents");
    await fs.write("secret","/Documents/example.txt");
    const session=new ExplorerSession(fs,"/Documents");
    await session.refresh();
    expect(session.visible().map(item=>item.name)).toEqual(["example.txt"]);
    session.select("/Documents/example.txt");
    await session.openGames();
    expect(session.snapshot()).toMatchObject({path:"/Documents",virtualLocation:"shell:games",items:[],selected:[],canGoBack:true,canGoForward:false,busy:false,error:null});
    await session.refresh();
    expect(session.visible()).toEqual([]);
    await expect(session.createFolder("bad")).rejects.toThrow(/not a writable folder/);
    await expect(session.rename("/Documents/example.txt","bad.txt")).rejects.toThrow(/not a writable folder/);
    expect(()=>session.searchVirtual("example","/Documents")).toThrow(/not a filesystem search scope/);
    expect(await fs.stat("/Documents/bad")).toBeNull();
    expect(await fs.stat("/Documents/example.txt")).toBeTruthy();
    await session.openGames();
    await session.back();
    expect(session.snapshot().virtualLocation).toBeUndefined();
    expect(session.snapshot().canGoBack).toBe(false);
    expect(session.visible().map(item=>item.name)).toEqual(["example.txt"]);
    await session.forward();
    expect(session.snapshot().virtualLocation).toBe("shell:games");
    await session.open("/Documents");
    expect(session.snapshot().virtualLocation).toBeUndefined();
    expect(session.snapshot().canGoForward).toBe(false);
    await session.back();
    expect(session.snapshot().virtualLocation).toBe("shell:games");
    session.close();
  });
  it("rejects Games in hoisted Bin sessions",async()=>{
    const fs=new VirtualFileStore();
    await fs.mkdir("/Bin");
    const session=new ExplorerSession(fs,"/Bin","/Bin");
    await expect(session.openGames()).rejects.toThrow(/hoisted/);
    expect(session.snapshot().virtualLocation).toBeUndefined();
    session.close();
  });
});
