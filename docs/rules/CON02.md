# CON02 · Runtime versions

Date verified: local experimental heuristic. No vendor guarantees.

## Rationale

`--conflicts` flags a possible disagreement across instruction files. For example, AGENTS.md says “Always use Node.js 22.” and CLAUDE.md says “Only use Node 18.”

Numeric versions are compared by component. Python 3 and Python 3.12 overlap. Ranges, minimum versions, and semver operators are skipped.

The check shares [CON01’s file and section limits](../checks/CON01.md). `--semantic` also recognizes a small offline vocabulary of English and French paraphrases. No language model or network is used.

## Fix

Incompatible Node.js or Python version requirements. Check the target runtime. Read both locations to confirm that their scope overlaps. If the exception is deliberate, put `<!-- agent-parity-disable-next-line CON02 -->` above either instruction. No automatic change is made.

[Rule reference](https://github.com/ramivzn06/agent-parity/blob/main/docs/checks/CON02.md)
