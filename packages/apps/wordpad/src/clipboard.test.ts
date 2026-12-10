import {describe,it,expect,vi} from "vitest";
import {readWordpadClipboard,WORDPAD_CLIPBOARD_MAX_BYTES} from "./clipboard";
describe("WordPad toolbar paste boundary",()=>{
  it("returns literal Unicode text without interpreting markup",async()=>{
    const readText=vi.fn(async()=>"<img src=x> বাংলা\r\nsecond line");
    expect(await readWordpadClipboard({readText})).toBe("<img src=x> বাংলা\r\nsecond line");
    expect(readText).toHaveBeenCalledTimes(1);
  });
  it("handles unavailable, denied and empty clipboards",async()=>{
    await expect(readWordpadClipboard(undefined)).rejects.toThrow("unavailable");
    await expect(readWordpadClipboard({readText:async()=>{throw new Error("denied");}})).rejects.toThrow("denied");
    expect(await readWordpadClipboard({readText:async()=>""})).toBe("");
  });
  it("rejects NUL and oversized payloads",async()=>{
    await expect(readWordpadClipboard({readText:async()=>"a\0b"})).rejects.toThrow("unsupported characters");
    await expect(readWordpadClipboard({readText:async()=>"é".repeat(WORDPAD_CLIPBOARD_MAX_BYTES/2+1)})).rejects.toThrow("8 MiB");
  });
});
