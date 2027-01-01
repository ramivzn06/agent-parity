# Test a wording change before editing AGENTS.md

Run `agent-parity optimize` at the project root. Preview mode needs no model. Its zero counts mean **unevaluated**. The command never edits the repository.

## What the experiment covers

Start with one or both of these lines in the root AGENTS.md.

```markdown
- Use pnpm.
- Use snake_case for variable names.
```

The parser recognizes standalone English rules for npm, pnpm, yarn or bun and naming rules for snake_case, camelCase or PascalCase. It also recognizes “Always use” and “Must use”. Repeated rules are reported. Conflicting choices and some conditional or negative wording exclude a topic. It does not interpret arbitrary prose, nested instructions or all Markdown constructs. Review the extracted scope before drawing conclusions.

Only a regular root file up to 256 KiB is accepted. Source lines select predefined templates. The model receives the selected tool or style, generated instructions and synthetic tasks. It receives no raw repository text, filenames or source paths. The selected convention is itself information about the project. Use a trusted local server and a non-sensitive model identifier. A proxy could forward requests elsewhere.

## Run the experiment

With a Chat Completions server listening on 127.0.0.1, run `agent-parity optimize --local Qwen=19361`. Replace Qwen and 19361 with your model ID and port. Requests use temperature zero, 48 output tokens and paired seeds starting at 42. A failed request aborts the experiment. No recommendation is made on partial data.

The three candidates are a normalized statement of the supported rules, an explicit formulation and a checklist. **Normalized is a generated baseline**, so the experiment does not compare the original file verbatim. Each supported topic contributes two selection tasks and two separate holdout tasks. Three candidates take 12 local calls per topic, up to 24 calls.

| Topic           | Selection tasks                    | Holdout tasks                      |
| --------------- | ---------------------------------- | ---------------------------------- |
| Package scripts | lint, build                        | typecheck, docs:check              |
| Variable names  | current user, active session count | invoice due date, cache miss ratio |

Scores count trimmed exact matches. The package tasks ask for full run syntax, so a valid shorthand may miss. No generated command runs. The highest selection score wins, with ties resolved in candidate order, baseline first. The winner is frozen before the holdout runs. It must beat the baseline on both splits. A different candidate cannot replace it after validation.

These small public task sets support a targeted experiment, not a general capability claim. Review a proposed change manually, preserve unrelated instructions and validate on additional project-specific tasks. Repeatedly tuning against the same holdout weakens the evidence.
