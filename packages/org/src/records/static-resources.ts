// The static resource that code names: found ignoring case, with its content type and bytes (cases tests/Tst_StaticResourceMock, Tst_LoadData).

import { ApexException, NotImplementedError, blobOf, type SourceLoc, type Value } from '@napex/apex-model';
import type { OrgRun } from './run/run-state.ts';
import { rowsNamed } from './store/held-store.ts';

interface StaticResource {
  readonly contentType: string;
  body(): Uint8Array;
}

const textOf = (value: Value | undefined): string | null => (value?.t === 'String' ? value.v : null);

export function staticResourceNamed(run: OrgRun, name: string | null, use: string, loc: SourceLoc): StaticResource {
  const named = name === null ? [] : rowsNamed(run, 'StaticResource').filter((r) => textOf(r.fields.get('name')?.value)?.toLowerCase() === name.toLowerCase());
  const [found] = named;
  if (!found) throw Object.assign(new ApexException('System.NullPointerException', `Static Resource not found: ${name ?? '<null>'}`), { systemCode: true });
  if (named.length > 1 || textOf(found.fields.get('namespaceprefix')?.value)) throw new NotImplementedError(`${use} of ${name}, a static resource of a namespace`, loc);
  return {
    contentType: textOf(found.fields.get('contenttype')?.value) ?? '',
    body: () => {
      const length = found.fields.get('bodylength')?.value;
      if (length?.t === 'Integer' && length.v === 0) return new Uint8Array();
      const bytes = blobOf(found.fields.get('body')?.value);
      if (!bytes) throw new NotImplementedError(`${use} of ${name}, a static resource without a Body`, loc, 'project-data');
      return bytes;
    },
  };
}
