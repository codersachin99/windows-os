import {describe,it,expect} from "vitest";
import {sourceReadStorageQuota,sourceGuestQuotaConfig} from "./sourceStorageQuota";
import type {LegacyPathConfig} from "@windows-os/filesystem";

describe("source browser storage estimate",()=>{
  it("maps valid quota and usage including zero usage",async()=>{
    expect(await sourceReadStorageQuota({estimate:async()=>({quota:4096,usage:1024})})).toEqual({size:4096,used:1024});
    expect(await sourceReadStorageQuota({estimate:async()=>({quota:4096,usage:0})})).toEqual({size:4096,used:0});
  });
  it("keeps capacity unknown when estimates are missing or invalid",async()=>{
    for(const result of [{},{quota:0,usage:0},{quota:4096},{quota:4096,usage:-1},{quota:4096,usage:4097},{quota:Infinity,usage:0},{quota:4096,usage:NaN}]){
      expect(await sourceReadStorageQuota({estimate:async()=>result})).toBeNull();
    }
    expect(await sourceReadStorageQuota({estimate:async()=>{throw new Error("unavailable")}})).toBeNull();
  });
  it("overlays only the canonical virtual system disk without mutating metadata",()=>{
    const config:LegacyPathConfig={root:"/EXTERNAL/computer",drives:[
      {letter:"C",path:"drive0",type:"system",size:0,used:0},
      {letter:"D",path:"drive1",type:"data",size:8192,used:64}
    ]};
    const quota={size:4096,used:1024};
    const result=sourceGuestQuotaConfig(config,quota);
    expect(result?.drives[0]).toMatchObject(quota);
    expect(result?.drives[1]).toBe(config.drives[1]);
    expect(config.drives[0]).toMatchObject({size:0,used:0});
    expect(sourceGuestQuotaConfig(config,null)).toBe(config);
    const custom={...config,root:"/custom"};
    expect(sourceGuestQuotaConfig(custom,quota)).toBe(custom);
  });
});
