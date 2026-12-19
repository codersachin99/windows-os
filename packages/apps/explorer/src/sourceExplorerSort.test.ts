import {describe,it,expect} from "vitest";
import {sourceExplorerSortBy,sourceSortExplorerEntries} from "./sourceExplorerSort";
const files=[
  {name:"Z.txt",type:"file",size:3,mtime:20},
  {name:"alpha",type:"directory",size:0,mtime:30},
  {name:"Beta.txt",type:"file",size:1,mtime:10},
  {name:"a.txt",type:"file",size:1,mtime:10}
] as const;
describe("frozen ExplorerMenu sort comparator",()=>{
  it("compares case-insensitive names without imposing folders first",()=>{
    expect(sourceSortExplorerEntries(files,{key:"name",ascending:true}).map(f=>f.name))
      .toEqual(["a.txt","alpha","Beta.txt","Z.txt"]);
    expect(sourceSortExplorerEntries(files,{key:"name",ascending:false}).map(f=>f.name))
      .toEqual(["Z.txt","Beta.txt","alpha","a.txt"]);
    expect(files.map(f=>f.name)).toEqual(["Z.txt","alpha","Beta.txt","a.txt"]);
  });
  it("uses numeric size and mtime, raw type, and stable ties",()=>{
    expect(sourceSortExplorerEntries(files,{key:"size",ascending:true}).map(f=>f.name))
      .toEqual(["alpha","Beta.txt","a.txt","Z.txt"]);
    expect(sourceSortExplorerEntries(files,{key:"date",ascending:true}).map(f=>f.name))
      .toEqual(["Beta.txt","a.txt","Z.txt","alpha"]);
    expect(sourceSortExplorerEntries(files,{key:"type",ascending:false}).map(f=>f.name))
      .toEqual(["Z.txt","Beta.txt","a.txt","alpha"]);
  });
  it("toggles the same key and resets direction on a different key",()=>{
    const sort=sourceExplorerSortBy({key:"name",ascending:true},"name");
    expect(sort).toEqual({key:"name",ascending:false});
    expect(sourceExplorerSortBy(sort,"size")).toEqual({key:"size",ascending:true});
  });
});
