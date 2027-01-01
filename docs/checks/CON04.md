# CON04 · Formatters

Date verified: local experimental heuristic. No vendor guarantees.

## Rationale

`--conflicts` flags a possible disagreement across instruction files. For example, AGENTS.md says “Only use Prettier for formatting.” and CLAUDE.md says “Use Biome for formatting.”

Matches Prettier, Biome, Black, Ruff, gofmt and rustfmt. Distinct formatters are compatible unless one is exclusive. Check language boundaries.

The check shares [CON01’s file and section limits](../checks/CON01.md). `--semantic` also recognizes a small offline vocabulary of English and French paraphrases. No language model or network is used.

## Fix

Review the formatter requirements for this project. Read both locations to confirm that their scope overlaps. If the exception is deliberate, put `<!-- agent-parity-disable-next-line CON04 -->` above either instruction. No automatic change is made.

[Rule reference](https://github.com/ramivzn06/agent-parity/blob/main/docs/checks/CON04.md)
