import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("pre-commit and action metadata", () => {
  it("declares a node pre-commit hook that ignores staged file names", () => {
    const hooks = read(".pre-commit-hooks.yaml");
    expect(hooks).toMatch(/^- id: agent-parity$/m);
    expect(hooks).toMatch(/^\s+entry: agent-parity$/m);
    expect(hooks).toMatch(/^\s+language: node$/m);
    expect(hooks).toMatch(/^\s+pass_filenames: false$/m);
    const pkg = JSON.parse(read("package.json")) as { bin: Record<string, string> };
    expect(pkg.bin["agent-parity"]).toBe("./dist/cli.js");
    expect(fs.existsSync(path.join(root, "dist/cli.js"))).toBe(true);
  });

  it("keeps action.yml ready for the Marketplace", () => {
    const action = read("action.yml");
    expect(action).toMatch(/^name: agent-parity$/m);
    expect(action).toMatch(/^description: .+/m);
    expect(action).toMatch(
      /^branding:\n\s+icon: [a-z-]+\n\s+color: (white|black|yellow|blue|green|orange|red|purple|gray-dark)$/m,
    );
    expect(action).toMatch(/^\s+using: composite$/m);
    expect(action).toMatch(/comment-pr:/);
    expect(action).toContain("<!-- agent-parity -->");
  });

  it("pins the documented action usage to @v1", () => {
    for (const file of ["README.md", "docs/github-action.md"]) {
      const text = read(file);
      expect(text).toContain("uses: ramivzn06/agent-parity@v1");
      expect(text).not.toContain("uses: ramivzn06/agent-parity@main");
    }
  });

  it("runs and reports its exit code when started through a bin symlink named agent-parity", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "agent-parity-bin-"));
    try {
      const link = path.join(dir, "agent-parity");
      fs.symlinkSync(path.join(root, "dist/cli.js"), link);
      const target = fs.mkdtempSync(path.join(dir, "repo-"));
      fs.mkdirSync(path.join(target, ".agents/skills/demo"), { recursive: true });
      fs.writeFileSync(path.join(target, ".agents/skills/demo/SKILL.md"), "---\nname: demo\ndescription: demo\n---\n");
      const failing = spawnSync(process.execPath, [link, target], { encoding: "utf8" });
      expect(failing.stdout).toContain("SKL01");
      expect(failing.status).toBe(1);
      fs.rmSync(path.join(target, ".agents"), { recursive: true, force: true });
      fs.writeFileSync(path.join(target, "AGENTS.md"), "# hi\n");
      const passing = spawnSync(process.execPath, [link, target], { encoding: "utf8" });
      expect(passing.stdout).toContain("agent-parity");
      expect(passing.status).toBe(0);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
