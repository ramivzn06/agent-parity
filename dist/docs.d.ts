/** Official docs cited by each check. Keep these URLs in sync with src/profiles.ts. */
export declare const CHECK_DOCS: Record<string, {
    detail: string;
    docs: string;
}>;
export declare function decorateFinding<T extends {
    id: string;
    detail?: string;
    docs?: string;
}>(finding: T): T;
//# sourceMappingURL=docs.d.ts.map