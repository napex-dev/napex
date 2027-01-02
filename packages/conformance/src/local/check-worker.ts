// A worker thread of a large conformance check: checks the cases the main thread sends, a chunk at a time.

import { parentPort } from 'node:worker_threads';
import type { Case } from '../case.ts';
import { checkCase } from '../kinds.ts';
import { cacheCaseParses } from './parse-cache.ts';

const port = parentPort!;
cacheCaseParses();
port.on('message', (cases: Case[]) => port.postMessage(cases.map(checkCase)));
