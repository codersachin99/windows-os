import {describe,expect,it} from "vitest";
import {SOURCE_WORDPAD_FONTS,SOURCE_WORDPAD_DEFAULT_FONT,sourceWordpadFontLabel,sourceWordpadFontCss} from "./fonts";
import {WORDPAD_FONT_SIZES} from "./fontSizes";
describe("frozen WordPad font inventory",()=>{
  it("preserves all original identifiers, labels, ordering and default",()=>{
    expect(SOURCE_WORDPAD_FONTS.map(font=>[font.id,font.label])).toEqual([
      ["arial","Arial"],["burshmt","Brush Script MT"],["courier","Courier New"],["dos-vga","DOS VGA"],
      ["garamond","Garamond"],["georgia","Georgia"],["lucidacons","Lucida Console"],["segoepr","Segoe Print"],
      ["tahoma","Tahoma"],["times","Times New Roman"],["trebuchet","Trebuchet MS"],["verdana","Verdana"]
    ]);
    expect(SOURCE_WORDPAD_DEFAULT_FONT).toBe("Arial");
    expect(WORDPAD_FONT_SIZES).toEqual([8,9,10,11,12,14,16,18,20,22,24,26,28,36,48,72]);
  });
  it("resolves source aliases and browser names to their display labels",()=>{
    for(const font of SOURCE_WORDPAD_FONTS){
      expect(sourceWordpadFontLabel(font.id)).toBe(font.label);
      expect(sourceWordpadFontLabel(font.css.toUpperCase())).toBe(font.label);
      expect(sourceWordpadFontCss(font.label)).toBe(font.css);
    }
    expect(sourceWordpadFontLabel("Calibri")).toBe("Calibri");
    expect(sourceWordpadFontCss("Calibri")).toBe("Calibri");
  });
});
