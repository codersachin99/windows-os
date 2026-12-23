/** Frozen src/config/icons.registry.json: original defaults and explicit overrides.
 * Only imported assets are mapped here. Onebit inherits the default spacing icon. */
const defaultArtwork:Readonly<Record<string,string>>=Object.freeze({
  "ribbon-textlist":"/assets/images/ribbon-text-list.09baadd4.webp",
  "ribbon-textlineheight":"/assets/images/ribbon-text-lineheight.98e1e288.webp",
  "ribbon-datetime":"/assets/images/ribbon-datetime.70cd13e3.webp"
});
const overrides:Readonly<Record<string,Readonly<Record<string,string>>>>=Object.freeze({
  onebit:Object.freeze({
    "ribbon-textlist":"/assets/images/ribbon-text-list-base.35fdf5e1.svg",
    "ribbon-datetime":"/assets/images/datetime-base.d1858c22.svg"
  }),
  chromeos:Object.freeze({
    "ribbon-datetime":"/assets/images/ribbon-datetime-chromeos.1001fbb6.svg"
  })
});
export function sourceWordpadRibbonArtwork(theme:string,key:string):string|null{
  const themed=Object.prototype.hasOwnProperty.call(overrides,theme)?overrides[theme]:undefined;
  if(themed&&Object.prototype.hasOwnProperty.call(themed,key))return themed[key];
  return Object.prototype.hasOwnProperty.call(defaultArtwork,key)?defaultArtwork[key]:null;
}
