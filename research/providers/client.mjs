import { parseArgs } from "node:util";

const hosts = Object.freeze({
  openai: ["OPENAI_API_KEY", "https://api.openai.com/v1/chat/completions"],
  anthropic: ["ANTHROPIC_API_KEY", "https://api.anthropic.com/v1/messages"],
  google: ["GEMINI_API_KEY", "https://generativelanguage.googleapis.com/v1beta/models/"],
  xai: ["XAI_API_KEY", "https://api.grok.com/v1/chat/completions"],
  deepseek: ["DEEPSEEK_API_KEY", "https://api.deepseek.com/chat/completions"],
});
const usd = (value) => {
  if (typeof value !== "string" || !/^(0|[1-9]\d{0,5})(\.\d{1,6})?$/.test(value))
    throw Error("Use positive USD amounts with at most six decimals.");
  const [whole, fraction = ""] = value.split(".");
  const micros = Number(whole) * 1_000_000 + Number(fraction.padEnd(6, "0"));
  if (!micros) throw Error("USD amount must be positive.");
  return micros;
};

export function plan(argv) {
  let values;
  try {
    const args = parseArgs({
      args: argv,
      strict: true,
      tokens: true,
      allowPositionals: false,
      options: {
        provider: { type: "string" },
        model: { type: "string" },
        limit: { type: "string" },
        "max-output-tokens": { type: "string" },
        live: { type: "boolean" },
        "budget-usd": { type: "string" },
        "reserve-usd": { type: "string" },
      },
    });
    if (new Set(args.tokens.map((t) => t.name)).size !== args.tokens.length) throw Error();
    values = args.values;
  } catch {
    throw Error("Invalid or duplicate flags. Read providers/README.md. Never supply credentials as flags.");
  }
  const { provider, model, limit, live = false } = values;
  if (!Object.hasOwn(hosts, provider)) throw Error("Choose --provider openai, anthropic, google, xai or deepseek.");
  if (!model || !/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,127}$/.test(model))
    throw Error("Supply --model with the exact provider model ID.");
  if (!/^[1-9]\d{0,3}$/.test(limit) || Number(limit) > 1000) throw Error("Supply a request cap with --limit 1..1000.");
  const cap = values["max-output-tokens"] ?? "8";
  if (!/^[1-9]\d{0,2}$/.test(cap) || Number(cap) > 128) throw Error("Use --max-output-tokens 1..128.");
  const priced = live || values["budget-usd"] !== undefined || values["reserve-usd"] !== undefined;
  const reserved = priced ? usd(values["reserve-usd"]) * Number(limit) : null;
  if (priced && reserved > usd(values["budget-usd"]))
    throw Error("Planned spend exceeds --budget-usd. Reduce --limit.");
  return {
    provider,
    model,
    live,
    requests: Number(limit),
    maxOutputTokens: Number(cap),
    reservedUsd: priced ? reserved / 1_000_000 : null,
  };
}

function wire({ provider, model, maxOutputTokens }, key, content) {
  const url = hosts[provider][1];
  const headers = { "Content-Type": "application/json" };
  if (provider === "google")
    return {
      url: url + model + ":generateContent",
      headers: { ...headers, "x-goog-api-key": key },
      body: { contents: [{ role: "user", parts: [{ text: content }] }], generationConfig: { maxOutputTokens } },
    };
  headers.Authorization = "Bearer " + key;
  const body = { model, messages: [{ role: "user", content }] };
  if (provider === "anthropic") headers["anthropic-version"] = "2026-10-21";
  if (provider === "anthropic" || provider === "deepseek") body.max_tokens = maxOutputTokens;
  else body.max_completion_tokens = maxOutputTokens;
  if (provider === "openai") body.store = false;
  return { url, headers, body };
}

function finalText(provider, response) {
  if (provider === "google")
    return response?.candidates?.[0]?.content?.parts
      ?.filter((p) => !p.thought && typeof p.text === "string")
      .map((p) => p.text)
      .join("");
  if (provider === "anthropic")
    return response?.content
      ?.filter((p) => p.type === "text")
      .map((p) => p.text)
      .join("");
  return response?.choices?.[0]?.message?.content;
}

// The public CLI supplies only the pinned benchmark. Injection is for offline tests.
export async function collect(argv, load, { env = process.env, transport = fetch } = {}) {
  const run = plan(argv);
  const tasks = await load();
  if (run.requests > tasks.length) throw Error("Request cap exceeds the task count.");
  if (!run.live) return run;
  const variable = hosts[run.provider][0],
    key = env[variable];
  if (!key || /\s/.test(key)) throw Error("Set " + variable + " in the environment.");
  const answers = [];
  for (const { id, content } of tasks.slice(0, run.requests)) {
    const { url, headers, body } = wire(run, key, content);
    let status;
    try {
      const response = await transport(url, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        redirect: "error",
        signal: AbortSignal.timeout(60000),
      });
      if (!response.ok) {
        status = response.status;
        throw Error();
      }
      const raw = finalText(run.provider, await response.json());
      if (typeof raw !== "string" || !raw.trim() || raw.length > 2048 || raw.includes(key)) throw Error();
      answers.push({ id, raw });
    } catch {
      throw Error(
        "Stopped at request " +
          (answers.length + 1) +
          (Number.isInteger(status) ? " (HTTP " + status + ")" : "") +
          ". No retry. Previous requests may be billable.",
      );
    }
  }
  return answers;
}
