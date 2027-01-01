import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { checkWriteTarget, lexists, readText, readlinkOrNull } from "./fsutil.js";
import { legacyImportRepair } from "./instructions.js";
import { readInstruction } from "./scan.js";
export function renderFixDiffs(findings) {
    const chunks = [];
    for (const finding of findings) {
        if (!finding.fix || finding.fix.kind === "manual" || !finding.fix.diff)
            continue;
        chunks.push(`# ${finding.id} ${finding.file}`);
        chunks.push(finding.fix.diff.trimEnd());
        chunks.push("");
    }
    return chunks.length ? `${chunks.join("\n")}\n` : "No safe automatic fixes.\n";
}
function applyOne(root, finding) {
    const fix = finding.fix;
    if (!fix || fix.kind === "manual" || !fix.path)
        return null;
    const dest = path.join(root, fix.path);
    if (fix.kind === "symlink") {
        if (!fix.target)
            return null;
        if (lexists(dest)) {
            const current = readlinkOrNull(dest);
            if (current === fix.target)
                return `skip ${fix.path}: already linked`;
            return `skip ${fix.path}: already exists`;
        }
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.symlinkSync(fix.target, dest);
        return `linked ${fix.path} -> ${fix.target}`;
    }
    if (fix.kind === "import") {
        if (fix.contents === undefined)
            return null;
        if (finding.id === "INS06") {
            const repair = legacyImportRepair(root, readInstruction(root, fix.path));
            if (!repair || repair.contents !== fix.contents)
                return `skip ${fix.path}: file changed since scan`;
            fs.writeFileSync(dest, repair.contents);
            return `wrote ${fix.path}`;
        }
        if (lexists(dest)) {
            if (readlinkOrNull(dest))
                return `skip ${fix.path}: symbolic link`;
            const current = readText(dest);
            if (finding.id !== "INS02" && finding.id !== "INS03") {
                return `skip ${fix.path}: already exists`;
            }
            const directive = fix.contents.split("\n", 1)[0];
            if (current === null || fix.contents !== `${directive}\n\n${current}`) {
                return `skip ${fix.path}: file changed since scan`;
            }
            fs.writeFileSync(dest, fix.contents);
            return `wrote ${fix.path}`;
        }
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(dest, fix.contents);
        return `wrote ${fix.path}`;
    }
    return null;
}
export async function applyFixes(root, findings, yes) {
    const applicable = findings.filter((finding) => finding.fix && finding.fix.kind !== "manual");
    if (applicable.length === 0)
        return ["No safe automatic fixes."];
    if (!yes) {
        if (!process.stdin.isTTY) {
            throw new Error("Refusing to apply fixes without a TTY. Re-run with --yes after reviewing --fix --dry-run.");
        }
        const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
        const answer = await new Promise((resolve) => {
            rl.question(`Apply ${applicable.length} safe fix(es)? [y/N] `, resolve);
        });
        rl.close();
        if (!/^y(es)?$/i.test(answer.trim()))
            return ["No changes applied."];
    }
    const log = [];
    for (const { fix } of applicable) {
        if (!fix?.path || (fix.kind === "symlink" && lexists(path.join(root, fix.path))))
            continue;
        checkWriteTarget(root, fix.path);
    }
    const seen = new Set();
    for (const finding of applicable) {
        const key = `${finding.fix?.kind}:${finding.fix?.path}`;
        if (seen.has(key))
            continue;
        seen.add(key);
        const result = applyOne(root, finding);
        if (result)
            log.push(result);
    }
    return log;
}
//# sourceMappingURL=fix.js.map