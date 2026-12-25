// The packages of the repo: each folder of packages/ with a package.json, or of a group in it such as packages/apex.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export function packageFolders(root) {
  const foldersIn = (path) => readdirSync(join(root, path), { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => `${path}/${entry.name}`);
  const isPackage = (path) => existsSync(join(root, path, "package.json"));
  return foldersIn("packages").flatMap((path) => (isPackage(path) ? [path] : foldersIn(path).filter(isPackage)));
}

export const foldersByName = (root) => new Map(packageFolders(root).map((folder) => [JSON.parse(readFileSync(join(root, folder, "package.json"), "utf8")).name, folder]));
