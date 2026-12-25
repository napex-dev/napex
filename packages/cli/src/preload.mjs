// Loaded with `--import` before the CLI (bin/napex): turns on Node's compile cache, so every start, and every worker, skips stripping and compiling the source files again.
import { enableCompileCache } from 'node:module';

enableCompileCache();
