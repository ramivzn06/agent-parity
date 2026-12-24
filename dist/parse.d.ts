/** Strip // and /* *\/ comments and trailing commas so JSONC can be parsed. */
export declare function parseJsonc(text: string): unknown;
export declare function sha1Short(text: string): string;
/**
 * Claude Code `@path` imports. Code spans and fenced blocks are ignored.
 * https://code.claude.com/docs/en/memory
 */
export declare function markdownImports(text: string): {
    path: string;
    line: number;
}[];
export declare function stripMarkdownCode(text: string): string;
export declare function mentionsPath(text: string, needle: string): boolean;
export declare function normalizedLines(text: string): Set<string>;
export declare function jaccard(a: Set<string>, b: Set<string>): number;
export declare function rulesOnlyIn(source: Set<string>, other: Set<string>): string[];
export declare function looksIntentional(text: string): boolean;
/**
 * Server names from a small subset of TOML: [mcp_servers.name] and
 * [mcp_servers."name"]. Codex project MCP lives in .codex/config.toml.
 * https://learn.chatgpt.com/docs/config-file/config-reference
 */
export declare function tomlMcpServers(text: string): string[];
export declare function isSecretMcpKey(key: string): boolean;
/** Public MCP fields only. env, headers, and credential keys are dropped. */
export declare function publicMcpServer(name: string, value: unknown): {
    name: string;
    command: string | null;
    args: string[];
    url: string | null;
    type: string | null;
};
export declare function jsonMcpDetails(value: unknown, keys: string[]): {
    name: string;
    command: string | null;
    args: string[];
    url: string | null;
    type: string | null;
}[];
export declare function openCodeMcpDetails(value: unknown): {
    name: string;
    command: string | null;
    args: string[];
    url: string | null;
    type: string | null;
}[];
export declare function tomlMcpDetails(text: string): {
    name: string;
    command: string | null;
    args: string[];
    url: string | null;
    type: string | null;
}[];
export declare function tomlInteger(text: string, key: string): number | null;
export declare function tomlStringArray(text: string, key: string): string[] | null;
export declare function jsonMcpServers(value: unknown, keys: string[]): string[];
/**
 * OpenCode accepts both the v1 flat `mcp.<name>` map and the v2 `mcp.servers` map.
 * https://opencode.ai/docs/mcp-servers/
 * https://opencode.ai/docs/migrate-v1/
 */
export declare function openCodeMcpServers(value: unknown): string[];
export declare function geminiContextFileNames(value: unknown): string[] | null;
//# sourceMappingURL=parse.d.ts.map