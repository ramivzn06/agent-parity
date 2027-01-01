import path from "node:path";
import { extendedDocs, extendedInstructionFiles, isExtendedAgent } from "./extended.js";
import { lexists, relPosix } from "./fsutil.js";
import {
  agentsImport,
  claudeBlocksAgents,
  claudeFile,
  importsAgents,
  loadDir,
  loadedInstructionFiles,
  sameTarget,
} from "./instructions.js";
import { PROFILES, skillVisibleTo } from "./profiles.js";
import { scanRepo } from "./scan.js";
import type { AgentId, SkillRootKind } from "./types.js";
import { AGENT_IDS } from "./types.js";

export interface WhyAnswer {
  path: string;
  agent: AgentId;
  loaded: boolean;
  rule: string;
  docs: string;
  fix: string;
}

function ancestorClaude(root: string, dir: string): boolean {
  let current = dir;
  while (true) {
    if (claudeBlocksAgents(loadDir(root, current))) return true;
    if (current === ".") return false;
    const parent = path.posix.dirname(current);
    current = parent === "." ? "." : parent;
  }
}

function skillRootFor(rel: string): { kind: SkillRootKind; root: string } | null {
  const posix = rel.replace(/\\/g, "/");
  const markers: { suffix: string; kind: SkillRootKind }[] = [
    { suffix: ".claude/skills", kind: "claude" },
    { suffix: ".agents/skills", kind: "agents" },
    { suffix: ".cursor/skills", kind: "cursor" },
    { suffix: ".codex/skills", kind: "codex" },
    { suffix: ".github/skills", kind: "github" },
    { suffix: ".gemini/skills", kind: "gemini" },
    { suffix: ".opencode/skills", kind: "opencode" },
    { suffix: ".windsurf/skills", kind: "windsurf" },
    { suffix: ".devin/skills", kind: "devin" },
    { suffix: ".cline/skills", kind: "cline" },
    { suffix: ".clinerules/skills", kind: "cline-legacy" },
    { suffix: ".kiro/skills", kind: "kiro" },
  ];
  for (const marker of markers) {
    if (posix === marker.suffix || posix.startsWith(`${marker.suffix}/`) || posix.includes(`/${marker.suffix}/`)) {
      return { kind: marker.kind, root: marker.suffix };
    }
  }
  return null;
}

function answer(pathRel: string, agent: AgentId, loaded: boolean, rule: string, docs: string, fix: string): WhyAnswer {
  return { path: pathRel, agent, loaded, rule, docs, fix };
}

