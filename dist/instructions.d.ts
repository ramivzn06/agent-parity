import type { AgentId, InstructionFile } from "./types.js";
export interface DirInstructions {
    dir: string;
    agents: InstructionFile;
    agentsOverride: InstructionFile;
    agentsDot: InstructionFile | null;
    agentsLocal: InstructionFile;
    agentMd: InstructionFile;
    claude: InstructionFile;
    claudeDot: InstructionFile;
    claudeLocal: InstructionFile;
    gemini: InstructionFile;
    copilot: InstructionFile | null;
}
export declare function loadDir(root: string, dir: string): DirInstructions;
export declare function claudeFile(info: DirInstructions): InstructionFile | null;
/** CLAUDE.md, .claude/CLAUDE.md, or CLAUDE.local.md. Any of these hides AGENTS.md from Claude Code. */
export declare function claudeBlocksAgents(info: DirInstructions): boolean;
export declare function instructionNonEmpty(file: InstructionFile | null | undefined): boolean;
export declare function sameTarget(a: InstructionFile, b: InstructionFile): boolean;
export declare function importsAgents(root: string, file: InstructionFile, depth?: number, seen?: Set<string>): boolean;
export declare function brokenImports(root: string, file: InstructionFile): {
    path: string;
    line: number;
}[];
export declare function prosePointsAtAgents(file: InstructionFile): boolean;
/** Instruction files an agent loads for a directory, using repository defaults only. */
export declare function loadedInstructionFiles(agent: AgentId, info: DirInstructions, opts: {
    claudeAncestor: boolean;
    geminiNames: string[];
    codexFallbacks: string[];
}): string[];
//# sourceMappingURL=instructions.d.ts.map