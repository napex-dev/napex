// Recording a UI API case in a scratch org: its records made, its request asked as its user, the status and body taken, and the records deleted.

import type { Json } from '@napex/project/live';
import { runAnonymousIn, type ScratchOrg } from '../scratch-orgs/scratch-org.ts';
import type { Case } from '../case.ts';
import { readUiCase, recordTypeRefs, userRefs, withRefs, type RecordIds, type UiRecording } from './uiapi-case.ts';
import { uiRouteOf } from './uiapi-route.ts';
import type { SessionFor } from './uiapi-user.ts';

interface Made {
  object: string;
  id: string;
}

async function userOf(session: ScratchOrg): Promise<{ id: string; name: string }> {
  const { status, body } = await session.send('GET', '/chatter/users/me');
  const { id, name } = (body ?? {}) as { id?: string; name?: string };
  if (status >= 300 || !id || !name) throw new Error(`could not read the user of ${session.targetOrg}: ${status}`);
  return { id, name };
}

async function remove(org: ScratchOrg, made: Made[]): Promise<void> {
  const gone: string[] = [];
  for (const { object, id } of [...made].reverse()) {
    const { status, body } = await org.send('DELETE', `/sobjects/${object}/${id}`);
    if (status >= 300 && status !== 404) throw new Error(`cleaning the org failed: ${object} ${id}: ${status} ${JSON.stringify(body)}`);
    gone.push(`'${id}'`);
  }
  if (!gone.length) return;
  const run = await runAnonymousIn(org, `Database.emptyRecycleBin(new List<Id>{${gone.join(',')}});`);
  if (!run.success) throw new Error(`cleaning the org failed: ${run.exceptionMessage || run.compileProblem}`);
}

async function unanswered(org: ScratchOrg, { apiName, fields }: { apiName: string; fields: { [name: string]: Json } }): Promise<Made[]> {
  const soql = `SELECT Id FROM ${apiName} WHERE Name = '${String(fields.Name).replaceAll("'", "\\'")}'`;
  const { records } = (await org.rest(`/query?q=${encodeURIComponent(soql)}`)) as { records: { Id: string }[] };
  return records.map((r) => ({ object: apiName, id: r.Id }));
}

export async function recordUiCase(c: Case, org: ScratchOrg, sessionFor: SessionFor): Promise<UiRecording> {
  const spec = readUiCase(c.path);
  const records: RecordIds = {};
  const made: Made[] = [];
  const session = await sessionFor(spec.user);
  const running = await userOf(org);
  const asking = spec.user ? await userOf(session) : undefined;
  const users = { running: running.name, ...(asking && { case: asking.name }) };
  for (const ref of userRefs(spec)) records[ref] = (ref === 'runningUser' ? running : asking)!.id;
  for (const { ref, object, name } of recordTypeRefs(spec)) {
    const soql = `SELECT Id FROM RecordType WHERE SobjectType = '${object}' AND Name = '${name}'`;
    const { records: found } = (await org.rest(`/query?q=${encodeURIComponent(soql)}`)) as { records: { Id: string }[] };
    if (!found[0]) throw new Error(`${org.targetOrg} has no record type ${name} of ${object}`);
    records[ref] = found[0].Id;
  }
  try {
    for (const [ref, record] of Object.entries(spec.records ?? {})) {
      const { status, body } = await org.send('POST', `/sobjects/${record.apiName}`, withRefs(record.fields, records));
      if (status >= 300) throw new Error(`setting up @${ref}: ${status} ${JSON.stringify(body)}`);
      records[ref] = (body as { id: string }).id;
      made.push({ object: record.apiName, id: records[ref] });
    }
    const request = { adapter: spec.request.adapter, args: withRefs(spec.request.args, records) as { [name: string]: Json } };
    const route = uiRouteOf(request);
    const { status, body } = await session.send(route.method, route.path, route.body);
    if (request.adapter === 'lightning/uiRecordApi.createRecord' && status < 300) {
      const created = body as { apiName: string; id: string };
      made.push({ object: created.apiName, id: created.id });
    }
    if (request.adapter === 'lightning/uiRecordApi.createRecord' && status === 404) made.push(...(await unanswered(org, request.args.recordInput as { apiName: string; fields: { [name: string]: Json } })));
    return { apiVersion: org.apiVersion, records, users, status, body: body as Json };
  } finally {
    await remove(org, made);
  }
}
