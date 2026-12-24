# Adoption

## why

```bash
agent-parity why CLAUDE.md --agent claude
```

The command prints whether the agent loads the path, the rule, the official doc URL, and the fix.

## Baseline and changed files

```bash
agent-parity --update-baseline
agent-parity --changed origin/main
```

`--update-baseline` writes `.agent-parity-baseline.json`. Later runs hide those findings. `--changed` keeps findings whose file is in `git diff --name-only <ref>` or in untracked files.

## Config

`agent-parity.config.json`, or the `agent-parity` key in `package.json`:

```json
{
  "agents": ["claude", "codex", "cursor"],
  "failOn": "error",
  "ignore": ["fixtures/**"],
  "severity": { "INS03": "error", "SKL09": "off" }
}
```

Suppress one code in a file with `agent-parity-disable INS02`. Suppress the next line with `agent-parity-disable-next-line SKL08`.

## API

```js
import { check, explain } from "agent-parity";

const report = check(".");
const answers = explain(".", "CLAUDE.md", ["claude"]);
```

JSON output includes `schemaVersion: 1`. The schema is `schema/report.schema.json`.
