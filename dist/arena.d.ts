export declare const arenaSuite = "arithmetic-v1";
export interface ArenaRow {
    agent: string;
    task: string;
    trial: number;
    instruction: string;
    loaded: boolean | null;
    testsBeforeCompletion: boolean | null;
    answer: string;
    error: string | null;
    correction: string | null;
    passed: boolean;
    firstPass: boolean;
    tests: number;
    failed: number;
    unrelated: number;
    durationMs: number;
    costUsd: number | null;
    apiPreserved: boolean;
    followed: boolean;
}
export declare function runArena(options: {
    repetitions: number;
    adapters?: string[];
    onEvent?: (message: string) => void;
    onRow?: (row: ArenaRow) => void;
}): Promise<ArenaRow[]>;
//# sourceMappingURL=arena.d.ts.map