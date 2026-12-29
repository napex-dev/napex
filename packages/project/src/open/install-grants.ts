// What installing the packaged sources grants: the fields of each package, and the objects a package defines.

import { packageFieldGrants, packageObjectGrants } from '@napex/org/access';
import type { ProjectSchema } from './schema.ts';
import type { InstallGrants } from '../setup/index.ts';

export const installGrantsOf = (packaged: ProjectSchema['packaged']): InstallGrants => ({
  fields: packaged.flatMap((p) => packageFieldGrants(p.object, p.fields)),
  objects: packaged.filter((p) => p.own).flatMap((p) => packageObjectGrants(p.object)),
});
