import { describe, expect, it } from "vitest";
import {
  drivesFromLegacyStats, sourceDriveIconKey, fromStorageUri, parseWindowsPath,
  resolveWindowsPath, toStorageUri, windowsFileName,
  windowsParentDirectory, windowsPath, type LegacyPathConfig
} from "./drivePaths";
const config: LegacyPathConfig = {
  root: "/storage/system",
  drives: [
    { letter: "C", path: "disk-1", label: "Local Disk" },
    { letter: "D", path: "disk-2", label: "Removable Disk" }
  ],
  user: { folder: "guest-internal", name: "Guest" }
};
describe("CMD-compatible Windows paths from pinned legacy source", () => {
  it("turns filesystem getStats data into drive letters and last URI segment", () => {
    expect(drivesFromLegacyStats([
      { letter: "c", path: "/storage/system/disk-1", size: 100 },
      { letter: "d", path: "/storage/system/disk-2", label: "USB" },
      { path: "/no-letter" }
    ])).toEqual([
      { letter: "C", path: "disk-1", label: "", size: 100, used: 0 },
      { letter: "D", path: "disk-2", label: "USB", size: 0, used: 0 }
    ]);
  });
  it("preserves source types and only normalizes confirmed writable mounts", () => {
    const stats=[
      {letter:"d",path:"/storage/system/disk-1",type:"system",mounted:true},
      {letter:"c",path:"/storage/system/disk-2",type:"data"},
      {letter:"e",path:"/storage/system/disk-3",type:"removable",mounted:true},
      {letter:"f",path:"/storage/system/disk-4",type:"removable",mounted:false},
      {letter:"g",path:"/storage/system/disk-5",type:"removable"},
      {letter:"z",path:"/storage/system/disk-6",type:"disc",mounted:true}
    ];
    const drives=drivesFromLegacyStats(stats);
    expect(drives.map(({letter,type,mounted})=>({letter,type,mounted}))).toEqual([
      {letter:"D",type:"system",mounted:true},
      {letter:"C",type:"data",mounted:undefined},
      {letter:"E",type:"removable",mounted:true}
    ]);
    expect(stats.map(d=>sourceDriveIconKey(d))).toEqual([
      "disk-os","disk-data","disk-connected","disk-disconnected","disk-disconnected","disk-cd"
    ]);
    expect(sourceDriveIconKey({letter:"C"})).toBe("disk-os");
    expect(sourceDriveIconKey({letter:"D"})).toBe("disk-data");
  });
  it("parses drive paths and resolves rooted and relative segments", () => {
    expect(parseWindowsPath("c:/users/Guest")).toEqual({
      letter: "C", segments: ["users", "Guest"], rooted: true
    });
    expect(resolveWindowsPath("..\\Documents\\note.txt", { cwd: "C:\\users\\Guest\\Desktop" }))
      .toBe("C:\\users\\Guest\\Documents\\note.txt");
    expect(resolveWindowsPath("\\Windows", { cwd: "D:\\data" })).toBe("D:\\Windows");
    expect(resolveWindowsPath("C:notes.txt", { cwd: "D:\\data",
      driveCwd: { C: "C:\\users\\Guest" } })).toBe("C:\\users\\Guest\\notes.txt");
    expect(windowsPath("c", ["users", "Guest"])).toBe("C:\\users\\Guest");
    expect(windowsParentDirectory("C:\\users\\Guest\\note.txt")).toBe("C:\\users\\Guest");
    expect(windowsFileName("C:\\users\\Guest\\note.txt")).toBe("note.txt");
  });
  it("maps source guest display name to stored user folder in both directions", () => {
    expect(toStorageUri("C:\\users\\Guest\\Desktop\\note.txt", config))
      .toBe("/storage/system/disk-1/users/guest-internal/Desktop/note.txt");
    expect(fromStorageUri("/storage/system/disk-1/users/guest-internal/Desktop/note.txt", config))
      .toBe("C:\\users\\Guest\\Desktop\\note.txt");
    expect(toStorageUri("D:\\Photos", config)).toBe("/storage/system/disk-2/Photos");
    expect(fromStorageUri("/storage/system/disk-2/Photos", config)).toBe("D:\\Photos");
  });
  it("refuses unknown drives and unrelated filesystem roots", () => {
    expect(toStorageUri("Z:\\anything", config)).toBeNull();
    expect(fromStorageUri("/other/disk-1/file.txt", config)).toBeNull();
    expect(fromStorageUri("/storage/system/missing/file.txt", config)).toBeNull();
  });
});
