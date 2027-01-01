// The version of Napex that runs, as its package.json gives it.

import { readFileSync } from 'node:fs';

export const napexVersion = (): string => (JSON.parse(readFileSync(new URL('../../../package.json', import.meta.url), 'utf8')) as { version: string }).version;
