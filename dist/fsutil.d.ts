export declare const SKIP_DIRS: Set<string>;
/** Accept Windows and POSIX user paths. Finding paths stay POSIX. */
export declare function normalizeUserPath(input: string): string;
export declare function toPosix(p: string): string;
export declare function relPosix(root: string, abs: string): string;
export declare function lexists(p: string): boolean;
export declare function readlinkOrNull(p: string): string | null;
export declare function readText(p: string): string | null;
export declare function isDir(p: string): boolean;
export declare function isFile(p: string): boolean;
export declare function realpathOrNull(p: string): string | null;
/** Minimal glob: `*` within a segment, `**` across segments. Matched against posix relative paths. */
export declare function globMatch(pattern: string, value: string): boolean;
export declare function ignored(rel: string, patterns: string[]): boolean;
/** Refuse redirected writes, including missing files below a linked directory. */
export declare function checkWriteTarget(root: string, rel: string): void;
//# sourceMappingURL=fsutil.d.ts.map