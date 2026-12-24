import path from "node:path";
import { claudeBlocksAgents, loadDir, loadedInstructionFiles } from "./instructions.js";
import { PROFILES, skillVisibleTo } from "./profiles.js";
import { scanRepo } from "./scan.js";
import { AGENT_IDS } from "./types.js";
import { relPosix } from "./fsutil.js";
export function explainDir(root, target, agents = [...AGENT_IDS]) {
    const abs = path.resolve(root, target);
    const rel = relPosix(root, abs);
    const dir = rel === "." ? "." : rel;
    const scan = scanRepo(root);
    const info = loadDir(root, dir);
    const lines = [];
    lines.push(`agent-parity explain · ${dir}`);
    lines.push("");
    let claudeAncestor = false;
    let current = dir;
    while (true) {
        if (claudeBlocksAgents(loadDir(root, current))) {
            claudeAncestor = true;
            break;
        }
        if (current === ".")
            break;
        const parent = path.posix.dirname(current);
        current = parent === "." ? "." : parent;
    }
    for (const agent of agents) {
        const profile = PROFILES[agent];
        lines.push(profile.label);
        const files = loadedInstructionFiles(agent, info, {
            claudeAncestor,
            geminiNames: scan.geminiContextFiles ?? ["GEMINI.md"],
            codexFallbacks: scan.codexFallbackFilenames,
        });
        lines.push(`  instructions: ${files.length ? files.join(", ") : "(none in this directory)"}`);
        const skills = scan.skillRoots
            .filter((skillRoot) => skillVisibleTo(agent, skillRoot.kind))
            .flatMap((skillRoot) => skillRoot.skills.map((skill) => skill.name));
        const unique = [...new Set(skills)];
        lines.push(`  skills: ${unique.length ? unique.join(", ") : "(none)"}`);
        const mcp = scan.mcp.filter((source) => source.agents.includes(agent));
        if (mcp.length === 0)
            lines.push("  mcp: (no project config)");
        else {
            for (const source of mcp) {
                lines.push(`  mcp: ${source.file} → ${source.servers.join(", ") || "(none)"}`);
            }
        }
        lines.push(`  docs: ${profile.docs[0]}`);
        lines.push("");
    }
    if (scan.rules.length > 0) {
        lines.push("Repository rules");
        for (const rule of scan.rules) {
            lines.push(`  ${rule.rel} (${rule.kind}${rule.alwaysOn ? ", always on" : ""})`);
        }
        lines.push("");
    }
    return `${lines.join("\n")}\n`;
}
//# sourceMappingURL=explain.js.map