// When a page of the documentation last changed, from git. A shallow clone does not know, and then there is no date.
import { execFileSync } from 'node:child_process';

const git = (...args: string[]) => {
  try { return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; }
};
const whole = git('rev-parse', '--is-shallow-repository') === 'false';

/** `id` is the path in docs/ without .md, or the page's path on the site. */
export const changedAt = (id: string): string | undefined => (whole && git('log', '-1', '--format=%cI', '--', `../docs/${id}.md`, `../docs/${id}/index.md`)) || undefined;
