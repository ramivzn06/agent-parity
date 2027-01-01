export const fixture = {
  "before": {
    "project": "checkout-api",
    "score": 80,
    "findings": [
      {
        "id": "INS02",
        "file": "CLAUDE.md",
        "message": "CLAUDE.md points at AGENTS.md in prose. Claude Code does not load AGENTS.md from a plain reference; use @AGENTS.md or a symlink.",
        "severity": "error",
        "agents": [
          "Claude Code"
        ],
        "detail": "A sentence that mentions AGENTS.md is not an import. Claude Code expands @AGENTS.md, and a symlink makes both names the same file.",
        "preview": true
      }
    ],
    "agents": [
      {
        "name": "Claude Code",
        "instructions": "✓ CLAUDE.md",
        "skills": "–",
        "mcp": "–"
      },
      {
        "name": "Codex",
        "instructions": "✓ AGENTS.md",
        "skills": "–",
        "mcp": "–"
      },
      {
        "name": "Cursor",
        "instructions": "✓ AGENTS.md",
        "skills": "–",
        "mcp": "–"
      },
      {
        "name": "GitHub Copilot",
        "instructions": "✓ AGENTS.md",
        "skills": "–",
        "mcp": "–"
      },
      {
        "name": "Gemini CLI",
        "instructions": "✗ none",
        "skills": "–",
        "mcp": "–"
      },
      {
        "name": "OpenCode",
        "instructions": "✓ AGENTS.md",
        "skills": "–",
        "mcp": "–"
      },
      {
        "name": "Windsurf",
        "instructions": "✓ AGENTS.md, CLAUDE.md",
        "skills": "–",
        "mcp": "–"
      }
    ]
  },
  "after": {
    "project": "checkout-api",
    "score": 100,
    "findings": [],
    "agents": [
      {
        "name": "Claude Code",
        "instructions": "✓ (import)",
        "skills": "–",
        "mcp": "–"
      },
      {
        "name": "Codex",
        "instructions": "✓ AGENTS.md",
        "skills": "–",
        "mcp": "–"
      },
      {
        "name": "Cursor",
        "instructions": "✓ AGENTS.md",
        "skills": "–",
        "mcp": "–"
      },
      {
        "name": "GitHub Copilot",
        "instructions": "✓ AGENTS.md",
        "skills": "–",
        "mcp": "–"
      },
      {
        "name": "Gemini CLI",
        "instructions": "✗ none",
        "skills": "–",
        "mcp": "–"
      },
      {
        "name": "OpenCode",
        "instructions": "✓ AGENTS.md",
        "skills": "–",
        "mcp": "–"
      },
      {
        "name": "Windsurf",
        "instructions": "✓ AGENTS.md, CLAUDE.md",
        "skills": "–",
        "mcp": "–"
      }
    ]
  },
  "preview": {
    "mode": "preview",
    "issues": [
      "Preview only. No model was run. Use --local NAME=PORT to evaluate the variants."
    ],
    "variants": [
      {
        "name": "Normalized",
        "text": "Use pnpm.\nUse snake_case for variable names.",
        "train": 0,
        "validation": 0
      },
      {
        "name": "Explicit",
        "text": "The only package manager for this project is pnpm. Use pnpm run <script> for package scripts.\nEvery variable name must follow snake_case. Keep all words in their original order.",
        "train": 0,
        "validation": 0
      },
      {
        "name": "Checklist",
        "text": "- Before answering, check the package manager (pnpm) and the command shape (pnpm run SCRIPT).\n- Before responding, check that each word appears in the variable name and that its case matches snake_case.",
        "train": 0,
        "validation": 0
      }
    ],
    "recommendation": null,
    "totalTrain": 0,
    "totalValidation": 0
  },
  "labels": {
    "claude": "Claude Code",
    "codex": "Codex",
    "cursor": "Cursor",
    "copilot": "GitHub Copilot",
    "gemini": "Gemini CLI",
    "opencode": "OpenCode",
    "cline": "Cline",
    "roo": "Roo Code",
    "kiro": "Kiro",
    "zed": "Zed",
    "junie": "Junie",
    "amp": "Amp",
    "jules": "Jules",
    "windsurf": "Windsurf"
  },
  "version": "4.0.0-rc.4"
};
