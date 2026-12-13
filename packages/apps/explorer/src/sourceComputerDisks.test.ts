import {describe,it,expect} from "vitest";
import {sourceVistaMountedDisk,sourceMountedComputerDisk,sourceComputerOverviewTheme} from "./sourceComputerDisks";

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
  it("prefers actual source type over drive letter and retains removable artwork",()=>{
    const drive={path:"drive0",label:"System",letter:"D",type:"system",mounted:true};
    expect(sourceVistaMountedDisk(entry,{root,drives:[drive]})).toMatchObject({
      label:"System (D:)",iconType:"disk-os",typeLabel:"System"
    });
    expect(sourceVistaMountedDisk(entry,{root,drives:[{...drive,letter:"C",type:"data"}]})).toMatchObject({
      iconType:"disk-data",src:"/assets/images/disk-data.592813cc.webp"
    });
    expect(sourceVistaMountedDisk(entry,{root,drives:[{...drive,type:"removable"}]})).toMatchObject({
      iconType:"disk-connected",src:"/assets/images/disk-connected.429ce7d2.webp"
    });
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


it("limits the overview rollout and resolves modern disk artwork without inventing devices",()=>{
  const config={root,drives:[{letter:"C",path:"drive0",label:"System",size:1000,used:500}]};
  for(const theme of ["win10","win11","win11dark"]){
    expect(sourceComputerOverviewTheme(theme)).toBe(true);
    expect(sourceMountedComputerDisk(theme,entry,config)).toMatchObject({
      label:"System (C:)",src:theme==="win10"?"/assets/images/disk-os-win10.48489358.webp":"/assets/images/disk-os-win11.4aee0d0a.webp",
      exactSourceArtwork:true,capacity:{percent:50,free:500}
    });
    expect(sourceMountedComputerDisk(theme,{...entry,uri:root+"/missing"},config)).toBeNull();
  }
  expect(sourceComputerOverviewTheme("winvista")).toBe(true);
  expect(sourceComputerOverviewTheme("win7")).toBe(true);
  expect(sourceComputerOverviewTheme("winxp")).toBe(true);
  expect(sourceComputerOverviewTheme("win31")).toBe(true);
  expect(sourceComputerOverviewTheme("onebit")).toBe(true);
  expect(sourceComputerOverviewTheme("unknown")).toBe(false);
});


it("enables all eight original Win7 variants with inherited disk artwork",()=>{
  const config={root,drives:[{letter:"C",path:"drive0",label:"System",size:1000,used:500}]};
  for(const theme of ["aero-1","aero-2","aero-3","aero-4","basic-1","basic-2","basic-3","basic-4"]){
    expect(sourceComputerOverviewTheme(theme)).toBe(true);
    expect(sourceMountedComputerDisk(theme,entry,config)).toMatchObject({
      src:"/assets/images/disk-os.1f1c9bad.webp",exactSourceArtwork:true,capacity:{percent:50}
    });
  }
});


it("enables Base and both Win8 variants with exact inherited mounted disk artwork",()=>{
  const config={root,drives:[{letter:"C",path:"drive0",label:"System"}]};
  for(const theme of ["win7","base","win8","win81"]){
    expect(sourceComputerOverviewTheme(theme)).toBe(true);
    expect(sourceMountedComputerDisk(theme,entry,config)).toMatchObject({
      label:"System (C:)",src:"/assets/images/disk-os.1f1c9bad.webp",exactSourceArtwork:true,capacity:null
    });
  }
});


it("uses the original XP disk artwork across all seven variants",()=>{
  for(const theme of ["winxp","winxpE","winxpG","winxpN","winxpR","winxpS","winxpZ"]){
    expect(sourceComputerOverviewTheme(theme)).toBe(true);
    expect(sourceMountedComputerDisk(theme,entry,{root,drives:[{letter:"C",path:"drive0",label:"System",size:1000,used:250}]})).toMatchObject({
      src:"/assets/images/disk-os-winxp.e3c2a016.webp",exactSourceArtwork:true,capacity:{percent:25}
    });
  }
});


it("enables classic overview with original classic disk aliases",()=>{
  for(const theme of ["win31","win95","win98","win2k"]){
    expect(sourceComputerOverviewTheme(theme)).toBe(true);
    expect(sourceMountedComputerDisk(theme,entry,{root,drives:[{letter:"C",path:"drive0",label:"System",size:1000,used:250}]})).toMatchObject({src:"/assets/images/"+(theme==="win31"?"disk-data-win31.ceda1377.webp":"disk-os-win2k.95d46e4b.webp"),exactSourceArtwork:true,capacity:{percent:25}});
  }
});


it("keeps Longhorn and Whistler mounted drive identity with the inherited XP artwork",()=>{
  const config={root,drives:[{letter:"C",path:"drive0",label:"System",size:1000,used:250}]};
  for(const theme of ["winLS","winLP","winW"]){
    expect(sourceComputerOverviewTheme(theme)).toBe(true);
    expect(sourceMountedComputerDisk(theme,entry,config)).toMatchObject({label:"System (C:)",src:"/assets/images/disk-os-winxp.e3c2a016.webp",exactSourceArtwork:true,capacity:{percent:25,free:750}});
  }
});


it("resolves mounted disks for the remaining seven original theme IDs",()=>{
  const config={root,drives:[{letter:"C",path:"drive0",label:"System",size:1000,used:250}]};
  for(const [theme,file] of [["macos","disk-mac.c1f755d1.webp"],["chromeos","disk-os-chromeos.8e3d1d59.webp"],["ubuntu","disk-os-ubuntu.21cd56d7.webp"],["kubuntu","disk-os-kubuntu.367266ba.webp"],["aeroNoir","disk-os-aeroNoir.54eed116.svg"],["oxygen","disk-oxygen.9b235af5.webp"],["onebit","disk-onebit.f548a0b4.svg"]]){
    expect(sourceComputerOverviewTheme(theme)).toBe(true);
    expect(sourceMountedComputerDisk(theme,entry,config)).toMatchObject({label:"System (C:)",src:"/assets/images/"+file,exactSourceArtwork:true,capacity:{percent:25,free:750}});
    expect(sourceMountedComputerDisk(theme,{...entry,uri:root+"/missing"},config)).toBeNull();
  }
});


it("covers the complete 37-ID source catalog",()=>{
  for(const theme of ["win7","base","aero-1","aero-2","aero-3","aero-4","basic-1","basic-2","basic-3","basic-4","win31","win95","win98","win2k","winxp","winxpE","winxpG","winxpN","winxpR","winxpS","winxpZ","winvista","win8","win81","win10","win11","win11dark","macos","chromeos","ubuntu","kubuntu","winLS","winLP","aeroNoir","oxygen","winW","onebit"])expect(sourceComputerOverviewTheme(theme)).toBe(true);
});
