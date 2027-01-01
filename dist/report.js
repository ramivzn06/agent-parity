import { VERSION } from "./version.js";
import { conflicts } from "./conflicts.js";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { applyBaseline, applySeverity, filterChanged, loadBaseline, suppressed } from "./adopt.js";
import { checkInstructions, checkLocal, checkMcp, checkRules, checkSkills } from "./checks.js";
import { checkExtensions } from "./extensions.js";
import { detectExtendedAgents, extendedInstructionFiles, isExtendedAgent } from "./extended.js";
import { checkIgnore } from "./ignore.js";
import { checkRot } from "./rot.js";
import { checkSecrets } from "./secrets.js";
import { checkSkillSpec } from "./skillspec.js";
import { CHECK_DOCS, decorateFinding } from "./docs.js";
import { helpUri } from "./rules.js";
import { ignored } from "./fsutil.js";
import { agentsImport, claudeBlocksAgents, claudeFile, importsAgents, loadDir, loadedInstructionFiles, sameTarget, } from "./instructions.js";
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
        if (finding.id.startsWith("CON"))
            continue;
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
function instructionLabel(scan, agent, info) {
    const geminiNames = scan.geminiContextFiles ?? ["GEMINI.md"];
    const files = isExtendedAgent(agent)
        ? extendedInstructionFiles(scan.root, agent)
        : loadedInstructionFiles(agent, info, {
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
            case "amp":
                return rule.kind === "claude-rule";
            case "zed":
                return rule.kind === "cursorrules" || rule.kind === "windsurfrules";
            case "cline":
            case "roo":
            case "kiro":
            case "junie":
            case "jules":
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
    const detected = detectExtendedAgents(root);
    const agents = options.agents && options.agents.length > 0 ? options.agents : [...AGENT_IDS, ...detected];
    const ignore = options.ignore ?? [];
    let findings = [
        ...(options.conflicts || options.semantic
            ? conflicts(scan, agents, ignore, options.changed, options.semantic)
            : []),
        ...checkInstructions(scan),
        ...checkSkills(scan),
        ...checkMcp(scan),
        ...checkLocal(scan),
        ...checkRules(scan),
        ...checkSecrets(scan),
        ...checkRot(scan, options.instructionTokenBudget ?? 8000, agents),
        ...checkIgnore(scan),
        ...checkSkillSpec(scan),
        ...checkExtensions(scan),
    ]
        .map((finding) => decorateFinding(finding))
        .map((finding) => ({ ...finding, helpUri: helpUri(finding.id) }))
        .filter((finding) => !ignored(finding.file, ignore))
        .filter((finding) => !suppressed(root, finding));
    // Experimental suggestions are always advisory, even under strict CI policies.
    findings = applySeverity(findings, options.severity ?? {}).map((finding) => finding.id.startsWith("CON") ? { ...finding, severity: "info" } : finding);
    if (options.changed)
        findings = filterChanged(findings, options.changed);
    findings = findings
        .map((finding) => ({
        ...finding,
        agents_affected: finding.agents_affected.filter((agent) => agents.includes(agent)),
    }))
        .filter((finding) => finding.agents_affected.length > 0 ||
        finding.id === "LOC01" ||
        finding.id === "SKL04" ||
        finding.id === "SKL06" ||
        finding.id === "SKL07" ||
        finding.id === "SKL08" ||
        finding.id === "SKL09" ||
        finding.id === "INS11" ||
        finding.id === "MCP03")
        .sort((a, b) => severityRank(a.severity) - severityRank(b.severity) || a.id.localeCompare(b.id));
    let baselineHidden = 0;
    if (options.baseline !== false) {
        const applied = applyBaseline(findings, loadBaseline(root));
        findings = applied.kept;
        baselineHidden = applied.hidden;
    }
    const columns = {};
    const rootInfo = loadDir(scan.root, ".");
    for (const agent of agents) {
        const counts = skillCounts(scan, agent);
        columns[agent] = {
            instructions: instructionLabel(scan, agent, rootInfo),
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
            if (finding.helpUri)
                out.helpUri = finding.helpUri;
            return out;
        }),
        root,
        label: gitLabel(root),
        ...(baselineHidden > 0 ? { baselineHidden } : {}),
    };
    return { report, scan };
}
function paint(code, text) {
    if (!process.stdout.isTTY || process.env.NO_COLOR !== undefined)
        return text;
    return `\u001b[${code}m${text}\u001b[0m`;
}
export function formatText(report, options = {}) {
    const width = Math.max(32, Math.min(options.width ?? process.stdout.columns ?? 96, 112));
    const clean = (s) => s.replace(/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g, " ");
    const lines = [];
    function paragraph(text, prefix = "  ") {
        let line = "";
        for (const word of clean(text).split(/\s+/)) {
            if (line && line.length + word.length + 1 > width - prefix.length) {
                lines.push(prefix + line);
                line = "";
            }
            line += (line ? " " : "") + word;
        }
        if (line)
            lines.push(prefix + line);
    }
    const agents = Object.keys(report.agents);
    const rank = { error: 0, warn: 1, info: 2 };
    const findings = [...report.findings].sort((a, b) => rank[a.severity] - rank[b.severity]);
    const count = (level) => findings.filter((f) => f.severity === level).length;
    const errors = count("error"), warns = count("warn");
    const empty = agents.length > 0 && agents.every((a) => report.agents[a]?.instructions === "✗ none");
    const first = findings[0];
    lines.push(paint("1", "agent-parity · " + clean(path.basename(report.root)) + " @ " + clean(report.label)));
    const status = errors
        ? "Action needed"
        : warns
            ? "Review recommended"
            : empty
                ? "No instructions found"
                : first
                    ? "Notes to review"
                    : "No parity findings.";
    lines.push(paint(errors ? "31" : warns || empty ? "33" : "36", status) + "  ·  Score " + report.score + "/100");
    lines.push(`${errors} error${errors === 1 ? "" : "s"} · ${warns} warning${warns === 1 ? "" : "s"} · ${count("info")} info`);
    if (empty)
        paragraph((first ? "" : "No parity findings. ") + "The score only counts reported issues.", "");
    if (first) {
        lines.push("", paint("1", "Review first"));
        const show = (f) => {
            const affected = f.agents_affected.map((a) => PROFILES[a].label).join(", ");
            lines.push(paint(f.severity === "error" ? "31" : f.severity === "warn" ? "33" : "36", f.severity.toUpperCase() + " " + f.id) +
                "  " +
                clean(f.file) +
                (f.line ? ":" + f.line : ""));
            if (affected)
                paragraph(affected);
            paragraph(f.message);
            if (f.fix?.kind === "import" && f.fix.path)
                paragraph("fix: " +
                    (f.id === "INS06" ? "repair import in" : "add " + agentsImport(f.fix.path) + " to") +
                    " " +
                    f.fix.path);
            else if (f.fix?.kind === "symlink")
                paragraph("fix: link " + f.fix.path + " to " + f.fix.target);
            else if (f.fix?.kind === "manual")
                paragraph("fix: " + manualFixHint(f.id, f.file));
            if (options.details) {
                if (f.detail)
                    paragraph(f.detail);
                if (f.docs)
                    lines.push("  docs: " + clean(f.docs));
                if (f.helpUri)
                    lines.push("  rule: " + clean(f.helpUri));
            }
        };
        show(first);
        const repair = first.fix?.kind === "import" || first.fix?.kind === "symlink";
        lines.push("", paint("1", "Next step in this project"));
        lines.push(repair ? "  agent-parity doctor   (preview only)" : "  agent-parity rules " + first.id);
        if (findings.length > 1) {
            lines.push("", paint("1", "Other findings"));
            for (const f of findings.slice(1)) {
                show(f);
                lines.push("");
            }
        }
    }
    else
        lines.push("", empty
            ? "Preview a shared setup: agent-parity init (no files written)"
            : "Explore a file: agent-parity trace <file> --explain");
    const rows = agents.map((a) => {
        const col = report.agents[a];
        return [PROFILES[a].label, col.instructions, col.skills, col.mcp].map(clean);
    });
    const headings = ["Agent", "Instructions", "Skills", "MCP"];
    const widths = headings.map((h, i) => Math.max(h.length, ...rows.map((row) => row[i].length)));
    lines.push("", paint("1", "Project sources · static estimate"));
    if (widths.reduce((a, b) => a + b, 0) + 6 <= width) {
        const row = (values) => values
            .map((s, i) => s.padEnd(widths[i]))
            .join("  ")
            .trimEnd();
        lines.push(paint("1", row(headings)), ...rows.map(row));
    }
    else
        for (const [name, instructions, skills, mcp] of rows) {
            lines.push(paint("1", name));
            paragraph(instructions);
            paragraph("Skills " + skills + " · MCP " + mcp);
        }
    lines.push("", "– = none detected");
    if (first && !options.details)
        lines.push("Add --details for evidence and documentation.");
    return lines.join("\n") + "\n";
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
        schemaVersion: 1,
        version: VERSION,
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
            helpUri: finding.helpUri,
            fix: finding.fix
                ? {
                    kind: finding.fix.kind,
                    path: finding.fix.path,
                    target: finding.fix.target,
                    diff: finding.fix.diff,
                    hint: finding.fix.kind === "manual" ? manualFixHint(finding.id, finding.file) : undefined,
                }
                : undefined,
        })),
    }, null, 2)}\n`;
}
function manualFixHint(id, file) {
    if ((id === "INS01" || id === "INS02") && agentsImport(file) === "@../AGENTS.md")
        return "Review " + file + " and import @../AGENTS.md if this file should share the parent instructions.";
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
        case "SKL06":
            return "add a valid name to the SKILL.md frontmatter";
        case "SKL07":
            return "add a description of at most 1024 characters";
        case "SKL08":
            return "rename the folder or the name field so they match";
        case "SKL09":
            return "keep vendor fields only when every agent that loads the skill documents them";
        case "EXT01":
            return "copy the command, subagent, or hook into each agent directory that should load it";
        default:
            return "see the check page for the exact change";
    }
}
export function formatSarif(report) {
    const rules = Object.entries(CHECK_DOCS).map(([id, meta]) => ({
        id,
        name: id,
        shortDescription: { text: meta.detail },
        fullDescription: { text: meta.detail },
        helpUri: helpUri(id),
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
                        version: VERSION,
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
    findings = findings.filter((finding) => !finding.id.startsWith("CON"));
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