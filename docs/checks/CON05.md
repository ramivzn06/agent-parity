# CON05 · Git branches

Date verified: local experimental heuristic. No vendor guarantees.

## Rationale

`--conflicts` flags a possible disagreement across instruction files. For example, AGENTS.md says “Always push to main.” and CLAUDE.md says “Never push to main.”

Compares literal branch names under the same operation. Pushing and committing are distinct. Different branch names are reported only when one restriction is exclusive.

The check shares [CON01’s file and section limits](../checks/CON01.md). `--semantic` also recognizes a small offline vocabulary of English and French paraphrases. No language model or network is used.

## Fix

Check which branches allow the same Git operation. Read both locations to confirm that their scope overlaps. If the exception is deliberate, put `<!-- agent-parity-disable-next-line CON05 -->` above either instruction. No automatic change is made.

[Rule reference](https://github.com/ramivzn06/agent-parity/blob/main/docs/checks/CON05.md)
