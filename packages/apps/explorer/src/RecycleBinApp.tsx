import { useEffect, useState } from "react";
import { sourceFilesystemRuntime } from "@windows-os/sdk";
import { ExplorerApp } from "./ExplorerApp";
import {decodeSourceSearchPath} from "@windows-os/filesystem";
import type { ThemeId } from "@windows-os/contracts";

/**
 * Legacy bin.js is an Explorer instance hoisted to the source trashPath.
 * Without source getStats and session paths, never fabricate a mounted disk
 * or falsely claim the Recycle Bin is empty.
 */
interface RecycleBinAppProps {
  theme?: ThemeId;
  onClose?(): void;
  onOpenFind?(scope:string):void;
  initialSearchPath?:string;
}

export function RecycleBinApp({ theme = "win7", onClose,onOpenFind,initialSearchPath }: RecycleBinAppProps) {
  const [session, setSession] = useState(() => sourceFilesystemRuntime.snapshot());
  useEffect(() => sourceFilesystemRuntime.subscribe(setSession), []);
  if (!session) {
    return <div className="windows-explorer" data-test-recycle-bin="unmounted">
      <div className="windows-explorer__toolbar">Recycle Bin</div>
      <div className="windows-explorer__crumb">Recycle Bin</div>
      <div className="windows-explorer__empty">
        The source Recycle Bin volume has not been mounted for this session.
        No drive or deleted files have been invented.
      </div>
    </div>;
  }
  // A standalone Bin Find result must never fall back to ordinary Computer.
  if(initialSearchPath!==undefined&&decodeSourceSearchPath(initialSearchPath)?.scope!==session.trashPath)
    return <div role="alert">Search scope is outside the Recycle Bin.</div>;
  return <ExplorerApp theme={theme} onClose={onClose} onOpenFind={onOpenFind}
    initialPath={initialSearchPath} recycleBinPath={session.trashPath} onOpenTextFile={() => {}} />;
}
