import data from "./data.mjs";
import logic from "./logic.mjs";
import { sha, calibration, styles, generate, question } from "./protocol.mjs";
export const tasks = [...data, ...logic];
const all = [...calibration, ...tasks];
if (tasks.length !== 100 || new Set(all.map((t) => t[0])).size !== 110)
  throw Error("Expected 100 unique tasks and 10 calibration cases");
export const revision = sha(JSON.stringify([all, all.map((t) => styles.map((s) => generate(s, question(t))))]));
