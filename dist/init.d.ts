import type { AgentId } from "./types.js";
export interface InitOp {
    kind: "write" | "symlink" | "skip";
    path: string;
    detail: string;
    contents?: string;
    target?: string;
}
/**
 * Plan an AGENTS.md source-of-truth setup.
 * Claude Code expands @AGENTS.md. A CLAUDE.md symlink works, but the official
 * docs recommend the import on Windows. Gemini CLI expands @file.md imports.
 * Codex, Cursor, OpenCode, and Windsurf read AGENTS.md directly.
 * https://code.claude.com/docs/en/memory
 * https://geminicli.com/docs/cli/gemini-md/
 */
export declare function planInit(root: string, agents: AgentId[]): InitOp[];
export declare function renderInit(ops: InitOp[], write: boolean): string;
export declare function applyInit(root: string, ops: InitOp[]): string[];
//# sourceMappingURL=init.d.ts.map