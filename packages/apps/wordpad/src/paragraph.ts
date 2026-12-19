/** Frozen wordpad.js 42b0: Eu indent, Mh paragraph spacing, ou orderedList. */
export const SOURCE_WORDPAD_LIST_TYPES=[
  {value:"none",label:"None"},{value:"disc",label:"Bullet"},{value:"decimal",label:"Numbering"},
  {value:"lower-latin",label:"Alphabet - Lower case"},{value:"upper-latin",label:"Alphabet - Upper case"},
  {value:"lower-roman",label:"Roman numeral - Lower case"},{value:"upper-roman",label:"Roman numeral - Upper case"}
] as const;
export type WordpadListType=typeof SOURCE_WORDPAD_LIST_TYPES[number]["value"];
export const SOURCE_WORDPAD_LINE_HEIGHTS=["1.0","1.15","1.5","2"] as const;
export type WordpadLineHeight=typeof SOURCE_WORDPAD_LINE_HEIGHTS[number];
export const SOURCE_WORDPAD_INDENT_STEP=32;
export const SOURCE_WORDPAD_MAX_INDENT=224;
export const SOURCE_WORDPAD_AFTER_SPACE_PX=Math.round(10*4/3);
export function sourceWordpadIndent(current:number,direction:1|-1):number{
  return Math.max(0,Math.min(SOURCE_WORDPAD_MAX_INDENT,(Number.isFinite(current)?current:0)+direction*SOURCE_WORDPAD_INDENT_STEP));
}
export function isWordpadListType(value:string):value is WordpadListType{
  return SOURCE_WORDPAD_LIST_TYPES.some(type=>type.value===value);
}
export function isWordpadLineHeight(value:string):value is WordpadLineHeight{
  return SOURCE_WORDPAD_LINE_HEIGHTS.some(height=>height===value);
}
