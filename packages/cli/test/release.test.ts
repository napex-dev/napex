// The scripts of .github/workflows/release.yml, run as the workflow runs them.

import { execSync, spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const repo = fileURLToPath(new URL('../../..', import.meta.url));
const { version } = JSON.parse(readFileSync(`${repo}/package.json`, 'utf8')) as { version: string };

const checkTag = (...args: string[]) => spawnSync(process.execPath, [`${repo}/scripts/check-tag.mjs`, ...args], { encoding: 'utf8' });

describe('the tag of a release', () => {
  it("is let through when it is v and the package's version", () => {
    const r = checkTag(`v${version}`);
    expect(r.stderr).toBe('');
    expect(r.status).toBe(0);
  });

  it.each(['v0.0.0', `${version}`, `v${version}-rc.1`])('stops the release when it is %s', (tag) => {
    const r = checkTag(tag);
    expect(r.stderr).toBe(`The tag ${tag} does not match the version in package.json: the tag of ${version} is v${version}.\n`);
    expect(r.status).toBe(1);
  });

  it('stops the release when none is named', () => {
    expect(checkTag().status).toBe(1);
  });
});

/** A packed package of this name and version, as `npm pack` makes one. */
function tarballOf(name: string, packed: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'napex-release-'));
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name, version: packed }));
  const out = execSync('npm pack --json', { cwd: dir, encoding: 'utf8' });
  return join(dir, (JSON.parse(out) as { filename: string }[])[0]!.filename);
}

const integrityOf = (file: string) => `sha512-${createHash('sha512').update(readFileSync(file)).digest('base64')}`;

/**
 * Runs the publish script against a registry of the test's own, which holds `held` (version to integrity) of the
 * package, and gives what the script did and the bodies the registry was sent.
 */
async function publish(tarball: string, held: Record<string, string>) {
  const sent: string[] = [];
  const server = createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      res.setHeader('content-type', 'application/json');
      if (req.method === 'PUT') {
        sent.push(body);
        res.end('{}');
      } else if (Object.keys(held).length) {
        const versions = Object.fromEntries(Object.entries(held).map(([v, integrity]) => [v, { name: '@napex/cli', version: v, dist: { integrity } }]));
        res.end(JSON.stringify({ name: '@napex/cli', 'dist-tags': { latest: Object.keys(held).at(-1) }, versions }));
      } else {
        res.statusCode = 404;
        res.end('{"error":"Not found"}');
      }
    });
  });
  await once(server.listen(0, '127.0.0.1'), 'listening');
  const host = `127.0.0.1:${(server.address() as AddressInfo).port}`;
  // A home of its own: no token or setting of the machine reaches this npm, so nothing can go to the real registry.
  const home = mkdtempSync(join(tmpdir(), 'napex-release-home-'));
  writeFileSync(join(home, 'npmrc'), `registry=http://${host}/\n//${host}/:_authToken=none\n`);
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(npm_|node_auth_token$)/i.test(key)));
  const child = spawn(process.execPath, [`${repo}/scripts/publish-package.mjs`, tarball], {
    env: { ...env, npm_config_userconfig: join(home, 'npmrc'), npm_config_globalconfig: join(home, 'none'), npm_config_cache: join(home, 'cache') },
  });
  let output = '';
  child.stdout.on('data', (chunk) => (output += chunk));
  child.stderr.on('data', (chunk) => (output += chunk));
  const [status] = (await once(child, 'close')) as [number];
  server.close();
  return { status, output, sent };
}

describe('publishing the packed package', () => {
  const tarball = tarballOf('@napex/cli', '0.2.0');

  it.each<[string, Record<string, string>]>([
    ['no package yet', {}],
    ['only other versions', { '0.1.0': 'sha512-other' }],
  ])('sends the very tarball when the registry has %s', async (_, held) => {
    const r = await publish(tarball, held);
    expect(r.status, r.output).toBe(0);
    expect(r.sent).toHaveLength(1);
    expect(r.sent[0]).toContain(readFileSync(tarball).toString('base64'));
  });

  it('sends nothing, and passes, when the registry has this tarball as this version', async () => {
    const r = await publish(tarball, { '0.2.0': integrityOf(tarball) });
    expect(r.status, r.output).toBe(0);
    expect(r.output).toContain('@napex/cli@0.2.0 is already on npm, with these files');
    expect(r.sent).toEqual([]);
  });

  it('fails when the registry has other files as this version', async () => {
    const r = await publish(tarball, { '0.2.0': 'sha512-other' });
    expect(r.status).toBe(1);
    expect(r.output).toContain('@napex/cli@0.2.0 is already on npm, with other files');
    expect(r.sent).toEqual([]);
  });
});
