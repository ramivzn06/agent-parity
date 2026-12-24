# INS07: AGENTS.md chain exceeds the Codex budget

Severity: warn

## Rationale

Codex concatenates AGENTS.md from the repository root to the working directory and stops at project_doc_max_bytes, 32 KiB by default. Bytes past that limit are not loaded.

## Fix

Shorten the chain, split guidance into nested files that stay under the budget, or raise project_doc_max_bytes in Codex config. --fix does not edit instruction text.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://learn.chatgpt.com/docs/agent-configuration/agents-md
