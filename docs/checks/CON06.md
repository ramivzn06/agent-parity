# CON06 · File edits

Date verified: local experimental heuristic. No vendor guarantees.

## Rationale

`--conflicts` flags a possible disagreement across instruction files. For example, AGENTS.md says “Always update src/api.ts.” and CLAUDE.md says “Do not modify src/api.ts.”

Compares identical project-relative paths after removing a leading ./ . Patterns are compared literally. A directory rule does not imply anything about a child file.

The check shares [CON01’s file and section limits](../checks/CON01.md). `--semantic` also recognizes a small offline vocabulary of English and French paraphrases. No language model or network is used.

## Fix

Review the required and forbidden changes to this file. Read both locations to confirm that their scope overlaps. If the exception is deliberate, put `<!-- agent-parity-disable-next-line CON06 -->` above either instruction. No automatic change is made.

[Rule reference](https://github.com/ramivzn06/agent-parity/blob/main/docs/checks/CON06.md)
