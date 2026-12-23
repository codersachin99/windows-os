import {describe,it,expect} from "vitest";
import {sourceVistaToolbarPosition} from "./sourceVistaToolbarPosition";

const rect=(left:number,top:number,width:number,height:number)=>({left,top,width,height,right:left+width,bottom:top+height});
const baseline={
  frame:rect(180,120,760,500),anchor:rect(850,170,40,28),
  popup:rect(181,121,220,224),viewport:{width:1280,height:900},
  offset:{left:0,top:0},scale:{x:1,y:1},rtl:false,align:"end" as const
};
describe("Vista toolbar popup coordinate conversion",()=>{
  it("converts viewport anchor coordinates to the actual glass frame origin",()=>{
    expect(sourceVistaToolbarPosition(baseline)).toEqual({left:489,top:79});
  });
  it("mirrors start and end alignment in RTL without escaping the frame",()=>{
    expect(sourceVistaToolbarPosition({...baseline,rtl:true})).toEqual({left:535,top:79});
    expect(sourceVistaToolbarPosition({...baseline,rtl:true,align:"start"})).toEqual({left:489,top:79});
    expect(sourceVistaToolbarPosition({...baseline,align:"start"})).toEqual({left:535,top:79});
  });
  it("clamps to the visible frame/viewport and handles a scaled coordinate system",()=>{
    expect(sourceVistaToolbarPosition({...baseline,frame:rect(180,120,760,500),
      anchor:rect(850,570,40,28),popup:rect(181,121,220,224),
      viewport:{width:900,height:600},offset:{left:10,top:20},scale:{x:2,y:2}
    })).toEqual({left:254.5,top:145.5});
  });
});
