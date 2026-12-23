import {describe,expect,it} from "vitest";
import {VirtualFileStore,ensureSourceGuestDirectories,SOURCE_GUEST_PROFILE,SOURCE_GUEST_TRASH} from "@windows-os/filesystem";
import {SOURCE_WORDPAD_FILE_TYPES,SOURCE_WORDPAD_INITIAL,readSourceWordpadDocument,sourceWordpadClean,sourceWordpadDocumentPath,writeSourceWordpadDocument} from "./document";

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


describe("WordPad guarded document writes",()=>{
  it("restricts writes to canonical Guest document paths",()=>{
    const folder=SOURCE_GUEST_PROFILE+"/Documents/";
    expect(sourceWordpadDocumentPath(folder+"Note.RTF")).toBe(true);
    expect(sourceWordpadDocumentPath(folder+"Note.txt")).toBe(true);
    for(const path of ["/Note.rtf",folder+"../Note.rtf",folder+"Note.exe",SOURCE_GUEST_TRASH+"/Note.rtf",folder+"Note.rtf.exe"]){
      expect(sourceWordpadDocumentPath(path)).toBe(false);
    }
  });
  it("never overwrites a partial import and preserves source HTML in a separate copy",async()=>{
    const fs=new VirtualFileStore();
    await ensureSourceGuestDirectories(fs);
    const original=SOURCE_GUEST_PROFILE+"/Documents/Original.rtf";
    const copy=SOURCE_GUEST_PROFILE+"/Documents/Copy.txt";
    const raw="<p>Text</p><img src='data:image/png;base64,AA=='>";
    await fs.write(raw,original);
    await expect(writeSourceWordpadDocument(fs,original,"<p>Edited</p>",{protectedPath:original})).rejects.toThrow("different name");
    await expect(writeSourceWordpadDocument(fs,original.toUpperCase(),"<p>Edited</p>",{protectedPath:original})).rejects.toThrow("different name");
    expect(await fs.read(original)).toBe(raw);
    expect(await writeSourceWordpadDocument(fs,copy,"<p><strong>Edited</strong></p>",{protectedPath:original})).toEqual({
      path:copy,fileName:"Copy.txt",content:"<p><strong>Edited</strong></p>"
    });
    expect(await fs.read(copy)).toBe("<p><strong>Edited</strong></p>");
    expect(await fs.read(original)).toBe(raw);
  });
});