export function explainPath(root: string, userPath: string, agents: AgentId[] = [...AGENT_IDS]): WhyAnswer[] {
  const abs = path.resolve(root, userPath);
  const rel = relPosix(root, abs);
  const scan = scanRepo(root);
  const parent = path.posix.dirname(rel);
  const dir =
    path.posix.basename(parent) === ".claude" && /^(CLAUDE|AGENTS)\.md$/.test(path.posix.basename(rel))
      ? path.posix.dirname(parent)
      : parent;
  const info = loadDir(root, dir);
  const base = path.posix.basename(rel);
  const out: WhyAnswer[] = [];

  for (const agent of agents) {
    const docs = PROFILES[agent].docs[0] ?? "";
    if (isExtendedAgent(agent)) {
      const files = extendedInstructionFiles(root, agent);
      const loaded = files.includes(rel) || files.some((file) => rel === file || rel.startsWith(`${file}/`));
      out.push(
        answer(
          rel,
          agent,
          loaded,
          loaded
            ? `${PROFILES[agent].label} loads ${rel} from its documented project instruction paths.`
            : `${PROFILES[agent].label} does not load ${rel}. Loaded instruction paths: ${files.join(", ") || "(none)"}.`,
          extendedDocs(agent),
          loaded
            ? "No change needed for this agent."
            : `Put shared instructions in a file ${PROFILES[agent].label} loads.`,
        ),
      );
      continue;
    }

    const skill = skillRootFor(rel);
    if (skill && (base === "SKILL.md" || rel.includes("/skills/"))) {
      const visible = skillVisibleTo(agent, skill.kind);
      out.push(
        answer(
          rel,
          agent,
          visible,
          visible
            ? `${PROFILES[agent].label} scans ${skill.root}.`
            : `${PROFILES[agent].label} does not scan ${skill.root}.`,
          agent === "claude" ? "https://code.claude.com/docs/en/skills" : docs,
          visible ? "No change needed for this agent." : "Copy or symlink the skill into a directory this agent scans.",
        ),
      );
      continue;
    }

    const loadedFiles = loadedInstructionFiles(agent, info, {
      claudeAncestor: ancestorClaude(root, dir),
      geminiNames: scan.geminiContextFiles ?? ["GEMINI.md"],
      codexFallbacks: scan.codexFallbackFilenames,
    });
    if (loadedFiles.includes(rel)) {
      out.push(
        answer(
          rel,
          agent,
          true,
          `${PROFILES[agent].label} loads ${rel} for this directory.`,
          docs,
          "No change needed for this agent.",
        ),
      );
      continue;
    }

    if (agent === "claude" && (base === "AGENTS.md" || rel === ".claude/AGENTS.md")) {
      const claude = claudeFile(info);
      if (
        claude?.exists &&
        loadedFiles.includes(claude.rel) &&
        info.agents.rel === rel &&
        info.agents.exists &&
        (sameTarget(claude, info.agents) || importsAgents(root, claude))
      ) {
        out.push(
          answer(
            rel,
            agent,
            true,
            `Claude Code receives AGENTS.md through a symlink or an import in ${claude.rel}.`,
            "https://code.claude.com/docs/en/memory",
            "No change needed for this agent.",
          ),
        );
        continue;
      }
      if (claudeBlocksAgents(info) || ancestorClaude(root, dir)) {
        out.push(
          answer(
            rel,
            agent,
            false,
            "Claude Code reads AGENTS.md only when no CLAUDE.md, .claude/CLAUDE.md, or CLAUDE.local.md exists in this directory or above it.",
            "https://code.claude.com/docs/en/memory",
            claude
              ? `Review ${claude.rel} and add ${agentsImport(claude.rel)} to share instructions.`
              : "Add @AGENTS.md to CLAUDE.md, or make CLAUDE.md a symlink to AGENTS.md.",
          ),
        );
        continue;
      }
    }

    if (agent === "codex" && base === "CLAUDE.md") {
      out.push(
        answer(
          rel,
          agent,
          false,
          loadedFiles.length
            ? `Codex already selected ${loadedFiles[0]} in this directory. Fallbacks do not override it.`
            : "Codex needs a non-empty CLAUDE.md listed in project_doc_fallback_filenames.",
          "https://learn.chatgpt.com/docs/agent-configuration/agents-md",
          loadedFiles.length
            ? `Put shared guidance in ${loadedFiles[0]}.`
            : "Add AGENTS.md, or configure a non-empty CLAUDE.md as a fallback.",
        ),
      );
      continue;
    }

    if (agent === "cursor" && base === "CLAUDE.md") {
      out.push(
        answer(
          rel,
          agent,
          false,
          "Cursor loads AGENTS.md and .cursor/rules/*.mdc. It does not load CLAUDE.md.",
          "https://cursor.com/docs/rules",
          "Add AGENTS.md with the shared instructions.",
        ),
      );
      continue;
    }

    if (
      agent === "gemini" &&
      base === "AGENTS.md" &&
      !(scan.geminiContextFiles ?? ["GEMINI.md"]).includes("AGENTS.md")
    ) {
      out.push(
        answer(
          rel,
          agent,
          false,
          "Gemini CLI reads GEMINI.md unless context.fileName lists AGENTS.md.",
          "https://geminicli.com/docs/cli/gemini-md/",
          "Add GEMINI.md, or set context.fileName to include AGENTS.md.",
        ),
      );
      continue;
    }

    if (agent === "cursor" && rel.includes(".cursor/rules/") && rel.endsWith(".md") && !rel.endsWith(".mdc")) {
      out.push(
        answer(
          rel,
          agent,
          false,
          "The Cursor Agents Window ignores a plain .md file in .cursor/rules.",
          "https://cursor.com/docs/rules",
          "Rename the file to .mdc, or move the shared text into AGENTS.md.",
        ),
      );
      continue;
    }

    const exists = lexists(abs);
    out.push(
      answer(
        rel,
        agent,
        false,
        exists
          ? `${PROFILES[agent].label} does not load ${rel} under its default repository rules.`
          : `${rel} is not present, so ${PROFILES[agent].label} cannot load it.`,
        docs,
        exists
          ? "Move the content into a file this agent loads, or link that file to this one."
          : "Create the file this agent loads.",
      ),
    );
  }
  return out;
}

export function formatWhy(answers: WhyAnswer[]): string {
  const lines: string[] = [];
  const first = answers[0];
  lines.push(`agent-parity why · ${first?.path ?? ""}`);
  lines.push("");
  for (const item of answers) {
    lines.push(`${item.loaded ? "loaded" : "not loaded"}  ${item.agent}`);
    lines.push(`  rule: ${item.rule}`);
    lines.push(`  docs: ${item.docs}`);
    lines.push(`  fix: ${item.fix}`);
    lines.push("");
  }
  return `${lines.join("\n")}`;
}
