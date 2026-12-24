#!/usr/bin/env node
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import path from "node:path";
import { loadConfig } from "./config.js";
import { normalizeUserPath } from "./fsutil.js";
import { explainDir } from "./explain.js";
import { applyFixes, renderFixDiffs } from "./fix.js";
import { analyze, formatJson, formatSarif, formatText, shouldFail } from "./report.js";
import { AGENT_IDS } from "./types.js";
function parseAgents(value) {
    const names = value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    if (names.length === 0)
        throw new Error("Invalid --agents: provide at least one agent id");
    const unknown = names.filter((item) => !AGENT_IDS.includes(item));
    if (unknown.length > 0) {
        throw new Error(`Unknown --agents value ${unknown.join(", ")}. Use: ${AGENT_IDS.join(",")}`);
    }
    return names;
}
export function parseArgs(argv) {
    const args = {
        command: "diagnose",
        target: ".",
        explainDir: null,
        json: false,
        sarif: false,
        fix: false,
        dryRun: false,
        yes: false,
        agents: null,
        failOn: null,
        ignore: [],
    };
    const rest = [];
    for (let i = 0; i < argv.length; i++) {
        const token = argv[i] ?? "";
        if (token === "--json")
            args.json = true;
        else if (token === "--sarif")
            args.sarif = true;
        else if (token === "--fix")
            args.fix = true;
        else if (token === "--dry-run")
            args.dryRun = true;
        else if (token === "--yes")
            args.yes = true;
        else if (token === "--no-color")
            process.env.NO_COLOR = "1";
        else if (token === "--help" || token === "-h")
            args.command = "help";
        else if (token === "--version" || token === "-v")
            args.command = "version";
        else if (token === "--agents")
            args.agents = parseAgents(argv[++i] ?? "");
        else if (token.startsWith("--agents="))
            args.agents = parseAgents(token.slice("--agents=".length));
        else if (token === "--fail-on")
            args.failOn = parseFailOn(argv[++i] ?? "");
        else if (token.startsWith("--fail-on="))
            args.failOn = parseFailOn(token.slice("--fail-on=".length));
        else if (token === "--ignore")
            args.ignore.push(argv[++i] ?? "");
        else if (token.startsWith("--ignore="))
            args.ignore.push(token.slice("--ignore=".length));
        else if (token === "explain") {
            args.command = "explain";
            args.explainDir = argv[++i] ?? ".";
        }
        else if (token.startsWith("-")) {
            throw new Error(`Unknown option ${token}`);
        }
        else
            rest.push(token);
    }
    if (rest[0])
        args.target = normalizeUserPath(rest[0]);
    if (args.explainDir)
        args.explainDir = normalizeUserPath(args.explainDir);
    return args;
}
function locateRepo(start) {
    let dir = start;
    try {
        if (!fs.statSync(dir).isDirectory())
            dir = path.dirname(dir);
    }
    catch {
        return { root: start, dir: "." };
    }
    let probe = dir;
    while (true) {
        if (fs.existsSync(path.join(probe, ".git"))) {
            const rel = path.relative(probe, dir);
            return { root: probe, dir: rel === "" ? "." : rel.split(path.sep).join("/") };
        }
        const parent = path.dirname(probe);
        if (parent === probe)
            return { root: dir, dir: "." };
        probe = parent;
    }
}
function parseFailOn(value) {
    if (value === "error" || value === "warn" || value === "none")
        return value;
    throw new Error(`Invalid --fail-on ${value}`);
}
function helpText() {
    return `agent-parity — see whether coding agents load the same repo instructions, skills, and MCP servers

Usage:
  agent-parity [path] [options]
  agent-parity explain <dir> [options]

The default command only reads the repository. It prints a matrix of what
Claude Code, Codex, Cursor, GitHub Copilot, Gemini CLI, OpenCode, and Windsurf
load, then one finding per visibility gap.

Options:
  --json              Machine-readable report, including detail and docs URL
  --sarif             SARIF 2.1.0 for code scanning
  --fix --dry-run     Print safe link/import diffs without writing
  --fix               Apply safe links and @AGENTS.md imports after confirmation
  --yes               Apply fixes without prompting. Required when stdin is not a TTY
  --agents <list>     Comma-separated: claude,codex,cursor,copilot,gemini,opencode,windsurf
  --fail-on <level>   error (default), warn, or none
  --ignore <glob>     Ignore findings whose file matches. Repeatable. Accepts \\ or /
  --no-color          Disable colour. Colour is also off when stdout is not a TTY or NO_COLOR is set
  --version           Print the version
  --help              Show this help

Exit codes:
  0  no finding at or above --fail-on
  1  at least one finding at or above --fail-on
  2  usage error, or --fix refused

Examples:
  agent-parity
  agent-parity ./path/to/repo --fail-on warn
  agent-parity explain packages/cli
  agent-parity --fix --dry-run
  agent-parity --json --ignore "fixtures/**"

Paths may use Windows or POSIX separators. Reported file paths use /.
Optional config: agent-parity.config.json
Each finding prints a short explanation and the official doc for that loading rule.
`;
}
export async function main(argv = process.argv.slice(2)) {
    let args;
    try {
        args = parseArgs(argv);
    }
    catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        process.stderr.write(`${message}\n`);
        return 2;
    }
    if (args.command === "help") {
        process.stdout.write(helpText());
        return 0;
    }
    if (args.command === "version") {
        process.stdout.write("1.1.1\n");
        return 0;
    }
    let root = path.resolve(args.target);
    let explainTarget = args.explainDir ?? ".";
    if (args.command === "explain") {
        const explained = path.resolve(root, explainTarget);
        if (!explained.startsWith(root + path.sep) && explained !== root) {
            const located = locateRepo(explained);
            root = located.root;
            explainTarget = located.dir;
        }
    }
    if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
        process.stderr.write(`Not a directory: ${root}\n`);
        return 2;
    }
    let config;
    try {
        config = loadConfig(root);
    }
    catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        process.stderr.write(`${message}\n`);
        return 2;
    }
    const agents = args.agents ?? config.agents;
    const ignore = [...(config.ignore ?? []), ...args.ignore.filter(Boolean)];
    if (args.command === "explain") {
        try {
            process.stdout.write(explainDir(root, explainTarget, agents ?? [...AGENT_IDS]));
            return 0;
        }
        catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            process.stderr.write(`${message}\n`);
            return 2;
        }
    }
    let report;
    try {
        ({ report } = analyze(root, {
            ...(agents ? { agents } : {}),
            ignore,
        }));
    }
    catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        process.stderr.write(`Scan failed: ${message}\n`);
        return 2;
    }
    if (args.fix && args.dryRun) {
        process.stdout.write(renderFixDiffs(report.findings));
        return 0;
    }
    if (args.fix) {
        try {
            const log = await applyFixes(root, report.findings, args.yes);
            process.stdout.write(`${log.join("\n")}\n`);
            return 0;
        }
        catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            process.stderr.write(`${message}\n`);
            return 2;
        }
    }
    if (args.sarif)
        process.stdout.write(formatSarif(report));
    else if (args.json)
        process.stdout.write(formatJson(report));
    else
        process.stdout.write(formatText(report));
    const failOn = args.failOn ?? config.failOn ?? "error";
    return shouldFail(report.findings, failOn) ? 1 : 0;
}
// npm, npx, and pre-commit run the bin through a symlink named agent-parity, so compare real paths.
function isMainModule() {
    const entry = process.argv[1];
    if (!entry)
        return false;
    try {
        return fs.realpathSync(entry) === fs.realpathSync(fileURLToPath(import.meta.url));
    }
    catch {
        return false;
    }
}
if (isMainModule()) {
    main().then((code) => {
        process.exitCode = code;
    });
}
//# sourceMappingURL=cli.js.map