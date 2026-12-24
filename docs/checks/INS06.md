# INS06: Broken import or symlink

Severity: error

## Rationale

Claude Code and Gemini CLI expand @path imports. A missing target, a symlink whose target is gone, or an instruction file that cannot be read means those agents never receive the instructions.

## Fix

Restore the target file, or remove the broken import or symlink. --fix does not invent the missing file.

The default command is read-only. `--fix --dry-run` prints a safe change when one exists.

## Official doc

https://code.claude.com/docs/en/memory
