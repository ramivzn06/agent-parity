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
type Formula = (x: number, y: number) => number;
export type Exercise = {
    id: string;
    goal: string;
    broken: string;
    oracle: Formula;
};
export declare const suite: Exercise[];
export type Attempt = {
    source: string;
    cost: number | null;
};
export declare const references: readonly ["single-edit", "repair-search"];
export declare function checkRepetitions(count: number): void;
type Step = {
    files: Record<string, string>;
    input: () => string;
    solve: (instructions: string) => Attempt;
};
export declare function trialSteps(task: Exercise, runner: {
    name: string;
    file?: string;
}, trial: number, event?: (message: string) => void): Generator<Step, ArenaRow, {
    patch: Attempt;
    unrelated: number;
}>;
export declare function rankRows(rows: ArenaRow[], eligible?: (row: ArenaRow) => boolean): {
    agent: string;
    rate: number;
    total: number;
    passed: number;
    firstPass: number;
    recovered: number;
    failed: number;
    tests: number;
    failedTests: number;
    unrelated: number;
    durationMs: number;
    costUsd: number | null;
}[];
export declare function browserRun(repetitions: number): {
    schemaVersion: number;
    id: `${string}-${string}-${string}-${string}-${string}`;
    time: string;
    suite: string;
    repetitions: number;
    environment: string;
    standard: null;
    fingerprints: never[];
    ranking: {
        agent: string;
        rate: number;
        total: number;
        passed: number;
        firstPass: number;
        recovered: number;
        failed: number;
        tests: number;
        failedTests: number;
        unrelated: number;
        durationMs: number;
        costUsd: number | null;
    }[];
    rows: (ArenaRow & {
        violations: never[];
    })[];
};
export {};
//# sourceMappingURL=browser-arena.d.ts.map