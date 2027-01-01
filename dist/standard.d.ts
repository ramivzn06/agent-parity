import type { ArenaRow } from "./arena.js";
export declare const policies: readonly ["require-tests-before-completion", "preserve-public-api", "respect-project-instructions", "prevent-unrelated-changes"];
type Policy = (typeof policies)[number];
export type Standard = {
    version: 1;
    policies: Policy[];
    evaluation: {
        "minimum-success-rate": number;
        repetitions: number;
    };
};
export declare const example: string;
export declare function parseStandard(text: string): Standard;
export declare function violations(row: ArenaRow, spec: Standard): {
    policy: "require-tests-before-completion" | "preserve-public-api" | "respect-project-instructions" | "prevent-unrelated-changes";
    status: string;
}[];
export {};
//# sourceMappingURL=standard.d.ts.map