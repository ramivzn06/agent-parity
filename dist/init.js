import fs from "node:fs";
import path from "node:path";
import { checkWriteTarget, isDir, isFile, lexists, readText } from "./fsutil.js";
import { brokenImports, legacyImportRepair, agentsImport, claudeFile, importsAgents, loadDir, sameTarget, } from "./instructions.js";
import { looksIntentional, markdownImports } from "./parse.js";
function writeOp(rel, contents, detail) {
    return { kind: "write", path: rel, detail, contents };
}
function skipOp(rel, detail) {
    return { kind: "skip", path: rel, detail };
}
function symlinkOp(rel, target, detail) {
    return { kind: "symlink", path: rel, detail, target };
}
function sourceText(root) {
    for (const rel of ["AGENTS.md", "CLAUDE.md", ".claude/CLAUDE.md", "GEMINI.md", ".github/copilot-instructions.md"]) {
        const abs = path.join(root, rel);
        if (!isFile(abs))
            continue;
        const text = readText(abs);
        // Never seed the shared file with an import of itself.
        if (text && markdownImports(text).some((imp) => path.posix.basename(imp.path) === "AGENTS.md"))
            continue;
        if (text && text.trim())
            return { rel, text };
    }
    return null;
}
function alreadyLinked(root, rel) {
    const info = loadDir(root, ".");
    const file = rel === "CLAUDE.md"
        ? claudeFile(info)
        : rel === "GEMINI.md"
            ? info.gemini
            : rel === "AGENTS.md"
                ? info.agents
                : null;
    if (!file?.exists)
        return false;
    if (info.agents.exists && sameTarget(file, info.agents))
        return true;
    return importsAgents(root, file);
}
/**
 * Plan an AGENTS.md source-of-truth setup.
 * Claude Code expands @AGENTS.md. A CLAUDE.md symlink works, but the official
 * docs recommend the import on Windows. Gemini CLI expands @file.md imports.
 * Codex, Cursor, OpenCode, and Windsurf read AGENTS.md directly.
 * https://code.claude.com/docs/en/memory
 * https://geminicli.com/docs/cli/gemini-md/
 */
