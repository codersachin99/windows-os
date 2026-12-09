import {describe,expect,it} from "vitest";
import {VirtualFileStore,ensureSourceGuestDirectories,SOURCE_GUEST_PROFILE,SOURCE_GUEST_TRASH} from "@windows-os/filesystem";
import {readWordpadPicture,sourceWordpadPictureData} from "./picture";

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
