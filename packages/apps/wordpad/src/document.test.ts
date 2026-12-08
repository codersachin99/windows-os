import {describe,expect,it} from "vitest";
import {VirtualFileStore} from "@windows-os/filesystem";
import {SOURCE_WORDPAD_FILE_TYPES,SOURCE_WORDPAD_INITIAL,readSourceWordpadDocument,sourceWordpadClean} from "./document";

describe("frozen WordPad document storage",()=>{
  it("retains the original initial title, supported save labels and clean behavior",()=>{
    expect(SOURCE_WORDPAD_INITIAL).toEqual({fileName:"Document",path:null,content:null});
    expect(SOURCE_WORDPAD_FILE_TYPES).toEqual({rtf:"Rich Text Format (*.rtf)",txt:"Text Documents (*.txt)"});
    const doc={fileName:"Note.rtf",path:"/Note.rtf",content:"<p>old</p>"};
    expect(sourceWordpadClean(doc)).toEqual({...doc,content:""});
    expect(doc.content).toBe("<p>old</p>");
  });
  it("loads source HTML verbatim from either supported extension without mutating storage",async()=>{
    const fs=new VirtualFileStore();
    const content="\uFEFF<p><strong>Résumé বাংলা</strong></p>";
    for(const name of ["Note.rtf","Note.txt"]){
      const path="/"+name;
      const bytes=new TextEncoder().encode(content);
      await fs.writeBytes(bytes,path);
      expect(await readSourceWordpadDocument(fs,path)).toEqual({fileName:name,path,content});
      expect(await fs.readBytes(path)).toEqual(bytes);
    }
    await fs.write("plain text","/Plain.txt");
    expect((await readSourceWordpadDocument(fs,"/Plain.txt")).content).toBe("plain text");
  });
  it("rejects standard RTF without replacing or re-encoding original bytes",async()=>{
    const fs=new VirtualFileStore();
    const header=new TextEncoder().encode("{\\rtf1\\ansi ");
    const bytes=Uint8Array.from([...header,0xe9,125]);
    await fs.writeBytes(bytes,"/Real.rtf");
    await expect(readSourceWordpadDocument(fs,"/Real.rtf")).rejects.toThrow("Standard RTF import");
    expect(await fs.readBytes("/Real.rtf")).toEqual(bytes);
  });
  it("rejects invalid UTF-8, embedded NUL and oversized documents",async()=>{
    const fs=new VirtualFileStore();
    for(const bytes of [Uint8Array.of(255),Uint8Array.of(65,0,66)]){
      await fs.writeBytes(bytes,"/Bad.rtf");
      await expect(readSourceWordpadDocument(fs,"/Bad.rtf")).rejects.toMatchObject({code:"EINVAL"});
      expect(await fs.readBytes("/Bad.rtf")).toEqual(bytes);
    }
    await expect(readSourceWordpadDocument({readBytes:async()=>new Uint8Array(8*1024*1024+1)},"/Huge.rtf"))
      .rejects.toThrow("8 MiB");
    await expect(readSourceWordpadDocument(fs,"/Missing.rtf")).rejects.toMatchObject({code:"ENOENT"});
  });
});
