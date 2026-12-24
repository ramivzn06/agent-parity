import type { ScanResult } from "./types.js";
export declare function scanRepo(root: string): ScanResult;
export declare function readInstruction(root: string, rel: string): {
    rel: string;
    abs: string;
    exists: boolean;
    brokenSymlink: boolean;
    unreadable: boolean;
    symlink: string | null;
    text: string;
    bytes: number;
};
//# sourceMappingURL=scan.d.ts.map