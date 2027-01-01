export { compareAgents, formatComparison } from "./compare.js";
export { analyze, formatBadge, formatJson, formatSarif, formatText, scoreOf, shouldFail } from "./report.js";
export { explainDir, explainReport } from "./explain.js";
export { explainPath } from "./why.js";
export { formatGithub, formatJunit, formatMarkdown } from "./reporters.js";
export { formatRules, helpUri, readRuleDoc } from "./rules.js";
export { planInit } from "./init.js";
export { scanRepo } from "./scan.js";
import { analyze } from "./report.js";
import { explainPath } from "./why.js";
/** Read-only repository check. Same result as the default CLI command. */
export function check(root, options = {}) {
    return analyze(root, options).report;
}
/** Explain whether each selected agent loads one path, and why. */
export function explain(root, filePath, agents) {
    return explainPath(root, filePath, agents);
}
export { traceFile, formatTrace } from "./trace.js";
export { contextReport, formatContext } from "./context.js";
export { compareRevisions, formatRegressions } from "./regressions.js";
export { formatHtml } from "./html.js";
export { verifyProject, formatVerification } from "./verify.js";
export { evaluate, tasks } from "./bench.js";
export { runArena, arenaSuite } from "./arena.js";
export { parseStandard, violations } from "./standard.js";
export { optimize } from "./optimize.js";
export { ranking, corpus } from "./lab.js";
//# sourceMappingURL=index.js.map