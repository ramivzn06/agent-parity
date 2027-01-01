import { type ArenaRow } from "./browser-arena.js";
export { arenaSuite, type ArenaRow } from "./browser-arena.js";
export declare function runArena(options: {
    repetitions: number;
    adapters?: string[];
    onEvent?: (message: string) => void;
    onRow?: (row: ArenaRow) => void;
}): Promise<ArenaRow[]>;
//# sourceMappingURL=arena.d.ts.map