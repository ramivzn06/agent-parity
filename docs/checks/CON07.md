# CON07 · Pre-commit checks

Date verified: local experimental heuristic. No vendor guarantees.

## Rationale

`--conflicts` flags a possible disagreement across instruction files. For example, AGENTS.md says “Always run tests before committing.” and CLAUDE.md says “Never run tests before committing.”

Compares the same named validation step, including tests, lint, typecheck and checks. An advisory recommendation to run tests after a commit is not a prohibition before it.

The check shares [CON01’s file and section limits](../checks/CON01.md). `--semantic` also recognizes a small offline vocabulary of English and French paraphrases. No language model or network is used.

## Fix

Check the validation steps expected before committing. Read both locations to confirm that their scope overlaps. If the exception is deliberate, put `<!-- agent-parity-disable-next-line CON07 -->` above either instruction. No automatic change is made.

[Rule reference](https://github.com/ramivzn06/agent-parity/blob/main/docs/checks/CON07.md)
