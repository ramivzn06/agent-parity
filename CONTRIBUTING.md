# Contributing to agent-parity

Start with a minimal reproduction or a [synthetic Arena case](.github/ISSUE_TEMPLATE/arena_case.md). Report vulnerabilities [privately](SECURITY.md). Public issues, pull requests and CI logs must exclude secrets, private paths, raw sessions and customer code. Replace real data with invented examples.

## Run the checkout

Use Node.js 20 or newer. From the repository root, install the locked development dependencies and build the CLI before testing.

```bash
npm ci
npm run build
node dist/cli.js --demo
npm test -- test/arena.test.ts
```

The example runs without a model or API key. For a CLI bug, include the command, working directory, OS, Node and CLI versions, expected result, actual result and exit code. For a UI bug, include the browser, viewport and shortest sequence of clicks or keys. Redact screenshots.

## Add a regression case

- **Discovery** — use `tempRepo` and `write` from [test/helpers.ts](test/helpers.ts). Reproduce the gap, then add a control where the agent correctly loads the file. Check symlinks, imports and scope where relevant. A prose mention of AGENTS.md and an actual import can produce different results.
- **New check or agent** — cite the vendor's official loading rule, client version and verification date. Update [profiles](src/profiles.ts) and `docs/agents/` for an agent. For a check, choose a stable ID, add the rationale and fix in `docs/checks/`, and record the evidence in `docs/rules/`. Run `npm test -- test/docs.test.ts`.
- **[Arena](docs/arena.md)** — provide a synthetic starting file, instruction, permitted edits, visible examples and independently scored edge cases. Show one accepted and one rejected submission. Use a new suite ID if the tasks or scoring change. Keep published results reproducible. State the origin and license of contributed data.

Keep tests deterministic and offline. Never run an unreviewed adapter from a pull request. Adapters execute with your account's permissions.

## Before opening a pull request

```bash
npm run lint
npm run format:check
npm run build
node scripts/test-action.mjs
node scripts/test-package.mjs
npm test
npm run test:coverage
```

Include regenerated `dist/` files with source changes. [CI](.github/workflows/ci.yml) checks a clean rebuild on Linux with Node 20, 22 and 24, coverage on Node 22 and selected Windows tests on Node 20. For browser changes, verify the main path and an error or empty state at desktop and mobile widths.

Keep the default scan read-only and free of runtime dependencies. Keep repairs idempotent and preserve instruction prose. `init` and `sync` preview changes until `--write`. [MCP sync](docs/init.md) copies only commands, arguments and URLs.

## Versioning

Follow [Semantic Versioning](https://semver.org/). Changes to check IDs, default exit codes or JSON shape require a major version. New checks and agents are minor changes. False-positive fixes that preserve IDs are patches unless release notes specify otherwise.
