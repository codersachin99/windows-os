import {describe,expect,it} from "vitest";
import {sourceWordpadResize,wordpadResizeHandleLayout,SOURCE_WORDPAD_RESIZE_DIRECTIONS,SOURCE_WORDPAD_RESIZE_MARK} from "./pictureResize";
describe("original WordPad picture resize geometry",()=>{
  const start={width:120,height:80};
  it("preserves the original direction inventory and aspect ratio",()=>{
    expect(SOURCE_WORDPAD_RESIZE_DIRECTIONS).toEqual(["top","bottom","left","right","top-left","top-right","bottom-left","bottom-right"]);
    for(const direction of SOURCE_WORDPAD_RESIZE_DIRECTIONS){
      const dx=direction.includes("left")?-30:30;
      const dy=direction.includes("top")?-20:20;
      expect(sourceWordpadResize(start,direction,dx,dy)).toEqual({width:150,height:100});
    }
  });
  it("uses the horizontal delta for corners and vertical delta for top/bottom",()=>{
    expect(sourceWordpadResize(start,"bottom-right",30,400)).toEqual({width:150,height:100});
    expect(sourceWordpadResize(start,"top-left",0,-400)).toEqual(start);
    expect(sourceWordpadResize(start,"bottom",300,20)).toEqual({width:150,height:100});
  });
  it("preserves the source 40px minimum and bounded persisted sizes",()=>{
    expect(sourceWordpadResize(start,"right",-500,0)).toEqual({width:60,height:40});
    expect(sourceWordpadResize({width:80,height:120},"bottom",0,-500)).toEqual({width:40,height:60});
    expect(sourceWordpadResize({width:100,height:50},"right",10000,0)).toEqual({width:4096,height:2048});
    expect(sourceWordpadResize({width:1,height:4096},"right",100,0)).toEqual({width:1,height:4096});
    expect(sourceWordpadResize({width:2,height:3},"right",0,0)).toEqual({width:40,height:60});
  });
  it("rejects invalid inputs and rounds fractional CSS pixels",()=>{
    expect(sourceWordpadResize({width:0,height:10},"right",20,0)).toBeNull();
    expect(sourceWordpadResize(start,"right",NaN,0)).toBeNull();
    expect(sourceWordpadResize(start,"right",0.5,0)).toEqual({width:121,height:80});
  });
});

describe("WordPad resize control geometry",()=>{
  it("uses the original 36px targets and 4px marks when they fit",()=>{
    expect(SOURCE_WORDPAD_RESIZE_MARK).toBe(4);
    expect(wordpadResizeHandleLayout({width:80,height:120})).toEqual({width:80,height:120,left:0,top:0,hitWidth:36,hitHeight:36});
  });
  it("separates eight targets around tiny pictures without changing image geometry",()=>{
    expect(wordpadResizeHandleLayout({width:2,height:3})).toEqual({width:24,height:24,left:-11,top:-10.5,hitWidth:12,hitHeight:12});
    expect(wordpadResizeHandleLayout({width:40,height:60})).toEqual({width:40,height:60,left:0,top:0,hitWidth:20,hitHeight:30});
    expect(wordpadResizeHandleLayout({width:1,height:4096})).toEqual({width:24,height:4096,left:-11.5,top:0,hitWidth:12,hitHeight:36});
  });
});
