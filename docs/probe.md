# Inspect the request assembled by Codex

Run `agent-parity probe codex` or `agent-parity probe codex --json` with a trusted Codex executable on PATH. The CLI must support ephemeral sessions and a custom Responses provider. No sign-in or API key is needed. The probe uses a temporary project and ignores your repository.

The fixture puts a unique random marker in each of four files and runs a single read-only turn from `src/`. A local HTTP server bound to 127.0.0.1 looks for the markers in the first matching Responses request. It returns an intentional HTTP 400 before inference. A matching request is the measurement. The client's expected rejection is not scored as a failed test.

| File                   | Expected in request | Reason                         |
| ---------------------- | ------------------- | ------------------------------ |
| AGENTS.md              | yes                 | Root guidance                  |
| src/AGENTS.override.md | yes                 | Nearest override               |
| src/AGENTS.md          | no                  | Shadowed in the same directory |
| sibling/AGENTS.md      | no                  | Outside the working path       |

Each invocation uses isolated HOME and CODEX_HOME directories and a narrow environment without inherited credentials. The probe only emits version, fixture, evidence type and check results. It discards request content, client diagnostics and temporary files on normal completion. System policies or a client that blocks local providers can prevent the measurement. This is not an OS network sandbox.

Exit codes are 0 for agreement, 1 for a measured difference and 2 for unavailable evidence or incorrect usage. Keep unavailable runs separate from failed checks. A marker confirms presence in request text. It cannot prove the model obeyed an instruction, or that the same selection occurs in a different project.

Run the optional integration test with `AGENT_PARITY_LIVE_CODEX=1 npm test -- test/probe.test.ts`. Check [Codex project instructions](https://developers.openai.com/codex/guides/agents-md/) and [custom providers](https://developers.openai.com/codex/config-advanced/) when interpreting differences between versions.
