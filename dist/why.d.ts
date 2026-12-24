import type { AgentId } from "./types.js";
export interface WhyAnswer {
    path: string;
    agent: AgentId;
    loaded: boolean;
    rule: string;
    docs: string;
    fix: string;
}
export declare function explainPath(root: string, userPath: string, agents?: AgentId[]): WhyAnswer[];
export declare function formatWhy(answers: WhyAnswer[]): string;
//# sourceMappingURL=why.d.ts.map