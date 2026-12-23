import {describe,it,expect} from "vitest";
import {sourceScrollbarMetrics,sourceScrollbarPhysicalOffset,sourceScrollbarNativeOffset,sourceScrollbarTrackOffset,sourceScrollbarDragOffset,sourceScrollbarCommandOffset,SOURCE_SCROLLBAR_REPEAT_MS,SOURCE_SCROLLBAR_TRACK_FLASH_MS,SOURCE_SCROLLBAR_STEP,SOURCE_SCROLLBAR_MIN_THUMB_PERCENT} from "./sourceScrollbarModel";

describe("frozen 6fba scrollbar geometry",()=>{
  it("uses proportional thumb with the original ten percent floor",()=>{
    expect(sourceScrollbarMetrics(100,400,150)).toEqual({range:300,offset:150,thumbPercent:25,startPercent:37.5});
    expect(sourceScrollbarMetrics(100,2000,1900)).toEqual({range:1900,offset:1900,thumbPercent:10,startPercent:90});
    expect(sourceScrollbarMetrics(100,100,0)).toEqual({range:0,offset:0,thumbPercent:100,startPercent:0});
    expect(sourceScrollbarMetrics(0,0,0)).toEqual({range:0,offset:0,thumbPercent:100,startPercent:0});
    expect(SOURCE_SCROLLBAR_MIN_THUMB_PERCENT).toBe(10);
  });
  it("maps RTL negative browser scroll to physical thumb coordinates",()=>{
    expect(sourceScrollbarPhysicalOffset(0,300,true)).toBe(300);
    expect(sourceScrollbarPhysicalOffset(-120,300,true)).toBe(180);
    expect(sourceScrollbarPhysicalOffset(-300,300,true)).toBe(0);
    expect(sourceScrollbarNativeOffset(180,300,true)).toBe(-120);
    expect(sourceScrollbarNativeOffset(120,300,false)).toBe(120);
    expect(sourceScrollbarNativeOffset(0,0,true)).toBe(0);
  });
  it("centers the thumb under track clicks and clamps at either edge",()=>{
    const m=sourceScrollbarMetrics(100,400,0);
    expect(sourceScrollbarTrackOffset(100,200,m)).toBe(150);
    expect(sourceScrollbarTrackOffset(0,200,m)).toBe(0);
    expect(sourceScrollbarTrackOffset(200,200,m)).toBe(300);
    expect(sourceScrollbarTrackOffset(10,0,m)).toBe(0);
  });
  it("converts thumb travel to scroll range without changing the drag origin",()=>{
    const m=sourceScrollbarMetrics(100,400,100);
    expect(sourceScrollbarDragOffset(100,50,200,m)).toBe(200);
    expect(sourceScrollbarDragOffset(100,-100,200,m)).toBe(0);
    expect(sourceScrollbarDragOffset(100,200,200,m)).toBe(300);
    expect(sourceScrollbarDragOffset(0,20,0,m)).toBe(0);
  });
  it("preserves source arrow, edge, page and timing contracts",()=>{
    const m=sourceScrollbarMetrics(100,400,150);
    expect(sourceScrollbarCommandOffset("backward",m,100)).toBe(130);
    expect(sourceScrollbarCommandOffset("forward",m,100)).toBe(170);
    expect(sourceScrollbarCommandOffset("pageBackward",m,100)).toBe(50);
    expect(sourceScrollbarCommandOffset("pageForward",m,100)).toBe(250);
    expect(sourceScrollbarCommandOffset("start",m,100)).toBe(0);
    expect(sourceScrollbarCommandOffset("end",m,100)).toBe(300);
    expect(SOURCE_SCROLLBAR_STEP).toBe(20);
    expect(SOURCE_SCROLLBAR_REPEAT_MS).toBe(100);
    expect(SOURCE_SCROLLBAR_TRACK_FLASH_MS).toBe(200);
  });
});
