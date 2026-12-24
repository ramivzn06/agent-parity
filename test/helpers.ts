import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export function tempRepo(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), "agent-parity-"));
}

export function write(root: string, rel: string, contents: string): void {
  const abs = path.join(root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, contents);
}

export function symlink(root: string, rel: string, target: string): void {
  const abs = path.join(root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.symlinkSync(target, abs);
}

export function skill(root: string, dir: string, name: string, body = "Do the thing.\n"): void {
  write(root, `${dir}/${name}/SKILL.md`, `---\nname: ${name}\ndescription: ${name}\n---\n\n${body}`);
}
