import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { checkWriteTarget, isFile, readText } from "./fsutil.js";
import type { Finding, Severity } from "./types.js";

export const BASELINE_FILE = ".agent-parity-baseline.json";

export interface BaselineFile {
  schemaVersion: 1;
  findings: { id: string; file: string; message: string }[];
}

export function fingerprint(finding: Pick<Finding, "id" | "file" | "message">): string {
  // Each CON rule includes both locations for readers. Neither line nor the side selected
  // by --changed identifies the disagreement. The message names both files.
  if (/^CON\d{2}$/.test(finding.id))
    return finding.id + "\0" + finding.message.replace(/:\d+(?= (?:requires |forbids ))/g, "");
  return `${finding.id}\0${finding.file}\0${finding.message}`;
}

export function loadBaseline(root: string): Set<string> {
  const abs = path.join(root, BASELINE_FILE);
  if (!isFile(abs)) return new Set();
  try {
    const parsed = JSON.parse(readText(abs) ?? "{}") as BaselineFile;
    if (!Array.isArray(parsed.findings)) return new Set();
    return new Set(parsed.findings.map((item) => fingerprint(item)));
  } catch {
    throw new Error(`Could not parse ${BASELINE_FILE}`);
  }
}

export function writeBaseline(root: string, findings: Finding[]): void {
  checkWriteTarget(root, BASELINE_FILE);
  const body: BaselineFile = {
    schemaVersion: 1,
    findings: findings.map((finding) => ({ id: finding.id, file: finding.file, message: finding.message })),
  };
  fs.writeFileSync(path.join(root, BASELINE_FILE), `${JSON.stringify(body, null, 2)}\n`);
}

export function applyBaseline(findings: Finding[], baseline: Set<string>): { kept: Finding[]; hidden: number } {
  if (baseline.size === 0) return { kept: findings, hidden: 0 };
  const kept = findings.filter((finding) => !baseline.has(fingerprint(finding)));
  return { kept, hidden: findings.length - kept.length };
}

const DISABLE_FILE = /agent-parity-disable(?:-file)?\s+([A-Z]{3}\d{2}(?:\s*,\s*[A-Z]{3}\d{2})*)/g;
const DISABLE_NEXT = /agent-parity-disable-next-line\s+([A-Z]{3}\d{2}(?:\s*,\s*[A-Z]{3}\d{2})*)/;

function codes(list: string): string[] {
  return list.split(",").map((item) => item.trim());
}

export function suppressed(root: string, finding: Finding): boolean {
  const abs = path.join(root, finding.file);
  const text = readText(abs);
  if (!text) return false;
  const lines = text.split(/\r?\n/);
  return fileSuppressed(lines, finding.id) || lineSuppressed(lines, finding.id, finding.line);
}

export function fileSuppressed(lines: string[], id: string): boolean {
  for (const line of lines) {
    DISABLE_FILE.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = DISABLE_FILE.exec(line))) {
      if (codes(match[1] ?? "").includes(id) && !line.includes("disable-next-line")) return true;
    }
  }
  return false;
}

export function lineSuppressed(lines: string[], id: string, lineNumber?: number): boolean {
  if (lineNumber && lineNumber > 1) {
    const prev = lines[lineNumber - 2] ?? "";
    const match = DISABLE_NEXT.exec(prev);
    if (match && codes(match[1] ?? "").includes(id)) return true;
  }
  return false;
}

export function applySeverity(findings: Finding[], overrides: Record<string, Severity | "off">): Finding[] {
  const out: Finding[] = [];
  for (const finding of findings) {
    const next = overrides[finding.id];
    if (next === "off") continue;
    out.push(next ? { ...finding, severity: next } : finding);
  }
  return out;
}

export function changedFiles(root: string, ref: string): Set<string> | null {
  try {
    const text = execFileSync("git", ["-C", root, "diff", "--name-only", "-z", "--relative", ref, "--", "."], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    const untracked = execFileSync("git", ["-C", root, "ls-files", "--others", "--exclude-standard", "-z", "--", "."], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    return new Set((text + untracked).split("\0").filter(Boolean));
  } catch {
    return null;
  }
}

export function filterChanged(findings: Finding[], changed: Set<string>): Finding[] {
  return findings.filter((finding) => {
    if (changed.has(finding.file)) return true;
    for (const file of changed) {
      if (finding.file.startsWith(`${file}/`) || file.startsWith(`${finding.file}/`)) return true;
    }
    return false;
  });
}
