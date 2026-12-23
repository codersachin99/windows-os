/** Explicit user-triggered text clipboard read. Do not read on mount,
 * focus, selection change, or in the background. Rich HTML and files
 * are intentionally not requested by the WordPad text adapter. */
export interface WordpadTextClipboard {readText():Promise<string>}
export const WORDPAD_CLIPBOARD_MAX_BYTES=8*1024*1024;
export async function readWordpadClipboard(clipboard:WordpadTextClipboard|undefined):Promise<string>{
  if(!clipboard)throw new Error("Clipboard access is unavailable. Use Ctrl+V or your device's Paste command.");
  let text:string;
  try{text=await clipboard.readText();}
  catch{throw new Error("Clipboard access was denied. Use Ctrl+V or your device's Paste command.");}
  return validateWordpadClipboardText(text);
}
export function validateWordpadClipboardText(text:string):string{
  if(typeof text!=="string")throw new Error("The clipboard does not contain text.");
  if(new TextEncoder().encode(text).byteLength>WORDPAD_CLIPBOARD_MAX_BYTES)
    throw new Error("Clipboard text exceeds the 8 MiB limit.");
  if(text.includes("\0"))throw new Error("Clipboard text contains unsupported characters.");
  return text;
}
