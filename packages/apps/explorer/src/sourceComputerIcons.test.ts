import {describe,expect,it} from "vitest";
import {legacyArt} from "@windows-os/assets";
import {sourceComputerIconArtwork,sourceShortcutCustomIconURL} from "./sourceComputerIcons";
const icon=(name:string,type:"file"|"directory"="file")=>sourceComputerIconArtwork({name,type});

describe("source 4cca icons with only verified pinned artwork",()=>{
  it("uses already imported exact images for source photos, folders and installed applications",()=>{
    expect(icon("sunset.PNG")).toEqual({
      sourceType:"photo",src:legacyArt.photo,exactSourceArtwork:true
    });
    expect(icon("Folder","directory")).toEqual({
      sourceType:"folder",src:legacyArt.folder,exactSourceArtwork:true
    });
    expect(icon("notepad.exe")).toEqual({
      sourceType:"notepad",src:legacyArt.notepad,exactSourceArtwork:true
    });
  });
  it("resolves all inherited original file type artwork for Win7 and Vista",()=>{
    for(const theme of ["win7","winvista"] as const){
      for(const [name,sourceType,asset] of [
        ["notes.txt","text","text.76e36c46.webp"],
        ["music.mp3","media","media.c979578f.webp"],
        ["movie.mp4","media","media.c979578f.webp"],
        ["playlist.wpl","wpl","wpl.63bb928d.webp"],
        ["document.rtf","richtext","richtext.b7aec3b8.webp"],
        ["unregistered.exe","executable","executable.3634b9ec.webp"]
      ] as const){
        expect(sourceComputerIconArtwork({name,type:"file"},null,theme))
          .toEqual({sourceType,src:"/assets/images/"+asset,exactSourceArtwork:true});
      }
    }
  });
  it("uses inherited original ZIP artwork rather than the generic file fallback",()=>{
    for(const theme of ["win7","winvista"] as const){
      expect(sourceComputerIconArtwork({name:"archive.ZIP",type:"file"},null,theme)).toEqual({
        sourceType:"zip",src:"/assets/images/zip.f4f09d10.webp",exactSourceArtwork:true
      });
    }
    for(const [theme,asset] of [
      ["onebit","zip-onebit.75fd7aa6.svg"],
      ["chromeos","zip-chromeos.f405c15d.svg"],
      ["ubuntu","zip-ubuntu.cef6da1f.svg"],
      ["kubuntu","zip-ubuntu.cef6da1f.svg"],
      ["aeroNoir","zip-aeroNoir.20c3456d.webp"],
      ["oxygen","zip-oxygen.38e964f7.webp"]
    ] as const){
      expect(sourceComputerIconArtwork({name:"archive.zip",type:"file"},null,theme))
        .toEqual({sourceType:"zip",src:"/assets/images/"+asset,exactSourceArtwork:true});
    }
  });
});

describe("original .lnk JSON icon override",()=>{
  it("honors the JSON icon even when its executable is different",()=>{
    expect(sourceComputerIconArtwork({name:"File.lnk",type:"file"},"calc")).toEqual({
      sourceType:"file",src:legacyArt.calculator,exactSourceArtwork:true
    });
    expect(sourceComputerIconArtwork({name:"File.lnk",type:"file"},"notepad")).toEqual({
      sourceType:"file",src:legacyArt.notepad,exactSourceArtwork:true
    });
    expect(sourceComputerIconArtwork({name:"File.lnk",type:"file"},"missing")).toEqual({
      sourceType:"file",src:legacyArt.file,exactSourceArtwork:false
    });
    expect(sourceComputerIconArtwork({name:"Broken.lnk",type:"file"},"file")).toEqual({
      sourceType:"file",src:legacyArt.file,exactSourceArtwork:true
    });
  });
  it("allows source custom image URLs, never script schemes",()=>{
    expect(sourceShortcutCustomIconURL("https://example.org/icon.png"))
      .toBe("https://example.org/icon.png");
    expect(sourceShortcutCustomIconURL("data:image/png;base64,aGVsbG8="))
      .toBe("data:image/png;base64,aGVsbG8=");
    expect(sourceShortcutCustomIconURL("javascript:alert(1)")).toBeNull();
    expect(sourceShortcutCustomIconURL("data:text/html;base64,PHNjcmlwdD4=")).toBeNull();
  });
});

