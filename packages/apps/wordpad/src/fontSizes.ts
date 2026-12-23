/** Frozen shared~paint~themestudio~wordpad.js bb45.b (1265–1288).
 * Exact source size inventory in CSS points. */
export const WORDPAD_FONT_SIZES=[8,9,10,11,12,14,16,18,20,22,24,26,28,36,48,72] as const;
export function sourceWordpadStepSize(current:number,direction:1|-1):number{
  const index=WORDPAD_FONT_SIZES.findIndex(size=>size===current);
  if(index<0)return current;
  return WORDPAD_FONT_SIZES[index+direction]??current;
}
export function sourceWordpadPointSize(value:number):string|null{
  return WORDPAD_FONT_SIZES.some(size=>size===value)?value+"pt":null;
}
