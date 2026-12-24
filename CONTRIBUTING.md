# Contributing

Repository: [github.com/ramivzn06/agent-parity](https://github.com/ramivzn06/agent-parity)

## Setup

```bash
npm install
npm test
npm run lint
npm run format:check
npm run build
npm run test:coverage
```

Node.js 20 or newer is required. The CLI has no runtime dependencies.

## Versioning

Releases follow [Semantic Versioning](https://semver.org/). A change to a check id, a default exit code, or the JSON shape is a major version. A new check or a new agent is a minor version. A false-positive fix that does not change the check ids is a patch, unless the release notes say otherwise.

## What belongs

agent-parity diagnoses visibility. It does not rewrite instruction files with a model, check instructions against source code, or generate agent config.

A new check needs:

- a stable id
- a page under `docs/checks/`
- a fixture modelled on a real repository layout
- a test that the intentional, symlinked, or imported case stays quiet

## Loading rules

Agent file discovery changes. Before changing `src/profiles.ts`, read the official doc linked next to that agent and update the comment if the rule changed. Prefer a missed edge case over a false positive: symlinks, `@AGENTS.md` imports, and explicit citations are valid ways to share files.

## Pull requests

- Keep the default command read-only.
- `--fix` may create symlinks or add an `@AGENTS.md` import. It must not rewrite instruction prose. A second run must be a no-op.
- `init` and `sync` stay dry-run unless `--write` is passed. MCP sync copies command, args, and URL only.
- Run `npm test`, `npm run lint`, `npm run format:check`, and `npm run build` before opening the pull request.
- A new agent needs a page under `docs/agents/` and a link to the official vendor docs.