describe("XP/Win11 themed source icon classification",()=>{
  it("uses the exact imported folder and generic file art without losing source type",()=>{
    expect(sourceComputerIconArtwork({name:"Documents",type:"directory"},null,"winxp"))
      .toMatchObject({sourceType:"folder",
        src:"/assets/images/folder-winxp.ff1b00c5.webp",exactSourceArtwork:true});
    expect(sourceComputerIconArtwork({name:"readme.txt",type:"file"},null,"win11"))
      .toEqual({sourceType:"text",
        src:"/assets/images/text-win11.d9d08eae.webp",exactSourceArtwork:true});
    expect(sourceComputerIconArtwork({name:"unknown.bin",type:"file"},null,"winxp"))
      .toEqual({sourceType:"file",
        src:"/assets/images/file-winxp.c130b357.webp",exactSourceArtwork:true});
  });
  it("preserves installed/custom shortcut art and uses themed generic for unknown keys",()=>{
    for(const theme of ["winxp","win11"] as const){
      expect(sourceComputerIconArtwork({name:"Editor.lnk",type:"file"},"calc",theme))
        .toMatchObject({src:theme==="winxp"
          ?"/assets/images/calc-winxp.f79aee6b.webp":legacyArt.calculator,
          exactSourceArtwork:true});
      expect(sourceComputerIconArtwork({name:"Editor.lnk",type:"file"},
        "https://example.org/custom.png",theme))
        .toMatchObject({src:"https://example.org/custom.png",exactSourceArtwork:false});
      const unknown=sourceComputerIconArtwork({name:"Editor.lnk",type:"file"},"unknown",theme);
      expect(unknown.src).toContain("file-"+theme+".");
      expect(unknown.exactSourceArtwork).toBe(false);
    }
  });
});

describe("original theme-specific installed program art",()=>{
  it("uses pinned source application images but preserves unknown custom shortcut URLs",()=>{
    expect(sourceComputerIconArtwork({name:"Notepad.lnk",type:"file"},"notepad","winxp"))
      .toMatchObject({src:"/assets/images/notepad-winxp.82037fb1.webp",exactSourceArtwork:true});
    expect(sourceComputerIconArtwork({name:"Notepad.lnk",type:"file"},"notepad","win11"))
      .toMatchObject({src:"/assets/images/notepad-win11.2e4af294.webp",exactSourceArtwork:true});
    expect(sourceComputerIconArtwork({name:"Calculator.lnk",type:"file"},"calc","winxp"))
      .toMatchObject({src:"/assets/images/calc-winxp.f79aee6b.webp",exactSourceArtwork:true});
    expect(sourceComputerIconArtwork({name:"Link.lnk",type:"file"},
      "https://example.org/icon.webp","win11"))
      .toMatchObject({src:"https://example.org/icon.webp",exactSourceArtwork:false});
    expect(sourceComputerIconArtwork({name:"Notepad.lnk",type:"file"},"notepad","win7"))
      .toMatchObject({src:legacyArt.notepad,exactSourceArtwork:true});
  });
});

describe("verified original source XP/Win11 known folder/file icons",()=>{
  it("uses exact text and media image variants instead of generic fallbacks",()=>{
    for(const theme of ["winxp","win11"] as const){
      expect(sourceComputerIconArtwork({name:"readme.txt",type:"file"},null,theme))
        .toMatchObject({sourceType:"text",exactSourceArtwork:true,
          src:theme==="winxp"
            ?"/assets/images/text-winxp.35e970dd.webp"
            :"/assets/images/text-win11.d9d08eae.webp"});
      expect(sourceComputerIconArtwork({name:"track.mp3",type:"file"},null,theme))
        .toMatchObject({sourceType:"media",exactSourceArtwork:true});
    }
  });
  it("uses special Documents art only for actual mounted Guest profile path",()=>{
    for(const theme of ["winxp","win11"] as const){
      const profile=sourceComputerIconArtwork({
        name:"Documents",type:"directory",
        uri:"/EXTERNAL/computer/drive0/Users/Guest/Documents"
      },null,theme);
      expect(profile.src).toBe(theme==="winxp"
        ?"/assets/images/folder-docs-winxp.a303ce2a.webp"
        :"/assets/images/folder-docs-win11.18b5729b.webp");
      const elsewhere=sourceComputerIconArtwork({
        name:"Documents",type:"directory",uri:"/Other/Documents"
      },null,theme);
      expect(elsewhere.src).toContain("folder-"+theme+".");
    }
  });
});
