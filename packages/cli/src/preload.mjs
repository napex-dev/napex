// Loaded with `--import` before the CLI (NODE_FLAGS in testpool.ts): turns on Node's compile cache, so every start, and every worker, skips stripping and compiling the source files again.
import { enableCompileCache } from 'node:module';

enableCompileCache();
