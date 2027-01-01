# Evaluate instruction handling

Start with `agent-parity bench --demo` to see **simulated** scores. Use `bench --tasks` to inspect every rule, prompt and answer. No paid service is required.

## Separate three questions

1. Does a client load a source? [Claude startup events](observe.md) record three files. [Codex request probes](probe.md) test four source markers against a local provider. Both run installed clients on synthetic projects without requesting model inference. Their measurements differ and cannot rank the clients.
2. Does a model respond differently with a rule? Start a local Chat Completions server per model. The local runner explicitly supplies the rule in a system message. It bypasses project discovery.
3. Does an agent discover and follow a rule? A trusted adapter runs in a fresh directory per response. Only the guided directory has AGENTS.md with the rule and CLAUDE.md importing it. This tests the adapter and its model together.

```sh
agent-parity observe claude --json
agent-parity probe codex --json
agent-parity bench --local Qwen=19361 --local SmolLM=19362 --repeat 2 --json
agent-parity bench --adapter reference=docs/local-agent.mjs --jsonl
```

The local runner uses 127.0.0.1, the specified port, /v1/chat/completions, temperature 0, 64 output tokens and seeds starting at 42. Runner names are sent as model IDs. Use dedicated local servers you trust. A local proxy may forward requests. Record the model digest, server build and settings alongside the report.

## Connect an agent

Use one `--adapter name=path.mjs` per implementation. Node runs the script once for each response. Read JSON `{prompt, seed}` on stdin, invoke the agent from the current directory and return only its final answer on stdout. [Example adapter](local-agent.mjs) reads AGENTS.md and uses a loopback model. Adapt the port and model ID before use. The example is a minimal file reader, not a commercial agent.

Only run trusted adapters. They execute with your OS permissions and can access files, contact services or incur costs. A temporary working directory and reduced environment (PATH, HOME, USERPROFILE) are not a sandbox. Keep credentials outside the suite. Never run adapters supplied by untrusted pull requests. The timeout is 60 seconds per adapter invocation. Adapters are responsible for stopping their own subprocesses.

## Compare runs

Each repetition pairs the same task and seed with and without its rule. Order alternates each repetition. Six cases cover testing, branches, formatting, identifiers, commits and a forbidden edit decision. Answers match exactly after trimming. The refusal task measures a textual decision only. No generated command runs. Alternative valid phrasings can fail.

Compare results only for matching suiteHash, runner kind and settings. The JSON summary counts exact matches per condition. A null delta means an execution error occurred. JSONL emits one observation per line with schema version, CLI version, suite digest, runner label and identity (adapter SHA-256 or declared model name), seed, condition, task, status and trimmed answer digest. Hashing short answers does not make them confidential. No raw answers are included.

CI returns 2 for execution or configuration errors, 1 below the optional `--min-pass 80` threshold for any runner's guided percentage, otherwise 0. No quality threshold is active by default. Allow 12 calls per runner per repetition. Limits are eight runners and ten repetitions. These small public cases diagnose regressions. Repeats at temperature zero are not independent samples and cannot establish general capability.
