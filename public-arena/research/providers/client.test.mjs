import test from "node:test";
import assert from "node:assert/strict";
import { collect, plan } from "./client.mjs";

const tasks = () => [
  { id: "one", content: "Prompt 1" },
  { id: "two", content: "Prompt 2" },
];
const base = ["--provider", "openai", "--model", "model-1.0", "--limit", "2"];
const live = [...base, "--live", "--budget-usd", "0.000002", "--reserve-usd", "0.000001"];
const secret = "mock-private-key";
test("Offline by default. Reject invalid budgets, models and caps before any request", async () => {
  const options = {
    env: {},
    transport() {
      assert.fail("Network request in dry run");
    },
  };
  assert.equal((await collect(base, tasks, options)).live, false);
  assert.equal(plan(live).reservedUsd, 0.000002);
  assert.equal(plan(live.concat("--max-output-tokens", "128")).maxOutputTokens, 128);
  for (const args of [
    base.concat("--live"),
    base.concat("--max-output-tokens", "129"),
    base.concat("--limit", "1"),
    base.concat("--key", secret),
    base.with(1, "__proto__"),
    base.with(3, "../host"),
    base.with(5, "1001"),
    live.with(-1, "0"),
    live.with(-1, "0.000002"),
    live.with(-3, "NaN"),
    live.with(-1, "-0.1"),
  ]) {
    assert.throws(
      () => plan(args),
      (e) => !e.message.includes(secret),
    );
  }
  await assert.rejects(collect(live, tasks, options), /OPENAI_API_KEY/);
  await assert.rejects(
    collect(live, () => [], options),
    /task count/,
  );
});
for (const [provider, key, url, field] of [
  ["openai", "OPENAI_API_KEY", "https://api.openai.com/v1/chat/completions", "max_completion_tokens"],
  ["xai", "XAI_API_KEY", "https://api.grok.com/v1/chat/completions", "max_completion_tokens"],
  ["deepseek", "DEEPSEEK_API_KEY", "https://api.deepseek.com/chat/completions", "max_tokens"],
  ["anthropic", "ANTHROPIC_API_KEY", "https://api.anthropic.com/v1/messages", "max_tokens"],
  [
    "google",
    "GEMINI_API_KEY",
    "https://generativelanguage.googleapis.com/v1beta/models/model-1.0:generateContent",
    "maxOutputTokens",
  ],
]) {
  test(provider + " sends one public prompt per request and returns final text only", async () => {
    const calls = [];
    const transport = async (target, opts) => {
      calls.push({ target, opts });
      return Response.json(
        provider === "anthropic"
          ? {
              content: [
                { type: "thinking", thinking: "ignored" },
                { type: "text", text: "B" },
              ],
            }
          : provider === "google"
            ? { candidates: [{ content: { parts: [{ thought: true, text: "ignored" }, { text: "B" }] } }] }
            : { choices: [{ message: { content: "B", reasoning_content: "ignored" } }] },
      );
    };
    const answers = await collect(live.with(1, provider), tasks, { env: { [key]: secret }, transport });
    assert.deepEqual(answers, [
      { id: "one", raw: "B" },
      { id: "two", raw: "B" },
    ]);
    assert.equal(calls.length, 2);
    for (const [i, { target, opts }] of calls.entries()) {
      assert.equal(target, url);
      assert.equal(opts.redirect, "error");
      assert.equal(opts.method, "POST");
      assert.equal(opts.body.includes(secret), false);
      const body = JSON.parse(opts.body);
      if (provider === "google") {
        assert.equal(opts.headers["x-goog-api-key"], secret);
        assert.equal(body.contents[0].parts[0].text, tasks()[i].content);
        assert.equal(body.generationConfig[field], 8);
      } else {
        assert.equal(opts.headers.Authorization, "Bearer " + secret);
        assert.equal(body.model, "model-1.0");
        assert.deepEqual(body.messages, [{ role: "user", content: tasks()[i].content }]);
        assert.equal(body[field], 8);
      }
      if (provider === "anthropic") assert.equal(opts.headers["anthropic-version"], "2026-10-21");
    }
  });
}
test("Stop after one failed request, do not reflect credentials, response bodies or transport errors", async () => {
  for (const respond of [
    () => new Response(secret, { status: 429 }),
    () => Response.json({}),
    () => Response.json({ choices: [{ message: { content: secret } }] }),
    () => {
      throw Error(secret);
    },
  ]) {
    let count = 0;
    await assert.rejects(
      collect(live, tasks, {
        env: { OPENAI_API_KEY: secret },
        transport: () => {
          count++;
          return respond();
        },
      }),
      (e) => !e.message.includes(secret) && e.message.includes("No retry"),
    );
    assert.equal(count, 1);
  }
});
