// Prints the version of a beta, a build of main ahead of the next release: `node scripts/beta-version.mjs <build number>`.
import { readFileSync } from "node:fs";

const [build = ""] = process.argv.slice(2);
const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const released = /^(\d+)\.(\d+)\.\d+$/.exec(version);

if (!/^[1-9]\d*$/.test(build) || !released) {
  console.error(`A beta needs a build number and a released version in package.json, and got "${build}" and "${version}".`);
  process.exit(1);
}
console.log(`${released[1]}.${Number(released[2]) + 1}.0-beta.${build}`);
