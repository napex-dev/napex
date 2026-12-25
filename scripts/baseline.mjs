// Compares what a check counts per file with a baseline that only goes down.
import { existsSync } from "node:fs";
import { join } from "node:path";

export function ratchet(root, baseline, counts) {
  const over = [];
  const next = {};
  let fewer = 0;
  for (const [file, count] of counts) {
    const allowed = baseline[file] ?? 0;
    if (count > allowed) over.push({ file, count, allowed });
    if (count < allowed) fewer++;
    if (Math.min(count, allowed)) next[file] = Math.min(count, allowed);
  }
  fewer += Object.keys(baseline).filter((file) => !existsSync(join(root, file))).length;
  return { over, next, fewer };
}
