import type { AgentId, SkillRootKind } from "./types.js";
/**
 * Default, zero-config discovery rules encoded from official docs (checked 2026-12-24).
 * User-level files under the home directory are out of scope: this tool diagnoses a repository.
 */
export interface AgentProfile {
    id: AgentId;
    label: string;
    docs: string[];
}
export declare const PROFILES: Record<AgentId, AgentProfile>;
export declare const CODEX_DOC_BUDGET: number;
export declare function skillVisibleTo(agent: AgentId, kind: SkillRootKind): boolean;
//# sourceMappingURL=profiles.d.ts.map