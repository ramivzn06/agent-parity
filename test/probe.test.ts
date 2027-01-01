import { it, expect } from "vitest";
import { matchProbe, probeCodex } from "../src/probe.js";
it("counts instruction text, excluding tool results and client metadata", () => {
  const body = {
    instructions: "SYSTEM",
    metadata: "META",
    input: [
      { role: "user", content: [{ type: "input_text", text: "Reply OK." }] },
      { role: "developer", content: [{ type: "input_text", text: "ROOT NESTED" }] },
      { role: "assistant", content: "ASSISTANT" },
      { type: "function_call_output", output: "TOOL" },
    ],
  };
  expect(matchProbe(body, ["SYSTEM", "META", "ROOT", "NESTED", "ASSISTANT", "TOOL"])).toEqual([
    true,
    false,
    true,
    true,
    false,
    false,
  ]);
});
it("does not mistake unrelated or malformed requests for a measurement", () => {
  for (const body of [undefined, {}, { input: [null] }, { input: [{ role: "user", content: "ROOT" }] }])
    expect(matchProbe(body, ["ROOT"])).toBeNull();
});
it.runIf(process.env.AGENT_PARITY_LIVE_CODEX === "1")(
  "checks real Codex selection in a temporary project",
  async () => {
    const report = await probeCodex();
    expect(report.passed).toBe(true);
    expect(report.results.map((x) => x.observed)).toEqual([true, true, false, false]);
    expect(JSON.stringify(report)).not.toContain("Instruction marker");
  },
  35000,
);
