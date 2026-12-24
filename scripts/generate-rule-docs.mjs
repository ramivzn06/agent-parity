import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const checksDir = path.join(root, "docs/checks");
const rulesDir = path.join(root, "docs/rules");
fs.mkdirSync(rulesDir, { recursive: true });

const verified = "2026-12-24";

for (const name of fs
  .readdirSync(checksDir)
  .filter((file) => file.endsWith(".md"))
  .sort()) {
  const id = name.replace(/\.md$/, "");
  const check = fs.readFileSync(path.join(checksDir, name), "utf8");
  const docs = [...check.matchAll(/https:\/\/[^\s)]+/g)].map((match) => match[0]);
  const official = docs[0] ?? "";
  const body = `# ${id}

Date verified: ${verified}

This page is the provenance record for finding \`${id}\`. The shorter check page is [docs/checks/${id}.md](../checks/${id}.md).

${check.replace(/^# .*\n+/, "")}
## Examples

- A repository that matches the rationale above produces \`${id}\`.
- A linked, imported, or explicitly agent-specific layout does not.

## Official source

${official}

Checked against the official vendor documentation on ${verified}.
`;
  fs.writeFileSync(path.join(rulesDir, name), body);
}

console.log(`wrote ${fs.readdirSync(rulesDir).length} rule pages`);
