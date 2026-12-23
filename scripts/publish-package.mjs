// Publishes a packed package as it is: `node scripts/publish-package.mjs <tarball>`. A version that npm already has
// from the same tarball is left alone, so a first version published by hand does not fail the run of its tag.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";

const tarball = resolve(process.argv[2]);
// npm and tar are given the file from its own folder: a Windows path would need quoting for the one and confuses the other.
const inFolder = { cwd: dirname(tarball), encoding: "utf8" };
const shell = process.platform === "win32";
const { name, version } = JSON.parse(execFileSync("tar", ["-xzOf", basename(tarball), "package/package.json"], inFolder));

/** The integrity npm has for this version, or nothing when it does not have the version. */
function published() {
  try {
    return execFileSync("npm", ["view", `${name}@${version}`, "dist.integrity"], { ...inFolder, shell, stdio: ["ignore", "pipe", "pipe"] }).trim();
  } catch (error) {
    if (error.stderr.includes("E404")) return "";
    throw error;
  }
}

const integrity = published();
if (!integrity) {
  execFileSync("npm", ["publish", `./${basename(tarball)}`, "--access", "public"], { ...inFolder, shell, stdio: "inherit" });
} else if (integrity === `sha512-${createHash("sha512").update(readFileSync(tarball)).digest("base64")}`) {
  console.log(`${name}@${version} is already on npm, with these files: nothing to publish.`);
} else {
  console.error(`${name}@${version} is already on npm, with other files. A version cannot be replaced: raise the version.`);
  process.exit(1);
}
