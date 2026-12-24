import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CHECK_DOCS } from "./docs.js";
export const RULES_BASE = "https://github.com/ramivzn06/agent-parity/blob/main/docs/rules";
export function helpUri(id) {
    return `${RULES_BASE}/${id}.md`;
}
function rulesDir() {
    const here = path.dirname(fileURLToPath(import.meta.url));
    const candidates = [path.resolve(here, "../docs/rules"), path.resolve(here, "../../docs/rules")];
    for (const dir of candidates) {
        if (fs.existsSync(dir))
            return dir;
    }
    return candidates[0] ?? path.resolve(here, "../docs/rules");
}
export function listRuleIds() {
    return Object.keys(CHECK_DOCS).sort();
}
export function readRuleDoc(id) {
    const file = path.join(rulesDir(), `${id}.md`);
    try {
        return fs.readFileSync(file, "utf8");
    }
    catch {
        const meta = CHECK_DOCS[id];
        if (!meta)
            return null;
        return `# ${id}\n\n${meta.detail}\n\nOfficial doc: ${meta.docs}\n`;
    }
}
export function formatRules(id) {
    if (id) {
        const text = readRuleDoc(id);
        if (!text)
            throw new Error(`Unknown rule ${id}. Use: ${listRuleIds().join(", ")}`);
        return text.endsWith("\n") ? text : `${text}\n`;
    }
    const lines = ["agent-parity rules", ""];
    for (const code of listRuleIds()) {
        lines.push(`${code}  ${CHECK_DOCS[code]?.detail ?? ""}`);
    }
    lines.push("");
    lines.push("Print one rule with: agent-parity rules INS01");
    return `${lines.join("\n")}\n`;
}
//# sourceMappingURL=rules.js.map