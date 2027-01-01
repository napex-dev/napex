import { afterEach, describe, expect, it, vi } from 'vitest';
import { connectOrg, escapeXml, metadataWsdl, xmlElements, xmlText } from './connection.ts';

const credentials = (accessToken: string) => ({ apiVersion: '68.0', instanceUrl: 'https://org.example', accessToken });

function fakeFetch(...responses: Response[]) {
  const sent: { url: string; init: RequestInit }[] = [];
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    sent.push({ url, init });
    return responses.shift()!;
  });
  return sent;
}

afterEach(() => vi.unstubAllGlobals());

describe('connectOrg', () => {
  it('sends REST and SOAP requests to the org with the token', async () => {
    const sent = fakeFetch(Response.json({ ok: 1 }), new Response('<a/>'));
    const org = await connectOrg('alias', async () => credentials('00D1!t'));
    expect(await org.rest('/query?q=x')).toEqual({ ok: 1 });
    await org.soap('apex', '<run/>', '<Head/>');
    expect(sent[0]!.url).toBe('https://org.example/services/data/v68.0/query?q=x');
    expect(new Headers(sent[0]!.init.headers).get('authorization')).toBe('Bearer 00D1!t');
    expect(new Headers(sent[0]!.init.headers).get('accept')).toBe('application/json');
    expect(sent[1]!.url).toBe('https://org.example/services/Soap/s/68.0/00D1');
    expect(sent[1]!.init.body).toContain('<sessionId>00D1!t</sessionId></SessionHeader><Head/></env:Header><env:Body><run/>');
  });

  it('reads the credentials again once when the session has ended', async () => {
    const tokens = ['00D1!old', '00D1!new'];
    const fault = new Response('<faultstring>INVALID_SESSION_ID: ended</faultstring>', { status: 500 });
    const sent = fakeFetch(fault, new Response('<done/>'));
    const org = await connectOrg('alias', async () => credentials(tokens.shift()!));
    expect(await org.soap('metadata', '<x/>')).toBe('<done/>');
    expect(sent[1]!.init.body).toContain('00D1!new');
  });

  it('gives up when the new session is refused too', async () => {
    const refused = () => Response.json([{ errorCode: 'INVALID_SESSION_ID', message: 'Session expired or invalid' }], { status: 401 });
    const sent = fakeFetch(refused(), refused());
    const org = await connectOrg('alias', async () => credentials('00D1!t'));
    await expect(org.rest('/limits')).rejects.toThrow('/limits: INVALID_SESSION_ID: Session expired or invalid');
    expect(sent).toHaveLength(2);
  });

  it('keeps the token out of responses and errors', async () => {
    fakeFetch(new Response('<faultstring>bad 00D1!secret</faultstring>', { status: 500 }), new Response('<a>00D1!secret</a>'));
    const org = await connectOrg('alias', async () => credentials('00D1!secret'));
    await expect(org.soap('apex', '<x/>')).rejects.toThrow('bad <access token>');
    expect(await org.soap('apex', '<x/>')).toBe('<a><access token></a>');
  });
});

describe('the login the sf CLI saved', () => {
  const session = { accessToken: '00D1!t', instanceUrl: 'https://org.example/' };
  const library = (refreshAuth: () => Promise<void>) =>
    vi.doMock('@salesforce/core', () => ({ Org: { create: async () => ({ refreshAuth, getConnection: () => ({ getConnectionOptions: () => session, getApiVersion: () => '68.0' }) }) } }));

  afterEach(() => vi.doUnmock('@salesforce/core'));

  it('is renewed before its token is read', async () => {
    library(async () => void (session.accessToken = '00D1!renewed'));
    const sent = fakeFetch(Response.json({ ok: 1 }));
    await (await connectOrg('alias')).rest('/limits');
    expect(sent[0]!.url).toBe('https://org.example/services/data/v68.0/limits');
    expect(new Headers(sent[0]!.init.headers).get('authorization')).toBe('Bearer 00D1!renewed');
  });

  it('names the org when it cannot be renewed', async () => {
    library(async () => Promise.reject(new Error('expired access/refresh token')));
    await expect(connectOrg('alias')).rejects.toThrow('cannot reach alias: expired access/refresh token');
  });
});

describe('SOAP XML', () => {
  it('decodes a text once and keeps its whitespace', () => {
    expect(xmlText('<log> a&amp;#124;b &lt;x&gt; &amp;lt;\n&#xD;&#233;&quot;&apos;\n</log>', 'log')).toBe(' a&#124;b <x> &lt;\n\ré"\'\n');
  });

  it('reads a nil, an empty and a missing element as undefined', () => {
    const xml = '<p xsi:nil="true"/><q></q><r/><s a="1">x</s>';
    expect(['p', 'q', 'r', 's', 't'].map((n) => xmlText(xml, n))).toEqual([undefined, undefined, undefined, 'x', undefined]);
  });

  it('lists every element of a name and not those whose name starts with it', () => {
    expect(xmlElements('<id>1</id><idx>2</idx><id/><id>3</id>', 'id')).toEqual(['1', '', '3']);
  });

  it('escapes what a script can hold', () => {
    expect(escapeXml(`a<b>&'"`)).toBe('a&lt;b&gt;&amp;&apos;&quot;');
  });
});

describe('metadataWsdl', () => {
  it('asks for the WSDL with the session as a cookie', async () => {
    const sent = fakeFetch(new Response('<definitions/>'));
    expect(await metadataWsdl('alias', async () => credentials('00D1!t'))).toBe('<definitions/>');
    expect(sent[0]!.url).toBe('https://org.example/services/wsdl/metadata');
    expect(new Headers(sent[0]!.init.headers).get('cookie')).toBe('sid=00D1!t');
  });

  it('refuses a page that is no WSDL, as an ended session gives', async () => {
    fakeFetch(new Response('<html>login</html>'));
    await expect(metadataWsdl('alias', async () => credentials('00D1!t'))).rejects.toThrow('alias gave no WSDL of the Metadata API');
  });
});
