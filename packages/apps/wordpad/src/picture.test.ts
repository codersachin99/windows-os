import {describe,expect,it} from "vitest";
import {VirtualFileStore,ensureSourceGuestDirectories,SOURCE_GUEST_PROFILE,SOURCE_GUEST_TRASH} from "@windows-os/filesystem";
import {readWordpadPicture,sourceWordpadPictureData,sourceWordpadPictureDisplayDimension,WordpadPictureBudget,WORDPAD_DOCUMENT_MAX_PICTURES} from "./picture";

const PNG="iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAIAAAA2iEnWAAAAFElEQVR4nGM8IWfDwMDAxMDAgKAAFmYBKDyNj44AAAAASUVORK5CYII=";
const JPEG="/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAADAAIDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDk6KKK4z9KP//Z";
const decode=(data:string)=>Uint8Array.from(atob(data),c=>c.charCodeAt(0));
describe("WordPad embedded raster picture boundary",()=>{
  it("preserves canonical data and dimensions for actual PNG and JPEG bytes",()=>{
    for(const [mime,base64] of [["image/png",PNG],["image/jpeg",JPEG]]){
      const src="data:"+mime+";base64,"+base64;
      expect(sourceWordpadPictureData(src)).toEqual({src,width:2,height:3});
    }
  });
  it("rejects remote URLs, active types, mismatched signatures and excessive dimensions",()=>{
    for(const src of ["https://example.invalid/image.png","blob:abc","data:image/svg+xml;base64,PHN2Zz4=",
      "data:image/jpeg;base64,"+PNG,"data:image/png;base64,AA==","data:image/png;base64,"+PNG+" "])
      expect(sourceWordpadPictureData(src)).toBeNull();
    const bytes=decode(PNG);new DataView(bytes.buffer).setUint32(16,4097);
    expect(sourceWordpadPictureData("data:image/png;base64,"+btoa(String.fromCharCode(...bytes)))).toBeNull();
  });
  it("reads original Guest bytes only from permitted picture paths",async()=>{
    const store=new VirtualFileStore();
    await ensureSourceGuestDirectories(store);
    const path=SOURCE_GUEST_PROFILE+"/Pictures/Test.PNG";
    await store.writeBytes(decode(PNG),path);
    expect(await readWordpadPicture(store,path)).toEqual({src:"data:image/png;base64,"+PNG,width:2,height:3});
    await expect(readWordpadPicture(store,SOURCE_GUEST_TRASH+"/Test.PNG")).rejects.toThrow("Recycle Bin");
    await expect(readWordpadPicture(store,"/Test.PNG")).rejects.toThrow("Guest system disk");
    await expect(readWordpadPicture(store,SOURCE_GUEST_PROFILE+"/Pictures/Test.svg")).rejects.toThrow("PNG and JPEG");
  });
});


describe("WordPad aggregate picture budget",()=>{
  it("counts repeated images and does not consume a slot on rejection",()=>{
    const budget=new WordpadPictureBudget();
    expect(budget.add({width:0,height:1})).toBe(false);
    for(let i=0;i<WORDPAD_DOCUMENT_MAX_PICTURES;i++)expect(budget.add({width:2,height:3})).toBe(true);
    expect(budget.add({width:2,height:3})).toBe(false);
  });
  it("bounds intrinsic pixels rather than displayed size",()=>{
    const budget=new WordpadPictureBudget();
    expect(budget.add({width:4096,height:4096})).toBe(true);
    expect(budget.add({width:4096,height:4096})).toBe(true);
    expect(budget.add({width:1,height:1})).toBe(false);
  });
  it("rejects truncated and animated PNG chunk structures",()=>{
    const original=decode(PNG);
    const url=(bytes:Uint8Array)=>"data:image/png;base64,"+btoa(String.fromCharCode(...bytes));
    expect(sourceWordpadPictureData(url(original.subarray(0,33)))).toBeNull();
    const animated=new Uint8Array(original.length+20);
    animated.set(original.subarray(0,33));
    // acTL chunk header + payload + CRC, inserted after IHDR.
    animated.set([0,0,0,8,97,99,84,76,0,0,0,2,0,0,0,0,0,0,0,0],33);
    animated.set(original.subarray(33),53);
    expect(sourceWordpadPictureData(url(animated))).toBeNull();
  });
});


describe("WordPad serialized picture dimensions",()=>{
  it("retains canonical positive integer display dimensions, including tiny imported pictures",()=>{
    for(const value of ["1","2","3","40","224","4096"])expect(sourceWordpadPictureDisplayDimension(value)).toBe(true);
    for(const value of ["","0","-1","01","4097","1px","1.5","100%"," 2","2 ","Infinity","1e2","1\\d"])
      expect(sourceWordpadPictureDisplayDimension(value)).toBe(false);
  });
});
