import { it, expect, vi, afterEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { probeClaude, observe } from "../src/observe.js";
import { execFileSync } from "node:child_process";

const launch = vi.hoisted(() => vi.fn());
vi.mock("node:child_process", async (importOriginal) => ({
  ...(await importOriginal<typeof import("node:child_process")>()),
  spawnSync: launch,
}));
afterEach(() => {
  launch.mockReset();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

it("uses isolated startup and emits only whitelisted hook evidence, then deletes the fixture", () => {
  vi.stubEnv("ANTHROPIC_API_KEY", "private");
  let project = "";
  launch
    .mockReturnValueOnce({ status: 0, stdout: "2.1.322 (Claude Code)" })
    .mockImplementationOnce((cmd, args, { cwd, env }) => {
      project = cwd;
      expect(cmd).toBe("claude");
      expect(args).toContain("--init-only");
      expect(env.ANTHROPIC_API_KEY).toBeUndefined();
      expect(env.HOME).toEqual(path.dirname(cwd));
      for (const name of ["CLAUDE.md", "AGENTS.md", ".claude/rules/project.md", "../private.md"]) {
        const input = JSON.stringify({
          hook_event_name: "InstructionsLoaded",
          file_path: path.resolve(cwd, name),
          memory_type: "Project",
          load_reason: name === "AGENTS.md" ? "include" : "session_start",
          session_id: "private",
        });
        execFileSync(process.execPath, ["capture.cjs"], { cwd, input });
      }
      expect(fs.readFileSync(path.join(cwd, "loads.jsonl"), "utf8")).not.toContain("private");
      return { status: 0 };
    });
  const report = probeClaude();
  expect(report.status).toBe("observed");
  expect(report.events).toHaveLength(3);
  expect(report.events[1]?.loadReason).toBe("include");
  expect(report.missing).toEqual([]);
  expect(fs.existsSync(project)).toBe(false);
});
it("never substitutes a prediction when hooks emit nothing", async () => {
  launch.mockReturnValueOnce({ status: 0, stdout: "2.1.322 (Claude Code)" }).mockReturnValueOnce({ status: 0 });
  const spy = vi.spyOn(process.stdout, "write").mockReturnValue(true);
  expect(await observe(["claude", "--json"])).toBe(2);
  expect(JSON.parse(String(spy.mock.calls[0]?.[0]))).toMatchObject({ status: "unavailable", events: [], missing: [] });
});
it("reports incomplete observations separately and excludes extra fields", async () => {
  launch
    .mockReturnValueOnce({ status: 0, stdout: "2.1.322 (Claude Code)" })
    .mockImplementationOnce((_cmd, _args, { cwd }) => {
      fs.appendFileSync(
        path.join(cwd, "loads.jsonl"),
        JSON.stringify({ path: "AGENTS.md", memoryType: "Project", loadReason: "include", extra: "private" }),
      );
      return { status: 0 };
    });
  const spy = vi.spyOn(process.stdout, "write").mockReturnValue(true);
  expect(await observe(["claude"])).toBe(1);
  expect(spy.mock.calls[0]?.[0]).toContain("No event  CLAUDE.md");
  expect(spy.mock.calls[0]?.[0]).not.toContain("private");
});
it("rejects unrecognized arguments before starting the process", async () => {
  await expect(observe(["claude", "--write"])).rejects.toThrow("Usage");
  expect(launch).not.toHaveBeenCalled();
});
