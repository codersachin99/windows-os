import {describe,it,expect} from "vitest";
import {sourceWordpadDateTimeOptions} from "./dateTime";
describe("original WordPad date and time inventory",()=>{
  it("preserves the ordered formats, leading zeros and local time",()=>{
    const options=sourceWordpadDateTimeOptions(new Date(2026,0,5,8,4,9),"en-US");
    expect(options.map(x=>x.label)).toEqual(["1/05/2026","1/05/26","01/05/2026","01/05/26","26/01/05","2026-01-05",
      "January 05, 2026","05 January, 2026","Monday, January 05, 2026","08:04","08:04:09"]);
    expect(new Set(options.map(x=>x.value)).size).toBe(11);
  });
});
