type Event = {
    path: string;
    memoryType: "Project";
    loadReason: "session_start" | "include";
};
export type ClaudeObservation = {
    schemaVersion: 1;
    agent: "claude";
    version: string;
    fixture: "instructions-v1";
    evidence: "InstructionsLoaded";
    status: "observed" | "unavailable";
    events: Event[];
    missing: string[];
    reason?: string;
};
export declare function probeClaude(): ClaudeObservation;
export declare function observe(argv: string[]): Promise<number>;
export {};
//# sourceMappingURL=observe.d.ts.map