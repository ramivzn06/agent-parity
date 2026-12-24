# INS06: Broken import or symlink

Severity: error

Claude Code and Gemini CLI expand @path imports. A missing target means those agents never receive the imported instructions.

Official doc: https://code.claude.com/docs/en/memory

The default command is read-only. `--fix` applies a change only when the check marks the fix as safe. Otherwise the finding is manual.
