// A worker thread of `napex test --jobs`: opens the project once, then runs
// the classes the main thread sends, one at a time.
import { parentPort, workerData } from 'node:worker_threads';
import { openSession, type SessionOptions } from './testrun.ts';

const port = parentPort!;
try {
  const session = openSession(workerData as SessionOptions);
  port.on('message', (target: string) => port.postMessage({ result: session.run(target) }));
  port.postMessage({ ready: true });
} catch (err) {
  port.postMessage({ error: (err as Error).message });
}
