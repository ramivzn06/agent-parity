import path from "node:path";
import { jaccard, looksIntentional, normalizedLines, rulesOnlyIn } from "./parse.js";
import { skillVisibleTo } from "./profiles.js";
import { agentsImport, brokenImports, claudeBlocksAgents, claudeFile, importsAgents, instructionNonEmpty, legacyImportRepair, loadDir, prosePointsAtAgents, sameTarget, } from "./instructions.js";
import { detailsByName, endpointKey } from "./mcp.js";
import { AGENT_IDS } from "./types.js";
function ancestorHasClaude(scan, dir) {
    let current = dir;
    while (true) {
        const info = loadDir(scan.root, current);
        if (claudeBlocksAgents(info))
            return true;
        if (current === ".")
            return false;
        const parent = path.posix.dirname(current);
        current = parent === "." ? "." : parent;
        if (current === dir)
            return false;
    }
}
function instructionCorpus(scan) {
    const parts = [];
    for (const dir of scan.instructionDirs) {
        const info = loadDir(scan.root, dir);
        for (const file of [info.agents, info.claude, info.claudeDot, info.gemini, info.agentsOverride]) {
            if (file.exists)
                parts.push(file.text);
        }
        if (info.copilot?.exists)
            parts.push(info.copilot.text);
    }
    return parts.join("\n");
}
function cited(corpus, skillDir, skillName) {
    return corpus.includes(skillDir) || corpus.includes(`${skillDir}/${skillName}`);
}
function uniqueSkills(scan) {
    const byReal = new Map();
    for (const root of scan.skillRoots) {
        if (root.kind === "product")
            continue;
        for (const skill of root.skills) {
            if (!byReal.has(skill.realpath))
                byReal.set(skill.realpath, skill);
        }
    }
    return [...byReal.values()];
}
function visibleRealpaths(scan, agent) {
    const set = new Set();
    for (const root of scan.skillRoots) {
        if (!skillVisibleTo(agent, root.kind))
            continue;
        for (const skill of root.skills)
            set.add(skill.realpath);
    }
    return set;
}
export function checkInstructions(scan) {
    const findings = [];
    const seenBroken = new Set();
    const dirs = scan.instructionDirs.length > 0 ? scan.instructionDirs : ["."];
    for (const dir of dirs) {
        const info = loadDir(scan.root, dir);
        const claude = claudeFile(info);
        const agents = info.agents;
        const brokenFiles = [
            { file: claude, agents: ["claude"] },
            { file: info.claudeLocal, agents: ["claude"] },
            { file: agents, agents: ["codex", "cursor", "copilot", "opencode", "windsurf"] },
            { file: info.agentsOverride, agents: ["codex"] },
            { file: info.agentsDot, agents: ["claude"] },
            { file: info.gemini, agents: ["gemini"] },
            { file: info.copilot, agents: ["copilot"] },
            { file: info.agentMd, agents: ["windsurf"] },
        ];
        for (const item of brokenFiles) {
            const file = item.file;
            if (!file)
                continue;
            if (file.brokenSymlink) {
                findings.push({
                    id: "INS06",
                    severity: "error",
                    file: file.rel,
                    agents_affected: item.agents,
                    message: `${file.rel} is a broken symlink${file.symlink ? ` (${file.symlink})` : ""}. Restore the target or replace the link with a real file.`,
                    fix: { kind: "manual", diff: "" },
                });
            }
            else if (file.unreadable) {
                findings.push({
                    id: "INS06",
                    severity: "error",
                    file: file.rel,
                    agents_affected: item.agents,
                    message: `${file.rel} exists but could not be read. Check file permissions so agents can load it.`,
                    detail: "An instruction file that cannot be read is invisible to every agent that would otherwise load it.",
                    fix: { kind: "manual", diff: "" },
                });
            }
        }
        for (const file of [claude, agents, info.agentsOverride, info.agentsDot, info.gemini, info.copilot, info.agentMd]) {
            if (!file?.exists)
                continue;
            for (const broken of brokenImports(scan.root, file)) {
                const key = `${file.rel}\0${broken.path}`;
                if (seenBroken.has(key))
                    continue;
                seenBroken.add(key);
                findings.push({
                    id: "INS06",
                    severity: "error",
                    file: file.rel,
                    line: broken.line,
                    agents_affected: file.rel.endsWith("GEMINI.md") ? ["gemini"] : ["claude", "gemini"],
                    message: `${file.rel} imports @${broken.path}, which does not exist.`,
                    fix: (broken.path === "AGENTS.md" ? legacyImportRepair(scan.root, file) : null) ?? {
                        kind: "manual",
                        diff: "",
                    },
                });
            }
        }
        if (claude?.exists && agents.exists) {
            const linked = sameTarget(claude, agents) || importsAgents(scan.root, claude);
            const intentional = looksIntentional(claude.text) || looksIntentional(agents.text);
            if (!linked &&
                !intentional &&
                !brokenImports(scan.root, claude).some((i) => path.posix.basename(i.path) === "AGENTS.md")) {
                const left = normalizedLines(claude.text);
                const right = normalizedLines(agents.text);
                const overlap = jaccard(left, right);
                const identical = claude.text.trim() === agents.text.trim();
                if (!identical && prosePointsAtAgents(claude) && overlap < 0.85) {
                    findings.push({
                        id: "INS02",
                        severity: "error",
                        file: claude.rel,
                        agents_affected: ["claude"],
                        message: `${claude.rel} points at AGENTS.md in prose. Claude Code does not load AGENTS.md from a plain reference; use ${agentsImport(claude.rel)} or a symlink.`,
                        fix: claude.symlink ? { kind: "manual", diff: "" } : importFix(claude.rel, claude.text),
                    });
                }
                else if (identical || overlap >= 0.85) {
                    const onlyClaude = rulesOnlyIn(left, right);
                    const onlyAgents = rulesOnlyIn(right, left);
                    findings.push({
                        id: "INS03",
                        severity: "warn",
                        file: claude.rel,
                        agents_affected: ["claude", "codex", "cursor"],
                        message: identical
                            ? `${claude.rel} and ${agents.rel} are identical copies but not linked. Later edits will drift unless the files share one source.`
                            : `${claude.rel} and ${agents.rel} are near-copies (overlap ${overlap.toFixed(2)}) but not linked.${formatRules(onlyClaude, onlyAgents)}`,
                        fix: claude.symlink ? { kind: "manual", diff: "" } : importFix(claude.rel, claude.text),
                    });
                }
                else if (overlap < 0.85) {
                    const onlyClaude = rulesOnlyIn(left, right);
                    const onlyAgents = rulesOnlyIn(right, left);
                    findings.push({
                        id: "INS01",
                        severity: "error",
                        file: claude.rel,
                        agents_affected: ["claude", "codex", "cursor", "copilot", "opencode"],
                        message: `${claude.rel} and ${agents.rel} diverge (overlap ${overlap.toFixed(2)}) and are not linked by a symlink or ${agentsImport(claude.rel)} import.${formatRules(onlyClaude, onlyAgents)}`,
                        fix: { kind: "manual", diff: "" },
                    });
                }
            }
        }
        if (isNestedProjectDir(dir) &&
            agents.exists &&
            !claudeBlocksAgents(info) &&
            ancestorHasClaude(scan, parentDir(dir))) {
            findings.push({
                id: "INS04",
                severity: "warn",
                file: agents.rel,
                agents_affected: ["claude"],
                message: `${agents.rel} has no CLAUDE.md beside it, and a CLAUDE.md exists above. Claude Code reads a nested AGENTS.md only when that directory has no CLAUDE.md of its own and, by default, only when no CLAUDE.md exists above.`,
                fix: nestedImportFix(dir),
            });
        }
        if (isNestedProjectDir(dir) && claude?.exists && !agents.exists) {
            findings.push({
                id: "INS05",
                severity: "warn",
                file: claude.rel,
                agents_affected: ["codex", "cursor"],
                message: `${claude.rel} has no AGENTS.md beside it. Codex and Cursor do not load CLAUDE.md by default. OpenCode does, as a fallback when AGENTS.md is absent.`,
                fix: nestedSymlinkFix(dir),
            });
        }
    }
    // Codex concatenates AGENTS.md from the repository root down to the working directory.
    // https://learn.chatgpt.com/docs/agent-configuration/agents-md
    const agentFiles = scan.instructionDirs
        .map((dir) => codexDirFile(loadDir(scan.root, dir)))
        .filter((file) => Boolean(file?.exists));
    const rootInfo = loadDir(scan.root, ".");
    const rootAgents = codexDirFile(rootInfo) ?? rootInfo.agents;
    const budget = scan.codexDocMaxBytes;
    if (instructionNonEmpty(rootAgents) && rootAgents.bytes > budget) {
        findings.push({
            id: "INS07",
            severity: "warn",
            file: rootAgents.rel,
            agents_affected: ["codex"],
            message: `${rootAgents.rel} is ${rootAgents.bytes} bytes, over Codex's ${budget} byte budget (project_doc_max_bytes). Codex truncates the rest.`,
            fix: { kind: "manual", diff: "" },
        });
    }
    else if (instructionNonEmpty(rootAgents) || agentFiles.length > 0) {
        let worst = instructionNonEmpty(rootAgents) ? rootAgents.bytes : 0;
        let worstFile = rootAgents.rel;
        for (const file of agentFiles) {
            const dir = path.posix.dirname(file.rel);
            if (!isNestedProjectDir(dir === "." ? "." : dir))
                continue;
            const chain = chainBytes(scan, file.rel);
            if (chain > worst) {
                worst = chain;
                worstFile = file.rel;
            }
        }
        if (worst > budget) {
            findings.push({
                id: "INS07",
                severity: "warn",
                file: worstFile,
                agents_affected: ["codex"],
                message: `AGENTS.md instruction chain is ${worst} bytes when the working directory is ${path.posix.dirname(worstFile)}, over Codex's ${budget} byte budget (project_doc_max_bytes). Codex truncates the rest.`,
                fix: { kind: "manual", diff: "" },
            });
        }
    }
    const rootClaude = claudeFile(rootInfo);
    const rootGemini = rootInfo.gemini;
    if (rootClaude?.exists && !rootInfo.agents.exists && !looksIntentional(rootClaude.text)) {
        findings.push({
            id: "INS08",
            severity: "warn",
            file: rootClaude.rel,
            agents_affected: ["codex", "cursor", "gemini"],
            message: `${rootClaude.rel} is the root instruction file and there is no AGENTS.md. Codex and Cursor do not load CLAUDE.md by default.`,
            fix: {
                kind: "symlink",
                path: "AGENTS.md",
                target: rootClaude.rel.includes("/") ? rootClaude.rel : "CLAUDE.md",
                diff: `symlink AGENTS.md -> ${rootClaude.rel.includes("/") ? rootClaude.rel : "CLAUDE.md"}\n`,
            },
        });
    }
    else if (rootInfo.copilot?.exists &&
        !rootInfo.agents.exists &&
        !rootClaude?.exists &&
        !rootGemini.exists &&
        !looksIntentional(rootInfo.copilot.text)) {
        findings.push({
            id: "INS10",
            severity: "warn",
            file: rootInfo.copilot.rel,
            agents_affected: ["claude", "codex", "cursor", "gemini", "opencode", "windsurf"],
            message: `${rootInfo.copilot.rel} is the only root instruction file. Claude Code, Codex, Cursor, Gemini CLI, OpenCode, and Windsurf do not load Copilot instructions.`,
            fix: { kind: "manual", diff: "" },
        });
    }
    else if (rootGemini.exists &&
        !rootInfo.agents.exists &&
        !rootClaude?.exists &&
        !looksIntentional(rootGemini.text)) {
        findings.push({
            id: "INS09",
            severity: "warn",
            file: rootGemini.rel,
            agents_affected: ["claude", "codex", "cursor", "opencode", "windsurf"],
            message: `${rootGemini.rel} is the root instruction file and there is no AGENTS.md. Claude Code, Codex, Cursor, OpenCode, and Windsurf do not load GEMINI.md by default.`,
            fix: {
                kind: "symlink",
                path: "AGENTS.md",
                target: "GEMINI.md",
                diff: "symlink AGENTS.md -> GEMINI.md\n",
            },
        });
    }
    return findings;
}
function parentDir(dir) {
    const parent = path.posix.dirname(dir);
    return parent === "." ? "." : parent;
}
/** Tool config folders and skill roots are not nested project instruction scopes.
 * A source directory merely named `skills` (n8n `packages/cli/src/modules/skills`) is a project scope.
 * Claude Code also does not read AGENTS.md under `.agents/`.
 * https://code.claude.com/docs/en/memory
 */
