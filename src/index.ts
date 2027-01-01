export { compareAgents, formatComparison, type Comparison } from "./compare.js";
export { analyze, formatBadge, formatJson, formatSarif, formatText, scoreOf, shouldFail } from "./report.js";
export { explainDir, explainReport } from "./explain.js";
export { explainPath } from "./why.js";
export { formatGithub, formatJunit, formatMarkdown } from "./reporters.js";
export { formatRules, helpUri, readRuleDoc } from "./rules.js";
export { planInit } from "./init.js";
export { scanRepo } from "./scan.js";
export type { AgentId, Finding, Report, Severity } from "./types.js";
export type { WhyAnswer } from "./why.js";
export type { AnalyzeOptions } from "./report.js";

import { analyze, type AnalyzeOptions } from "./report.js";
import { explainPath } from "./why.js";
import type { AgentId, Report } from "./types.js";
import type { WhyAnswer } from "./why.js";

/** Read-only repository check. Same result as the default CLI command. */
export function check(root: string, options: AnalyzeOptions = {}): Report {
  return analyze(root, options).report;
}

/** Explain whether each selected agent loads one path, and why. */
export function explain(root: string, filePath: string, agents?: AgentId[]): WhyAnswer[] {
  return explainPath(root, filePath, agents);
}
export { traceFile, formatTrace, type TraceReport } from "./trace.js";
export { contextReport, formatContext, type ContextReport } from "./context.js";
export { compareRevisions, formatRegressions, type RegressionReport } from "./regressions.js";
export { formatHtml } from "./html.js";
export { verifyProject, formatVerification } from "./verify.js";
export { evaluate, tasks } from "./bench.js";
export { runArena, arenaSuite, type ArenaRow } from "./arena.js";
export { parseStandard, violations, type Standard } from "./standard.js";
export { optimize } from "./optimize.js";
export { ranking, corpus } from "./lab.js";
