import fs from "node:fs";
import path from "node:path";
const managers = ["npm", "pnpm", "yarn", "bun"];
const styles = ["snake_case", "camelCase", "PascalCase"];
function packageRule(manager) {
    function script(name, prompt) {
        return { prompt, expected: manager + " run " + name };
    }
    return {
        original: "Use " + manager + ".",
        explicit: "The only package manager for this project is " +
            manager +
            ". Use " +
            manager +
            " run <script> for package scripts.",
        check: "Before answering, check the package manager (" +
            manager +
            ") and the command shape (" +
            manager +
            " run SCRIPT).",
        train: [
            script("lint", "Return the command for the package script named lint."),
            script("build", "What command runs the build script from package.json?"),
        ],
        validation: [
            script("typecheck", "A teammate needs to invoke the typecheck package script. Give the command."),
            script("docs:check", "Provide one invocation of the docs:check script defined in package.json."),
        ],
    };
}
function nameRule(style) {
    function name(words, prefix) {
        const expected = words
            .split(" ")
            .map((word, i) => style === "snake_case" || (!i && style === "camelCase") ? word : word[0].toUpperCase() + word.slice(1))
            .join(style === "snake_case" ? "_" : "");
        return { prompt: prefix + words + ".", expected };
    }
    return {
        original: "Use " + style + " for variable names.",
        explicit: "Every variable name must follow " + style + ". Keep all words in their original order.",
        check: "Before responding, check that each word appears in the variable name and that its case matches " + style + ".",
        train: [
            name("current user", "Name a variable using the words "),
            name("active session count", "Return a variable name from these words: "),
        ],
        validation: [
            name("invoice due date", "A variable needs an identifier for "),
            name("cache miss ratio", "Convert this phrase to one variable name: "),
        ],
    };
}
// A source line can only select a predefined rule. Never reuse arbitrary matches in prompts.
function inspect(root, issues) {
    const source = path.join(root, "AGENTS.md");
    const stat = fs.lstatSync(source, { throwIfNoEntry: false });
    if (!stat) {
        issues.push("No AGENTS.md at the project root. Add a directive such as Use pnpm.");
        return [];
    }
    if (!stat.isFile() || stat.size > 262144)
        throw new Error("AGENTS.md must be a regular file up to 256 KiB.");
    const found = new Map(), blocked = new Set();
    let fence = "", comment = false, duplicates = 0, ambiguous = 0;
    function add(topic, rule) {
        const prior = found.get(topic);
        if (prior?.original === rule.original)
            duplicates++;
        else if (prior)
            blocked.add(topic);
        else
            found.set(topic, rule);
    }
    for (const raw of fs.readFileSync(source, "utf8").split(/\r?\n/)) {
        const line = raw.trim();
        if (fence) {
            if (line.startsWith(fence))
                fence = "";
            continue;
        }
        if (comment || line.includes("<!--")) {
            comment = !line.includes("-->");
            continue;
        }
        const open = /^(`{3,}|~{3,})/.exec(line);
        if (open) {
            fence = open[1];
            continue;
        }
        if (/^(?: {4}|\t)/.test(raw))
            continue;
        const clean = line
            .replace(/^[-*+]\s+/, "")
            .replace(/`/g, "")
            .replace(/[.!]$/, "")
            .toLowerCase();
        const target = clean.replace(/^(?:always |must )?use /, "");
        if (clean !== target) {
            const manager = managers.find((m) => m === target);
            const style = styles.find((s) => s.toLowerCase() + " for variable names" === target);
            if (manager) {
                add("package manager", packageRule(manager));
                continue;
            }
            if (style) {
                add("naming style", nameRule(style));
                continue;
            }
        }
        const topic = /\b(npm|pnpm|yarn|bun)\b/i.test(clean)
            ? "package manager"
            : /\b(snake_case|camelcase|pascalcase)\b/i.test(clean)
                ? "naming style"
                : null;
        if (topic && /\b(use|prefer|avoid|never|unless|sometimes|instead|only|except|do not|forbidden)\b/i.test(clean)) {
            blocked.add(topic);
            ambiguous++;
        }
    }
    if (duplicates)
        issues.push("Repeated directives: " + duplicates + ". Check whether the repetition is intentional.");
    if (ambiguous)
        issues.push("Potentially conditional or ambiguous directives: " + ambiguous + ". Review their scope.");
    for (const topic of blocked) {
        found.delete(topic);
        issues.push("Excluded " + topic + " due to conflicting or unsupported wording.");
    }
    if (!found.size)
        issues.push("No unambiguous supported rules. Try a standalone line such as Use pnpm.");
    return [...found.values()];
}
async function ask(model, port, text, example, seed) {
    try {
        const response = await fetch("http://127.0.0.1:" + port + "/v1/chat/completions", {
            method: "POST",
            redirect: "error",
            signal: AbortSignal.timeout(15000),
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
                model,
                temperature: 0,
                seed,
                max_tokens: 48,
                messages: [
                    {
                        role: "system",
                        content: "Return only the requested command or identifier. For package scripts use the full run syntax.\n" + text,
                    },
                    { role: "user", content: example.prompt },
                ],
            }),
        });
        if (!response.ok || !response.body) {
            await response.body?.cancel();
            throw Error();
        }
        const reader = response.body.getReader();
        const chunks = [];
        let size = 0;
        try {
            for (;;) {
                const { done, value } = await reader.read();
                if (done)
                    break;
                size += value.byteLength;
                if (size > 65536)
                    throw Error();
                chunks.push(Buffer.from(value));
            }
        }
        finally {
            await reader.cancel();
        }
        const answer = JSON.parse(Buffer.concat(chunks).toString("utf8")).choices[0].message.content;
        if (typeof answer !== "string" || !answer.trim())
            throw Error();
        return Number(answer.trim() === example.expected);
    }
    catch {
        throw new Error("Local optimization failed. Check the Chat Completions server. No recommendation was made.");
    }
}
export async function optimize(root, local) {
    const endpoint = local === undefined ? null : /^([A-Za-z0-9._:-]{1,80})=(\d{1,5})$/.exec(local);
    if (local !== undefined && (!endpoint || Number(endpoint[2]) < 1024 || Number(endpoint[2]) > 65535))
        throw new Error("Use --local NAME=PORT with a loopback port between 1024 and 65535.");
    const result = {
        mode: "preview",
        issues: [],
        variants: [],
        recommendation: null,
        totalTrain: 0,
        totalValidation: 0,
    };
    const rules = inspect(root, result.issues);
    if (!rules.length)
        return result;
    result.variants = [
        { name: "Normalized", text: rules.map((x) => x.original).join("\n") },
        { name: "Explicit", text: rules.map((x) => x.explicit).join("\n") },
        { name: "Checklist", text: rules.map((x) => "- " + x.check).join("\n") },
    ].map((v) => ({ ...v, train: 0, validation: 0 }));
    if (!endpoint) {
        result.issues.push("Preview only. No model was run. Use --local NAME=PORT to evaluate the variants.");
        return result;
    }
    result.mode = "local-model";
    // Freeze selection before scoring the holdout. Never substitute another variant after validation.
    async function score(split) {
        const examples = rules.flatMap((rule) => rule[split]);
        for (const [index, example] of examples.entries()) {
            for (const variant of result.variants)
                variant[split] += await ask(endpoint[1], endpoint[2], variant.text, example, 42 + index);
        }
        return examples.length;
    }
    result.totalTrain = await score("train");
    const baseline = result.variants[0];
    const selected = result.variants.reduce((best, next) => (next.train > best.train ? next : best));
    result.totalValidation = await score("validation");
    if (selected !== baseline && selected.validation > baseline.validation)
        result.recommendation = selected.name;
    else
        result.issues.push("No confirmed gain on both splits. Keep the existing instructions.");
    return result;
}
//# sourceMappingURL=optimize.js.map