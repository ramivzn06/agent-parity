export declare function readRun(file: string): unknown;
export declare function compareRuns(base: unknown, candidate: unknown): {
    schemaVersion: number;
    suite: string;
    repetitions: number;
    regressions: number;
    improvements: number;
    unchanged: number;
    changes: {
        agent: string;
        task: string;
        before: number;
        after: number;
        delta: number;
    }[];
};
export declare function formatDiff(d: ReturnType<typeof compareRuns>): string;
export declare function reliability(input: unknown): {
    schemaVersion: number;
    suite: string;
    repetitions: number;
    standard: import("./standard.js").Standard | null;
    agents: {
        agent: string;
        total: number;
        passed: number;
        followed: number;
        apiPreserved: number;
        unrelated: number;
        trialsWithUnrelatedEdits: number;
        testsBeforeCompletion: {
            yes: number;
            no: number;
            unknown: number;
        };
        costUsd: number | null;
        reliable: number;
    }[];
};
export declare function formatReliability(report: ReturnType<typeof reliability>): string;
//# sourceMappingURL=arena-diff.d.ts.map