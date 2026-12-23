// A direct connection to an org's HTTP APIs: the sf CLI gives the credentials once, then REST and SOAP calls go straight to the org (docs/explanation/design/principles.md).

import { runSf } from '@napex/sf';
import type { Rest } from './org.ts';

/** What a connection needs to know about an org. The access token is a secret: it goes into requests only. */
export interface OrgCredentials {
  apiVersion: string;
  instanceUrl: string;
  accessToken: string;
}

/** The two SOAP APIs a caller can reach, by the path and namespace each has. */
const SOAP_APIS = {
  apex: { path: 's', namespace: 'http://soap.sforce.com/2006/08/apex' },
  metadata: { path: 'm', namespace: 'http://soap.sforce.com/2006/04/metadata' },
} as const;

export interface OrgConnection {
  /** The alias or username the connection was opened with. */
  targetOrg: string;
  apiVersion: string;
  /** GET a path under /services/data/vNN.N, or POST a JSON body. */
  rest: Rest;
  /** Calls a SOAP API and returns the response envelope. `body` and `header` are XML in the API's own namespace. */
  soap(api: keyof typeof SOAP_APIS, body: string, header?: string): Promise<string>;
}

/** Opens a connection. The credentials are read again, once per call, when the org says the session is no longer valid. */
export async function connectOrg(targetOrg: string, readCredentials: (targetOrg: string) => Promise<OrgCredentials> = sfCredentials): Promise<OrgConnection> {
  let credentials = await readCredentials(targetOrg);

  /** Sends a request built from the credentials; a refused session has run nothing, so the request is safe to send again. */
  async function send(request: (c: OrgCredentials) => { url: string; init: RequestInit }): Promise<{ ok: boolean; status: number; text: string }> {
    for (let retried = false; ; retried = true) {
      const { url, init } = request(credentials);
      const token = credentials.accessToken;
      const res = await fetch(url, init).catch((err: Error) => {
        throw new Error(`cannot reach ${targetOrg}: ${(err.cause as Error | undefined)?.message ?? err.message}`);
      });
      const text = (await res.text()).replaceAll(token, '<access token>');
      if (!res.ok && !retried && (res.status === 401 || text.includes('INVALID_SESSION_ID'))) {
        credentials = await readCredentials(targetOrg);
        continue;
      }
      return { ok: res.ok, status: res.status, text };
    }
  }

  return {
    targetOrg,
    apiVersion: credentials.apiVersion,
    async rest(path, body) {
      const { ok, status, text } = await send((c) => ({
        url: `${c.instanceUrl}/services/data/v${c.apiVersion}${path}`,
        init: {
          method: body === undefined ? 'GET' : 'POST',
          headers: { authorization: `Bearer ${c.accessToken}`, 'content-type': 'application/json' },
          body: body === undefined ? undefined : JSON.stringify(body),
        },
      }));
      if (ok) return JSON.parse(text) as unknown;
      throw new Error(`${path.split('?')[0]}: ${restError(text) ?? `HTTP ${status}`}`);
    },
    async soap(api, body, header = '') {
      const { path, namespace } = SOAP_APIS[api];
      const { ok, status, text } = await send((c) => ({
        // The org's id is the part of the access token before the `!`.
        url: `${c.instanceUrl}/services/Soap/${path}/${c.apiVersion}/${c.accessToken.split('!')[0]}`,
        init: {
          method: 'POST',
          headers: { 'content-type': 'text/xml; charset=UTF-8', soapaction: '""' },
          body:
            `<?xml version="1.0" encoding="UTF-8"?><env:Envelope xmlns:env="http://schemas.xmlsoap.org/soap/envelope/" xmlns="${namespace}">` +
            `<env:Header><SessionHeader><sessionId>${escapeXml(c.accessToken)}</sessionId></SessionHeader>${header}</env:Header><env:Body>${body}</env:Body></env:Envelope>`,
        },
      }));
      if (ok) return text;
      throw new Error(xmlText(text, 'faultstring') ?? `HTTP ${status}`);
    },
  };
}

function restError(text: string): string | undefined {
  try {
    const err = (JSON.parse(text) as { errorCode?: string; message?: string }[])[0];
    return err?.message && `${err.errorCode}: ${err.message}`;
  } catch {
    return undefined; // not the API's JSON error
  }
}

/** The credentials the sf CLI keeps for an org. `org display` gives the address but hides the token, so it takes two commands. */
async function sfCredentials(targetOrg: string): Promise<OrgCredentials> {
  const [display, auth] = await Promise.all([
    sfJson<{ apiVersion?: string; instanceUrl?: string }>(['org', 'display', '--target-org', targetOrg]),
    sfJson<{ accessToken?: string }>(['org', 'auth', 'show-access-token', '--target-org', targetOrg]),
  ]).catch((err: Error) => {
    throw new Error(`cannot reach ${targetOrg}: ${err.message}`);
  });
  if (!display.apiVersion || !display.instanceUrl || !auth.accessToken) throw new Error(`the sf CLI gives no credentials for ${targetOrg}`);
  return { apiVersion: display.apiVersion, instanceUrl: display.instanceUrl.replace(/\/$/, ''), accessToken: auth.accessToken };
}

/** Runs an sf command and returns its result. An error carries sf's message only, never its output, which can hold a token. */
async function sfJson<T>(args: string[]): Promise<T> {
  const env = { ...process.env, SF_SKIP_NEW_VERSION_CHECK: 'true', SF_DISABLE_TELEMETRY: 'true' };
  const { stdout, code } = await runSf([...args, '--json'], { env }).then(
    (done) => ({ stdout: done.stdout, code: 0 as string | number | undefined }),
    (err: { stdout?: string; code?: string | number }) => ({ stdout: err.stdout ?? '', code: err.code }),
  );
  let out: { result?: T; message?: string } = {};
  try {
    out = JSON.parse(stdout) as typeof out;
  } catch {
    // sf printed no JSON: the exit code is all there is to report
  }
  if (!out.result) throw new Error(out.message ?? (code === 'ENOENT' ? 'the sf CLI is not installed' : `sf ${args.slice(0, 2).join(' ')} failed (${code ?? 'no result'})`));
  return out.result;
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

export const escapeXml = (text: string): string => text.replace(/[<>&"']/g, (c) => `&${Object.keys(ENTITIES).find((name) => ENTITIES[name] === c)};`);

/** Every element of that name in a SOAP response, outermost first and in order: the XML inside each. A nested element of the same name is not told apart. */
export function xmlElements(xml: string, name: string): string[] {
  return [...xml.matchAll(new RegExp(`<${name}(?:\\s[^>]*)?(?:/>|(?<!/)>([\\s\\S]*?)</${name}>)`, 'g'))].map((m) => m[1] ?? '');
}

/** The text of the first element of that name, whitespace kept; undefined when it is missing or empty (a nil element is empty). */
export function xmlText(xml: string, name: string): string | undefined {
  const inner = xmlElements(xml, name)[0];
  return inner ? inner.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, entity) => (hex ? String.fromCodePoint(parseInt(hex, 16)) : dec ? String.fromCodePoint(Number(dec)) : (ENTITIES[entity] ?? all))) : undefined;
}
