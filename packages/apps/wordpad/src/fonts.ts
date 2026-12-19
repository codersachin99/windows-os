/** Frozen shared~paint~themestudio~wordpad.js bb45.a (1265–1288).
 * Preserve legacy identifiers, including the original burshmt spelling.
 * Browser font commands use readable family names for system faces. */
export const SOURCE_WORDPAD_FONTS=[
  {id:"arial",label:"Arial",css:"Arial"},
  {id:"burshmt",label:"Brush Script MT",css:"Brush Script MT"},
  {id:"courier",label:"Courier New",css:"Courier New"},
  {id:"dos-vga",label:"DOS VGA",css:"dos-vga"},
  {id:"garamond",label:"Garamond",css:"Garamond"},
  {id:"georgia",label:"Georgia",css:"Georgia"},
  {id:"lucidacons",label:"Lucida Console",css:"lucidacons"},
  {id:"segoepr",label:"Segoe Print",css:"segoepr"},
  {id:"tahoma",label:"Tahoma",css:"Tahoma"},
  {id:"times",label:"Times New Roman",css:"Times New Roman"},
  {id:"trebuchet",label:"Trebuchet MS",css:"Trebuchet MS"},
  {id:"verdana",label:"Verdana",css:"Verdana"}
] as const;
/** Frozen 0c65.d defaults. */
export const SOURCE_WORDPAD_DEFAULT_FONT="Arial";
export function sourceWordpadFontLabel(value:string):string{
  const normalized=value.trim().toLowerCase();
  return SOURCE_WORDPAD_FONTS.find(font=>[font.id,font.label,font.css].some(name=>name.toLowerCase()===normalized))?.label??value;
}
export function sourceWordpadFontCss(value:string):string{
  return SOURCE_WORDPAD_FONTS.find(font=>font.label===value)?.css??value;
}
