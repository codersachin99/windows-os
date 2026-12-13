import {describe,expect,it} from "vitest";
import {sourceAdapterMountAncestors,sourceHasEarlierRootEntries} from "./sourceEarlierFiles";

describe("earlier adapter-root file access",()=>{
  it("only exposes existing top-level entries outside the mount infrastructure",()=>{
    const root="/EXTERNAL/computer";
    expect(sourceHasEarlierRootEntries([{uri:"/EXTERNAL"}],root)).toBe(false);
    expect(sourceHasEarlierRootEntries([{uri:"/EXTERNAL"},{uri:"/old.txt"}],root)).toBe(true);
    expect(sourceHasEarlierRootEntries([{uri:"/My Files"}],root)).toBe(true);
    expect(sourceHasEarlierRootEntries([{uri:"/EXTERNAL/computer/drive0"}],root)).toBe(false);
    expect(sourceHasEarlierRootEntries([{uri:"/old.txt"}],null)).toBe(false);
    expect(sourceHasEarlierRootEntries([{uri:"/old.txt"}],"/")).toBe(false);
  });
  it("protects the mount ancestry for both default and custom mounts",()=>{
    expect(sourceAdapterMountAncestors("/EXTERNAL/computer")).toEqual(["/EXTERNAL","/"]);
    expect(sourceAdapterMountAncestors("/source/custom/system")).toEqual(["/source/custom","/source","/"]);
    expect(sourceAdapterMountAncestors("/mount")).toEqual(["/"]);
    expect(sourceAdapterMountAncestors("/")).toEqual([]);
    expect(sourceAdapterMountAncestors(undefined)).toEqual([]);
  });
});
