import {sourceOrganizeItems} from "./sourceOrganizeMenu";
import {describe,it,expect} from "vitest";
import {VirtualFileStore} from "@windows-os/filesystem";
import {sourceBinSelectedPaths,sourceBinCanRestore,sourceEachInBin,sourceBinCanDelete,sourceBinDisplayEntry} from "./sourceBinOperations";

describe("source Recycle Bin operations",()=>{
  it("only admits direct Bin entries, not roots or unrelated paths",()=>{
    expect(sourceBinSelectedPaths(["/bin","/bin/a","/bin/a","/bin/a/nested","/docs/b","/bin/b"],"/bin"))
      .toEqual(["/bin/a","/bin/b"]);
  });
  it("requires restore metadata for every selected entry",()=>{
    expect(sourceBinCanRestore([])).toBe(false);
    expect(sourceBinCanRestore([{originalPath:"/docs/a"},{}])).toBe(false);
    expect(sourceBinCanRestore([{originalPath:"/docs/a"},{originalPath:"/docs/b"}])).toBe(true);
  });
  it("continues restoring after a conflict without overwriting existing bytes",async()=>{
    const fs=new VirtualFileStore();
    await fs.mkdir("/bin");
    await fs.mkdir("/docs");
    await fs.write("original a","/docs/a.txt");
    await fs.write("original b","/docs/b.txt");
    const a=await fs.trash("/docs/a.txt","/bin");
    const b=await fs.trash("/docs/b.txt","/bin");
    await fs.write("replacement a","/docs/a.txt");
    await expect(sourceEachInBin([a.uri,b.uri],path=>fs.restore(path,"/bin")))
      .rejects.toMatchObject({code:"EEXIST"});
    expect(await fs.stat(a.uri)).not.toBeNull();
    expect(await fs.stat(b.uri)).toBeNull();
    expect(await fs.stat("/docs/a.txt")).not.toBeNull();
    expect(await fs.stat("/docs/b.txt")).not.toBeNull();
    expect(new TextDecoder().decode(await fs.readBytes("/docs/a.txt"))).toBe("replacement a");
    expect(new TextDecoder().decode(await fs.readBytes("/docs/b.txt"))).toBe("original b");
  });
  it("tries later items after a failure and reports the first failure",async()=>{
    const attempted:string[]=[];
    await expect(sourceEachInBin(["a","b","c"],async path=>{
      attempted.push(path);
      if(path!=="c")throw new Error(path);
    })).rejects.toThrow("a");
    expect(attempted).toEqual(["a","b","c"]);
  });
});


describe("direct Bin command eligibility",()=>{
  it("rejects mixed, nested, empty, root and out-of-Bin selections",()=>{
    for(const paths of [[],["/bin"],["/bin/a/child"],["/bin/a","/bin/b/child"],["/bin/a","/docs/b"]]){
      expect(sourceBinCanDelete(paths,"/bin")).toBe(false);
    }
    expect(sourceBinCanDelete(["/bin/a"],null)).toBe(false);
    expect(sourceBinCanDelete(["/bin/a","/bin/b"],"/bin")).toBe(true);
  });
});

it("Organize Delete uses the same direct Bin selection gate",()=>{
  for(const [paths,enabled] of [
    [["/bin/a","/bin/b"],true],
    [["/bin/a/child"],false],
    [["/bin/a","/bin/b/child"],false]
  ] as const){
    const commands=sourceOrganizeItems({selectedPaths:paths,protectedRoots:[],
      clipboardHasPaths:false,canMoveToTrash:true,isRecycleBin:true,
      recycleBinPath:"/bin",canCloseWindow:true});
    expect(commands.find(item=>item.id==="delete")?.enabled).toBe(enabled);
  }
});


it("projects duplicate recycled names without changing distinct URIs or restore destinations",async()=>{
  const fs=new VirtualFileStore();
  for(const folder of ["/bin","/docs","/downloads"])await fs.mkdir(folder);
  await fs.write("first","/docs/Report.txt");
  await fs.write("second","/downloads/Report.txt");
  await fs.trash("/docs/Report.txt","/bin");
  await fs.trash("/downloads/Report.txt","/bin");
  const raw=await fs.list("/bin");
  const presented=raw.map(sourceBinDisplayEntry);
  expect(presented.map(e=>e.name)).toEqual(["Report.txt","Report.txt"]);
  expect(new Set(presented.map(e=>e.uri)).size).toBe(2);
  expect(presented.map(e=>e.originalPath).sort()).toEqual(["/docs/Report.txt","/downloads/Report.txt"]);
  expect(raw.some(e=>e.name==="Report (1).txt")).toBe(true);
  for(const entry of presented)await fs.restore(entry.uri,"/bin");
  expect(new TextDecoder().decode(await fs.readBytes("/docs/Report.txt"))).toBe("first");
  expect(new TextDecoder().decode(await fs.readBytes("/downloads/Report.txt"))).toBe("second");
});
