/** Frozen player.js 9b15 uses 0e9a.p to distinguish WebM audio/video
 * using video metadata. The timeout and cancellation are React safety
 * adapters: malformed files and unmounted windows must not hang. */
export function sourceProbeWebmKind(blob:Blob,signal:AbortSignal):Promise<"music"|"videos">{
  return new Promise((resolve,reject)=>{
    if(signal.aborted){reject(new DOMException("Media load cancelled","AbortError"));return;}
    const video=document.createElement("video");
    const url=URL.createObjectURL(blob);
    let settled=false;
    const cleanup=()=>{
      clearTimeout(timer);
      signal.removeEventListener("abort",abort);
      video.onloadedmetadata=null;video.onerror=null;
      video.removeAttribute("src");video.load();
      URL.revokeObjectURL(url);
    };
    const finish=(kind:"music"|"videos"|null,error?:Error)=>{
      if(settled)return;
      settled=true;cleanup();
      if(kind)resolve(kind);else reject(error??new Error("Browser cannot read WebM metadata."));
    };
    const abort=()=>finish(null,new DOMException("Media load cancelled","AbortError"));
    const timer=setTimeout(()=>finish(null,new Error("WebM metadata loading timed out.")),5000);
    signal.addEventListener("abort",abort,{once:true});
    video.preload="metadata";
    video.onloadedmetadata=()=>finish(video.videoWidth>0&&video.videoHeight>0?"videos":"music");
    video.onerror=()=>finish(null);
    video.src=url;
  });
}
