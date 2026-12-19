import {expect,it} from "vitest";
import {sourceGuestDocumentPlaces} from "./sourceGuestDocumentPlaces";

it("uses the known mounted Guest Documents path without fabricating custom mounts",()=>{
  const volume={pathConfig:{root:"/EXTERNAL/computer"},desktopPath:"/EXTERNAL/computer/drive0/Users/Guest/Desktop"};
  expect(sourceGuestDocumentPlaces(volume)).toEqual({
    defaultDirectory:"/EXTERNAL/computer/drive0/Users/Guest/Documents",
    places:[{label:"Documents",path:"/EXTERNAL/computer/drive0/Users/Guest/Documents"},{label:"Earlier saved files",path:"/"}]
  });
  expect(sourceGuestDocumentPlaces(null)).toBeNull();
  expect(sourceGuestDocumentPlaces({...volume,pathConfig:{root:"/custom"}})).toBeNull();
  expect(sourceGuestDocumentPlaces({...volume,desktopPath:"/EXTERNAL/computer/other/Desktop"})).toBeNull();
});
