// Reads the arguments the repository checks share: `--root <folder>` checks another folder than this repo.
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const flag = (argv, name) => argv.includes(name);

export function rootOf(argv) {
  const at = argv.indexOf("--root");
  return at === -1 ? fileURLToPath(new URL("..", import.meta.url)) : resolve(argv[at + 1]);
}
