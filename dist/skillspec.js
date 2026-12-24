import path from "node:path";
import { readText } from "./fsutil.js";
const SPEC = "https://agentskills.io/specification";
const NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SPEC_FIELDS = new Set(["name", "description", "license", "compatibility", "metadata", "allowed-tools"]);
/** Claude Code documents extra skill fields that the Agent Skills spec does not define. */
const VENDOR_FIELDS = new Set([
    "disable-model-invocation",
    "user-invocable",
    "when_to_use",
    "argument-hint",
    "disallowed-tools",
    "model",
    "effort",
    "context",
    "agent",
    "background",
    "hooks",
    "paths",
    "shell",
]);
function frontmatter(text) {
    if (!text.startsWith("---"))
        return null;
    const end = text.indexOf("\n---", 3);
    if (end < 0)
        return null;
    return text.slice(3, end);
}
function field(block, key) {
    const match = new RegExp(`^${key}:\\s*(.*)$`, "m").exec(block);
    if (!match)
        return null;
    return (match[1] ?? "").trim().replace(/^["']|["']$/g, "");
}
function keys(block) {
    const out = [];
    for (const line of block.split(/\r?\n/)) {
        const match = /^([A-Za-z0-9_-]+):/.exec(line);
        if (match?.[1])
            out.push(match[1]);
    }
    return out;
}
export function checkSkillSpec(scan) {
    const findings = [];
    const seen = new Set();
    for (const root of scan.skillRoots) {
        if (root.kind === "product")
            continue;
        for (const skill of root.skills) {
            if (seen.has(skill.realpath))
                continue;
            seen.add(skill.realpath);
            const text = readText(path.join(scan.root, skill.skillFile)) ?? "";
            const block = frontmatter(text);
            const folder = path.posix.basename(skill.dir);
            if (!block) {
                findings.push({
                    id: "SKL06",
                    severity: "warn",
                    file: skill.skillFile,
                    agents_affected: [],
                    message: `${skill.skillFile} has no YAML frontmatter. The Agent Skills spec requires name and description.`,
                    fix: { kind: "manual", diff: "" },
                });
                continue;
            }
            const name = field(block, "name");
            const description = field(block, "description");
            if (!name || !NAME_RE.test(name) || name.length > 64) {
                findings.push({
                    id: "SKL06",
                    severity: "warn",
                    file: skill.skillFile,
                    agents_affected: [],
                    message: `${skill.skillFile} is missing a valid name. Use 1-64 lowercase letters, numbers, and single hyphens.`,
                    fix: { kind: "manual", diff: "" },
                });
            }
            if (!description || description.length > 1024) {
                findings.push({
                    id: "SKL07",
                    severity: "warn",
                    file: skill.skillFile,
                    agents_affected: [],
                    message: `${skill.skillFile} is missing a description, or the description is longer than 1024 characters.`,
                    fix: { kind: "manual", diff: "" },
                });
            }
            if (name && name !== folder) {
                findings.push({
                    id: "SKL08",
                    severity: "warn",
                    file: skill.skillFile,
                    agents_affected: [],
                    message: `${skill.skillFile} sets name ${name}, which does not match the folder ${folder}.`,
                    fix: { kind: "manual", diff: "" },
                });
            }
            const extra = keys(block).filter((key) => !SPEC_FIELDS.has(key));
            const vendor = extra.filter((key) => VENDOR_FIELDS.has(key));
            const unknown = extra.filter((key) => !VENDOR_FIELDS.has(key));
            if (vendor.length > 0 || unknown.length > 0) {
                findings.push({
                    id: "SKL09",
                    severity: "info",
                    file: skill.skillFile,
                    agents_affected: [],
                    message: `${skill.skillFile} uses fields outside the Agent Skills spec: ${[...vendor, ...unknown].join(", ")}. Other agents ignore fields they do not document.`,
                    detail: "The spec fields are name, description, license, compatibility, metadata, and allowed-tools. Claude Code also documents disable-model-invocation and related fields.",
                    docs: SPEC,
                    fix: { kind: "manual", diff: "" },
                });
            }
        }
    }
    return findings;
}
//# sourceMappingURL=skillspec.js.map