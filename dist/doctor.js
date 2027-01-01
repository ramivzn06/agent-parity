import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createHash, randomUUID } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { applyFixes, renderFixDiffs } from "./fix.js";
import { checkWriteTarget, lexists } from "./fsutil.js";
import { analyze } from "./report.js";
function folder(root) {
    return path.join(os.homedir(), ".agent-parity", "undo", createHash("sha256").update(fs.realpathSync(root)).digest("hex"));
}
function image(root, file) {
    const abs = path.join(root, file);
    if (!lexists(abs))
        return null;
    if (fs.lstatSync(abs).isSymbolicLink())
        return { type: "link", value: fs.readlinkSync(abs) };
    checkWriteTarget(root, file);
    return { type: "file", value: fs.readFileSync(abs).toString("base64") };
}
const same = (a, b) => a?.type === b?.type && a?.value === b?.value;
function plan(root, report) {
    const changes = new Map();
    for (const { fix } of report.findings) {
        if (!fix?.path || fix.kind === "manual")
            continue;
        const file = fix.path;
        checkWriteTarget(root, file);
        const before = image(root, file);
        if (fix.kind === "symlink" && before)
            continue;
        const after = fix.kind === "symlink"
            ? { type: "link", value: fix.target }
            : { type: "file", value: Buffer.from(fix.contents).toString("base64") };
        if (!same(before, after)) {
            const existing = changes.get(file);
            if (existing && !same(existing.after, after))
                throw new Error("Conflicting repairs for " + file);
            changes.set(file, { file, before, after });
        }
    }
    return [...changes.values()];
}
function restore(root, changes) {
    const work = changes.filter((c) => {
        if (c.after?.type === "link") {
            const parent = path.posix.dirname(c.file);
            if (parent !== ".")
                checkWriteTarget(root, parent + "/.parity-check");
        }
        else
            checkWriteTarget(root, c.file);
        const now = image(root, c.file);
        if (same(now, c.before))
            return false;
        if (!same(now, c.after))
            throw new Error("Refusing to overwrite later changes in " + c.file + ". Backup retained.");
        return true;
    });
    for (const { file, before } of work.reverse()) {
        const abs = path.join(root, file);
        if (before === null)
            fs.unlinkSync(abs);
        else
            fs.writeFileSync(abs, Buffer.from(before.value, "base64"));
    }
}
export function undo(root, preview = false) {
    const dir = folder(root);
    const name = fs.existsSync(dir)
        ? fs
            .readdirSync(dir)
            .filter((x) => x.endsWith(".json"))
            .sort()
            .pop()
        : null;
    if (!name)
        return "Nothing to undo for this repository.\n";
    const journal = path.join(dir, name);
    const changes = JSON.parse(fs.readFileSync(journal, "utf8"));
    if (!preview) {
        restore(root, changes);
        fs.unlinkSync(journal);
    }
    return (preview ? "Would restore" : "Restored") + " · " + changes.map((c) => c.file).join(", ") + "\n";
}
export async function doctor(root, options, write, yes, print) {
    const { report } = analyze(root, options);
    const changes = plan(root, report);
    print(`Doctor · ${report.findings.length} finding${report.findings.length === 1 ? "" : "s"} · ${changes.length} automatic repair${changes.length === 1 ? "" : "s"}\n`);
    for (const f of report.findings)
        print((f.fix?.kind === "import" || f.fix?.kind === "symlink" ? "Fix" : "Review") +
            " · " +
            f.id +
            " · " +
            f.message +
            "\n");
    print(renderFixDiffs(report.findings));
    if (!changes.length)
        return;
    if (!write) {
        print("Preview only. Apply with agent-parity doctor --write in the project directory.\n");
        return;
    }
    if (!yes) {
        if (!process.stdin.isTTY)
            throw new Error("Review the preview, then pass --write --yes in non-interactive mode.");
        const rl = createInterface({ input: process.stdin, output: process.stdout });
        try {
            if (!/^y(es)?$/i.test((await rl.question("Back up and apply these repairs? [y/N] ")).trim())) {
                print("No changes applied.\n");
                return;
            }
        }
        finally {
            rl.close();
        }
    }
    const dir = folder(root);
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    const journal = path.join(dir, Date.now() + "-" + randomUUID() + ".json");
    for (const c of changes)
        if (!same(image(root, c.file), c.before))
            throw new Error("File changed during preview: " + c.file);
    fs.writeFileSync(journal, JSON.stringify(changes), { flag: "wx", mode: 0o600 });
    try {
        await applyFixes(root, report.findings, true);
        for (const c of changes)
            if (!same(image(root, c.file), c.after))
                throw new Error("Could not verify " + c.file);
        const after = analyze(root, options).report;
        print(`Verified ${changes.length} change${changes.length === 1 ? "" : "s"} · ${report.findings.length} → ${after.findings.length} findings · score ${report.score} → ${after.score}\nUndo with agent-parity undo in this directory.\n`);
    }
    catch (err) {
        try {
            restore(root, changes);
            fs.unlinkSync(journal);
        }
        catch {
            throw new Error("Incomplete repair. Review backup at " + journal);
        }
        throw err;
    }
}
//# sourceMappingURL=doctor.js.map