# Performance

`node scripts/bench.mjs` builds temporary repositories and times the CLI. Measured on 2026-12-24:

| Skills | Median |
| ------ | ------ |
| 10     | 84 ms  |
| 100    | 100 ms |
| 400    | 149 ms |

Sanity scans of shallow clones, `--fail-on none`:

| Repository       | Time    |
| ---------------- | ------- |
| ollama/ollama    | 108 ms  |
| sveltejs/kit     | 179 ms  |
| n8n-io/n8n       | 1135 ms |
| vercel/next.js   | 1351 ms |
| microsoft/vscode | 611 ms  |

None of those scans crashed. The default scan walks the repository once, skips `node_modules`, `.git`, and other vendor directories, and does not follow nested git checkouts. Home-directory config is out of scope.
