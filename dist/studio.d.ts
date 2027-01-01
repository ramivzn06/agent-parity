import http from "node:http";
export declare function startStudio(root: string, port?: number, local?: string, dir?: string): Promise<{
    server: http.Server<typeof http.IncomingMessage, typeof http.ServerResponse>;
    url: string;
}>;
//# sourceMappingURL=studio.d.ts.map