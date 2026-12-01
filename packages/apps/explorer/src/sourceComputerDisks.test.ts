import {describe,it,expect} from "vitest";
import {sourceVistaMountedDisk} from "./sourceComputerDisks";

const root="/EXTERNAL/computer";
const entry={uri:root+"/drive0",type:"directory" as const};
describe("Vista Computer mounted disk metadata",()=>{
  it("keeps the actual root drive and does not invent capacity",()=>{
    const config={root,drives:[{letter:"C",path:"drive0",label:"System",size:0,used:0}]};
    expect(sourceVistaMountedDisk(entry,config)).toMatchObject({
      label:"System (C:)",iconType:"disk-os",
      src:"/assets/images/disk-os.1f1c9bad.webp",capacity:null
    });
    expect(sourceVistaMountedDisk({...entry,uri:entry.uri+"/Users"},config)).toBeNull();
    expect(sourceVistaMountedDisk({...entry,type:"file"},config)).toBeNull();
  });
  it("formats valid real capacity and flags 90 percent usage",()=>{
    const config={root,drives:[{letter:"C",path:"drive0",label:"System",size:10240,used:9216}]};
    expect(sourceVistaMountedDisk(entry,config)?.capacity).toEqual({
      size:10240,used:9216,free:1024,percent:90,full:true,text:"1.0 KB free of 10.0 KB"
    });
    expect(sourceVistaMountedDisk(entry,{root,drives:[{...config.drives[0],used:0}]})?.capacity?.percent).toBe(0);
    expect(sourceVistaMountedDisk(entry,{root,drives:[{...config.drives[0],used:10241}]})?.capacity).toBeNull();
  });
});
