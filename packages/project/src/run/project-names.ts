// Connects the port of the names a project holds: its triggers, and the classes and triggers of its packages.

import type { PackageSignatures } from '@napex/apex-classes';
import type { ProjectNames } from '@napex/apex-type-checker';
import { readSignatures, type OpenedProject } from '../open/index.ts';

type ClassSignature = PackageSignatures['classes'][number];

const namesUnder = (prefix: string, classes: readonly ClassSignature[]): string[] =>
  classes.flatMap((c) => [`${prefix}.${c.name}`.toLowerCase(), ...namesUnder(`${prefix}.${c.name}`, c.inner)]);

export function projectNames(project: OpenedProject): ProjectNames {
  const packages = (project.config.packages ?? []).map((p) => readSignatures(p.signatures, project.base));
  const packageClasses = new Set(packages.flatMap((p) => namesUnder(p.namespace, p.classes)));
  const triggers = new Set(project.triggers.map((t) => (t.namespace ? `${t.namespace}.${t.name}` : t.name).toLowerCase()));
  const mayBeOfPackage = (name: string) => packages.some((p) => name.startsWith(`${p.namespace.toLowerCase()}.`));
  return {
    ...(project.namespace && { namespace: project.namespace }),
    hasPackageClass: (name) => packageClasses.has(name.toLowerCase()),
    hasTrigger: (name) => triggers.has(name.toLowerCase()) || mayBeOfPackage(name.toLowerCase()),
  };
}
