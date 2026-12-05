import {describe,it,expect} from "vitest";
import {sourceExplorerPick,sourceExplorerShowCheckboxes} from "./sourceExplorerSelection";

const order=["c","a","b","d","e"];
describe("source 22c9 Explorer selection",()=>{
  it("keeps the original anchor for inclusive forward and reverse ranges",()=>{
    const first=sourceExplorerPick({selection:["a"],anchor:"a",order,path:"d",range:true});
    expect(first).toEqual({selection:["a","b","d"],anchor:"a"});
    expect(sourceExplorerPick({...first,order,path:"c",range:true}))
      .toEqual({selection:["c","a"],anchor:"a"});
  });
  it("preserves outside items when toggle and range are combined",()=>{
    expect(sourceExplorerPick({selection:["e","b"],anchor:"a",order,path:"d",range:true,toggle:true}))
      .toEqual({selection:["e","a","b","d"],anchor:"a"});
  });
  it("toggles membership and moves the anchor even on deselection",()=>{
    expect(sourceExplorerPick({selection:["a","b"],anchor:"a",order,path:"b",toggle:true}))
      .toEqual({selection:["a"],anchor:"b"});
  });
  it("falls back to ordinary picking if an anchor is absent from the order",()=>{
    expect(sourceExplorerPick({selection:["old"],anchor:"old",order,path:"c",range:true}))
      .toEqual({selection:["c"],anchor:"c"});
    expect(sourceExplorerPick({selection:[],anchor:null,order,path:"b",range:true}))
      .toEqual({selection:["b"],anchor:"b"});
  });
});

describe("source Computer touch checkbox availability",()=>{
  it("requires opt-in, touch, an active folder and at least one selection",()=>{
    expect(sourceExplorerShowCheckboxes(true,true,true,1)).toBe(true);
    expect(sourceExplorerShowCheckboxes(false,true,true,1)).toBe(false);
    expect(sourceExplorerShowCheckboxes(true,false,true,1)).toBe(false);
    expect(sourceExplorerShowCheckboxes(true,true,false,1)).toBe(false);
    expect(sourceExplorerShowCheckboxes(true,true,true,0)).toBe(false);
  });
});
