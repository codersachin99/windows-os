import {createRoot} from "react-dom/client";
import {useState} from "react";
import {WordpadApp} from "../../../packages/apps/wordpad/src/WordpadApp";
import {fileStore} from "@windows-os/sdk";
import {SOURCE_GUEST_PROFILE} from "@windows-os/filesystem";

const folder=SOURCE_GUEST_PROFILE+"/Documents/";
export const originalMarkup='<p><strong>Original</strong></p><img src="https://wordpad-import.invalid/pixel">';
export async function readWordpadWorkflowFile(name:string){
  return fileStore.read(folder+name);
}
export async function mountWordpadWorkflowFixture(){
  await fileStore.write(originalMarkup,folder+"Original.rtf");
  await fileStore.write("{\\rtf1\\ansi Genuine RTF}",folder+"Genuine.rtf");
  const host=document.createElement("div");
  host.style.cssText="position:fixed;inset:0;z-index:2147483647;background:white;display:flex;flex-direction:column";
  document.body.append(host);
  function Fixture(){
    const [title,setTitle]=useState("");
    const [closed,setClosed]=useState(false);
    return <>
      <div data-test-wordpad-workflow-title="">{title}</div>
      {closed?<div data-test-wordpad-workflow-closed="">Closed</div>:<WordpadApp
        theme="winvista" initialFilePath={folder+"Original.rtf"}
        onTitleChange={setTitle} onClose={()=>setClosed(true)} onRegisterClose={()=>()=>{}}/>}
    </>;
  }
  createRoot(host).render(<Fixture/>);
}
