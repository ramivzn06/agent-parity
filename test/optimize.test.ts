import { it, expect } from "vitest";
import { createServer } from "node:http";
import { once } from "node:events";
import { tempRepo, write, symlink } from "./helpers.js";
import { optimize } from "../src/optimize.js";
import fs from "node:fs";
import path from "node:path";

it("previews only canonical rules and detects repeated or conflicting directives", async () => {
  const root = tempRepo();
  expect((await optimize(root)).variants).toEqual([]);
  write(
    root,
    "AGENTS.md",
    "Use pnpm.\nUse npm.\nUse snake_case for variable names.\nUse snake_case for variable names.\n~~~\nUse camelCase for variable names.\n~~~\nPRIVATE",
  );
  const r = await optimize(root);
  expect(r.mode).toBe("preview");
  expect(r.variants).toHaveLength(3);
  expect(r.issues.join(" ")).toMatch(/Repeated/);
  expect(r.issues.join(" ")).toMatch(/Excluded package manager/);
  expect(JSON.stringify(r)).not.toMatch(/PRIVATE|pnpm|camelCase/);
  expect(r.recommendation).toBeNull();
  write(root, "AGENTS.md", "Use pnpm.\nNever use pnpm.");
  expect((await optimize(root)).variants).toHaveLength(0);
  await expect(optimize(root, "x=https://external")).rejects.toThrow(/loopback/);
});
it.skipIf(process.platform === "win32")("refuses symlinked instructions", async () => {
  const root = tempRepo();
  symlink(root, "AGENTS.md", path.join(tempRepo(), "outside.md"));
  await expect(optimize(root)).rejects.toThrow(/regular file/);
});
it.each(["gain", "holdout-loss", "tie", "unavailable"])(
  "uses a loopback endpoint and a frozen selection: %s",
  async (mode) => {
    const root = tempRepo(),
      source = "Sensitive credentials: HIDDEN\n- Always use pnpm.";
    write(root, "AGENTS.md", source);
    const requests: string[] = [];
    const server = createServer(async (req, res) => {
      let body = "";
      for await (const chunk of req) body += chunk;
      requests.push(body);
      const payload = JSON.parse(body),
        system = payload.messages[0].content,
        prompt = payload.messages[1].content;
      const name = ["lint", "build", "typecheck", "docs:check"].find((n) => prompt.includes(n))!;
      const train = ["lint", "build"].includes(name);
      const hit =
        mode !== "tie" &&
        (system.includes("only package manager")
          ? train || mode === "gain"
          : system.includes("Before answering") && !train);
      res.writeHead(mode === "unavailable" ? 503 : 200, { "content-type": "application/json" });
      res.end(
        JSON.stringify({ choices: [{ message: { content: hit ? "pnpm run " + name : "PRIVATE_MODEL_REPLY" } }] }),
      );
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    try {
      const addr = server.address();
      if (!addr || typeof addr === "string") throw Error();
      const run = optimize(root, "example=" + addr.port);
      if (mode === "unavailable") {
        await expect(run).rejects.toThrow(/No recommendation/);
        return;
      }
      const r = await run;
      expect(r.recommendation).toBe(mode === "gain" ? "Explicit" : null);
      expect(r.totalTrain).toBe(2);
      expect(r.totalValidation).toBe(2);
      expect(requests.length).toBe(12);
      expect(requests.join(" ")).not.toMatch(/HIDDEN|Sensitive/);
      expect(requests.slice(0, 6).join(" ")).not.toMatch(/typecheck|docs:check/);
      expect(JSON.stringify(r)).not.toContain("PRIVATE_MODEL_REPLY");
      expect(fs.readFileSync(path.join(root, "AGENTS.md"), "utf8")).toBe(source);
    } finally {
      server.closeAllConnections();
      server.close();
    }
  },
);
