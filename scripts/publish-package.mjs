// Publishes a packed package as is, skipping a version npm already has from the same tarball: `node scripts/publish-package.mjs <tarball>`.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";

const tarball = resolve(process.argv[2]);
const inFolder = { cwd: dirname(tarball), encoding: "utf8" };
const shell = process.platform === "win32";
const { name, version } = JSON.parse(execFileSync("tar", ["-xzOf", basename(tarball), "package/package.json"], inFolder));

function published() {
  try {
    return execFileSync("npm", ["view", `${name}@${version}`, "dist.integrity"], { ...inFolder, shell, stdio: ["ignore", "pipe", "pipe"] }).trim();
  } catch (error) {
    if (error.stderr.includes("E404")) return "";
    throw error;
  }
}

const channel = version.includes("-") ? "beta" : "latest";
const integrity = published();
if (!integrity) {
  execFileSync("npm", ["publish", `./${basename(tarball)}`, "--access", "public", "--tag", channel], { ...inFolder, shell, stdio: "inherit" });
} else if (integrity === `sha512-${createHash("sha512").update(readFileSync(tarball)).digest("base64")}`) {
  console.log(`${name}@${version} is already on npm, with these files: nothing to publish.`);
} else {
  console.error(`${name}@${version} is already on npm, with other files. A version cannot be replaced: raise the version.`);
  process.exit(1);
}
