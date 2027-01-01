# CON03 · Test commands

Date verified: local experimental heuristic. No vendor guarantees.

## Rationale

`--conflicts` flags a possible disagreement across instruction files. For example, AGENTS.md says “Always run pnpm test.” and CLAUDE.md says “Never run pnpm test.”

Matches selected test commands including npm test, pnpm test, yarn test, bun test, pytest, vitest, jest, cargo test and go test ./... . Two different commands are ambiguous unless one explicitly says only.

The check shares [CON01’s file and section limits](../checks/CON01.md). `--semantic` also recognizes a small offline vocabulary of English and French paraphrases. No language model or network is used.

## Fix

Check which test command is required for this task. Read both locations to confirm that their scope overlaps. If the exception is deliberate, put `<!-- agent-parity-disable-next-line CON03 -->` above either instruction. No automatic change is made.

[Rule reference](https://github.com/ramivzn06/agent-parity/blob/main/docs/checks/CON03.md)
