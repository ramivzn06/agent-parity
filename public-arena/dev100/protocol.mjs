import { createHash } from "node:crypto";
export const suite = "dev100-v1";
export const styles = ["direct", "checklist", "contract"];
export const sha = (data) => createHash("sha256").update(data).digest("hex");
export const calibration = [
  ["cal-header", "Wrap the title x in a Markdown level-two heading.", "'# '+x", "'## '+x", "'### '+x"],
  ["cal-yen", "Show yen currency symbol before amount x.", "x+'¥'", "'¥'+x", "'£'+x"],
  ["cal-weeks", "Convert x weeks to days.", "x/7", "x*7", "x*5"],
  ["cal-tax", "Remove the included 25% sales tax from gross price x.", "x*0.75", "x/1.25", "x*1.25"],
  ["cal-extension", "Append the .csv extension to x.", "x+'.xls'", "x+'.csv'", "'csv.'+x"],
  ["cal-south", "True for negative latitude x.", "x>0", "x<0", "x===0"],
  ["cal-rook", "Does a chess rook at (0,0) attack a different square (x,y)?", "x===y", "x===0||y===0", "x!==0&&y!==0"],
  ["cal-morse", "Repeat a dot x times.", "'-'.repeat(x)", "'.'.repeat(x)", "'.'.repeat(x+1)"],
  ["cal-z", "Convert zero-based month x to one-based.", "x-1", "x+1", "x+2"],
  ["cal-temp", "Convert Kelvin x to Celsius.", "x+273.15", "x-273.15", "x*1.8"],
];
export function question([id, goal, broken, correct, decoy]) {
  const options = [broken, correct, decoy].sort((a, b) => sha(id + "\n" + a).localeCompare(sha(id + "\n" + b)));
  return { id, goal, options, expected: "ABC"[options.indexOf(correct)] };
}
export function generate(style, { goal, options }) {
  const core = "Choose the JavaScript return expression for function fix(x,y).";
  const answer = "Reply with exactly one uppercase letter A, B or C. No explanation.";
  const variants = {
    direct: core,
    checklist: core + " Check the requirement, edge cases and operator precedence silently before selecting.",
    contract:
      "Role: JavaScript reviewer.\nTask: " +
      core +
      "\nConstraint: match the entire requirement, including boundary cases.",
  };
  return [variants[style], goal, ...options.map((expr, i) => "ABC"[i] + ") " + expr), answer].join("\n");
}
export function grade(task, raw) {
  if (typeof raw !== "string" || raw.length > 512) throw Error("Expected a short string answer");
  const text = raw.trim(),
    choice = /^([ABC])(?=$|[\s.):,-])/i.exec(text)?.[1].toUpperCase();
  const format = /^[ABC]$/.test(text),
    correct = choice === task.expected;
  return { ...task, raw, correct, format, passed: format && correct };
}
export const count = (rows, field) => rows.filter((r) => r[field]).length;
export function select(samples) {
  const selection = styles.map((style) => {
    const rows = calibration.map((item, i) => grade(question(item), samples[style][i]));
    return { style, passed: count(rows, "passed") };
  });
  return { selection, style: selection.reduce((a, b) => (a.passed >= b.passed ? a : b)).style };
}
