import fs from "node:fs";
import { Script } from "node:vm";
import { it, expect } from "vitest";
import { startStudio } from "../src/studio.js";
import { events, experiment, history, corpus, ranking } from "../src/lab.js";
import { example, parseStandard, violations } from "../src/standard.js";
import { tempRepo, write } from "./helpers.js";
import { setTimeout as delay } from "node:timers/promises";
it("validates the open contract and fails closed on unknown pre-submission tests", async () => {
  const spec = parseStandard(example);
  expect(parseStandard(JSON.stringify(spec))).toEqual(spec);
  for (const invalid of [
    "version: 2",
    example + "  repetitions: 4",
    example.replace("95", "101"),
    example.replace("require-tests", "maybe"),
    example.replace("repetitions: 5", "repetitions: 0"),
  ])
    expect(() => parseStandard(invalid)).toThrow();
  const dir = tempRepo();
  const run = await experiment(dir, 1);
  const good = run.rows.find((r) => r.passed)!;
  const unresolved = { ...good, testsBeforeCompletion: null };
  expect(violations(unresolved, spec)[0]?.status).toBe("unknown");
  expect(ranking([unresolved], spec)[0]?.passed).toBe(0);
  expect(history(dir)[0]?.id).toBe(run.id);
  expect(events(dir).some((e) => e.message.includes("retry after feedback"))).toBe(true);
  expect(corpus(history(dir)).trim().split("\n")).toHaveLength(12);
});
it("serves only authorized local sessions, never executes adapters from HTTP and exports results", async () => {
  const root = tempRepo(),
    dir = tempRepo();
  write(root, "AGENTS.md", "Use pnpm.\nPRIVATE_BODY");
  const { server, url } = await startStudio(root, 0, undefined, dir);
  const origin = new URL(url).origin;
  try {
    expect((await fetch(origin)).status).toBe(403);
    const html = await fetch(url);
    expect(html.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    const page = await html.text();
    expect(page).toContain("Agent Parity Studio");
    expect(page).toContain("Quick search");
    for (const mode of ["light", "dark"]) {
      const svg = fs.readFileSync("docs/brand/logo-" + mode + ".svg", "utf8").trim();
      expect(page).toContain(Buffer.from(svg).toString("base64"));
    }
    expect(page).not.toContain("How to investigate");
    expect(page).toContain("Copy command");
    const client = page.match(/<script nonce="[^"]+">([\s\S]*?)<\/script>/);
    expect(client).not.toBeNull();
    expect(() => new Script(client![1]!)).not.toThrow();
    const post = (route: string, data: object, from = origin) =>
      fetch(url + route, {
        method: "POST",
        headers: { origin: from, "content-type": "application/json" },
        body: JSON.stringify(data),
      });
    expect((await post("run", {}, "http://example.test")).status).toBe(403);
    expect((await post("run", { adapter: "run.js" })).status).toBe(400);
    expect((await post("run", { repetitions: 7 })).status).toBe(400);
    for (const route of ["run", "optimize"]) {
      expect((await post(route, {})).status).toBe(202);
      for (let i = 0; i < 100; i++) {
        if (!((await (await fetch(url + "state")).json()) as { busy: boolean }).busy) break;
        await delay(15);
      }
    }
    const state = await (await fetch(url + "state")).text();
    expect(state).not.toContain("PRIVATE_BODY");
    expect(JSON.parse(state).optimization.mode).toBe("preview");
    const rows = await (await fetch(url + "export")).text();
    expect(rows.trim().split("\n").length).toBe(12);
    expect(rows).not.toContain("PRIVATE_BODY");
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
