import {SOURCE_COMPUTER_ROOT,SOURCE_GUEST_PROFILE} from "@windows-os/filesystem";

/** Compatibility policy while original dialog modules d917/9d9e are
 * unresolved. Only the known, seeded Guest volume gets a new default.
 * Never invent Documents on a custom or unmounted volume. */
export function sourceGuestDocumentPlaces(volume:{
  pathConfig:{root:string};desktopPath:string
}|null|undefined){
  if(volume?.pathConfig.root!==SOURCE_COMPUTER_ROOT||
    volume.desktopPath!==SOURCE_GUEST_PROFILE+"/Desktop")return null;
  return {
    defaultDirectory:SOURCE_GUEST_PROFILE+"/Documents",
    places:[
      {label:"Documents",path:SOURCE_GUEST_PROFILE+"/Documents"},
      {label:"Earlier saved files",path:"/"}
    ]
  };
}
