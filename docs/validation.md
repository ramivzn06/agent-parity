# Validation

Repository: [github.com/ramivzn06/agent-parity](https://github.com/ramivzn06/agent-parity)

Date: 2026-12-24. Tool: agent-parity 1.0.0.

These 60 public repositories were cloned shallowly and scanned. They were not part of the earlier 20-repository check. Each finding was reviewed against the checkout by the author of the checker. This is a self-review, not an independent audit.

## Result

| Measure                                | Value                |
| -------------------------------------- | -------------------- |
| Repositories scanned                   | 60                   |
| Repositories with at least one finding | 44                   |
| Repositories with no finding           | 16                   |
| Findings                               | 112                  |
| Errors                                 | 16                   |
| Warnings                               | 92                   |
| Info                                   | 4                    |
| True positives                         | 112                  |
| False positives                        | 0                    |
| Precision                              | 112 / 112            |
| Median scan time                       | 132 ms               |
| Slowest scan                           | 879 ms (oven-sh/bun) |
| Scans at or over 1 second              | 0                    |

Precision is true positives divided by reported findings, after that self-review.

## Repositories

vercel/next.js, facebook/react, microsoft/vscode, openai/codex, google-gemini/gemini-cli, sst/opencode, langchain-ai/langchain, prisma/prisma, denoland/deno, oven-sh/bun, grafana/grafana, cloudflare/workers-sdk, withastro/astro, vitejs/vite, microsoft/TypeScript, astral-sh/uv, astral-sh/ruff, pydantic/pydantic, ollama/ollama, continuedev/continue, cline/cline, All-Hands-AI/OpenHands, block/goose, modelcontextprotocol/servers, anthropics/anthropic-sdk-typescript, zed-industries/zed, vercel/ai, langchain-ai/langgraph, crewAIInc/crewAI, BerriAI/litellm, vllm-project/vllm, huggingface/diffusers, getsentry/sentry, posthog/posthog, calcom/cal.com, twentyhq/twenty, immich-app/immich, nrwl/nx, vercel/turborepo, pnpm/pnpm, storybookjs/storybook, payloadcms/payload, directus/directus, home-assistant/core, pytorch/pytorch, django/django, rails/rails, nodejs/node, python/cpython, remix-run/remix, sveltejs/kit, colinhacks/zod, eslint/eslint, vitest-dev/vitest, anthropics/claude-code, modelcontextprotocol/python-sdk, addyosmani/agent-skills, paperclipai/paperclip, pingdotgg/t3code, charmbracelet/crush.

## No findings

astral-sh/uv, crewAIInc/crewAI, directus/directus, eslint/eslint, home-assistant/core, huggingface/diffusers, immich-app/immich, langchain-ai/langchain, nodejs/node, openai/codex, payloadcms/payload, python/cpython, rails/rails, sveltejs/kit, vercel/ai, vercel/turborepo.

Quiet cases that were checked by hand include SvelteKit (`CLAUDE.md` is a symlink to `AGENTS.md`), Diffusers (both instruction files link to `.ai/AGENTS.md`), and Home Assistant (`.agents/skills` and `.gemini/skills` point at `.claude/skills`). crewAI template instruction files are scaffolds, not project instructions.

## Findings by check

| Check | Count |
| ----- | ----- |
| INS01 | 1     |
| INS02 | 1     |
| INS03 | 1     |
| INS04 | 31    |
| INS05 | 13    |
| INS06 | 1     |
| INS07 | 10    |
| INS08 | 4     |
| INS09 | 1     |
| INS10 | 2     |
| SKL01 | 13    |
| SKL02 | 14    |
| SKL04 | 2     |
| SKL05 | 8     |
| MCP01 | 1     |
| LOC01 | 2     |
| RUL01 | 3     |
| RUL02 | 1     |
| COP01 | 1     |
| COP02 | 1     |
| CLR01 | 1     |

SKL03, RUL03, and WIN01 did not fire on this set. They have regression fixtures.

## Review notes

The first pass of this 60-repository scan used the v0.1 checker and produced 126 findings. Review found false positives and missed problems. The 1.0.0 checker was changed, the 60 repositories were scanned again, and every remaining finding was reviewed again.

False positives removed:

- Vendored trees under `.repos/` and nested git checkouts.
- Scaffold `AGENTS.md` files under `template`, `templates`, and `app-template`.
- `AGENTS.md` files that live inside a skill directory.
- A tool skill directory that resolves to the published `skills/` catalog.
- Skill findings that named a skill the other agent already loads under the same name. Content drift is still reported as SKL04.
- A `.codex/config.toml` that has no `mcp_servers` table, compared against `.mcp.json`.
- The word "intentionally" in ordinary prose, which had suppressed a real missing-`AGENTS.md` finding.

Missed problems added:

- Root `CLAUDE.md` and no `AGENTS.md`.
- Root `GEMINI.md` and no `AGENTS.md`.
- `.github/copilot-instructions.md` as the only root instruction file.
- Skills that only Copilot, Gemini CLI, OpenCode, or Cursor load.
- `.cursorrules`, plain `.md` files under a symlinked `.cursor/rules`, Copilot path instructions, and `.claude/rules`.
- A root `AGENTS.md` over the Codex budget, named as the root file.
