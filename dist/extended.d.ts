import type { AgentId, ExtendedAgentId } from "./types.js";
export interface ExtendedHit {
    agent: ExtendedAgentId;
    files: string[];
    docs: string;
}
/** Unique project files that turn an extended agent on. Shared names such as AGENTS.md do not. */
export declare function detectExtendedAgents(root: string): ExtendedAgentId[];
export declare function isExtendedAgent(agent: AgentId): agent is ExtendedAgentId;
/** Instruction files an extended agent loads from this repository. */
export declare function extendedInstructionFiles(root: string, agent: ExtendedAgentId): string[];
export declare function extendedDocs(agent: ExtendedAgentId): string;
export declare function readIfPresent(root: string, rel: string): string | null;
//# sourceMappingURL=extended.d.ts.map