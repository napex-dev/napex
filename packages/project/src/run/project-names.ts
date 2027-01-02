// Connects the port of the names a project holds: its triggers and Lightning web components, and what its packages hold.

import type { ProjectNames } from '@napex/apex-type-checker';
import { readLightningComponents, readSignatures, signedClasses, type OpenedProject } from '../open/index.ts';

const NAME = /^[a-z]\w*$/;

export function projectNames(project: OpenedProject): ProjectNames {
  const packages = (project.config.packages ?? []).map((p) => readSignatures(p.signatures, project.base));
  const packageClasses = new Set(packages.flatMap((p) => [...signedClasses(p)]));
  const triggers = new Set(project.triggers.map((t) => (t.namespace ? `${t.namespace}.${t.name}` : t.name).toLowerCase()));
  const own = project.namespace?.toLowerCase();
  const components = readLightningComponents(project.sources.filter((s) => !s.namespace || s.namespace.toLowerCase() === own).map((s) => s.tree));
  const known = new Set(['c', own, ...[...packages, ...project.sources].map(({ namespace }) => namespace?.toLowerCase())]);
  const isPlatform = (name: string) => !project.classes.has(name) && !project.schema.sobject(name) && project.schema.mayBeType(name) && !project.schema.mayBeType(`${name}.No__such`);
  const mayBeUndeclared = (name: string, depth: number) => {
    const parts = name.split('.');
    const namespace = parts[0]!;
    return parts.length > 1 && parts.length <= depth + 1 && parts.every((part) => NAME.test(part)) && !known.has(namespace) && !isPlatform(namespace);
  };
  const mayBeOfPackage = (name: string) => packages.some((p) => name.startsWith(`${p.namespace.toLowerCase()}.`));
  return {
    ...(project.namespace && { namespace: project.namespace }),
    hasPackageClass: (name) => packageClasses.has(name.toLowerCase()) || (!project.classes.has(name.toLowerCase().split('.')[0]!) && mayBeUndeclared(name.toLowerCase(), 2)),
    hasTrigger: (name) => triggers.has(name.toLowerCase()) || mayBeOfPackage(name.toLowerCase()) || mayBeUndeclared(name.toLowerCase(), 1),
    hasLightningComponent: (namespace, name) => (!!namespace && namespace.toLowerCase() !== own) || components.has(name.toLowerCase()),
  };
}
