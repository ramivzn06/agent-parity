# Test coverage

Repository: [github.com/ramivzn06/agent-parity](https://github.com/ramivzn06/agent-parity)

Measured on 2026-12-24 with `npm run test:coverage` (Vitest 2.1, V8 coverage).

| Metric | Result |
| --- | --- |
| Tests | 64 passed |
| Statements | 84.3% |
| Branches | 79.54% |
| Functions | 87.23% |
| Lines | 84.3% |

| File | Statements | Branches | Functions | Lines |
| --- | --- | --- | --- | --- |
| checks.ts | 93.85% | 82.69% | 100% | 93.85% |
| cli.ts | 65.73% | 67.18% | 50% | 65.73% |
| config.ts | 33.33% | 16.66% | 100% | 33.33% |
| docs.ts | 100% | 50% | 100% | 100% |
| explain.ts | 75.92% | 40% | 100% | 75.92% |
| fix.ts | 52.85% | 42.85% | 75% | 52.85% |
| fsutil.ts | 76.28% | 91.66% | 90.9% | 76.28% |
| index.ts | 0% | 0% | 0% | 0% |
| instructions.ts | 92.98% | 78.04% | 100% | 92.98% |
| parse.ts | 83.83% | 72.72% | 87.5% | 83.83% |
| profiles.ts | 96.87% | 95% | 100% | 96.87% |
| report.ts | 67.12% | 82.95% | 76.92% | 67.12% |
| scan.ts | 92.49% | 84.18% | 93.33% | 92.49% |
| types.ts | 100% | 100% | 100% | 100% |

`index.ts` is the library re-export and is not on the CLI path the tests drive. `config.ts` and `fix.ts` are the next lowest files: config file parsing and the interactive fix prompt are only partly covered.
