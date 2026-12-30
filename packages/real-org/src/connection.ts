// A direct connection to an org's HTTP APIs: the sf CLI gives the credentials once, then REST and SOAP calls go straight to the org (docs/explanation/design/principles.md).

import { runSf } from './sf.ts';
import type { Rest } from './org.ts';

export interface OrgCredentials {
  apiVersion: string;
  instanceUrl: string;
  accessToken: string;
}

const SOAP_APIS = {
  apex: { path: 's', namespace: 'http://soap.sforce.com/2006/08/apex' },
  metadata: { path: 'm', namespace: 'http://soap.sforce.com/2006/04/metadata' },
  partner: { path: 'u', namespace: 'urn:partner.soap.sforce.com' },
} as const;

export interface OrgConnection {
  targetOrg: string;
  apiVersion: string;
  instanceUrl?: string;
  rest: Rest;
  send(method: string, path: string, body?: unknown): Promise<{ status: number; body: unknown }>;
  soap(api: keyof typeof SOAP_APIS, body: string, header?: string): Promise<string>;
}

export async function connectOrg(targetOrg: string, readCredentials: (targetOrg: string) => Promise<OrgCredentials> = sfCredentials): Promise<OrgConnection> {
  let credentials = await readCredentials(targetOrg);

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
    instanceUrl: credentials.instanceUrl,
    async rest(path, body) {
      const { ok, status, text } = await send((c) => ({
        url: `${c.instanceUrl}/services/data/v${c.apiVersion}${path}`,
        init: {
          method: body === undefined ? 'GET' : 'POST',
          headers: { accept: 'application/json', authorization: `Bearer ${c.accessToken}`, 'content-type': 'application/json' },
          body: body === undefined ? undefined : JSON.stringify(body),
        },
      }));
      if (ok) return JSON.parse(text) as unknown;
      throw new Error(`${path.split('?')[0]}: ${restError(text) ?? `HTTP ${status}`}`);
    },
    async send(method, path, body) {
      const { status, text } = await send((c) => ({
        url: `${c.instanceUrl}/services/data/v${c.apiVersion}${path}`,
        init: {
          method,
          headers: { authorization: `Bearer ${c.accessToken}`, 'content-type': 'application/json' },
          body: body === undefined ? undefined : JSON.stringify(body),
        },
      }));
      return { status, body: text ? (JSON.parse(text) as unknown) : null };
    },
    async soap(api, body, header = '') {
      const { path, namespace } = SOAP_APIS[api];
      const { ok, status, text } = await send((c) => ({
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

export async function metadataWsdl(targetOrg: string, readCredentials: (targetOrg: string) => Promise<OrgCredentials> = sfCredentials): Promise<string> {
  const { instanceUrl, accessToken } = await readCredentials(targetOrg);
  const res = await fetch(`${instanceUrl}/services/wsdl/metadata`, { headers: { cookie: `sid=${accessToken}` } });
  const text = await res.text();
  if (!res.ok || !text.includes('<definitions')) throw new Error(`${targetOrg} gave no WSDL of the Metadata API: HTTP ${res.status}`);
  return text;
}

function restError(text: string): string | undefined {
  try {
    const err = (JSON.parse(text) as { errorCode?: string; message?: string }[])[0];
    return err?.message && `${err.errorCode}: ${err.message}`;
  } catch {
    return undefined;
  }
}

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

async function sfJson<T>(args: string[]): Promise<T> {
  const { stdout, code } = await runSf([...args, '--json']).then(
    (done) => ({ stdout: done.stdout, code: 0 as string | number | undefined }),
    (err: { stdout?: string; code?: string | number }) => ({ stdout: err.stdout ?? '', code: err.code }),
  );
  let out: { result?: T; message?: string } = {};
  try {
    out = JSON.parse(stdout) as typeof out;
  } catch {
  }
  if (!out.result) throw new Error(out.message ?? (code === 'ENOENT' ? 'the sf CLI is not installed' : `sf ${args.slice(0, 2).join(' ')} failed (${code ?? 'no result'})`));
  return out.result;
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

export const escapeXml = (text: string): string => text.replace(/[<>&"']/g, (c) => `&${Object.keys(ENTITIES).find((name) => ENTITIES[name] === c)};`);

export function xmlElements(xml: string, name: string): string[] {
  return [...xml.matchAll(new RegExp(`<${name}(?:\\s[^>]*)?(?:/>|(?<!/)>([\\s\\S]*?)</${name}>)`, 'g'))].map((m) => m[1] ?? '');
}

export function xmlText(xml: string, name: string): string | undefined {
  const inner = xmlElements(xml, name)[0];
  return inner ? inner.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, entity) => (hex ? String.fromCodePoint(parseInt(hex, 16)) : dec ? String.fromCodePoint(Number(dec)) : (ENTITIES[entity] ?? all))) : undefined;
}
