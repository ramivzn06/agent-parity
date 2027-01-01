export declare function matchProbe(body: unknown, markers: string[]): boolean[] | null;
export declare function probeCodex(): Promise<{
    schemaVersion: number;
    agent: string;
    version: string;
    evidence: string;
    fixture: string;
    passed: boolean;
    results: {
        source: "AGENTS.md" | "src/AGENTS.override.md" | "src/AGENTS.md" | "sibling/AGENTS.md";
        expected: boolean;
        observed: boolean;
    }[];
}>;
export declare function probe(argv: string[]): Promise<number>;
//# sourceMappingURL=probe.d.ts.map