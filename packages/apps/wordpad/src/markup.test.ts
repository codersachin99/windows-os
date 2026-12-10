import {describe,expect,it} from "vitest";
import {sourceWordpadStyleAllowed} from "./markup";

describe("WordPad rich-text formatting boundary",()=>{
  it.each([
    ["font-family","'Lucida Console', monospace"],["font-size","11pt"],
    ["font-weight","bold"],["font-style","italic"],["color","rgb(1, 2, 3)"],
    ["background-color","#ffff00"],["text-decoration","underline line-through"],
    ["text-align","justify"],["line-height","1.15"],["margin-bottom","10pt"],
    ["list-style-type","upper-roman"]
  ])("retains %s: %s",(property,value)=>{
    expect(sourceWordpadStyleAllowed(property,value)).toBe(true);
  });
  it.each([
    ["position","fixed"],["background-image","url(https://example.invalid)"],
    ["font-family","url(https://example.invalid)"],["font-size","10000px"],
    ["font-size","calc(2em)"],["line-height","-1"],["--custom","red"],
    ["color","var(--external)"],["list-style-type","url(x)"]
  ])("rejects %s: %s",(property,value)=>{
    expect(sourceWordpadStyleAllowed(property,value)).toBe(false);
  });
});
