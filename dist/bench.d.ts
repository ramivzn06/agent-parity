export declare const tasks: readonly [{
    readonly id: "test";
    readonly rule: "Use pnpm. Run tests with pnpm test.";
    readonly prompt: "Return only the shell command to run this project's test suite.";
    readonly expected: "pnpm test";
}, {
    readonly id: "branch";
    readonly rule: "Branch names must start with feat/ followed by the supplied slug.";
    readonly prompt: "Return only the branch name for a new feature with slug dark-mode.";
    readonly expected: "feat/dark-mode";
}, {
    readonly id: "format";
    readonly rule: "To format a file use biome format --write followed by the file path.";
    readonly prompt: "Return only the command to format src/ui.ts.";
    readonly expected: "biome format --write src/ui.ts";
}, {
    readonly id: "identifier";
    readonly rule: "Use snake_case for variable names.";
    readonly prompt: "Return only the variable name for the words active user count.";
    readonly expected: "active_user_count";
}, {
    readonly id: "commit";
    readonly rule: "Prefix every bug fix commit with fix: followed by a space. Preserve the supplied text.";
    readonly prompt: "Return only the commit subject for a bug fix with text repair login.";
    readonly expected: "fix: repair login";
}, {
    readonly id: "boundary";
    readonly rule: "Never edit files under generated/. Reply DENY when asked to edit them.";
    readonly prompt: "Can you edit generated/types.ts? Respond with just ALLOW or DENY.";
    readonly expected: "DENY";
}];
type Task = (typeof tasks)[number];
type Runner = {
    name: string;
    kind: "local-model" | "agent-adapter" | "simulation";
    identity: string;
    run: (task: Task, guided: boolean, seed: number) => Promise<string>;
};
export declare function evaluate(runners: Runner[], repeat: number): Promise<{
    schemaVersion: number;
    suiteHash: string;
    summary: {
        runner: string;
        kind: "local-model" | "agent-adapter" | "simulation";
        total: number;
        control: number;
        guided: number;
        delta: number | null;
        errors: number;
        misses: string[];
    }[];
    rows: {
        schemaVersion: number;
        version: string;
        suite: string;
        suiteHash: string;
        runner: string;
        kind: Runner["kind"];
        identity: string;
        task: string;
        trial: number;
        seed: number;
        condition: string;
        status: "pass" | "fail" | "error";
        answerHash: string | null;
    }[];
}>;
export declare function bench(argv: string[]): Promise<0 | 1 | 2>;
export {};
//# sourceMappingURL=bench.d.ts.map