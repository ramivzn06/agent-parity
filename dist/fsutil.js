import fs from "node:fs";
import path from "node:path";
export const SKIP_DIRS = new Set([
    "node_modules",
    ".git",
    "vendor",
    "dist",
    "build",
    "target",
    ".venv",
    "venv",
    "coverage",
    ".next",
    ".turbo",
    ".cache",
    // Vendored checkouts kept beside the project, not part of its agent setup.
    ".repos",
]);
function pathExists(p) {
    try {
        fs.lstatSync(p);
        return true;
    }
    catch {
        return false;
    }
}
/** Accept Windows and POSIX user paths. Finding paths stay POSIX. */
export function normalizeUserPath(input) {
    if (process.platform === "win32")
        return input.replace(/\//g, "\\");
    if (!input.includes("\\"))
        return input;
    // On POSIX a backslash can be a literal filename character. Prefer the
    // rewritten path when the original does not exist, including mixed
    // separators such as /repo/packages\cli.
    const rewritten = input.replace(/\\/g, "/");
    if (rewritten === input)
        return input;
    if (!input.includes("/"))
        return rewritten;
    if (!pathExists(input) && pathExists(rewritten))
        return rewritten;
    return input;
}
export function toPosix(p) {
    return p.split(path.sep).join("/");
}
export function relPosix(root, abs) {
    const rel = path.relative(root, abs);
    return rel === "" ? "." : toPosix(rel);
}
export function lexists(p) {
    try {
        fs.lstatSync(p);
        return true;
    }
    catch {
        return false;
    }
}
export function readlinkOrNull(p) {
    try {
        if (fs.lstatSync(p).isSymbolicLink())
            return fs.readlinkSync(p);
    }
    catch {
        return null;
    }
    return null;
}
export function readText(p) {
    try {
        return fs.readFileSync(p, "utf8");
    }
    catch {
        return null;
    }
}
export function isDir(p) {
    try {
        return fs.statSync(p).isDirectory();
    }
    catch {
        return false;
    }
}
export function isFile(p) {
    try {
        return fs.statSync(p).isFile();
    }
    catch {
        return false;
    }
}
export function realpathOrNull(p) {
    try {
        return fs.realpathSync(p);
    }
    catch {
        return null;
    }
}
/** Minimal glob: `*` within a segment, `**` across segments. Matched against posix relative paths. */
export function globMatch(pattern, value) {
    const normalized = pattern.replace(/\\/g, "/").replace(/^\.\//, "");
    let re = "^";
    for (let i = 0; i < normalized.length; i++) {
        const c = normalized[i];
        if (c === "*" && normalized[i + 1] === "*") {
            re += ".*";
            i++;
            if (normalized[i + 1] === "/")
                i++;
        }
        else if (c === "*") {
            re += "[^/]*";
        }
        else if (c === "?") {
            re += "[^/]";
        }
        else if ("+.^${}()|[]\\".includes(c ?? "")) {
            re += `\\${c}`;
        }
        else {
            re += c;
        }
    }
    re += "$";
    return new RegExp(re).test(value);
}
export function ignored(rel, patterns) {
    return patterns.some((pattern) => globMatch(pattern, rel) || globMatch(pattern, `${rel}/`));
}
//# sourceMappingURL=fsutil.js.map