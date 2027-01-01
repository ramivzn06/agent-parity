import { it, expect, vi } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { doctor, undo } from "../src/doctor.js";
import { tempRepo, write, skill } from "./helpers.js";
it("previews, verifies, refuses edits and restores exact bytes", async () => {
  const root = tempRepo(),
    home = tempRepo(),
    spy = vi.spyOn(os, "homedir").mockReturnValue(home);
  try {
    const name = path.join(root, "CLAUDE.md"),
      original = "See AGENTS.md\r\n";
    write(root, "AGENTS.md", "Shared.");
    write(root, "CLAUDE.md", original);
    const run = (write: boolean) => doctor(root, {}, write, true, () => {});
    await run(false);
    expect(fs.readdirSync(home)).toEqual([]);
    await run(true);
    const current = fs.readFileSync(name, "utf8");
    expect(current).toContain("@AGENTS.md");
    expect(undo(root, true)).toContain("Would restore");
    fs.writeFileSync(name, "changed");
    expect(() => undo(root)).toThrow(/later changes/);
    expect(fs.readFileSync(name, "utf8")).toEqual("changed");
    fs.writeFileSync(name, current);
    undo(root);
    expect(fs.readFileSync(name, "utf8")).toBe(original);
    expect(undo(root)).toContain("Nothing");
  } finally {
    spy.mockRestore();
  }
});
it.skipIf(process.platform === "win32")("removes a new link without touching its target", async () => {
  const root = tempRepo(),
    spy = vi.spyOn(os, "homedir").mockReturnValue(tempRepo());
  try {
    skill(root, ".agents/skills", "hello", "hello");
    await doctor(root, {}, true, true, () => {});
    expect(fs.lstatSync(path.join(root, ".claude/skills")).isSymbolicLink()).toBe(true);
    undo(root);
    expect(fs.existsSync(path.join(root, ".claude/skills"))).toBe(false);
    expect(fs.existsSync(path.join(root, ".agents/skills/hello/SKILL.md"))).toBe(true);
  } finally {
    spy.mockRestore();
  }
});