function isNestedProjectDir(dir) {
    if (dir === "." || dir === ".claude" || dir === ".github" || dir === ".agents" || dir === ".ai")
        return false;
    if (dir.startsWith(".repos/") || dir === ".repos")
        return false;
    if (dir === ".agents/skills" || dir.startsWith(".agents/skills/"))
        return false;
    if (/(^|\/)\.(claude|agents|cursor|codex|github|gemini|opencode|windsurf|devin|ai)\/skills?(\/|$)/.test(dir)) {
        return false;
    }
    if (/(^|\/)agents\/skills(\/|$)/.test(dir))
        return false;
    if (dir.startsWith(".claude/plugins/"))
        return false;
    if (/(^|\/)(templates?|app-template|fixtures|__fixtures__)(\/|$)/.test(dir))
        return false;
    if (/(^|\/)evals\/fixtures(\/|$)/.test(dir))
        return false;
    return true;
}
function codexDirFile(info) {
    if (instructionNonEmpty(info.agentsOverride))
        return info.agentsOverride;
    if (instructionNonEmpty(info.agents))
        return info.agents;
    return null;
}
function chainBytes(scan, rel) {
    const dir = path.posix.dirname(rel);
    const parts = dir === "." || dir === "" ? [] : dir.split("/");
    let total = 0;
    let current = ".";
    const rootFile = codexDirFile(loadDir(scan.root, "."));
    if (rootFile)
        total += rootFile.bytes;
    for (const part of parts) {
        current = current === "." ? part : `${current}/${part}`;
        const file = codexDirFile(loadDir(scan.root, current));
        if (file)
            total += file.bytes;
    }
    return total;
}
function formatRules(onlyClaude, onlyAgents) {
    const bits = [];
    if (onlyClaude.length)
        bits.push(`only in CLAUDE.md: ${onlyClaude.slice(0, 3).join(" | ")}`);
    if (onlyAgents.length)
        bits.push(`only in AGENTS.md: ${onlyAgents.slice(0, 3).join(" | ")}`);
    return bits.length ? ` ${bits.join("; ")}` : "";
}
function importFix(rel, text) {
    const directive = agentsImport(rel);
    const contents = `${directive}\n\n${text}`;
    return {
        kind: "import",
        path: rel,
        contents,
        diff: `--- a/${rel}\n+++ b/${rel}\n@@\n+${directive}\n+\n`,
    };
}
function nestedImportFix(dir) {
    const rel = `${dir}/CLAUDE.md`;
    return {
        kind: "import",
        path: rel,
        contents: "@AGENTS.md\n",
        diff: `--- /dev/null\n+++ b/${rel}\n@@\n+@AGENTS.md\n`,
    };
}
function nestedSymlinkFix(dir) {
    const rel = `${dir}/AGENTS.md`;
    return {
        kind: "symlink",
        path: rel,
        target: "CLAUDE.md",
        diff: `symlink ${rel} -> CLAUDE.md\n`,
    };
}
export function checkSkills(scan) {
    const findings = [];
    const corpus = instructionCorpus(scan);
    const skills = uniqueSkills(scan);
    if (skills.length === 0 && scan.skillRoots.every((root) => root.kind === "product" || root.skills.length === 0)) {
        // still check nonstandard empty? no
    }
    const agentsSkills = scan.skillRoots.filter((root) => root.kind === "agents").flatMap((root) => root.skills);
    const claudeVisible = visibleRealpaths(scan, "claude");
    const claudeNames = new Set(scan.skillRoots
        .filter((root) => skillVisibleTo("claude", root.kind))
        .flatMap((root) => root.skills.map((skill) => skill.name)));
    // A different copy of the same name is SKL04. SKL01 is only a name Claude cannot load at all.
    const missingForClaude = [
        ...new Map(agentsSkills
            .filter((skill) => !claudeVisible.has(skill.realpath) && !claudeNames.has(skill.name))
            .map((skill) => [skill.name, skill])).values(),
    ];
    if (missingForClaude.length > 0) {
        const names = missingForClaude.map((skill) => skill.name);
        const rootAgentsSkills = scan.skillRoots.some((root) => root.rel === ".agents/skills" && root.skills.length > 0);
        const claudeSkillsExists = scan.skillRoots.some((root) => root.rel === ".claude/skills");
        const hasNested = missingForClaude.some((skill) => !skill.dir.startsWith(".agents/skills/"));
        // Claude Code documents one skill folder directly under .claude/skills. A directory
        // symlink would not make a grouped skill such as .agents/skills/group/deploy visible.
        const grouped = missingForClaude.some((skill) => skill.dir.split("/").length > 3);
        const canLink = rootAgentsSkills && !claudeSkillsExists && !hasNested && !grouped;
        findings.push({
            id: "SKL01",
            severity: "error",
            file: missingForClaude[0]?.dir ?? ".agents/skills",
            agents_affected: ["claude"],
            message: `${missingForClaude.length} skill${missingForClaude.length === 1 ? "" : "s"} in .agents/skills ${missingForClaude.length === 1 ? "is" : "are"} invisible to Claude Code: ${names.slice(0, 8).join(", ")}${names.length > 8 ? ", …" : ""}. Claude Code loads .claude/skills, not .agents/skills.`,
            fix: canLink
                ? {
                    kind: "symlink",
                    path: ".claude/skills",
                    target: "../.agents/skills",
                    diff: "symlink .claude/skills -> ../.agents/skills\n",
                }
                : { kind: "manual", diff: "" },
        });
    }
    const codexVisible = visibleRealpaths(scan, "codex");
    const codexNames = new Set(scan.skillRoots
        .filter((root) => skillVisibleTo("codex", root.kind))
        .flatMap((root) => root.skills.map((skill) => skill.name)));
    const claudeOnly = scan.skillRoots
        .filter((root) => root.kind === "claude" || root.kind === "claude-plugin")
        .flatMap((root) => root.skills)
        .filter((skill) => !codexVisible.has(skill.realpath) && !codexNames.has(skill.name));
    // Same name in .agents/skills is visible to Codex even when the file contents differ (SKL04).
    const claudeOnlyUnique = [...new Map(claudeOnly.map((skill) => [skill.name, skill])).values()];
    if (claudeOnlyUnique.length > 0) {
        const names = claudeOnlyUnique.map((skill) => skill.name);
        const pluginOnly = claudeOnlyUnique.every((skill) => skill.dir.includes(".claude/plugins/"));
        const agentsSkillsExists = scan.skillRoots.some((root) => root.rel === ".agents/skills");
        const claudeSkillsExists = scan.skillRoots.some((root) => root.rel === ".claude/skills");
        // A directory symlink cannot expose plugin skills, and it would hide an existing .agents/skills tree.
        const canLink = !pluginOnly && !agentsSkillsExists && claudeSkillsExists;
        findings.push({
            id: "SKL02",
            severity: "warn",
            file: claudeOnlyUnique[0]?.skillFile ?? ".claude/skills",
            agents_affected: ["codex", "gemini"],
            message: `${claudeOnlyUnique.length} skill${claudeOnlyUnique.length === 1 ? "" : "s"} ${claudeOnlyUnique.length === 1 ? "is" : "are"} visible to Claude Code but missing from .agents/skills, so Codex and Gemini CLI do not load ${claudeOnlyUnique.length === 1 ? "it" : "them"}: ${names.slice(0, 8).join(", ")}${names.length > 8 ? ", …" : ""}. Cursor, Copilot, and OpenCode also read .claude/skills.`,
            fix: canLink
                ? {
                    kind: "symlink",
                    path: ".agents/skills",
                    target: "../.claude/skills",
                    diff: "symlink .agents/skills -> ../.claude/skills\n",
                }
                : { kind: "manual", diff: "" },
        });
    }
    for (const root of scan.skillRoots) {
        if (root.kind !== "nonstandard" || root.skills.length === 0)
            continue;
        const uncited = root.skills.filter((skill) => !cited(corpus, root.rel, skill.name));
        if (uncited.length === 0)
            continue;
        findings.push({
            id: "SKL03",
            severity: "warn",
            file: root.rel,
            agents_affected: [...AGENT_IDS],
            message: `${uncited.length} skill${uncited.length === 1 ? "" : "s"} in nonstandard ${root.rel} ${uncited.length === 1 ? "is" : "are"} not loaded by default and not cited in the instruction files: ${uncited
                .map((s) => s.name)
                .slice(0, 8)
                .join(", ")}.`,
            fix: { kind: "manual", diff: "" },
        });
    }
    const byName = new Map();
    for (const root of scan.skillRoots) {
        if (root.kind === "product")
            continue;
        for (const skill of root.skills) {
            const list = byName.get(skill.name) ?? [];
            list.push(skill);
            byName.set(skill.name, list);
        }
    }
    const drifted = [];
    let driftFile = "";
    for (const [name, copies] of byName) {
        const hashes = new Set(copies.map((copy) => copy.sha));
        const reals = new Set(copies.map((copy) => copy.realpath));
        if (hashes.size > 1 && reals.size > 1) {
            drifted.push(name);
            if (!driftFile)
                driftFile = copies[0]?.skillFile ?? name;
        }
    }
    if (drifted.length > 0) {
        findings.push({
            id: "SKL04",
            severity: "info",
            file: driftFile,
            agents_affected: [...AGENT_IDS],
            message: `${drifted.length === 1 ? "1 skill name exists" : `${drifted.length} skill names exist`} in more than one directory with different SKILL.md content: ${drifted.slice(0, 8).join(", ")}${drifted.length > 8 ? ", …" : ""}.`,
            fix: { kind: "manual", diff: "" },
        });
    }
    const covered = new Set(["agents", "claude", "claude-plugin", "product", "nonstandard"]);
    const namesByAgent = new Map();
    for (const agent of AGENT_IDS) {
        const names = new Set();
        for (const skillRoot of scan.skillRoots) {
            if (!skillVisibleTo(agent, skillRoot.kind))
                continue;
            for (const skill of skillRoot.skills)
                names.add(skill.name);
        }
        namesByAgent.set(agent, names);
    }
    for (const root of scan.skillRoots) {
        if (covered.has(root.kind) || root.skills.length === 0)
            continue;
        const readers = AGENT_IDS.filter((agent) => skillVisibleTo(agent, root.kind));
        const unseen = root.skills.filter((skill) => AGENT_IDS.some((agent) => !namesByAgent.get(agent)?.has(skill.name)));
        if (unseen.length === 0 || readers.length === 0)
            continue;
        const names = [...new Set(unseen.map((skill) => skill.name))];
        const missing = AGENT_IDS.filter((agent) => names.some((name) => !namesByAgent.get(agent)?.has(name)));
        // Codex and Gemini missing a skill that Claude already loads is SKL02, not a second finding.
        const claudeSeesAll = names.every((name) => namesByAgent.get("claude")?.has(name));
        if (claudeSeesAll && missing.every((agent) => agent === "codex" || agent === "gemini"))
            continue;
        const sees = AGENT_IDS.filter((agent) => names.every((name) => namesByAgent.get(agent)?.has(name)));
        findings.push({
            id: "SKL05",
            severity: "warn",
            file: root.rel,
            agents_affected: missing,
            message: `${unseen.length} skill${unseen.length === 1 ? "" : "s"} in ${root.rel} ${unseen.length === 1 ? "is" : "are"} loaded by ${sees.join(", ")} and not by ${missing.join(", ")}: ${names.slice(0, 8).join(", ")}${names.length > 8 ? ", …" : ""}.`,
            fix: { kind: "manual", diff: "" },
        });
    }
    return findings;
}
export function checkRules(scan) {
    const findings = [];
    const cursorLegacy = scan.rules.filter((rule) => rule.kind === "cursorrules");
    for (const rule of cursorLegacy) {
        findings.push({
            id: "RUL01",
            severity: "warn",
            file: rule.rel,
            agents_affected: ["codex", "claude", "copilot", "gemini", "opencode"],
            message: `${rule.rel} is the legacy Cursor rules file. Other agents do not load it, and current Cursor project rules belong in .cursor/rules/*.mdc.`,
            fix: { kind: "manual", diff: "" },
        });
    }
    const cursorMd = scan.rules.filter((item) => item.kind === "cursor-md");
    if (cursorMd.length > 0) {
        findings.push({
            id: "RUL02",
            severity: "warn",
            file: cursorMd[0]?.rel ?? ".cursor/rules",
            agents_affected: ["cursor"],
            message: `${cursorMd.length} plain .md file${cursorMd.length === 1 ? "" : "s"} in .cursor/rules ${cursorMd.length === 1 ? "is" : "are"} ignored by the Cursor Agents Window.`,
            fix: { kind: "manual", diff: "" },
        });
    }
    const alwaysCursor = scan.rules.filter((rule) => rule.kind === "cursor-mdc" && rule.alwaysOn);
    const root = loadDir(scan.root, ".");
    if (alwaysCursor.length > 0 && !root.agents.exists) {
        findings.push({
            id: "RUL03",
            severity: "warn",
            file: alwaysCursor[0]?.rel ?? ".cursor/rules",
            agents_affected: ["claude", "codex", "copilot", "gemini", "opencode"],
            message: `${alwaysCursor.length} always-on Cursor rule${alwaysCursor.length === 1 ? "" : "s"} and no AGENTS.md. Claude Code, Codex, Copilot, Gemini CLI, and OpenCode do not load .cursor/rules.`,
            fix: { kind: "manual", diff: "" },
        });
    }
    const missingApplyTo = scan.rules.filter((item) => item.kind === "copilot-path" && !item.applyTo);
    if (missingApplyTo.length > 0) {
        findings.push({
            id: "COP01",
            severity: "warn",
            file: missingApplyTo[0]?.rel ?? ".github/instructions",
            agents_affected: ["copilot"],
            message: `${missingApplyTo.length} Copilot path instruction${missingApplyTo.length === 1 ? "" : "s"} ${missingApplyTo.length === 1 ? "has" : "have"} no applyTo frontmatter, so Copilot cannot tell which paths ${missingApplyTo.length === 1 ? "it applies" : "they apply"} to.`,
            fix: { kind: "manual", diff: "" },
        });
    }
    const pathRules = scan.rules.filter((item) => item.kind === "copilot-path" && item.applyTo);
    if (pathRules.length > 0) {
        findings.push({
            id: "COP02",
            severity: "info",
            file: pathRules[0]?.rel ?? ".github/instructions",
            agents_affected: ["claude", "codex", "cursor", "gemini", "opencode", "windsurf"],
            message: `${pathRules.length} Copilot path instruction${pathRules.length === 1 ? "" : "s"} in .github/instructions ${pathRules.length === 1 ? "is" : "are"} loaded only by Copilot.`,
            fix: { kind: "manual", diff: "" },
        });
    }
    const windsurfRules = scan.rules.filter((rule) => rule.kind === "windsurfrules" || rule.kind === "windsurf-rule" || rule.kind === "devin-rule");
    if (windsurfRules.length > 0) {
        findings.push({
            id: "WIN01",
            severity: "warn",
            file: windsurfRules[0]?.rel ?? ".windsurfrules",
            agents_affected: ["claude", "codex", "cursor", "copilot", "gemini", "opencode"],
            message: `${windsurfRules.length} Windsurf rule file${windsurfRules.length === 1 ? "" : "s"} ${windsurfRules.length === 1 ? "is" : "are"} loaded by Windsurf and not by the other agents.`,
            fix: { kind: "manual", diff: "" },
        });
    }
    const claudeRules = scan.rules.filter((rule) => rule.kind === "claude-rule" && rule.alwaysOn);
    if (claudeRules.length > 0) {
        findings.push({
            id: "CLR01",
            severity: "info",
            file: claudeRules[0]?.rel ?? ".claude/rules",
            agents_affected: ["codex", "cursor", "copilot", "gemini", "opencode"],
            message: `${claudeRules.length} always-on Claude rule${claudeRules.length === 1 ? "" : "s"} in .claude/rules ${claudeRules.length === 1 ? "is" : "are"} loaded by Claude Code. Windsurf imports Claude config by default; the other agents do not.`,
            fix: { kind: "manual", diff: "" },
        });
    }
    return findings;
}
export function checkMcp(scan) {
    const findings = [];
    const present = scan.mcp.filter((source) => source.parseError === null);
    for (const source of scan.mcp) {
        if (source.parseError) {
            findings.push({
                id: "MCP01",
                severity: "warn",
                file: source.file,
                agents_affected: source.agents,
                message: `${source.file} could not be parsed: ${source.parseError}`,
                fix: { kind: "manual", diff: "" },
            });
        }
    }
    // A single MCP file is a partial setup, not drift. Flag only when two or more
    // client configs exist and their server names differ.
    if (present.length < 2)
        return findings;
    const corpus = instructionCorpus(scan);
    if (looksIntentional(corpus))
        return findings;
    const signatures = present.map((source) => source.servers.join(","));
    const unique = new Set(signatures);
    const union = new Set(present.flatMap((source) => source.servers));
    if (unique.size > 1) {
        const details = present.map((source) => `${source.file}: ${source.servers.join(", ") || "(none)"}`).join("; ");
        findings.push({
            id: "MCP01",
            severity: "warn",
            file: present[0]?.file ?? ".mcp.json",
            agents_affected: [...new Set(present.flatMap((source) => source.agents))],
            message: `MCP server lists differ across client configs (${union.size} distinct names). ${details}`,
            fix: { kind: "manual", diff: "" },
        });
    }
    const drifted = [];
    for (const name of union) {
        const keys = new Set();
        for (const source of present) {
            const detail = detailsByName(source).get(name);
            if (!detail)
                continue;
            const key = endpointKey(detail);
            if (key !== "cmd:" && key !== "cmd: ")
                keys.add(key);
        }
        if (keys.size > 1)
            drifted.push(name);
    }
    if (drifted.length > 0) {
        findings.push({
            id: "MCP02",
            severity: "warn",
            file: present[0]?.file ?? ".mcp.json",
            agents_affected: [...new Set(present.flatMap((source) => source.agents))],
            message: `MCP server${drifted.length === 1 ? "" : "s"} ${drifted.slice(0, 8).join(", ")}${drifted.length > 8 ? ", …" : ""} use a different command or URL across client configs.`,
            fix: { kind: "manual", diff: "" },
        });
    }
    return findings;
}
export function checkLocal(scan) {
    return scan.localFiles.map((file) => ({
        id: "LOC01",
        severity: "warn",
        file,
        agents_affected: file.includes("settings.local") ? ["claude"] : ["claude"],
        message: `${file} is a local override and is usually gitignored. A committed copy applies one person's settings to everyone.`,
        fix: { kind: "manual", diff: "" },
    }));
}
//# sourceMappingURL=checks.js.map