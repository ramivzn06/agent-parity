import type { AgentId, Finding, ScanResult } from "./types.js";
export interface SecretHit {
    file: string;
    server: string;
    field: string;
    masked: string;
    reason: string;
}
export interface InterpHit {
    file: string;
    server: string;
    field: string;
    syntax: string;
    agents: AgentId[];
}
/** Mask a secret so reports never print the literal value. */
export declare function maskSecret(value: string): string;
export declare function findSecrets(scan: ScanResult): SecretHit[];
export declare function findUnsupportedInterpolation(scan: ScanResult): InterpHit[];
export declare function checkSecrets(scan: ScanResult): Finding[];
//# sourceMappingURL=secrets.d.ts.map