import {describe,expect,it} from "vitest";
import {sourceWordpadResize,SOURCE_WORDPAD_RESIZE_DIRECTIONS} from "./pictureResize";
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
