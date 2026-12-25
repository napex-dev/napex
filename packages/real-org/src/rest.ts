// One request to an org's REST API, as the reader's steps take it.
export type Rest = (path: string, body?: unknown) => Promise<unknown>;
