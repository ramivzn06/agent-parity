import { parentPort, workerData } from "node:worker_threads";
import path from "node:path";
import fs from "node:fs";
import { traceFile } from "./dist/trace.js";
import { verifyProject, formatVerification } from "./dist/verify.js";
import { check } from "./dist/index.js";
import { loadConfig } from "./dist/config.js";
import { AGENT_IDS } from "./dist/types.js";
import { renderFixDiffs } from "./dist/fix.js";

const { root, file } = workerData;
try {
  const relative = path.relative(fs.realpathSync(root), fs.realpathSync(file));
  if (path.isAbsolute(relative) || relative.split(path.sep)[0] === "..")
    throw new Error("Open a file inside the workspace folder.");
  if (workerData.verify) {
    const report = verifyProject(root);
    parentPort.postMessage({ verification: formatVerification(report), passed: report.passed });
  } else {
    const config = loadConfig(root);
    const report = check(root, { ...config, conflicts: true });
    if (workerData.preview) {
      parentPort.postMessage({ diff: renderFixDiffs(report.findings) });
    } else {
      const trace = traceFile(
        root,
        path.relative(root, file).split(path.sep).join("/"),
        config.agents?.length ? config.agents : [...AGENT_IDS],
      );
      const issues = report.findings.map(({ id, file, line, message, severity, fix }) => ({
        id,
        file,
        line,
        message,
        severity,
        preview: Boolean(fix?.diff && fix.kind !== "manual"),
      }));
      parentPort.postMessage({ trace, issues });
    }
  }
} catch (err) {
  parentPort.postMessage({ error: err instanceof Error ? err.message : "Cannot inspect this project." });
}
