# CON01 · Opposite package manager instructions

Date verified: experimental local heuristic. No vendor guarantees are implied.

## Rationale

The optional `--conflicts` check reports pairs of exact English instructions requiring and forbidding the same package manager across files, or requiring mutually exclusive tools. It covers npm, pnpm, yarn and bun. A clean result cannot establish that all instructions agree.

## Fix

Review both locations before changing anything. Use `<!-- agent-parity-disable-next-line CON01 -->` above either instruction to preserve an intentional exception.

[Scope, examples and limitations](https://github.com/ramivzn06/agent-parity/blob/main/docs/checks/CON01.md)
