// A path written with `/` on every system, so a case's name, a report and the output read the same on Windows.

import { sep } from 'node:path';

export const slashed = (path: string): string => path.split(sep).join('/');
