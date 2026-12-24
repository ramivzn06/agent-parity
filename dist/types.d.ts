export declare const AGENT_IDS: readonly ["claude", "codex", "cursor", "copilot", "gemini", "opencode", "windsurf"];
/** Agents included only when their project files are present, or when --agents all is set. */
export declare const EXTENDED_AGENT_IDS: readonly ["cline", "roo", "kiro", "zed", "junie", "amp", "jules"];
export declare const ALL_AGENT_IDS: readonly ["claude", "codex", "cursor", "copilot", "gemini", "opencode", "windsurf", "cline", "roo", "kiro", "zed", "junie", "amp", "jules"];
export type CoreAgentId = (typeof AGENT_IDS)[number];
export type ExtendedAgentId = (typeof EXTENDED_AGENT_IDS)[number];
export type AgentId = (typeof ALL_AGENT_IDS)[number];
export type Severity = "error" | "warn" | "info";
export type FailOn = "error" | "warn" | "none";
export interface FixPlan {
    kind: "symlink" | "import" | "manual";
    /** Unified diff shown by --fix --dry-run. Empty for manual fixes. */
    diff: string;
    /** Relative path created or edited. */
    path?: string;
    /** Symlink target, relative to the link's directory. */
    target?: string;
    /** Full file contents to write for an import fix. */
    contents?: string;
}
export interface Finding {
    id: string;
    severity: Severity;
    file: string;
    line?: number;
    agents_affected: AgentId[];
    message: string;
    /** Why this matters, shown under the finding. */
    detail?: string;
    /** Official documentation for the loading rule behind the finding. */
    docs?: string;
    /** Rule page for this finding code. */
    helpUri?: string;
    fix?: FixPlan;
}
export interface AgentColumn {
    instructions: string;
    skills: string;
    mcp: string;
}
export interface Report {
    score: number;
    agents: Record<string, AgentColumn>;
    findings: Finding[];
    root: string;
    label: string;
    /** Findings hidden by a baseline file. Not counted toward the score. */
    baselineHidden?: number;
}
export interface SkillRecord {
    name: string;
    /** Path of the skill directory as discovered, relative to repo root. */
    dir: string;
    skillFile: string;
    realpath: string;
    sha: string;
    symlink: string | null;
}
export interface SkillRoot {
    /** Relative path of the skills directory, e.g. ".agents/skills". */
    rel: string;
    kind: SkillRootKind;
    dirSymlink: string | null;
    skills: SkillRecord[];
}
export type SkillRootKind = "claude" | "claude-plugin" | "agents" | "cursor" | "codex" | "github" | "gemini" | "opencode" | "windsurf" | "devin" | "cline" | "cline-legacy" | "kiro" | "product" | "nonstandard";
export interface InstructionFile {
    rel: string;
    abs: string;
    exists: boolean;
    brokenSymlink: boolean;
    /** Present on disk but not readable, for example because of permissions. */
    unreadable: boolean;
    symlink: string | null;
    text: string;
    bytes: number;
}
/** Public MCP fields used for parity. Secret-bearing keys are never stored. */
export interface McpServerPublic {
    name: string;
    command: string | null;
    args: string[];
    url: string | null;
    type: string | null;
}
export interface McpSource {
    file: string;
    agents: AgentId[];
    servers: string[];
    details: McpServerPublic[];
    parseError: string | null;
}
export type RuleKind = "cursor-mdc" | "cursor-md" | "cursorrules" | "claude-rule" | "copilot-path" | "windsurf-rule" | "devin-rule" | "windsurfrules";
export interface RuleRecord {
    rel: string;
    kind: RuleKind;
    /** True when the rule loads without a glob, description, or manual mention. */
    alwaysOn: boolean;
    applyTo: string | null;
}
export interface IgnoreCoverage {
    agent: AgentId;
    /** Ignore file or settings path, when the agent has a documented repository mechanism. */
    file: string | null;
    patterns: string[];
    /** Official doc for the mechanism, or a note that none is documented. */
    docs: string;
    note: string;
}
export interface ScanResult {
    root: string;
    instructionDirs: string[];
    skillRoots: SkillRoot[];
    mcp: McpSource[];
    localFiles: string[];
    rules: RuleRecord[];
    geminiContextFiles: string[] | null;
    codexFallbackFilenames: string[];
    codexDocMaxBytes: number;
    /** Extra instruction paths from OpenCode `instructions` in opencode.json. */
    openCodeInstructions: string[];
    /** Root REVIEW.md, read by Copilot code review on GitHub.com. */
    reviewMd: boolean;
    ignore: IgnoreCoverage[];
}
//# sourceMappingURL=types.d.ts.map