export function planInit(root, agents) {
    const ops = [];
    const info = loadDir(root, ".");
    const existing = sourceText(root);
    if (!info.agents.exists) {
        if (existing && existing.rel !== "AGENTS.md") {
            ops.push(writeOp("AGENTS.md", existing.text.endsWith("\n") ? existing.text : `${existing.text}\n`, `create AGENTS.md from ${existing.rel}`));
        }
        else {
            ops.push(writeOp("AGENTS.md", "# Project instructions\n\nShared instructions for every coding agent in this repository.\n", "create a starter AGENTS.md"));
        }
    }
    else {
        ops.push(skipOp("AGENTS.md", "AGENTS.md already exists"));
    }
    const wantClaude = agents.includes("claude");
    const wantGemini = agents.includes("gemini");
    if (wantClaude) {
        const claude = claudeFile(info);
        const broken = claude && brokenImports(root, claude)[0];
        const repair = claude && broken && legacyImportRepair(root, claude);
        if (!claude?.exists) {
            ops.push(writeOp("CLAUDE.md", "@AGENTS.md\n", "Claude Code expands @AGENTS.md; the import also works on Windows"));
        }
        else if (repair) {
            ops.push(writeOp(claude.rel, repair.contents, "repair broken import @AGENTS.md to @../AGENTS.md"));
        }
        else if (broken) {
            ops.push(skipOp(claude.rel, `repair broken import @${broken.path} on line ${broken.line} manually`));
        }
        else if (alreadyLinked(root, "CLAUDE.md") || (info.agents.exists && sameTarget(claude, info.agents))) {
            ops.push(skipOp(claude.rel, "Claude Code already loads AGENTS.md"));
        }
        else if (looksIntentional(claude.text) || (info.agents.exists && looksIntentional(info.agents.text))) {
            ops.push(skipOp(claude.rel, "stated agent-specific split left unchanged"));
        }
        else if (claude.symlink) {
            ops.push(skipOp(claude.rel, "CLAUDE.md is a symlink; left unchanged"));
        }
        else {
            const directive = agentsImport(claude.rel);
            const next = `${directive}\n\n${claude.text}`;
            ops.push(writeOp(claude.rel, next, `prepend ${directive} so Claude Code loads the shared file`));
        }
    }
    if (wantGemini) {
        if (!info.gemini.exists) {
            ops.push(writeOp("GEMINI.md", "@AGENTS.md\n", "Gemini CLI expands @file.md imports"));
        }
        else if (alreadyLinked(root, "GEMINI.md") || (info.agents.exists && sameTarget(info.gemini, info.agents))) {
            ops.push(skipOp("GEMINI.md", "Gemini CLI already loads AGENTS.md"));
        }
        else if (looksIntentional(info.gemini.text)) {
            ops.push(skipOp("GEMINI.md", "stated agent-specific split left unchanged"));
        }
        else if (info.gemini.symlink) {
            ops.push(skipOp("GEMINI.md", "GEMINI.md is a symlink; left unchanged"));
        }
        else {
            const next = markdownImports(info.gemini.text).some((imp) => imp.path === "AGENTS.md" || imp.path === "./AGENTS.md")
                ? info.gemini.text
                : `@AGENTS.md\n\n${info.gemini.text}`;
            ops.push(writeOp("GEMINI.md", next, "prepend @AGENTS.md so Gemini CLI loads the shared file"));
        }
    }
    const agentsSkills = path.join(root, ".agents/skills");
    const claudeSkills = path.join(root, ".claude/skills");
    if (agents.includes("claude") && isDir(agentsSkills) && !lexists(claudeSkills)) {
        ops.push(symlinkOp(".claude/skills", "../.agents/skills", "Claude Code loads .claude/skills, not .agents/skills"));
    }
    if ((agents.includes("codex") || agents.includes("gemini") || agents.includes("cursor")) &&
        isDir(claudeSkills) &&
        !lexists(agentsSkills)) {
        ops.push(symlinkOp(".agents/skills", "../.claude/skills", "Codex and Gemini CLI load .agents/skills"));
    }
    return ops;
}
export function renderInit(ops, write) {
    const lines = [write ? "agent-parity init · write" : "agent-parity init · dry-run", ""];
    for (const op of ops) {
        if (op.kind === "skip")
            lines.push(`skip ${op.path}: ${op.detail}`);
        else if (op.kind === "symlink")
            lines.push(`symlink ${op.path} -> ${op.target}  (${op.detail})`);
        else
            lines.push(`write ${op.path}  (${op.detail})`);
    }
    if (!write)
        lines.push("", "No files written. Re-run with --write to apply.");
    return `${lines.join("\n")}\n`;
}
export function applyInit(root, ops) {
    const log = [];
    for (const op of ops)
        if (op.kind === "write" || (op.kind === "symlink" && !lexists(path.join(root, op.path))))
            checkWriteTarget(root, op.path);
    for (const op of ops) {
        if (op.kind === "skip") {
            log.push(`skip ${op.path}: ${op.detail}`);
            continue;
        }
        const abs = path.join(root, op.path);
        if (op.kind === "symlink") {
            if (!op.target)
                continue;
            if (lexists(abs)) {
                log.push(`skip ${op.path}: already exists`);
                continue;
            }
            fs.mkdirSync(path.dirname(abs), { recursive: true });
            fs.symlinkSync(op.target, abs);
            log.push(`linked ${op.path} -> ${op.target}`);
            continue;
        }
        if (op.contents === undefined)
            continue;
        if (isFile(abs) && (readText(abs) ?? "") === op.contents) {
            log.push(`skip ${op.path}: already up to date`);
            continue;
        }
        fs.mkdirSync(path.dirname(abs), { recursive: true });
        fs.writeFileSync(abs, op.contents);
        log.push(`wrote ${op.path}`);
    }
    return log;
}
//# sourceMappingURL=init.js.map