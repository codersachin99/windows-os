import {describe,it,expect} from "vitest";
import {sourceWordpadIndent,SOURCE_WORDPAD_LIST_TYPES,SOURCE_WORDPAD_LINE_HEIGHTS,SOURCE_WORDPAD_AFTER_SPACE_PX,isWordpadListType,isWordpadLineHeight} from "./paragraph";
import {sourceWordpadStyleAllowed} from "./markup";
describe("frozen WordPad paragraph attributes",()=>{
  it("steps 32px and clamps at seven indent levels",()=>{
    let indent=0;
    for(let i=0;i<8;i++)indent=sourceWordpadIndent(indent,1);
    expect(indent).toBe(224);
    expect(sourceWordpadIndent(indent,-1)).toBe(192);
    expect(sourceWordpadIndent(0,-1)).toBe(0);
    expect(sourceWordpadStyleAllowed("padding-left","224px")).toBe(true);
    expect(sourceWordpadStyleAllowed("padding-left","225px")).toBe(false);
  });
  it("preserves original list and spacing inventory",()=>{
    expect(SOURCE_WORDPAD_LIST_TYPES.map(t=>t.value)).toEqual(["none","disc","decimal","lower-latin","upper-latin","lower-roman","upper-roman"]);
    expect(SOURCE_WORDPAD_LINE_HEIGHTS).toEqual(["1.0","1.15","1.5","2"]);
    expect(SOURCE_WORDPAD_AFTER_SPACE_PX).toBe(13);
    expect(isWordpadListType("url(x)")).toBe(false);
    expect(isWordpadLineHeight("100")).toBe(false);
  });
});
