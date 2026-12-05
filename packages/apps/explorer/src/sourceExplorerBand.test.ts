import {describe,it,expect} from "vitest";
import {sourceBandPoint,sourceBandRect,sourceBandHits,sourceBandEdgeScroll,sourceBandHorizontalMetrics} from "./sourceExplorerBand";
describe("source 03f3 Explorer band",()=>{
  it("clamps scrolled content points and normalizes reverse drags",()=>{
    expect(sourceBandPoint({x:160,y:240},{x:100,y:100},{x:20,y:60},{x:70,y:180})).toEqual({x:70,y:180});
    expect(sourceBandRect({x:30,y:40},{x:10,y:5})).toEqual({left:10,top:5,right:30,bottom:40});
  });
  it("normalizes negative RTL scroll and converts back to the overlay origin",()=>{
    expect(sourceBandHorizontalMetrics(0,200,500,true)).toEqual({scrollX:300,overlayOffsetX:-300});
    expect(sourceBandHorizontalMetrics(-120,200,500,true)).toEqual({scrollX:180,overlayOffsetX:-300});
    expect(sourceBandHorizontalMetrics(-300,200,500,true)).toEqual({scrollX:0,overlayOffsetX:-300});
    expect(sourceBandHorizontalMetrics(120,200,500,false)).toEqual({scrollX:120,overlayOffsetX:0});
    expect(sourceBandHorizontalMetrics(0,200,200,true)).toEqual({scrollX:0,overlayOffsetX:0});
  });
  it("uses strict intersection and preserves the additive base",()=>{
    const rect={left:10,top:10,right:40,bottom:40};
    const rows=[{uri:"a",rect:{left:0,top:0,right:20,bottom:20}},
      {uri:"b",rect:{left:40,top:10,right:60,bottom:30}},
      {uri:"c",rect:{left:20,top:20,right:30,bottom:30}}];
    expect(sourceBandHits([],rect,rows)).toEqual(["a","c"]);
    expect(sourceBandHits(["b","a"],rect,rows)).toEqual(["b","a","c"]);
  });
  it("scrolls 12 pixels within 24 pixels of pane edges",()=>{
    const rect={left:100,top:100,right:300,bottom:300};
    expect(sourceBandEdgeScroll({x:105,y:295},rect)).toEqual({x:-12,y:12});
    expect(sourceBandEdgeScroll({x:200,y:200},rect)).toEqual({x:0,y:0});
  });
});
