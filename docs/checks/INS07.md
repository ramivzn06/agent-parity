# INS07: AGENTS.md chain exceeds the Codex budget

Severity: warn

Codex concatenates AGENTS.md from the repository root to the working directory and stops at project_doc_max_bytes, 32 KiB by default.

Official doc: https://learn.chatgpt.com/docs/agent-configuration/agents-md

The default command is read-only. `--fix` applies a change only when the check marks the fix as safe. Otherwise the finding is manual.
