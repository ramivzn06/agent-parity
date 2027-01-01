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
//# sourceMappingURL=arena-diff.d.ts.map