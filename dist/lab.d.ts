import { type ArenaRow } from "./arena.js";
import { type Standard } from "./standard.js";
export declare const suite = "arithmetic-v1";
export declare const digest: (data: string | Buffer) => string;
export declare function storage(root: string): string;
type Event = {
    time: string;
    message: string;
    session: string;
};
export declare function record(dir: string, session?: string): (message: string) => Event;
export declare function events(dir: string): Event[];
export declare function ranking(rows: ArenaRow[], spec?: Standard): {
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
export declare function experiment(dir: string, repetitions: number, adapters?: string[], spec?: Standard): Promise<{
    schemaVersion: number;
    version: string;
    suite: string;
    id: `${string}-${string}-${string}-${string}-${string}`;
    time: string;
    repetitions: number;
    fingerprints: {
        name: string | undefined;
        sha256: string;
    }[];
    standard: Standard | null;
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
    rows: {
        violations: {
            policy: "require-tests-before-completion" | "preserve-public-api" | "respect-project-instructions" | "prevent-unrelated-changes";
            status: string;
        }[];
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
    }[];
}>;
type Run = Awaited<ReturnType<typeof experiment>>;
export declare function history(dir: string): {
    schemaVersion: number;
    version: string;
    suite: string;
    id: `${string}-${string}-${string}-${string}-${string}`;
    time: string;
    repetitions: number;
    fingerprints: {
        name: string | undefined;
        sha256: string;
    }[];
    standard: Standard | null;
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
    rows: {
        violations: {
            policy: "require-tests-before-completion" | "preserve-public-api" | "respect-project-instructions" | "prevent-unrelated-changes";
            status: string;
        }[];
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
    }[];
}[];
export declare function corpus(runs: Run[]): string;
export declare function tune(root: string, dir: string, local?: string): Promise<import("./optimize.js").Optimization>;
export declare function lab(argv: string[]): Promise<0 | 1 | 2>;
export {};
//# sourceMappingURL=lab.d.ts.map