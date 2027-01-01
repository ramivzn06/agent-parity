#!/usr/bin/env node
import { compareAgents, formatComparison } from "./compare.js";
import { VERSION } from "./version.js";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import path from "node:path";
import { loadConfig } from "./config.js";
import { normalizeUserPath } from "./fsutil.js";
import { explainDir, explainReport } from "./explain.js";
import { applyFixes, renderFixDiffs } from "./fix.js";
import { applyInit, planInit, renderInit } from "./init.js";
import { applyMcpSync, parseFromAgent, planMcpSync, renderMcpSync } from "./mcp.js";
import { runMcpServer } from "./mcp-server.js";
import { changedFiles, writeBaseline } from "./adopt.js";
import { analyze, formatBadge, formatJson, formatSarif, formatText, shouldFail } from "./report.js";
import { formatGithub, formatJunit, formatMarkdown } from "./reporters.js";
import { formatRules } from "./rules.js";
import { scanRepo } from "./scan.js";
import { explainPath, formatWhy } from "./why.js";
import { AGENT_IDS, ALL_AGENT_IDS } from "./types.js";
function parseAgents(value) {
    const names = value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    if (names.length === 0)
        throw new Error("Invalid --agents: provide at least one agent id");
    if (names.length === 1 && names[0] === "all")
        return [...ALL_AGENT_IDS];
    const unknown = names.filter((item) => !ALL_AGENT_IDS.includes(item));
    if (unknown.length > 0) {
        throw new Error(`Unknown --agents value ${unknown.join(", ")}. Use: ${ALL_AGENT_IDS.join(",")},all`);
    }
    return names;
}
export function parseArgs(argv) {
    const args = {
        command: "diagnose",
        target: ".",
        explainDir: null,
        whyPath: null,
        ruleId: null,
        whyAgent: null,
        json: false,
        sarif: false,
        badge: false,
        fix: false,
        fixMcp: false,
        mcp: false,
        from: null,
        dryRun: false,
        write: false,
        yes: false,
        agents: null,
        failOn: null,
        ignore: [],
        github: false,
        junit: false,
        markdown: false,
        updateBaseline: false,
        changed: null,
        noBaseline: false,
    };
    if (argv.includes("--help") || argv.includes("-h"))
        return { ...args, command: "help" };
    if (argv.includes("--version") || argv.includes("-v"))
        return { ...args, command: "version" };
    if (argv[0] === "compare" || (argv[0] === "--json" && argv[1] === "compare")) {
        const parts = argv.slice(argv[0] === "compare" ? 1 : 2).filter((t) => t !== "--json");
        const [left, right, dir = "."] = parts;
        if (!left || !right || parts.length > 3 || parts.some((t) => t.startsWith("-") || t.includes(",") || t === "all"))
            throw new Error("Usage: agent-parity compare claude codex [directory] [--json]");
        return {
            ...args,
            command: "compare",
            agents: parseAgents(left + "," + right),
            explainDir: normalizeUserPath(dir),
            json: argv.includes("--json"),
        };
    }
    const rest = [];
    for (let i = 0; i < argv.length; i++) {
        const token = argv[i] ?? "";
        if (token === "--json")
            args.json = true;
        else if (token === "--semantic")
            args.semantic = true;
        else if (token === "--html")
            args.html = "agent-parity.html";
        else if (token.startsWith("--html=") && token.length > 7)
            args.html = token.slice(7);
        else if (token === "--base") {
            const ref = argv[++i];
            if (!ref || ref.startsWith("-"))
                throw new Error("Specify --base <git-ref>");
            args.base = ref;
        }
        else if (token === "--conflicts")
            args.conflicts = true;
        else if (token === "--sarif")
            args.sarif = true;
        else if (token === "--badge")
            args.badge = true;
        else if (token === "--fix")
            args.fix = true;
        else if (token === "--fix-mcp")
            args.fixMcp = true;
        else if (token === "--mcp")
            args.mcp = true;
        else if (token === "--from")
            args.from = parseFromAgent(argv[++i] ?? "");
        else if (token.startsWith("--from="))
            args.from = parseFromAgent(token.slice("--from=".length));
        else if (token === "--dry-run")
            args.dryRun = true;
        else if (token === "--write")
            args.write = true;
        else if (token === "--yes")
            args.yes = true;
        else if (token === "--no-color")
            process.env.NO_COLOR = "1";
        else if (token === "--help" || token === "-h")
            args.command = "help";
        else if (token === "--version" || token === "-v")
            args.command = "version";
        else if (token === "--matrix") {
            args.command = "explain";
            args.explainDir = args.explainDir ?? ".";
        }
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
        else if (token === "--github")
            args.github = true;
        else if (token === "--junit")
            args.junit = true;
        else if (token === "--markdown")
            args.markdown = true;
        else if (token === "--update-baseline")
            args.updateBaseline = true;
        else if (token === "--no-baseline")
            args.noBaseline = true;
        else if (token === "--changed") {
            const next = argv[i + 1];
            if (next && !next.startsWith("-")) {
                args.changed = next;
                i++;
            }
            else
                args.changed = "HEAD";
        }
        else if (token.startsWith("--changed="))
            args.changed = token.slice("--changed=".length);
        else if (token === "--agent") {
            const value = argv[++i] ?? "";
            if (!ALL_AGENT_IDS.includes(value))
                throw new Error(`Unknown --agent ${value}`);
            args.whyAgent = value;
        }
        else if (token === "explain") {
            args.command = "explain";
            args.explainDir = argv[i + 1]?.startsWith("-") ? "." : (argv[++i] ?? ".");
        }
        else if (token === "why") {
            args.command = "why";
            if (!argv[i + 1] || argv[i + 1]?.startsWith("-"))
                throw new Error("why requires a path. Example: why CLAUDE.md --agent claude");
            args.whyPath = argv[++i] ?? "";
        }
        else if (token === "rules") {
            args.command = "rules";
            const next = argv[i + 1];
            if (next && !next.startsWith("-")) {
                args.ruleId = next;
                i++;
            }
        }
        else if (token === "init" || token === "sync" || token === "mcp") {
            args.command = token;
        }
        else if (token.startsWith("-")) {
            throw new Error(`Unknown option ${token}`);
        }
        else
            rest.push(token);
    }
    if (args.base && !args.html)
        throw new Error("Use --base with --html or run agent-parity diff <ref>.");
    if (args.html &&
        (args.command !== "diagnose" ||
            args.write ||
            args.dryRun ||
            args.updateBaseline ||
            args.fix ||
            args.fixMcp ||
            args.json ||
            args.sarif ||
            args.markdown ||
            args.github ||
            args.junit ||
            args.badge ||
            args.changed))
        throw new Error("Use --html on its own with a full scan.");
    if (rest.length > 1)
        throw new Error("Expected one repository path. See --help.");
    if (args.dryRun && args.updateBaseline)
        throw new Error("--update-baseline writes a file. Remove --dry-run to confirm.");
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

Studio and experiments
  agent-parity studio [--port 0] [--local NAME=PORT]
  agent-parity arena [--repeat 1] [--adapter NAME=file.mjs] [--json]
  agent-parity arena --standard agent-parity.yaml
  agent-parity session [--json]        Record synthetic client evidence
  agent-parity history [--export]      Timeline or synthetic JSONL
  agent-parity history --reliability run.json [--json]
                                      Per-agent outcomes, compliance, edits and cost
  agent-parity history --compare base.json candidate.json [--json]
                                      Exit 1 on any agent/task regression
  agent-parity optimize [--local NAME=PORT] [--json]
  agent-parity standard --example

Start here
  agent-parity --demo             Try a sample without changing files
  agent-parity                    Find the first issue in this project
  agent-parity doctor             Preview repairs before writing
  agent-parity --html             Save a searchable offline report

Runtime evaluation (synthetic projects)
  agent-parity observe claude [--json]        Inspect client load events
  agent-parity probe codex [--json]           Inspect a local test request
  agent-parity bench --demo                   Simulate the scoring pipeline
  agent-parity bench --tasks                  Print the six cases and answers
  agent-parity bench --local NAME=PORT        Test a local chat endpoint
  agent-parity bench --adapter NAME=file.mjs  Execute a trusted agent adapter
  Repeat --local or --adapter to compare. Options: --repeat 1..10,
  --min-pass 0..100, --json or --jsonl. See docs/evaluation.md.

Usage:
  agent-parity verify [--json]
  agent-parity verify --init <file> [--agents claude,codex] [--require AGENTS.md]
  agent-parity trace <file> [--explain] [--json]
  agent-parity doctor [path] [--write] [--yes]
  agent-parity undo [path] [--dry-run]
  agent-parity context [directory] [--json]
  agent-parity diff <base> [head] [--path directory] [--json]
  agent-parity --demo                         See a built-in example
  agent-parity compare claude codex [dir] [--json]
  agent-parity [path] [options]
  agent-parity explain <dir> [options]
  agent-parity init [path] [--write]
  agent-parity sync [path] [--write] [--mcp --from <agent>]
  agent-parity mcp [path]
  agent-parity why <path> [--agent <id>]
  agent-parity rules [CODE]

The default command only reads the repository. It prints a matrix of what
Claude Code, Codex, Cursor, GitHub Copilot, Gemini CLI, OpenCode, and Windsurf
load, then one finding per visibility gap. Extended agents join the matrix
when their project files are present, or when --agents all is set.

init and sync are dry-run by default. They write only with --write.
mcp starts a read-only stdio MCP server.

Options:
  --details           Include evidence and documentation links
  --json              Machine-readable report, including detail and docs URL
  --conflicts         Flag opposite directives (experimental, advisory only)
  --semantic          Include offline English/French paraphrases in conflicts
  --html[=file]       Save an offline report to a new file (default agent-parity.html)
  --base <ref>        Include changes since a Git revision in the HTML report
  --sarif             SARIF 2.1.0 for code scanning
  --badge             Print a markdown badge snippet for the current score
  --matrix            Same as explain .
  --fix --dry-run     Print safe link/import diffs without writing
  --fix               Apply safe links and @AGENTS.md imports after confirmation
  --fix-mcp --from <agent> [--dry-run | --yes]
                      Add missing MCP servers from one client config. Copies
                      command, args, and URL only. Never copies env or headers
  --yes               Apply fixes without prompting. Required when stdin is not a TTY
  --write             Apply init or sync. Without it, those commands only print the plan
  --agents <list>     Comma-separated: claude,codex,cursor,copilot,gemini,opencode,windsurf, or all
  --fail-on <level>   error (default), warn, or none
  --ignore <glob>     Ignore findings whose file matches. Repeatable. Accepts \\ or /
  --changed [ref]     Keep findings for files changed versus a git ref. Default HEAD
  --update-baseline   Write .agent-parity-baseline.json from the current findings
  --no-baseline       Report baseline findings instead of hiding them
  --github            GitHub Actions annotation lines
  --junit             JUnit XML
  --markdown          Markdown summary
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
  agent-parity init
  agent-parity sync --mcp --from claude
  agent-parity --fix --dry-run
  agent-parity --conflicts --agents claude,codex
  agent-parity --badge
  agent-parity --json --ignore "fixtures/**"
  agent-parity why CLAUDE.md --agent claude
  agent-parity rules INS02
  agent-parity --changed origin/main --fail-on warn

Paths may use Windows or POSIX separators. Reported file paths use /.
Optional config: agent-parity.config.json
Use --details to see the evidence and documentation for a finding.
`;
}
export async function main(argv = process.argv.slice(2)) {
    if ([
        "studio",
        "arena",
        "standard",
        "optimize",
        "history",
        "session",
        "bench",
        "observe",
        "probe",
        "verify",
        "trace",
        "context",
        "doctor",
        "undo",
        "diff",
    ].includes(argv[0] ?? "") &&
        !argv.includes("--help") &&
        !argv.includes("-h")) {
        try {
            if (["studio", "arena", "standard", "optimize", "history", "session"].includes(argv[0]))
                return await (await import("./lab.js")).lab(argv);
            if (argv[0] === "bench")
                return await (await import("./bench.js")).bench(argv.slice(1));
            if (argv[0] === "observe")
                return await (await import("./observe.js")).observe(argv.slice(1));
            if (argv[0] === "probe")
                return await (await import("./probe.js")).probe(argv.slice(1));
            return await (await import("./tools.js")).tool(argv, parseAgents);
        }
        catch (e) {
            process.stderr.write((e instanceof Error ? e.message : String(e)) + "\n");
            return 2;
        }
    }
    if (argv[0] === "--demo") {
        if (argv.length > 1) {
            process.stderr.write("Run agent-parity --demo on its own. It uses a built-in example.\n");
            return 2;
        }
        const example = fileURLToPath(new URL("../dist/demo/", import.meta.url));
        const show = () => formatComparison(compareAgents(example, ".", ["claude", "codex"]));
        process.stdout.write("Example repository · your files are untouched\n\n" +
            show() +
            "\nA sentence saying “See AGENTS.md” does not import the file.\n\nTry in your repo: agent-parity compare claude codex\n");
        return 0;
    }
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
        process.stdout.write(VERSION + "\n");
        return 0;
    }
    if (args.command === "rules") {
        try {
            process.stdout.write(formatRules(args.ruleId ?? undefined));
            return 0;
        }
        catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            process.stderr.write(`${message}\n`);
            return 2;
        }
    }
    let root = path.resolve(args.target);
    let explainTarget = args.explainDir ?? ".";
    if (args.command === "compare") {
        try {
            const abs = path.resolve(explainTarget);
            if (!fs.existsSync(abs) || !fs.statSync(abs).isDirectory())
                throw new Error("Directory not found: " + explainTarget);
            const located = locateRepo(abs);
            const result = compareAgents(located.root, located.dir, args.agents ?? []);
            process.stdout.write(args.json ? JSON.stringify(result, null, 2) + "\n" : formatComparison(result));
            return 0;
        }
        catch (error) {
            process.stderr.write((error instanceof Error ? error.message : String(error)) + "\n");
            return 2;
        }
    }
    if (args.command === "explain") {
        const explained = path.isAbsolute(explainTarget) ? path.resolve(explainTarget) : path.resolve(root, explainTarget);
        if (fs.existsSync(explained) &&
            fs.statSync(explained).isDirectory() &&
            fs.existsSync(path.join(explained, ".git"))) {
            root = explained;
            explainTarget = ".";
        }
        else if (!explained.startsWith(root + path.sep) && explained !== root) {
            const located = locateRepo(explained);
            root = located.root;
            explainTarget = located.dir;
        }
        else {
            const rel = path.relative(root, explained);
            explainTarget = rel === "" ? "." : rel.split(path.sep).join("/");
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
    const selected = agents ?? [...AGENT_IDS];
    if (args.command === "why") {
        if (!args.whyPath) {
            process.stderr.write("why requires a path\n");
            return 2;
        }
        const answers = explainPath(root, args.whyPath, args.whyAgent ? [args.whyAgent] : selected);
        if (args.json)
            process.stdout.write(`${JSON.stringify({ schemaVersion: 1, answers }, null, 2)}\n`);
        else
            process.stdout.write(formatWhy(answers));
        return 0;
    }
    if (args.command === "explain") {
        try {
            if (args.json)
                process.stdout.write(`${JSON.stringify(explainReport(root, explainTarget, selected), null, 2)}\n`);
            else
                process.stdout.write(explainDir(root, explainTarget, selected));
            return 0;
        }
        catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            process.stderr.write(`${message}\n`);
            return 2;
        }
    }
    if (args.command === "mcp") {
        await runMcpServer(root);
        return 0;
    }
    if (args.command === "init" || args.command === "sync") {
        try {
            const write = args.write && !args.dryRun;
            const syncMcp = args.command === "sync" && args.mcp;
            if (syncMcp && !args.from)
                throw new Error("sync --mcp requires --from <agent>");
            const plans = syncMcp && args.from ? planMcpSync(root, scanRepo(root), args.from, selected) : null;
            if (plans && !plans.some((plan) => plan.added.length)) {
                process.stdout.write(renderMcpSync(plans));
                return 0;
            }
            const ops = planInit(root, selected);
            process.stdout.write(renderInit(ops, write));
            if (plans)
                process.stdout.write(renderMcpSync(plans));
            if (write) {
                const initialize = () => {
                    process.stdout.write(`${applyInit(root, ops).join("\n")}\n`);
                };
                if (plans)
                    process.stdout.write(`${applyMcpSync(root, plans, initialize).join("\n")}\n`);
                else
                    initialize();
            }
            return 0;
        }
        catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            process.stderr.write(`${message}\n`);
            return 2;
        }
    }
    let changed;
    if (args.changed) {
        const files = changedFiles(root, args.changed);
        if (!files) {
            process.stderr.write(`Could not list files changed versus ${args.changed}\n`);
            return 2;
        }
        changed = files;
    }
    let report;
    try {
        ({ report } = analyze(root, {
            ...(agents ? { agents } : {}),
            ignore,
            ...(config.instructionTokenBudget ? { instructionTokenBudget: config.instructionTokenBudget } : {}),
            ...(config.severity ? { severity: config.severity } : {}),
            conflicts: !!(args.conflicts || args.semantic || args.html),
            semantic: !!args.semantic,
            baseline: !args.noBaseline && !args.updateBaseline,
            ...(changed ? { changed } : {}),
        }));
    }
    catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        process.stderr.write(`Scan failed: ${message}\n`);
        return 2;
    }
    if (args.html) {
        try {
            const { formatHtml } = await import("./html.js");
            const diff = args.base
                ? (await import("./regressions.js")).compareRevisions(root, args.base, undefined, {
                    ...config,
                    agents: selected,
                    ignore,
                    conflicts: true,
                    semantic: !!args.semantic,
                })
                : undefined;
            const dest = path.resolve(args.html);
            if (fs.existsSync(dest))
                throw new Error("Report already exists. Choose a new name with --html=other.html");
            fs.writeFileSync(dest, formatHtml(report, diff), { flag: "wx", mode: 0o600 });
            process.stdout.write("Saved " + dest + "\n");
            return shouldFail(report.findings, args.failOn ?? config.failOn ?? "error") ? 1 : 0;
        }
        catch (e) {
            process.stderr.write((e instanceof Error ? e.message : String(e)) + "\n");
            return 2;
        }
    }
    if (args.fixMcp) {
        if (!args.from) {
            process.stderr.write("--fix-mcp requires --from <agent>\n");
            return 2;
        }
        try {
            const scan = scanRepo(root);
            const plans = planMcpSync(root, scan, args.from, selected);
            if (!plans.some((plan) => plan.added.length)) {
                process.stdout.write(renderMcpSync(plans));
                return 0;
            }
            if (args.dryRun || !args.yes) {
                process.stdout.write(renderMcpSync(plans));
                if (!args.dryRun && !args.yes) {
                    process.stderr.write("Refusing to write MCP configs without --yes. Re-run with --dry-run to preview.\n");
                    return 2;
                }
                return 0;
            }
            process.stdout.write(`${applyMcpSync(root, plans).join("\n")}\n`);
            return 0;
        }
        catch (err) {
            process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
            return 2;
        }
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
    if (args.updateBaseline) {
        try {
            writeBaseline(root, report.findings);
        }
        catch (error) {
            process.stderr.write(String(error) + "\n");
            return 2;
        }
        process.stdout.write(`Wrote .agent-parity-baseline.json with ${report.findings.length} finding(s).\n`);
        return 0;
    }
    if (args.badge)
        process.stdout.write(formatBadge(report));
    else if (args.sarif)
        process.stdout.write(formatSarif(report));
    else if (args.json)
        process.stdout.write(formatJson(report));
    else if (args.github)
        process.stdout.write(formatGithub(report));
    else if (args.junit)
        process.stdout.write(formatJunit(report));
    else if (args.markdown)
        process.stdout.write(formatMarkdown(report));
    else
        process.stdout.write(formatText(report, { details: !!args.details }));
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