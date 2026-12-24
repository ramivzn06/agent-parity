import path from "node:path";
import { isFile, readText } from "./fsutil.js";
import { parseJsonc } from "./parse.js";
const SENSITIVE = [
    {
        id: ".env",
        test: (pattern) => /(^|\/)\.env(\.|$|\*)|\.env\*/.test(pattern) || pattern === ".env" || pattern === "*.env",
    },
    { id: "*.pem", test: (pattern) => pattern.includes(".pem") || pattern === "*.pem" },
    { id: "secrets", test: (pattern) => /(^|\/)secrets(\/|$|\*)/.test(pattern) },
];
function patternsFromIgnoreFile(text) {
    return text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith("#"));
}
function claudeReadDenies(root) {
    for (const rel of [".claude/settings.json", ".claude/settings.local.json"]) {
        const abs = path.join(root, rel);
        if (!isFile(abs))
            continue;
        try {
            const parsed = parseJsonc(readText(abs) ?? "{}");
            const deny = parsed && typeof parsed === "object"
                ? (parsed.permissions?.deny ?? null)
                : null;
            if (!Array.isArray(deny))
                continue;
            const patterns = deny
                .filter((item) => typeof item === "string")
                .map((item) => /^Read\((.+)\)$/.exec(item)?.[1] ?? "")
                .filter(Boolean);
            if (patterns.length > 0)
                return { file: rel, patterns };
        }
        catch {
            continue;
        }
    }
    return null;
}
export function scanIgnore(root) {
    const cursorFile = isFile(path.join(root, ".cursorignore")) ? ".cursorignore" : null;
    const geminiFile = isFile(path.join(root, ".geminiignore")) ? ".geminiignore" : null;
    const aiExclude = isFile(path.join(root, ".aiexclude")) ? ".aiexclude" : null;
    const claude = claudeReadDenies(root);
    const devin = isFile(path.join(root, ".devinignore"))
        ? ".devinignore"
        : isFile(path.join(root, ".codeiumignore"))
            ? ".codeiumignore"
            : null;
    const read = (rel) => (rel ? patternsFromIgnoreFile(readText(path.join(root, rel)) ?? "") : []);
    const rows = [
        {
            agent: "claude",
            file: claude?.file ?? null,
            patterns: claude?.patterns ?? [],
            docs: "https://code.claude.com/docs/en/permissions",
            note: "Claude Code has no .claudeignore. Read deny rules in settings exclude files.",
        },
        {
            agent: "codex",
            file: null,
            patterns: [],
            docs: "https://learn.chatgpt.com/docs/agent-configuration/agents-md",
            note: "No repository ignore file is documented for Codex.",
        },
        {
            agent: "cursor",
            file: cursorFile,
            patterns: read(cursorFile),
            docs: "https://cursor.com/docs/context/ignore-files",
            note: "Cursor reads .cursorignore.",
        },
        {
            agent: "copilot",
            file: null,
            patterns: [],
            docs: "https://docs.github.com/en/copilot/how-tos/configure-content-exclusion/exclude-content-from-copilot",
            note: "Copilot content exclusion is a GitHub setting, not a repository ignore file.",
        },
        {
            agent: "gemini",
            file: geminiFile ?? aiExclude,
            patterns: [...read(geminiFile), ...(geminiFile ? [] : read(aiExclude))],
            docs: geminiFile
                ? "https://geminicli.com/docs/cli/gemini-ignore/"
                : "https://docs.cloud.google.com/gemini/docs/codeassist/create-aiexclude-file",
            note: geminiFile
                ? "Gemini CLI reads .geminiignore."
                : aiExclude
                    ? ".aiexclude is documented for Gemini Code Assist, not Gemini CLI."
                    : "Gemini CLI reads .geminiignore. .aiexclude is the Gemini Code Assist file.",
        },
        {
            agent: "opencode",
            file: null,
            patterns: [],
            docs: "https://opencode.ai/docs/tools/",
            note: "Current OpenCode tool docs do not document a repository ignore file.",
        },
        {
            agent: "windsurf",
            file: devin,
            patterns: read(devin),
            docs: "https://docs.devin.ai/cli/extensibility/configuration",
            note: "Standalone Devin CLI respects .gitignore only. Devin Desktop reads .devinignore.",
        },
    ];
    return rows;
}
function hasSensitive(patterns, id) {
    const rule = SENSITIVE.find((item) => item.id === id);
    if (!rule)
        return false;
    return patterns.some((pattern) => rule.test(pattern.replace(/\\/g, "/")));
}
export function checkIgnore(scan) {
    const findings = [];
    const present = scan.ignore.filter((row) => row.file && row.patterns.length > 0);
    const absent = scan.ignore.filter((row) => !row.file || row.patterns.length === 0);
    if (present.length > 0 && absent.length > 0) {
        findings.push({
            id: "IGN01",
            severity: "warn",
            file: present[0]?.file ?? ".cursorignore",
            agents_affected: absent.map((row) => row.agent),
            message: `${present.map((row) => row.file).join(", ")} exclude files for ${present.map((row) => row.agent).join(", ")}, and ${absent.map((row) => row.agent).join(", ")} have no matching repository ignore coverage.`,
            fix: { kind: "manual", diff: "" },
        });
    }
    if (present.length >= 2) {
        for (const rule of SENSITIVE) {
            const covered = present.filter((row) => hasSensitive(row.patterns, rule.id));
            const missing = present.filter((row) => !hasSensitive(row.patterns, rule.id));
            if (covered.length === 0 || missing.length === 0)
                continue;
            findings.push({
                id: "IGN02",
                severity: "warn",
                file: covered[0]?.file ?? ".cursorignore",
                agents_affected: missing.map((row) => row.agent),
                message: `${rule.id} is excluded for ${covered.map((row) => row.agent).join(", ")} and not for ${missing.map((row) => row.agent).join(", ")}.`,
                fix: { kind: "manual", diff: "" },
            });
        }
    }
    return findings;
}
export function ignoreSummary(scan, agent) {
    const row = scan.ignore.find((item) => item.agent === agent);
    if (!row)
        return "(unknown)";
    if (!row.file)
        return `none · ${row.note}`;
    return `${row.file} · ${row.patterns.length} pattern${row.patterns.length === 1 ? "" : "s"}`;
}
//# sourceMappingURL=ignore.js.map