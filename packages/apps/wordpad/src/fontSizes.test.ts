import {describe,it,expect} from "vitest";
import {sourceWordpadPointSize,sourceWordpadStepSize} from "./fontSizes";
describe("WordPad point sizing",()=>{
  it("steps through the ordered choices without crossing bounds",()=>{
    expect(sourceWordpadStepSize(11,1)).toBe(12);
    expect(sourceWordpadStepSize(12,1)).toBe(14);
    expect(sourceWordpadStepSize(14,-1)).toBe(12);
    expect(sourceWordpadStepSize(8,-1)).toBe(8);
    expect(sourceWordpadStepSize(72,1)).toBe(72);
    expect(sourceWordpadStepSize(13,1)).toBe(13);
  });
  it("allows only listed point sizes",()=>{
    expect(sourceWordpadPointSize(14)).toBe("14pt");
    for(const size of [0,-1,13,201,NaN,Infinity])expect(sourceWordpadPointSize(size)).toBeNull();
  });
});
