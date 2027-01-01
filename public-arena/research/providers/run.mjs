import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { datasetURL, promptFor } from "../sdk.mjs";
import { collect } from "./client.mjs";

async function benchmark() {
  const bytes = await readFile(datasetURL);
  if (
    createHash("sha256").update(bytes.toString("utf8").replaceAll("\r\n", "\n")).digest("hex") !==
    "dce21cb8afa76df33ca097459d759cc8e6d69ff26a22ba50b10068e3e096a82f"
  )
    throw Error("Dev1000 revision mismatch. Use the reviewed dataset.");
  const tasks = JSON.parse(bytes);
  if (tasks.length !== 1000) throw Error("Incomplete Dev1000 dataset.");
  return tasks.map((task) => ({ id: task.id, content: promptFor(task) }));
}
try {
  const result = await collect(process.argv.slice(2), benchmark);
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
} catch (error) {
  console.error(error.code ? "Cannot read the public Dev1000 dataset." : error.message);
  process.exitCode = 2;
}
