export interface Task {
  id: string;
  domain: "typescript" | "python" | "react" | "api" | "sql" | "tests";
  family: string;
  split: "train" | "test";
  prompt: string;
  choices: [string, string, string];
  expected: "A" | "B" | "C";
}
export interface Answer {
  id: string;
  raw: string;
}
export interface Metrics {
  total: number;
  passed: number;
  format: number;
}
export interface Delta {
  before: number;
  after: number;
  total: number;
  gains: string[];
  losses: string[];
}
export type Variant = "original" | "checklist" | "contract";
export const datasetURL: URL;
export function promptFor(task: Omit<Task, "expected">, instructions?: string): string;
export function variants(text: string): Array<{ id: Variant; text: string }>;
export function score(
  tasks: Task[],
  answers: Answer[],
): Metrics & {
  missing: number;
  domains: Record<string, Metrics>;
  rows: Array<{ id: string; domain: string; format: boolean; passed: boolean }>;
};
export function compare(tasks: Task[], before: Answer[], after: Answer[]): Delta;
export function splitTasks(tasks: Task[], perFamily?: number): { train: Task[]; test: Task[] };
export function optimize(
  tasks: Task[],
  text: string,
  infer: (prompt: string) => Promise<string>,
  perFamily?: number,
): Promise<{
  selected: Variant;
  recommendation: Variant;
  delta: Delta;
  trials: Array<{ id: Variant; answers: Answer[]; passed: number }>;
  original: Answer[];
  candidate: Answer[];
}>;
