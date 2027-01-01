export interface Optimization {
    mode: "preview" | "local-model";
    issues: string[];
    variants: {
        name: string;
        text: string;
        train: number;
        validation: number;
    }[];
    recommendation: string | null;
    totalTrain: number;
    totalValidation: number;
}
export declare function optimize(root: string, local?: string): Promise<Optimization>;
//# sourceMappingURL=optimize.d.ts.map