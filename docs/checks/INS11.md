# INS11: Instruction file cites a missing path or script

Severity: warn

## Rationale

An instruction file can name a relative path or an `npm run`, `pnpm run`, or `yarn run` script that is no longer in the repository. Agents then follow a stale pointer.

The check reads backticked references. It skips globs, URLs, placeholders, and fenced blocks that are clearly examples.

## Fix

Update the instruction file, or restore the missing path or package script.

## Official doc

https://code.claude.com/docs/en/memory
