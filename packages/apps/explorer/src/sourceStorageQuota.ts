import {SOURCE_COMPUTER_ROOT,SOURCE_SYSTEM_DISK,sourceDriveIconKey,type LegacyPathConfig} from "@windows-os/filesystem";

export interface SourceStorageQuota {size:number;used:number}
type StorageEstimator={estimate():Promise<{quota?:number;usage?:number}>};

/** Frozen getStats uses navigator.storage.estimate(). The result describes
 * the browser origin, NOT physical C: capacity or a localStorage write limit. */
export async function sourceReadStorageQuota(storage?:StorageEstimator):Promise<SourceStorageQuota|null>{
  try{
    const manager=storage??(typeof navigator==="undefined"?undefined:navigator.storage);
    if(!manager||typeof manager.estimate!=="function")return null;
    const {quota,usage}=await manager.estimate();
    if(typeof quota!=="number"||!Number.isFinite(quota)||quota<=0||
      typeof usage!=="number"||!Number.isFinite(usage)||usage<0||usage>quota)return null;
    return {size:quota,used:usage};
  }catch{return null}
}

/** Overlay ephemeral origin estimate only on the canonical Guest system disk.
 * Do not persist estimates, rewrite mount identity, or apply one quota to
 * multiple/custom/removable disks. */
export function sourceGuestQuotaConfig(config:LegacyPathConfig|null|undefined,quota:SourceStorageQuota|null){
  if(!config||!quota||config.root!==SOURCE_COMPUTER_ROOT)return config;
  return {...config,drives:config.drives.map(drive=>
    config.root+"/"+drive.path===SOURCE_SYSTEM_DISK&&sourceDriveIconKey(drive)==="disk-os"
      ?{...drive,...quota}:drive)};
}
