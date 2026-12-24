# Test coverage

Repository: [github.com/ramivzn06/agent-parity](https://github.com/ramivzn06/agent-parity)

Measured on 2026-12-24 with `npm run test:coverage` (Vitest 2.1, V8 coverage). Coverage includes `src/` only.

| Metric     | Result    |
| ---------- | --------- |
| Tests      | 68 passed |
| Statements | 86.16%    |
| Branches   | 79.8%     |
| Functions  | 89.36%    |
| Lines      | 86.16%    |

| File            | Statements | Branches | Functions | Lines  |
| --------------- | ---------- | -------- | --------- | ------ |
| checks.ts       | 93.82%     | 82.69%   | 100%      | 93.82% |
| cli.ts          | 67.13%     | 73.23%   | 66.66%    | 67.13% |
| config.ts       | 33.33%     | 16.66%   | 100%      | 33.33% |
| docs.ts         | 100%       | 50%      | 100%      | 100%   |
| explain.ts      | 75.92%     | 40%      | 100%      | 75.92% |
| fix.ts          | 52.85%     | 42.85%   | 75%       | 52.85% |
| fsutil.ts       | 76.28%     | 91.66%   | 90.9%     | 76.28% |
| index.ts        | 0%         | 0%       | 0%        | 0%     |
| instructions.ts | 93.75%     | 78.04%   | 100%      | 93.75% |
| parse.ts        | 83.73%     | 72.72%   | 87.5%     | 83.73% |
| profiles.ts     | 96.87%     | 95%      | 100%      | 96.87% |
| report.ts       | 79.66%     | 81.25%   | 84.61%    | 79.66% |
| scan.ts         | 92.35%     | 84.26%   | 93.33%    | 92.35% |
| types.ts        | 100%       | 100%     | 100%      | 100%   |

`index.ts` is the library re-export and is not on the CLI path the tests drive. `config.ts` and `fix.ts` are the next lowest files: config file parsing and the interactive fix prompt are only partly covered.
