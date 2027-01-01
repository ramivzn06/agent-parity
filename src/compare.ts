import path from "node:path";
import { explainReport, type ExplainAgent, type ExplainFile } from "./explain.js";
import { isDir, realpathOrNull, relPosix } from "./fsutil.js";
import { ALL_AGENT_IDS, type AgentId } from "./types.js";

function difference(a: string[], b: string[]) {
  const left = new Set(a),
    right = new Set(b);
  return {
    shared: [...left].filter((name) => right.has(name)).sort(),
    leftOnly: [...left].filter((name) => !right.has(name)).sort(),
    rightOnly: [...right].filter((name) => !left.has(name)).sort(),
  };
}

function inside(root: string, abs: string) {
  const rel = path.relative(root, abs);
  return !path.isAbsolute(rel) && rel.split(path.sep)[0] !== "..";
}

export function compareAgents(root: string, dir: string, agents: AgentId[]) {
  if (agents.length !== 2 || agents[0] === agents[1] || agents.some((id) => !ALL_AGENT_IDS.includes(id))) {
    throw new Error("Choose two distinct agent IDs. Example: agent-parity compare claude codex");
  }
  const target = path.resolve(root, dir);
  const base = realpathOrNull(root),
    dest = realpathOrNull(target);
  if (!base || !dest || !isDir(target) || !inside(root, target) || !inside(base, dest)) {
    throw new Error("Choose an existing directory inside the repository: " + dir);
  }
  const report = explainReport(root, dir, agents);
  const [left, right] = report.agents;
  if (!left || !right) throw new Error("Could not resolve both agents.");
  // Use repository-relative targets for file aliases. Keep the original paths in each load trace.
  const canonical = (file: ExplainFile) => {
    const real = realpathOrNull(path.resolve(root, file.path));
    return real && inside(base, real) ? relPosix(base, real) : file.path;
  };
  const describe = (agent: ExplainAgent) => ({
    id: agent.id,
    label: agent.label,
    instructions: agent.instructions
      .filter((f) => f.role === "loaded" || f.role === "import")
      .map((f) => ({ ...f, target: canonical(f) })),
    unavailable: agent.instructions.filter((f) => f.role === "shadowed" || f.role === "ignored"),
    mcpSources: agent.mcp,
  });
  const a = describe(left),
    b = describe(right);
  const rules = (agent: ExplainAgent, reason: string) =>
    agent.rules.filter((f) => f.role === "loaded" && f.reason === reason).map(canonical);
  const names = (agent: ExplainAgent) => agent.mcp.flatMap((s) => s.servers);
  return {
    schemaVersion: 1 as const,
    dir: report.dir,
    left: a,
    right: b,
    instructions: difference(
      a.instructions.map((f) => f.target),
      b.instructions.map((f) => f.target),
    ),
    rules: difference(rules(left, "always on"), rules(right, "always on")),
    conditionalRules: difference(rules(left, "conditional"), rules(right, "conditional")),
    skills: difference(left.skills, right.skills),
    mcp: difference(names(left), names(right)),
  };
}

export type Comparison = ReturnType<typeof compareAgents>;

export function formatComparison(report: Comparison): string {
  const { left, right, dir } = report;
  const lines = [`agent-parity compare · ${left.label} vs ${right.label} · ${dir}`];
  const categories = [
    ["Instructions", report.instructions],
    ["Always-on rules", report.rules],
    ["Skills by name", report.skills],
    ["Project MCP servers by name", report.mcp],
    ["Conditional rules (activation depends on context)", report.conditionalRules],
  ] as const;
  const firstGap = categories.find(([, group]) => group.leftOnly.length || group.rightOnly.length);
  const missingSharedFile = [left, right].find(
    (side) =>
      side.id === "claude" &&
      side.unavailable.some((f) => f.path === "AGENTS.md" && f.role === "shadowed") &&
      (side === left ? report.instructions.rightOnly : report.instructions.leftOnly).includes("AGENTS.md"),
  );
  if (missingSharedFile) {
    const source = missingSharedFile.instructions.find((f) => f.path === "CLAUDE.md" || f.path === ".claude/CLAUDE.md");
    lines.push("Claude Code skips AGENTS.md" + (source ? " because " + source.path + " is present." : "."));
    if (source)
      lines.push(
        "To share the rules, review " +
          source.path +
          " and import " +
          (source.path.startsWith(".claude/") ? "@../AGENTS.md" : "@AGENTS.md") +
          ".",
      );
  } else if (firstGap) {
    const [label, group] = firstGap;
    const [owner, only] = group.leftOnly.length
      ? ([left, group.leftOnly] as const)
      : ([right, group.rightOnly] as const);
    lines.push(label + " · only " + owner.label + ": " + only[0]);
  } else {
    if (categories.every(([, group]) => group.shared.length === 0))
      lines.push(
        "Neither agent has project context listed here. Preview a shared setup: agent-parity init (no files written)",
      );
    else lines.push("No differences in the listed file and name sets.");
  }
  for (const [label, group] of categories) {
    if (!group.shared.length && !group.leftOnly.length && !group.rightOnly.length) continue;
    lines.push("", label);
    if (group.shared.length) lines.push("  Shared: " + group.shared.join(", "));
    if (group.leftOnly.length) lines.push("  " + left.label + " only: " + group.leftOnly.join(", "));
    if (group.rightOnly.length) lines.push("  " + right.label + " only: " + group.rightOnly.join(", "));
  }
  const notes: string[] = [];
  for (const [side, other] of [
    [left, right],
    [right, left],
  ] as const) {
    for (const f of side.instructions) {
      if (f.target !== f.path) notes.push(`  ${side.label}: ${f.path} → ${f.target}`);
      if (f.reason) notes.push(`  ${side.label}: ${f.path} · ${f.reason}`);
    }
    for (const f of side.unavailable) {
      if (side === missingSharedFile && f.path === "AGENTS.md") continue;
      if (other.instructions.some((item) => item.path === f.path || item.target === f.path))
        notes.push(`  ${side.label} skips ${f.path}: ${f.reason ?? f.role}`);
    }
  }
  if (notes.length) lines.push("", "Instruction sources", ...notes);
  if (left.id === "copilot" || right.id === "copilot")
    lines.push("", "Copilot includes project-wide sources. Use explain for its CLI-specific MCP view.");

  const directory = /^[A-Za-z0-9_./-]+$/.test(dir) && !dir.startsWith("-") ? dir : "<directory>";
  lines.push("", `Inspect load order and sources: agent-parity explain ${directory} --agents ${left.id},${right.id}`);
  return lines.join("\n") + "\n";
}
