// Stops a release whose tag is not the package's version: `node scripts/check-tag.mjs v0.1.0`.

import { readFileSync } from "node:fs";

const [tag = ""] = process.argv.slice(2);
const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

if (tag !== `v${version}`) {
  console.error(`The tag ${tag} does not match the version in package.json: the tag of ${version} is v${version}.`);
  process.exit(1);
}
