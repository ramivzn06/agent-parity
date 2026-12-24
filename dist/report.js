import { execFileSync } from "node:child_process";
import path from "node:path";
import { checkInstructions, checkLocal, checkMcp, checkRules, checkSkills } from "./checks.js";
import { checkIgnore } from "./ignore.js";
import { checkRot } from "./rot.js";
import { checkSecrets } from "./secrets.js";
import { CHECK_DOCS, decorateFinding } from "./docs.js";
import { ignored } from "./fsutil.js";
import { claudeBlocksAgents, claudeFile, importsAgents, loadDir, loadedInstructionFiles, sameTarget, } from "./instructions.js";
import { PROFILES, skillVisibleTo } from "./profiles.js";
import { scanRepo } from "./scan.js";
import { AGENT_IDS } from "./types.js";
function gitLabel(root) {
    try {
        const sha = execFileSync("git", ["-C", root, "rev-parse", "--short", "HEAD"], {
            encoding: "utf8",
            stdio: ["ignore", "pipe", "ignore"],
        }).trim();
        return sha;
    }
    catch {
        return path.basename(root);
    }
}
function severityRank(severity) {
    switch (severity) {
        case "error":
            return 0;
        case "warn":
            return 1;
        case "info":
            return 2;
        default: {
            const exhaustive = severity;
            return exhaustive;
        }
    }
}
export function scoreOf(findings) {
    let errors = 0;
    let warns = 0;
    let infos = 0;
    for (const finding of findings) {
        switch (finding.severity) {
            case "error":
                errors++;
                break;
            case "warn":
                warns++;
                break;
            case "info":
                infos++;
                break;
            default: {
                const exhaustive = finding.severity;
                return exhaustive;
            }
        }
    }
    // One error is the spec example: 80/100. Warning penalties are capped so a
    // monorepo with many nested files does not collapse to zero on warnings alone.
    const score = 100 - errors * 20 - Math.min(40, warns * 5) - Math.min(5, infos);
    return Math.max(0, score);
}
function skillCounts(scan, agent) {
    const all = new Set();
    const visible = new Set();
    for (const root of scan.skillRoots) {
        if (root.kind === "product")
            continue;
        for (const skill of root.skills) {
            all.add(skill.realpath);
            if (skillVisibleTo(agent, root.kind))
                visible.add(skill.realpath);
        }
    }
    return { visible: visible.size, total: all.size };
}
function mcpLabel(scan, agent) {
    const sources = scan.mcp.filter((source) => source.agents.includes(agent));
    if (sources.length === 0)
        return "–";
    const servers = [...new Set(sources.flatMap((source) => source.servers))];
    if (servers.length === 0)
        return "none";
    return servers.join(", ");
}
function instructionLabel(scan, agent) {
    const info = loadDir(scan.root, ".");
    const geminiNames = scan.geminiContextFiles ?? ["GEMINI.md"];
    const files = loadedInstructionFiles(agent, info, {
        claudeAncestor: claudeBlocksAgents(info),
        geminiNames,
        codexFallbacks: scan.codexFallbackFilenames,
    });
    if (files.length === 0) {
        const extra = ruleNote(scan, agent);
        return extra ? `✗ none${extra}` : "✗ none";
    }
    const claude = claudeFile(info);
    if (agent === "claude" && claude?.exists && info.agents.exists) {
        if (sameTarget(claude, info.agents))
            return "✓ (link)";
        if (importsAgents(scan.root, claude))
            return "✓ (import)";
    }
    if (agent !== "claude" && (info.agents.symlink || info.agentsOverride.symlink))
        return "✓ (link)";
    const extra = ruleNote(scan, agent);
    return `✓ ${files.join(", ")}${extra}`;
}
function ruleNote(scan, agent) {
    const count = scan.rules.filter((rule) => {
        switch (agent) {
            case "cursor":
                return rule.kind === "cursor-mdc" || rule.kind === "cursorrules";
            case "claude":
                return rule.kind === "claude-rule";
            case "copilot":
                return rule.kind === "copilot-path";
            case "windsurf":
                return (rule.kind === "windsurfrules" ||
                    rule.kind === "windsurf-rule" ||
                    rule.kind === "devin-rule" ||
                    rule.kind === "cursor-mdc" ||
                    rule.kind === "claude-rule");
            case "codex":
            case "gemini":
            case "opencode":
                return false;
            default: {
                const exhaustive = agent;
                return exhaustive;
            }
        }
    }).length;
    return count > 0 ? ` + ${count} rule${count === 1 ? "" : "s"}` : "";
}
export function analyze(root, options = {}) {
    const scan = scanRepo(root);
    const agents = options.agents && options.agents.length > 0 ? options.agents : [...AGENT_IDS];
    const ignore = options.ignore ?? [];
    let findings = [
        ...checkInstructions(scan),
        ...checkSkills(scan),
        ...checkMcp(scan),
        ...checkLocal(scan),
        ...checkRules(scan),
        ...checkSecrets(scan),
        ...checkRot(scan, options.instructionTokenBudget ?? 8000, agents),
        ...checkIgnore(scan),
    ]
        .map((finding) => decorateFinding(finding))
        .filter((finding) => !ignored(finding.file, ignore));
    findings = findings
        .map((finding) => ({
        ...finding,
        agents_affected: finding.agents_affected.filter((agent) => agents.includes(agent)),
    }))
        .filter((finding) => finding.agents_affected.length > 0 ||
        finding.id === "LOC01" ||
        finding.id === "SKL04" ||
        finding.id === "INS11" ||
        finding.id === "MCP03")
        .sort((a, b) => severityRank(a.severity) - severityRank(b.severity) || a.id.localeCompare(b.id));
    const columns = {};
    for (const agent of agents) {
        const counts = skillCounts(scan, agent);
        columns[agent] = {
            instructions: instructionLabel(scan, agent),
            skills: counts.total === 0 ? "–" : `${counts.visible}/${counts.total}`,
            mcp: mcpLabel(scan, agent),
        };
    }
    const report = {
        score: scoreOf(findings),
        agents: columns,
        findings: findings.map((finding) => {
            const out = {
                id: finding.id,
                severity: finding.severity,
                file: finding.file,
                agents_affected: finding.agents_affected,
                message: finding.message,
            };
            if (finding.line !== undefined)
                out.line = finding.line;
            if (finding.fix)
                out.fix = finding.fix;
            if (finding.detail)
                out.detail = finding.detail;
            if (finding.docs)
                out.docs = finding.docs;
            return out;
        }),
        root,
        label: gitLabel(root),
    };
    return { report, scan };
}
const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
function paint(code, text) {
    if (!useColor)
        return text;
    return `\u001b[${code}m${text}\u001b[0m`;
}
export function formatText(report) {
    const agents = Object.keys(report.agents);
    const lines = [];
    lines.push(paint("1", `agent-parity · ${path.basename(report.root)} @ ${report.label}`));
    lines.push("");
    const instrWidth = Math.max(12, ...agents.map((agent) => report.agents[agent]?.instructions.length ?? 0));
    const header = `${"".padEnd(16)} ${"Instructions".padEnd(instrWidth)} ${"Skills".padEnd(8)} MCP`;
    lines.push(header);
    for (const agent of agents) {
        const col = report.agents[agent];
        if (!col)
            continue;
        const label = PROFILES[agent].label;
        lines.push(`${label.padEnd(16)} ${col.instructions.padEnd(instrWidth)} ${col.skills.padEnd(8)} ${col.mcp}`);
    }
    lines.push("");
    if (report.findings.length === 0) {
        lines.push("No parity findings.");
    }
    for (const finding of report.findings) {
        const mark = finding.severity === "error" ? "✗" : finding.severity === "warn" ? "!" : "·";
        const color = finding.severity === "error" ? "31" : finding.severity === "warn" ? "33" : "36";
        lines.push(`${paint(color, `${mark} ${finding.id}`)}  ${finding.message}`);
        lines.push(`         ${finding.file}${finding.line ? `:${finding.line}` : ""}`);
        if (finding.detail)
            lines.push(`         ${finding.detail}`);
        if (finding.docs)
            lines.push(`         docs: ${finding.docs}`);
        if (finding.fix && finding.fix.kind === "symlink" && finding.fix.path && finding.fix.target) {
            lines.push(`         fix: ln -s ${finding.fix.target} ${finding.fix.path}   (--fix --dry-run to preview)`);
        }
        else if (finding.fix && finding.fix.kind === "import" && finding.fix.path) {
            lines.push(`         fix: add @AGENTS.md to ${finding.fix.path}   (--fix --dry-run to preview)`);
        }
        else if (finding.fix?.kind === "manual") {
            lines.push(`         fix: ${manualFixHint(finding.id)}`);
        }
    }
    const errors = report.findings.filter((finding) => finding.severity === "error").length;
    const warns = report.findings.filter((finding) => finding.severity === "warn").length;
    const infos = report.findings.filter((finding) => finding.severity === "info").length;
    lines.push("");
    const scoreColor = report.score >= 90 ? "32" : report.score >= 70 ? "33" : "31";
    lines.push(paint(scoreColor, `Score ${report.score}/100 · ${errors} error${errors === 1 ? "" : "s"} · ${warns} warning${warns === 1 ? "" : "s"} · ${infos} info`));
    return `${lines.join("\n")}\n`;
}
export function badgeColor(score) {
    if (score >= 90)
        return "brightgreen";
    if (score >= 70)
        return "yellow";
    return "red";
}
export function formatBadge(report) {
    const color = badgeColor(report.score);
    const label = encodeURIComponent(`agent-parity ${report.score}/100`);
    return `[![agent-parity ${report.score}/100](https://img.shields.io/badge/${label}-${color})](https://github.com/ramivzn06/agent-parity)\n`;
}
export function formatJson(report) {
    const errors = report.findings.filter((finding) => finding.severity === "error").length;
    const warnings = report.findings.filter((finding) => finding.severity === "warn").length;
    const infos = report.findings.filter((finding) => finding.severity === "info").length;
    return `${JSON.stringify({
        version: "1.2.0",
        root: report.root,
        label: report.label,
        score: report.score,
        badge: formatBadge(report).trim(),
        summary: { errors, warnings, infos },
        agents: report.agents,
        findings: report.findings.map((finding) => ({
            id: finding.id,
            severity: finding.severity,
            file: finding.file,
            line: finding.line,
            agents_affected: finding.agents_affected,
            message: finding.message,
            detail: finding.detail,
            docs: finding.docs,
            fix: finding.fix
                ? {
                    kind: finding.fix.kind,
                    path: finding.fix.path,
                    target: finding.fix.target,
                    diff: finding.fix.diff,
                    hint: finding.fix.kind === "manual" ? manualFixHint(finding.id) : undefined,
                }
                : undefined,
        })),
    }, null, 2)}\n`;
}
function manualFixHint(id) {
    switch (id) {
        case "INS01":
            return "link CLAUDE.md to AGENTS.md with a symlink or an @AGENTS.md import, or state that the files are agent-specific";
        case "INS02":
            return "replace the prose pointer with @AGENTS.md, or symlink CLAUDE.md to AGENTS.md";
        case "INS05":
            return "add AGENTS.md beside the nested CLAUDE.md, or symlink AGENTS.md to CLAUDE.md";
        case "INS06":
            return "restore the missing import or symlink target, or remove the broken reference";
        case "INS07":
            return "shorten the AGENTS.md chain, split guidance into nested files, or raise project_doc_max_bytes";
        case "INS10":
            return "add AGENTS.md with the shared instructions, or symlink AGENTS.md to the Copilot file";
        case "SKL01":
            return "copy or symlink the skills into .claude/skills";
        case "SKL02":
            return "copy or symlink the skills into .agents/skills";
        case "SKL03":
            return "move the skills into a directory the agents scan, or cite the skill path in the instruction files";
        case "SKL04":
            return "make the SKILL.md copies identical, or keep one copy and symlink the others";
        case "SKL05":
            return "copy the skills into a directory the missing agents scan";
        case "MCP01":
            return "align the server names across the client MCP configs";
        case "MCP02":
            return "point every client config at the same command or URL for that server name";
        case "MCP03":
            return "replace the literal secret with an environment-variable reference and rotate the leaked value";
        case "MCP04":
            return "use the interpolation syntax that this client documents";
        case "INS11":
            return "update the instruction file so cited paths and package scripts exist";
        case "INS12":
            return "shorten the loaded instructions, or raise instructionTokenBudget in agent-parity.config.json";
        case "IGN01":
            return "add the documented ignore mechanism for each agent that should hide the same files";
        case "IGN02":
            return "copy the sensitive ignore patterns to every agent that has a repository ignore mechanism";
        case "LOC01":
            return "remove the local file from git and add it to .gitignore";
        case "RUL01":
            return "move the rules into .cursor/rules/*.mdc or AGENTS.md";
        case "RUL02":
            return "rename the files to .mdc with frontmatter, or move the shared text into AGENTS.md";
        case "RUL03":
            return "put the shared instructions in AGENTS.md so the other agents load them";
        case "COP01":
            return "add applyTo frontmatter naming the paths the instruction applies to";
        case "COP02":
            return "keep Copilot path rules here, and put shared instructions in AGENTS.md";
        case "WIN01":
            return "put shared instructions in AGENTS.md; keep Windsurf-only rules in .devin/rules";
        case "CLR01":
            return "keep Claude-only rules here, and put shared instructions in AGENTS.md or CLAUDE.md";
        default:
            return "see the check page for the exact change";
    }
}
const DOCS_BASE = "https://github.com/ramivzn06/agent-parity/blob/main/docs/checks";
export function formatSarif(report) {
    const rules = Object.entries(CHECK_DOCS).map(([id, meta]) => ({
        id,
        name: id,
        shortDescription: { text: meta.detail },
        fullDescription: { text: meta.detail },
        helpUri: `${DOCS_BASE}/${id}.md`,
        help: { text: meta.detail },
        defaultConfiguration: { level: "warning" },
    }));
    const results = report.findings.map((finding) => ({
        ruleId: finding.id,
        level: finding.severity === "error" ? "error" : finding.severity === "warn" ? "warning" : "note",
        message: { text: finding.detail ? `${finding.message} ${finding.detail}` : finding.message },
        locations: [
            {
                physicalLocation: {
                    artifactLocation: { uri: finding.file.replaceAll("\\", "/") },
                    region: { startLine: finding.line && finding.line > 0 ? finding.line : 1 },
                },
            },
        ],
    }));
    return `${JSON.stringify({
        $schema: "https://json.schemastore.org/sarif-2.1.0.json",
        version: "2.1.0",
        runs: [
            {
                tool: {
                    driver: {
                        name: "agent-parity",
                        version: "1.2.0",
                        informationUri: "https://github.com/ramivzn06/agent-parity",
                        rules,
                    },
                },
                results,
            },
        ],
    }, null, 2)}\n`;
}
export function shouldFail(findings, failOn) {
    switch (failOn) {
        case "none":
            return false;
        case "warn":
            return findings.some((finding) => finding.severity === "error" || finding.severity === "warn");
        case "error":
            return findings.some((finding) => finding.severity === "error");
        default: {
            const exhaustive = failOn;
            return exhaustive;
        }
    }
}
//# sourceMappingURL=report.js.map