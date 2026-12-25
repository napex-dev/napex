// Whether the running user's describe leaves a field out.

import { type FieldDescribe } from '@napex/apex-model';

export function unseen(host: { hidesFields(): boolean }, f: FieldDescribe): boolean {
  return !!f.hidden && host.hidesFields();
}
